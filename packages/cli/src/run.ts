import { parseArgs } from "node:util";
import {
  BUILT_IN_PRESETS,
  DEFAULT_DOCUMENT,
  SEED_VARIANTS,
  applySeedPalette,
  generateCss,
  parseDocument,
  presetById,
  seedPalette,
  toPresetFile,
  type DarkModeStrategy,
  type TokenDocument,
} from "@ionic-presets/core";
import { CLI_VERSION } from "./version.js";

export const EXIT_OK = 0;
export const EXIT_INVALID = 1;
export const EXIT_USAGE = 2;

export interface Io {
  cwd: string;
  stdout: (text: string) => void;
  stderr: (text: string) => void;
  readFile: (path: string) => string;
  writeFile: (path: string, content: string) => void;
  exists: (path: string) => boolean;
  readStdin: () => string;
}

interface OptionSpec {
  name: string;
  short?: string;
  type: "string" | "boolean";
  value?: string;
  description: string;
}

interface CommandSpec {
  name: string;
  usage: string;
  summary: string;
  options: OptionSpec[];
}

type ParsedValues = Record<string, string | boolean | undefined>;

const DARK_MODES: readonly DarkModeStrategy[] = ["none", "system", "class", "always"];

const BUILD_SPEC: CommandSpec = {
  name: "build",
  usage: "build <input>",
  summary: "Build theme CSS from a presets file or a bare token document.",
  options: [
    {
      name: "out",
      type: "string",
      value: "file",
      description: "Write the CSS to a file instead of standard output.",
    },
    {
      name: "dark-mode",
      type: "string",
      value: "mode",
      description: "Dark mode strategy: none, system, class or always. Default: none.",
    },
    {
      name: "dark-class",
      type: "string",
      value: "name",
      description: "Class selector for the class strategy. Default: .ion-palette-dark.",
    },
    {
      name: "legacy-step-aliases",
      type: "boolean",
      description: "Also emit the legacy --ion-color-step-* aliases.",
    },
  ],
};

const VALIDATE_SPEC: CommandSpec = {
  name: "validate",
  usage: "validate <file...>",
  summary: "Validate preset files and list every error with its path.",
  options: [],
};

const INIT_SPEC: CommandSpec = {
  name: "init",
  usage: "init [file]",
  summary: "Write a starter presets file.",
  options: [
    {
      name: "preset",
      type: "string",
      value: "id",
      description: `Start from a built-in preset id: ${BUILT_IN_PRESETS.map((preset) => preset.id).join(", ")}.`,
    },
    {
      name: "seed",
      type: "string",
      value: "hex",
      description: "Start from a generated seed palette.",
    },
    {
      name: "variant",
      type: "string",
      value: "name",
      description: "Seed palette variant: brand, tonal-spot or vibrant. Default: brand.",
    },
    {
      name: "name",
      type: "string",
      value: "name",
      description: "Preset name. Defaults to the file name without .preset.json.",
    },
    {
      name: "force",
      type: "boolean",
      description: "Overwrite the target file if it exists.",
    },
  ],
};

interface Command {
  spec: CommandSpec;
  execute: (positionals: string[], values: ParsedValues, io: Io, spec: CommandSpec) => number;
}

function formatOptionRow(option: OptionSpec): { left: string; description: string } {
  const flags =
    option.type === "string"
      ? `--${option.name} <${option.value ?? "value"}>`
      : `--${option.name}`;
  return {
    left: option.short ? `${flags}, -${option.short}` : flags,
    description: option.description,
  };
}

function table(rows: { left: string; description: string }[]): string[] {
  const width = rows.reduce((max, row) => Math.max(max, row.left.length), 0);
  return rows.map((row) => `  ${row.left.padEnd(width)}  ${row.description}`);
}

function globalHelp(): string {
  const commandRows = COMMANDS.map((command) => ({
    left: command.spec.usage,
    description: command.spec.summary,
  }));
  return [
    "Usage: ionic-presets <command> [options]",
    "",
    "Commands:",
    ...table(commandRows),
    "",
    "Options:",
    ...table([
      { left: "--help, -h", description: "Show help." },
      { left: "--version", description: "Show the CLI version." },
    ]),
    "",
    "Run 'ionic-presets <command> --help' for command options.",
  ].join("\n");
}

