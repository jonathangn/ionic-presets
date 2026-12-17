import {
  DEFAULT_OPTIONS,
  minimalDocument,
  parseDocument,
  resolveOptions,
  type ExportOptions,
  type ResolvedOptions,
  type TokenDocument,
  type ValidationError,
} from "@ionic-presets/core";

/** The link format version; a newer one is reported instead of guessed at. */
export const SHARE_FORMAT_VERSION = 1;

export const SHARE_PREFIX = "#theme=";

const VERSION_PATTERN = /^(\d+)\./;

export type ShareDecodeResult =
  | { ok: true; document: TokenDocument; options: ResolvedOptions }
  | { ok: false; error: string; errors?: ValidationError[] };

async function deflate(bytes: Uint8Array): Promise<Uint8Array> {
  const stream = new Blob([bytes as BlobPart]).stream().pipeThrough(new CompressionStream("deflate-raw"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

async function inflate(bytes: Uint8Array): Promise<Uint8Array> {
  const stream = new Blob([bytes as BlobPart]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(text: string): Uint8Array {
  const base64 = text.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}

/** The options that differ from the defaults, so a link carries only what matters. */
function minimalOptions(options: ExportOptions): ExportOptions {
  const resolved = resolveOptions(options);
  const out: ExportOptions = {};
  if (resolved.darkMode !== DEFAULT_OPTIONS.darkMode) {
    out.darkMode = resolved.darkMode;
  }
  if (resolved.darkClass !== DEFAULT_OPTIONS.darkClass) {
    out.darkClass = resolved.darkClass;
  }
  if (resolved.legacyStepAliases !== DEFAULT_OPTIONS.legacyStepAliases) {
    out.legacyStepAliases = resolved.legacyStepAliases;
  }
  return out;
}

/** Encodes the document and options into the part after `#theme=`, e.g. `1.NZ...`. */
export async function encodeShareFragment(
  document: TokenDocument,
  options: ExportOptions = {},
): Promise<string> {
  const optionsDiff = minimalOptions(options);
  const payload: { d: unknown; o?: ExportOptions } = { d: minimalDocument(document) };
  if (Object.keys(optionsDiff).length > 0) {
    payload.o = optionsDiff;
  }
  const json = new TextEncoder().encode(JSON.stringify(payload));
  const compressed = await deflate(json);
  return `${SHARE_FORMAT_VERSION}.${toBase64Url(compressed)}`;
}

/** Decodes the part after `#theme=` back into a document and resolved options. */
export async function decodeShareFragment(fragment: string): Promise<ShareDecodeResult> {
  const match = VERSION_PATTERN.exec(fragment);
  if (!match) {
    return { ok: false, error: "The share link could not be read." };
  }
  const version = Number(match[1]);
  if (version !== SHARE_FORMAT_VERSION) {
    return {
      ok: false,
      error:
        version > SHARE_FORMAT_VERSION
          ? "This share link was made with a newer version of the playground."
          : "This share link uses an unsupported format.",
    };
  }

  const encoded = fragment.slice(match[0].length);
  let parsed: unknown;
  try {
    const bytes = await inflate(fromBase64Url(encoded));
    parsed = JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return { ok: false, error: "The share link could not be read." };
  }

  if (typeof parsed !== "object" || parsed === null || !("d" in parsed)) {
    return { ok: false, error: "The share link did not contain a theme." };
  }
  const candidate = (parsed as { d: unknown }).d;
  const document = parseDocument(candidate);
  if (!document.ok) {
    return {
      ok: false,
      error: "The share link contains an invalid theme:",
      errors: document.errors,
    };
  }
  const rawOptions = (parsed as { o?: unknown }).o;
  const options =
    rawOptions && typeof rawOptions === "object" ? resolveOptions(rawOptions as ExportOptions) : resolveOptions();
  return { ok: true, document: document.document, options };
}

/** Reads a `#theme=` fragment from the current address, or null when there is none. */
export function themeFragmentFrom(location: { hash: string }): string | null {
  if (!location.hash.startsWith(SHARE_PREFIX)) {
    return null;
  }
  return location.hash.slice(SHARE_PREFIX.length);
}