function commandHelp(spec: CommandSpec): string {
  return [
    `Usage: ionic-presets ${spec.usage} [options]`,
    "",
    spec.summary,
    "",
    "Options:",
    ...table([
      ...spec.options.map(formatOptionRow),
      { left: "--help, -h", description: "Show this help." },
    ]),
  ].join("\n");
}

function usageError(io: Io, spec: CommandSpec, message: string): number {
  io.stderr(`Error: ${message}\n\n${commandHelp(spec)}\n`);
  return EXIT_USAGE;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function parseConfig(spec: CommandSpec): Record<string, { type: "string" | "boolean"; short?: string }> {
  const options: Record<string, { type: "string" | "boolean"; short?: string }> = {
    help: { type: "boolean", short: "h" },
  };
  for (const option of spec.options) {
    options[option.name] = option.short
      ? { type: option.type, short: option.short }
      : { type: option.type };
  }
  return options;
}

/** A presets file ({ document }) or a bare token document; both are accepted. */
function documentFrom(json: unknown): unknown {
  if (json && typeof json === "object" && !Array.isArray(json) && "document" in json) {
    return (json as { document: unknown }).document;
  }
  return json;
}

function readInput(input: string, io: Io): { ok: true; raw: string } | { ok: false; code: number } {
  if (input === "-") {
    return { ok: true, raw: io.readStdin() };
  }
  try {
    return { ok: true, raw: io.readFile(input) };
  } catch (error) {
    io.stderr(`Error: cannot read ${input}: ${errorMessage(error)}\n`);
    return { ok: false, code: EXIT_INVALID };
  }
}

function runBuild(positionals: string[], values: ParsedValues, io: Io, spec: CommandSpec): number {
  if (positionals.length !== 1) {
    return usageError(io, spec, "Expected exactly one input file (or - for standard input).");
  }
  const input = positionals[0]!;

  const darkModeValue = values["dark-mode"];
  let darkMode: DarkModeStrategy | undefined;
  if (darkModeValue !== undefined) {
    if (typeof darkModeValue !== "string" || !DARK_MODES.includes(darkModeValue as DarkModeStrategy)) {
      io.stderr(
        `Error: unknown dark mode "${String(darkModeValue)}"; allowed values are ${DARK_MODES.join(", ")}\n`,
      );
      return EXIT_USAGE;
    }
    darkMode = darkModeValue as DarkModeStrategy;
  }

  const read = readInput(input, io);
  if (!read.ok) {
    return read.code;
  }

  const label = input === "-" ? "standard input" : input;
  let json: unknown;
  try {
    json = JSON.parse(read.raw);
  } catch (error) {
    io.stderr(`Error: ${label} is not valid JSON: ${errorMessage(error)}\n`);
    return EXIT_INVALID;
  }

  const parsed = parseDocument(documentFrom(json));
  if (!parsed.ok) {
    io.stderr(`Error: ${label} is not a valid token document:\n`);
    for (const issue of parsed.errors) {
      io.stderr(`  ${issue.path}: ${issue.message}\n`);
    }
    return EXIT_INVALID;
  }

  const result = generateCss(parsed.document, {
    darkMode,
    darkClass: typeof values["dark-class"] === "string" ? values["dark-class"] : undefined,
    legacyStepAliases: values["legacy-step-aliases"] === true,
  });
  if (!result.ok) {
    io.stderr(`Error: ${label} could not be generated:\n`);
    for (const issue of result.errors) {
      io.stderr(`  ${issue.path}: ${issue.message}\n`);
    }
    return EXIT_INVALID;
  }

  const out = values["out"];
  if (typeof out === "string") {
    try {
      io.writeFile(out, result.css);
    } catch (error) {
      io.stderr(`Error: cannot write ${out}: ${errorMessage(error)}\n`);
      return EXIT_INVALID;
    }
  } else {
    io.stdout(result.css);
  }
  return EXIT_OK;
}

function runValidate(positionals: string[], _values: ParsedValues, io: Io, spec: CommandSpec): number {
  if (positionals.length === 0) {
    return usageError(io, spec, "Expected at least one file.");
  }

  let allValid = true;
  for (const file of positionals) {
    let raw: string;
    try {
      raw = io.readFile(file);
    } catch (error) {
      io.stderr(`Error: cannot read ${file}: ${errorMessage(error)}\n`);
      allValid = false;
      continue;
    }

    let json: unknown;
    try {
      json = JSON.parse(raw);
    } catch (error) {
      io.stderr(`Error: ${file} is not valid JSON: ${errorMessage(error)}\n`);
      allValid = false;
      continue;
    }

    const parsed = parseDocument(documentFrom(json));
    if (parsed.ok) {
      io.stdout(`${file} is valid.\n`);
      continue;
    }
    allValid = false;
    io.stderr(`Error: ${file} is not valid:\n`);
    for (const issue of parsed.errors) {
      io.stderr(`  ${issue.path}: ${issue.message}\n`);
    }
  }
  return allValid ? EXIT_OK : EXIT_INVALID;
}

function defaultPresetName(file: string): string {
  const base = file.split(/[\\/]/).pop() ?? file;
  if (base.endsWith(".preset.json")) {
    return base.slice(0, -".preset.json".length);
  }
  if (base.endsWith(".json")) {
    return base.slice(0, -".json".length);
  }
  return base;
}

function runInit(positionals: string[], values: ParsedValues, io: Io, spec: CommandSpec): number {
  if (positionals.length > 1) {
    return usageError(io, spec, "Expected at most one output file.");
  }
  const file = positionals[0] ?? "theme.preset.json";

  const variant = values["variant"];
  if (typeof variant === "string" && !(SEED_VARIANTS as readonly string[]).includes(variant)) {
    io.stderr(`Error: unknown variant "${variant}"; allowed values are ${SEED_VARIANTS.join(", ")}\n`);
    return EXIT_USAGE;
  }

  if (values["force"] !== true && io.exists(file)) {
    io.stderr(`Error: ${file} already exists; pass --force to overwrite it.\n`);
    return EXIT_INVALID;
  }

  let document: TokenDocument;
  const presetId = values["preset"];
  if (typeof presetId === "string") {
    const preset = presetById(presetId);
    if (!preset) {
      io.stderr(
        `Error: unknown preset "${presetId}"; available presets are ${BUILT_IN_PRESETS.map((entry) => entry.id).join(", ")}\n`,
      );
      return EXIT_USAGE;
    }
    document = preset.apply();
  } else {
    document = structuredClone(DEFAULT_DOCUMENT);
  }

  const seed = values["seed"];
  if (typeof seed === "string") {
    const result = seedPalette(seed, typeof variant === "string" ? { variant } : {});
    if (!result.ok) {
      io.stderr(`Error: ${result.error}\n`);
      return EXIT_INVALID;
    }
    document = applySeedPalette(document, result.palette);
  }

  const name = typeof values["name"] === "string" ? values["name"] : defaultPresetName(file);
  const content = `${JSON.stringify(toPresetFile(document, name), null, 2)}\n`;
  try {
    io.writeFile(file, content);
  } catch (error) {
    io.stderr(`Error: cannot write ${file}: ${errorMessage(error)}\n`);
    return EXIT_INVALID;
  }
  io.stdout(`Wrote ${file}.\n`);
  return EXIT_OK;
}

const COMMANDS: Command[] = [
  { spec: BUILD_SPEC, execute: runBuild },
  { spec: VALIDATE_SPEC, execute: runValidate },
  { spec: INIT_SPEC, execute: runInit },
];

export function run(argv: string[], io: Io): number {
  if (argv.length === 0) {
    io.stderr(`${globalHelp()}\n`);
    return EXIT_USAGE;
  }

  const first = argv[0]!;
  if (first === "--version") {
    io.stdout(`${CLI_VERSION}\n`);
    return EXIT_OK;
  }
  if (first === "--help" || first === "-h") {
    io.stdout(`${globalHelp()}\n`);
    return EXIT_OK;
  }
  if (first.startsWith("-")) {
    io.stderr(`Error: unknown option "${first}"\n\n${globalHelp()}\n`);
    return EXIT_USAGE;
  }

  const command = COMMANDS.find((entry) => entry.spec.name === first);
  if (!command) {
    io.stderr(`Error: unknown command "${first}"\n\n${globalHelp()}\n`);
    return EXIT_USAGE;
  }

  let parsed: { values: ParsedValues; positionals: string[] };
  try {
    parsed = parseArgs({
      args: argv.slice(1),
      options: parseConfig(command.spec),
      strict: true,
      allowPositionals: true,
    }) as { values: ParsedValues; positionals: string[] };
  } catch (error) {
    return usageError(io, command.spec, errorMessage(error));
  }

  if (parsed.values["help"] === true) {
    io.stdout(`${commandHelp(command.spec)}\n`);
    return EXIT_OK;
  }

  return command.execute(parsed.positionals, parsed.values, io, command.spec);
}
