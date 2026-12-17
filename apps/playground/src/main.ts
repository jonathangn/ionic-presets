import {
  BUILT_IN_PRESETS,
  COLOR_ROLES,
  DEFAULT_DOCUMENT,
  ELEVATION_LEVELS,
  MODE_GROUPS,
  RADIUS_STEPS,
  SIZE_TOKENS,
  SPACE_STEPS,
  SEED_VARIANTS,
  TOKEN_PATHS,
  applySeedPalette,
  contrastRatio,
  colorContrast,
  findTokenPath,
  getModeOverride,
  getTokenValue,
  listModeOverrides,
  minimalDocument,
  parseDocument,
  seedPalette,
  setModeOverride,
  toPresetFile,
  type ModeGroup,
  type ModeName,
  type PresetFile,
  type SeedPalette,
  type SeedVariant,
  type TokenDocument,
  type TokenKind,
  type TokenValue,
  type ValidationError,
} from "@ionic-presets/core";
import { Store, type StoreState } from "./store.js";
import {
  decodeShareFragment,
  encodeShareFragment,
  themeFragmentFrom,
} from "./share.js";
import {
  button,
  colorField,
  field,
  section,
  selectField,
  showError,
} from "./ui/controls.js";

const store = new Store();

const VIEWPORTS = {
  phone: 390,
  tablet: 834,
  desktop: 1280,
} as const;

interface Elements {
  root: HTMLElement;
  preview: HTMLIFrameElement;
  cssView: HTMLTextAreaElement;
  cssErrors: HTMLElement;
  copyButton: HTMLButtonElement;
  downloadButton: HTMLButtonElement;
  themeHeading: HTMLElement;
  undoButton: HTMLButtonElement;
  redoButton: HTMLButtonElement;
  resetButton: HTMLButtonElement;
  toast: HTMLElement;
  contrast: HTMLElement;
  dropZone: HTMLElement;
  importErrors: HTMLElement;
  invalidBanner: HTMLElement;
  shareButton: HTMLButtonElement;
  shareField: HTMLInputElement;
  shareWarning: HTMLElement;
}

let elements: Elements;

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  if (className) {
    element.className = className;
  }
  if (text !== undefined) {
    element.textContent = text;
  }
  return element;
}

function displayError(errors: ValidationError[], path: string): string | null {
  const match = errors.find((error) => error.path === path || error.path.startsWith(`${path}.`));
  return match ? match.message : null;
}

/** Shows or clears a field's inline error and marks its inputs invalid for assistive tech. */
function applyFieldError(wrapper: HTMLElement, message: string | null): void {
  showError(wrapper, message);
  wrapper.classList.toggle("invalid", message !== null);
  for (const input of wrapper.querySelectorAll<HTMLInputElement>("input[data-role='value'], input[data-role='hex'], input[data-role='number']")) {
    if (message) {
      input.setAttribute("aria-invalid", "true");
    } else {
      input.removeAttribute("aria-invalid");
    }
  }
}

/** Fields whose inline error follows a document path; refreshed on every state change. */
let errorTargets: { wrapper: HTMLElement; path: string }[] = [];

function trackError(wrapper: HTMLElement, path: string): void {
  errorTargets.push({ wrapper, path });
  applyFieldError(wrapper, displayError(store.getState().errors, path));
}

function refreshFieldErrors(state: StoreState): void {
  for (const { wrapper, path } of errorTargets) {
    applyFieldError(wrapper, displayError(state.errors, path));
  }
}

function setTheme(document_: TokenDocument, key: keyof TokenDocument["colors"], hex: string): TokenDocument {
  return {
    ...document_,
    colors: { ...document_.colors, [key]: hex },
  };
}

function updateColor(role: (typeof COLOR_ROLES)[number], hex: string): void {
  const normalized = hex.trim().toLowerCase();
  const current = store.getState().document;
  if (current.colors[role] === normalized) {
    return;
  }
  store.setDocument(setTheme(current, role, normalized), `colors.${role}`);
}

function updateApp(key: "background" | "text", hex: string): void {
  const normalized = hex.trim().toLowerCase();
  const current = store.getState().document;
  store.setDocument(
    { ...current, app: { ...current.app, [key]: normalized } },
    `app.${key}`,
  );
}

function updateRadius(step: (typeof RADIUS_STEPS)[number], value: string): void {
  const current = store.getState().document;
  store.setDocument(
    { ...current, radius: { ...current.radius, [step]: value.trim() } },
    `radius.${step}`,
  );
}

function updateSpaceUnit(value: string): void {
  const current = store.getState().document;
  store.setDocument(
    { ...current, space: { ...current.space, unit: value.trim() } },
    "space.unit",
  );
}

function updateSpaceStep(step: (typeof SPACE_STEPS)[number], value: number): void {
  const current = store.getState().document;
  store.setDocument(
    {
      ...current,
      space: {
        ...current.space,
        steps: { ...current.space.steps, [step]: value },
      },
    },
    `space.steps.${step}`,
  );
}

function updateSize(token: (typeof SIZE_TOKENS)[number], value: string): void {
  const current = store.getState().document;
  store.setDocument(
    { ...current, size: { ...current.size, [token]: value.trim() } },
    `size.${token}`,
  );
}

function updateTypography(patch: Partial<TokenDocument["typography"]>): void {
  const current = store.getState().document;
  store.setDocument(
    { ...current, typography: { ...current.typography, ...patch } },
    "typography",
  );
}

function updateWeight(name: keyof TokenDocument["typography"]["weights"], value: number): void {
  updateTypography({ weights: { ...store.getState().document.typography.weights, [name]: value } });
}

function updateElevation(level: (typeof ELEVATION_LEVELS)[number], value: string): void {
  const current = store.getState().document;
  store.setDocument(
    { ...current, elevation: { ...current.elevation, [level]: value } },
    `elevation.${level}`,
  );
}

/** Converts typed text to the stored type: numbers for multipliers and weights. */
function parseTokenInput(kind: TokenKind, raw: string): TokenValue {
  const text = kind === "color" ? raw.trim().toLowerCase() : raw.trim();
  if (kind === "multiplier" || kind === "weight") {
    const number = Number(text);
    // Keep the text when it is not a number so validation reports it.
    return text !== "" && Number.isFinite(number) ? number : text;
  }
  return text;
}

function updateModeOverride(mode: ModeName, path: string, value: TokenValue | null): void {
  const current = store.getState().document;
  if (value !== null && getModeOverride(current, mode, path) === value) {
    return;
  }
  store.setDocument(setModeOverride(current, mode, path, value), `modes.${mode}.${path}`);
}

function updateDarkOverride(key: "background" | "text", hex: string): void {
  const current = store.getState().document;
  const normalized = hex.trim().toLowerCase();
  const app = { ...(current.dark.app ?? {}) };
  if (normalized === "") {
    delete app[key];
  } else {
    app[key] = normalized;
  }
  const dark = { ...current.dark };
  if (Object.keys(app).length === 0) {
    delete dark.app;
  } else {
    dark.app = app;
  }
  store.setDocument({ ...current, dark }, `dark.app.${key}`);
}

function updateComponentOverride(
  component: string,
  property: string,
  value: string | null,
): void {
  const current = store.getState().document;
  const components = structuredClone(current.components) as Record<
    string,
    Record<string, unknown> | undefined
  >;
  const existing = components[component] ?? {};
  if (value === null || value.trim() === "") {
    delete existing[property];
  } else if (value.startsWith("ref:")) {
    existing[property] = { ref: value.slice(4) };
  } else {
    existing[property] = value.trim();
  }
  if (Object.keys(existing).length === 0) {
    delete components[component];
  } else {
    components[component] = existing;
  }
  store.setDocument(
    { ...current, components: components as TokenDocument["components"] },
    `components.${component}.${property}`,
  );
}

function notify(message: string): void {
  elements.toast.textContent = message;
  elements.toast.classList.add("visible");
  window.setTimeout(() => elements.toast.classList.remove("visible"), 2400);
}

async function copyCss(): Promise<void> {
  const css = store.getState().css;
  try {
    await navigator.clipboard.writeText(css);
    notify("CSS copied to the clipboard.");
  } catch {
    notify("Could not copy to the clipboard.");
  }
}

function download(filename: string, content: string, type: string): void {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function downloadCss(): void {
  if (store.getState().errors.length > 0) {
    notify("Fix the validation errors before exporting.");
    return;
  }
  download("theme.css", store.getState().css, "text/css");
}

/** Share links longer than this may be truncated by some chat apps. */
const SHARE_WARN_LENGTH = 8000;

/** State snapshot the shown share link was generated from, to detect staleness. */
let shareSource: { document: TokenDocument; options: StoreState["options"] } | null = null;

function clearShareField(): void {
  if (elements.shareField) {
    elements.shareField.value = "";
  }
  if (elements.shareWarning) {
    elements.shareWarning.hidden = true;
  }
  shareSource = null;
}

function refreshShareField(state: StoreState): void {
  if (!shareSource || !elements.shareField || elements.shareField.value === "") {
    return;
  }
  if (state.document !== shareSource.document || state.options !== shareSource.options) {
    clearShareField();
  }
}

async function shareUrl(state: StoreState): Promise<string> {
  const fragment = await encodeShareFragment(state.document, state.options);
  const url = new URL(window.location.href);
  url.hash = `theme=${fragment}`;
  return url.href;
}

async function copyShareLink(): Promise<void> {
  const state = store.getState();
  if (state.errors.length > 0) {
    notify("Fix the validation errors before sharing.");
    return;
  }
  let url: string;
  try {
    url = await shareUrl(state);
  } catch {
    notify("Could not create a share link.");
    return;
  }
  const current = store.getState();
  if (current.document !== state.document || current.options !== state.options) {
    notify("The theme changed while creating the link; try again.");
    return;
  }
  elements.shareField.value = url;
  elements.shareWarning.hidden = url.length <= SHARE_WARN_LENGTH;
  shareSource = { document: state.document, options: state.options };
  try {
    await navigator.clipboard.writeText(url);
    notify("Share link copied to the clipboard.");
  } catch {
    notify("Could not copy the link; select it from the field instead.");
  }
}

function downloadPreset(): void {
  const input = elements.root.querySelector<HTMLInputElement>("[data-testid='preset-name']");
  const name = input?.value.trim() || "Untitled preset";
  const file: PresetFile = toPresetFile(store.getState().document, name);
  download(
    "preset.json",
    `${JSON.stringify({ version: file.version, name: file.name, document: file.document }, null, 2)}\n`,
    "application/json",
  );
}

function showImportErrors(errors: ValidationError[], title = "The imported preset was not applied:"): void {
  elements.importErrors.replaceChildren();
  elements.importErrors.hidden = errors.length === 0;
  if (errors.length === 0) {
    return;
  }
  elements.importErrors.appendChild(el("p", "error-title", title));
  const list = el("ul");
  for (const error of errors) {
    const item = el("li", undefined, `${error.path}: ${error.message}`);
    item.dataset["testid"] = "import-error-item";
    list.appendChild(item);
  }
  elements.importErrors.appendChild(list);
}

function showShareError(message: string, errors: ValidationError[] = []): void {
  elements.importErrors.replaceChildren();
  elements.importErrors.hidden = false;
  elements.importErrors.appendChild(el("p", "error-title", message));
  if (errors.length === 0) {
    return;
  }
  const list = el("ul");
  for (const error of errors) {
    const item = el("li", undefined, `${error.path}: ${error.message}`);
    item.dataset["testid"] = "import-error-item";
    list.appendChild(item);
  }
  elements.importErrors.appendChild(list);
}

async function importFile(file: File): Promise<void> {
  let raw: string;
  try {
    raw = await file.text();
  } catch {
    notify("Could not read the file.");
    return;
  }
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    showImportErrors([]);
    notify("That file is not valid JSON.");
    return;
  }
  const candidate =
    json && typeof json === "object" && "document" in (json as Record<string, unknown>)
      ? (json as { document: unknown }).document
      : json;
  const parsed = parseDocument(candidate);
  if (!parsed.ok) {
    showImportErrors(parsed.errors);
    const count = parsed.errors.length;
    notify(`The preset is invalid: ${count} ${count === 1 ? "error" : "errors"} listed under Presets.`);
    return;
  }
  showImportErrors([]);
  const name =
    json && typeof json === "object" && typeof (json as { name?: unknown }).name === "string"
      ? (json as { name: string }).name
      : file.name;
  store.importDocument(parsed.document, name);
  notify(parsed.migrated ? `Imported ${name} (migrated).` : `Imported ${name}.`);
}

function buildHeader(): HTMLElement {
  const header = el("header", "app-header");
  const title = el("div", "brand");
  const heading = el("h1", undefined, "Ionic Theme Playground");
  heading.dataset["testid"] = "app-title";
  title.appendChild(heading);
  title.appendChild(
    el("p", "subtitle", "Edit design tokens, preview them on real Ionic components, export theme.css."),
  );
  header.appendChild(title);

  const actions = el("div", "header-actions");
  elements.undoButton = button("Undo", () => store.undo(), { testId: "undo" });
  elements.redoButton = button("Redo", () => store.redo(), { testId: "redo" });
  elements.resetButton = button(
    "Reset all",
    () => {
      if (window.confirm("Reset the whole theme to the Ionic defaults?")) {
        store.resetAll();
      }
    },
    { testId: "reset-all", variant: "danger" },
  );
  actions.append(elements.undoButton, elements.redoButton, elements.resetButton);
  header.appendChild(actions);
  return header;
}

function buildPreview(): HTMLElement {
  const wrapper = el("div", "preview-pane");
  const toolbar = el("div", "preview-toolbar");

  const modeGroup = el("div", "segmented");
  modeGroup.setAttribute("role", "group");
  modeGroup.setAttribute("aria-label", "Platform mode");
  for (const mode of ["ios", "md"] as const) {
    const control = el("button", "segmented-option", mode);
    control.type = "button";
    control.dataset["testid"] = `mode-${mode}`;
    control.setAttribute("aria-pressed", "false");
    control.addEventListener("click", () => store.setUi({ mode }));
    modeGroup.appendChild(control);
  }

  const schemeGroup = el("div", "segmented");
  schemeGroup.setAttribute("role", "group");
  schemeGroup.setAttribute("aria-label", "Color scheme");
  for (const scheme of ["light", "dark"] as const) {
    const control = el("button", "segmented-option", scheme);
    control.type = "button";
    control.dataset["testid"] = `scheme-${scheme}`;
    control.setAttribute("aria-pressed", "false");
    control.addEventListener("click", () => store.setUi({ scheme }));
    schemeGroup.appendChild(control);
  }

  const widthGroup = el("div", "segmented");
  widthGroup.setAttribute("role", "group");
  widthGroup.setAttribute("aria-label", "Preview width");
  for (const viewport of ["phone", "tablet", "desktop"] as const) {
    const control = el("button", "segmented-option", viewport);
    control.type = "button";
    control.dataset["testid"] = `viewport-${viewport}`;
    control.setAttribute("aria-pressed", "false");
    control.addEventListener("click", () => store.setUi({ viewport }));
    widthGroup.appendChild(control);
  }

  toolbar.append(modeGroup, schemeGroup, widthGroup);
  wrapper.appendChild(toolbar);

  const frameWrap = el("div", "preview-frame-wrap");
  elements.preview = document.createElement("iframe");
  elements.preview.className = "preview-frame";
  elements.preview.title = "Theme preview";
  elements.preview.dataset["testid"] = "preview";
  elements.preview.src = new URL("preview.html", window.location.href).href;
  frameWrap.appendChild(elements.preview);
  wrapper.appendChild(frameWrap);
  return wrapper;
}

const SEED_VARIANT_LABELS: Record<SeedVariant, string> = {
  brand: "Brand",
  "tonal-spot": "Tonal spot",
  vibrant: "Vibrant",
};

/** The seed panel's own state: it previews palettes without touching the document. */
const seedEditor: { seed: string; variant: SeedVariant } = { seed: "", variant: "brand" };

interface SeedEditorElements {
  field: HTMLElement;
  hex: HTMLInputElement;
  picker: HTMLInputElement;
  swatches: Record<"light" | "dark", HTMLElement>;
  apply: HTMLButtonElement;
  note: HTMLElement;
}

let seedElements: SeedEditorElements | null = null;

function renderSwatches(row: HTMLElement, colors: SeedPalette["colors"], app: SeedPalette["app"], scheme: string): void {
  const entries: [string, string][] = [
    ...COLOR_ROLES.map((role): [string, string] => [role, colors[role]]),
    ["background", app.background],
    ["text", app.text],
  ];
  row.replaceChildren(
    ...entries.map(([name, hex]) => {
      const swatch = el("span", "swatch");
      swatch.style.backgroundColor = hex;
      swatch.title = `${name} ${hex}`;
      swatch.setAttribute("role", "img");
      swatch.setAttribute("aria-label", `${scheme} ${name} ${hex}`);
      swatch.dataset["testid"] = `seed-swatch-${scheme}-${name}`;
      swatch.dataset["color"] = hex;
      return swatch;
    }),
  );
}

/** Regenerates the preview swatches from the panel's seed and variant. */
function refreshSeedPreview(): SeedPalette | null {
  if (!seedElements) {
    return null;
  }
  const result = seedPalette(seedEditor.seed, { variant: seedEditor.variant });
  seedElements.apply.disabled = !result.ok;
  if (result.ok) {
    seedElements.hex.removeAttribute("aria-invalid");
  } else {
    seedElements.hex.setAttribute("aria-invalid", "true");
  }
  seedElements.field.classList.toggle("invalid", !result.ok);
  showError(seedElements.field, result.ok ? null : result.error);
  if (!result.ok) {
    for (const row of Object.values(seedElements.swatches)) {
      row.replaceChildren();
    }
    return null;
  }
  const { palette } = result;
  renderSwatches(seedElements.swatches.light, palette.colors, palette.app, "light");
  renderSwatches(seedElements.swatches.dark, palette.dark.colors, palette.dark.app, "dark");
  return palette;
}

function applySeed(): void {
  const palette = refreshSeedPreview();
  if (!palette || !seedElements) {
    return;
  }
  store.setDocument(applySeedPalette(store.getState().document, palette), "apply seed palette");
  refreshSeedNote(store.getState());
  notify("Applied the seed palette.");
}

/** Shows the dark-palette note only while a dark palette exists and none is exported. */
function refreshSeedNote(state: StoreState): void {
  if (!seedElements) {
    return;
  }
  const hasDarkPalette = Object.keys(state.document.dark.colors ?? {}).length > 0;
  seedElements.note.hidden = !hasDarkPalette || state.options.darkMode !== "none";
}

function buildSeedPanel(): HTMLElement {
  if (!seedEditor.seed) {
    seedEditor.seed = store.getState().document.colors.primary;
  }
  const panel = el("div", "seed-panel");
  panel.dataset["testid"] = "seed-panel";
  panel.appendChild(el("h3", undefined, "Generate from a brand color"));

  const controls = el("div", "grid");
  const seedField = colorField({ label: "Seed color", value: seedEditor.seed, testId: "seed" });
  seedField.dataset["testid"] = "seed-field";
  const picker = seedField.querySelector<HTMLInputElement>("[data-role='color']")!;
  const hex = seedField.querySelector<HTMLInputElement>("[data-role='hex']")!;
  picker.addEventListener("input", () => {
    hex.value = picker.value;
    seedEditor.seed = picker.value;
    refreshSeedPreview();
  });
  hex.addEventListener("input", () => {
    seedEditor.seed = hex.value;
    if (/^#[0-9a-f]{6}$/i.test(hex.value.trim())) {
      picker.value = hex.value.trim().toLowerCase();
    }
    refreshSeedPreview();
  });

  const variantField = selectField(
    "Variant",
    SEED_VARIANTS.map((variant) => ({ value: variant, label: SEED_VARIANT_LABELS[variant] })),
    seedEditor.variant,
    (value) => {
      seedEditor.variant = value as SeedVariant;
      refreshSeedPreview();
    },
  );
  variantField.querySelector("select")!.dataset["testid"] = "seed-variant";
  controls.append(seedField, variantField);

  const swatches = { light: el("div", "swatch-row"), dark: el("div", "swatch-row") };
  const preview = el("div", "seed-swatches");
  for (const scheme of ["light", "dark"] as const) {
    swatches[scheme].dataset["testid"] = `seed-swatches-${scheme}`;
    const row = el("div", "swatch-line");
    row.append(el("span", "swatch-label", scheme === "light" ? "Light" : "Dark"), swatches[scheme]);
    preview.appendChild(row);
  }

  const apply = button("Apply palette", applySeed, { testId: "seed-apply", variant: "primary" });
  const note = el(
    "p",
    "help seed-note",
    "The dark palette is saved in the theme, but it is only exported once you choose a dark mode strategy in the export options.",
  );
  note.dataset["testid"] = "seed-dark-note";
  note.hidden = true;

  const help = el(
    "p",
    "help",
    "Brand keeps the seed as the primary color. Previewing does not change the theme; Apply replaces the theme, app and dark colors in one undoable step.",
  );
  const actions = el("div", "row");
  actions.appendChild(apply);
  panel.append(controls, preview, help, actions, note);

  seedElements = { field: seedField, hex, picker, swatches, apply, note };
  refreshSeedPreview();
  return panel;
}

function buildColorEditor(): HTMLElement {
  const state = store.getState();
  const groups: HTMLElement[] = [buildSeedPanel()];

  const colorGrid = el("div", "grid");
  for (const role of COLOR_ROLES) {
    const wrapper = colorField({
      label: role,
      value: state.document.colors[role],
      testId: `color-${role}`,
    });
    const picker = wrapper.querySelector<HTMLInputElement>("[data-role='color']")!;
    const hex = wrapper.querySelector<HTMLInputElement>("[data-role='hex']")!;
    picker.addEventListener("input", () => {
      hex.value = picker.value;
      updateColor(role, picker.value);
    });
    hex.addEventListener("input", () => {
      if (/^#[0-9a-f]{6}$/.test(hex.value)) {
        picker.value = hex.value;
      }
      updateColor(role, hex.value);
    });
    trackError(wrapper, `colors.${role}`);
    colorGrid.appendChild(wrapper);
  }
  groups.push(colorGrid);

  const appGrid = el("div", "grid");
  for (const key of ["background", "text"] as const) {
    const wrapper = colorField({
      label: key === "background" ? "App background" : "App text",
      value: state.document.app[key],
      testId: `app-${key}`,
    });
    const picker = wrapper.querySelector<HTMLInputElement>("[data-role='color']")!;
    const hex = wrapper.querySelector<HTMLInputElement>("[data-role='hex']")!;
    picker.addEventListener("input", () => {
      hex.value = picker.value;
      updateApp(key, picker.value);
    });
    hex.addEventListener("input", () => updateApp(key, hex.value));
    trackError(wrapper, `app.${key}`);
    appGrid.appendChild(wrapper);
  }

  const darkApp = el("div", "grid");
  for (const key of ["background", "text"] as const) {
    const wrapper = colorField({
      label: `Dark ${key}`,
      value: state.document.dark.app?.[key] ?? "",
      testId: `dark-${key}`,
    });
    const picker = wrapper.querySelector<HTMLInputElement>("[data-role='color']")!;
    const hex = wrapper.querySelector<HTMLInputElement>("[data-role='hex']")!;
    picker.addEventListener("input", () => {
      hex.value = picker.value;
      updateDarkOverride(key, picker.value);
    });
    if (hex.value) {
      picker.value = hex.value;
    }
    hex.addEventListener("input", () => updateDarkOverride(key, hex.value));
    trackError(wrapper, `dark.app.${key}`);
    darkApp.appendChild(wrapper);
  }

  groups.push(appGrid, darkApp);
  return section("Colors", groups, "colors-editor");
}

function buildRadiusEditor(): HTMLElement {
  const state = store.getState();
  const grid = el("div", "grid");
  for (const step of RADIUS_STEPS) {
    const wrapper = field({
      label: `radius.${step}`,
      value: state.document.radius[step],
      testId: `radius-${step}`,
    });
    const input = wrapper.querySelector<HTMLInputElement>("[data-role='value']")!;
    input.addEventListener("input", () => {
      updateRadius(step, input.value);
    });
    trackError(wrapper, `radius.${step}`);
    grid.appendChild(wrapper);
  }
  return section("Radius", [grid], "radius-editor");
}

function buildSpaceEditor(): HTMLElement {
  const state = store.getState();
  const grid = el("div", "grid");

  const unitWrapper = field({
    label: "space.unit",
    value: state.document.space.unit,
    testId: "space-unit",
  });
  const unitInput = unitWrapper.querySelector<HTMLInputElement>("[data-role='value']")!;
  unitInput.addEventListener("input", () => updateSpaceUnit(unitInput.value));
  trackError(unitWrapper, "space.unit");
  grid.appendChild(unitWrapper);

  for (const step of SPACE_STEPS) {
    const wrapper = field({
      label: `space.${step} multiplier`,
      value: String(state.document.space.steps[step]),
      type: "range",
      min: 1,
      max: 16,
      step: 1,
      testId: `space-${step}`,
    });
    const range = wrapper.querySelector<HTMLInputElement>("[data-role='range']")!;
    const number = wrapper.querySelector<HTMLInputElement>("[data-role='number']")!;
    range.dataset["testid"] = `space-${step}`;
    range.addEventListener("input", () => {
      number.value = range.value;
      updateSpaceStep(step, Number(range.value));
    });
    number.addEventListener("input", () => {
      range.value = number.value;
      updateSpaceStep(step, Number(number.value));
    });
    trackError(wrapper, `space.steps.${step}`);
    grid.appendChild(wrapper);
  }
  return section("Spacing", [grid], "space-editor");
}

function buildSizeEditor(): HTMLElement {
  const state = store.getState();
  const grid = el("div", "grid");
  for (const token of SIZE_TOKENS) {
    const wrapper = field({
      label: `size.${token}`,
      value: state.document.size[token],
      testId: `size-${token}`,
    });
    const input = wrapper.querySelector<HTMLInputElement>("[data-role='value']")!;
    input.addEventListener("input", () => updateSize(token, input.value));
    trackError(wrapper, `size.${token}`);
    grid.appendChild(wrapper);
  }
  return section("Sizes", [grid], "size-editor");
}

function buildTypographyEditor(): HTMLElement {
  const state = store.getState();
  const grid = el("div", "grid");

  const familyWrapper = field({
    label: "Font family",
    value: state.document.typography.fontFamily,
    testId: "font-family",
  });
  const familyInput = familyWrapper.querySelector<HTMLInputElement>("[data-role='value']")!;
  familyInput.addEventListener("input", () =>
    updateTypography({ fontFamily: familyInput.value }),
  );
  trackError(familyWrapper, "typography.fontFamily");
  grid.appendChild(familyWrapper);

  const baseWrapper = field({
    label: "Base size",
    value: state.document.typography.baseSize,
    testId: "font-base-size",
  });
  const baseInput = baseWrapper.querySelector<HTMLInputElement>("[data-role='value']")!;
  baseInput.addEventListener("input", () => updateTypography({ baseSize: baseInput.value }));
  trackError(baseWrapper, "typography.baseSize");
  grid.appendChild(baseWrapper);

  for (const step of Object.keys(state.document.typography.sizes)) {
    const wrapper = field({
      label: `size ${step}`,
      value: state.document.typography.sizes[step as keyof typeof state.document.typography.sizes]!,
      testId: `font-size-${step}`,
    });
    const input = wrapper.querySelector<HTMLInputElement>("[data-role='value']")!;
    input.addEventListener("input", () =>
      updateTypography({
        sizes: { ...store.getState().document.typography.sizes, [step]: input.value },
      }),
    );
    trackError(wrapper, `typography.sizes.${step}`);
    grid.appendChild(wrapper);
  }

  for (const name of ["regular", "medium", "bold"] as const) {
    const wrapper = field({
      label: `weight ${name}`,
      value: String(state.document.typography.weights[name]),
      type: "range",
      min: 100,
      max: 900,
      step: 100,
      testId: `font-weight-${name}`,
    });
    const range = wrapper.querySelector<HTMLInputElement>("[data-role='range']")!;
    const number = wrapper.querySelector<HTMLInputElement>("[data-role='number']")!;
    range.addEventListener("input", () => {
      number.value = range.value;
      updateWeight(name, Number(range.value));
    });
    number.addEventListener("input", () => {
      range.value = number.value;
      updateWeight(name, Number(number.value));
    });
    trackError(wrapper, `typography.weights.${name}`);
    grid.appendChild(wrapper);
  }
  return section("Typography", [grid], "typography-editor");
}

function buildElevationEditor(): HTMLElement {
  const state = store.getState();
  const grid = el("div", "grid");
  for (const level of ELEVATION_LEVELS) {
    const wrapper = field({
      label: `elevation ${level}`,
      value: state.document.elevation[level],
      testId: `elevation-${level}`,
    });
    const input = wrapper.querySelector<HTMLInputElement>("[data-role='value']")!;
    input.addEventListener("input", () => updateElevation(level, input.value));
    trackError(wrapper, `elevation.${level}`);
    grid.appendChild(wrapper);
  }
  return section("Elevation", [grid], "elevation-editor");
}

/** Selection in the mode editor; kept outside the store because it is not part of the theme. */
const modeEditor: { mode: ModeName; path: string } = { mode: "ios", path: TOKEN_PATHS[0]!.path };

interface ModeEditorElements {
  token: HTMLSelectElement;
  valueSlot: HTMLElement;
  valueWrapper: HTMLElement;
  list: HTMLElement;
}

let modeEditorElements: ModeEditorElements | null = null;

function modeEditorInput(): HTMLInputElement | null {
  return modeEditorElements?.valueWrapper.querySelector<HTMLInputElement>("[data-testid='mode-editor-value']") ?? null;
}

/** Shows the current override, or the base value as a placeholder, for the selected token. */
function renderModeValueControl(): void {
  if (!modeEditorElements) {
    return;
  }
  const { document: doc } = store.getState();
  const entry = findTokenPath(modeEditor.path)!;
  const override = getModeOverride(doc, modeEditor.mode, entry.path);
  const baseValue = String(getTokenValue(doc, entry.path) ?? "");
  const label = `modes.${modeEditor.mode}.${entry.path}`;
  const options = { label, value: override === undefined ? "" : String(override), testId: "mode-editor-value" };
  const wrapper =
    entry.kind === "color"
      ? colorField({ ...options, value: override === undefined ? baseValue : String(override) })
      : field({
          ...options,
          type: entry.kind === "multiplier" || entry.kind === "weight" ? "number" : "text",
          description: `Base value: ${baseValue}`,
        });
  if (entry.kind === "color") {
    const picker = wrapper.querySelector<HTMLInputElement>("[data-role='color']")!;
    const hex = wrapper.querySelector<HTMLInputElement>("[data-role='hex']")!;
    picker.addEventListener("input", () => {
      hex.value = picker.value;
    });
  } else {
    wrapper.querySelector<HTMLInputElement>("[data-role='value']")!.placeholder = baseValue;
  }
  modeEditorElements.valueSlot.replaceChildren(wrapper);
  modeEditorElements.valueWrapper = wrapper;
  refreshModeEditor(store.getState());
}

function fillTokenOptions(group: ModeGroup): void {
  if (!modeEditorElements) {
    return;
  }
  const select = modeEditorElements.token;
  select.replaceChildren();
  for (const entry of TOKEN_PATHS.filter((candidate) => candidate.group === group)) {
    const option = el("option", undefined, entry.path);
    option.value = entry.path;
    select.appendChild(option);
  }
  select.value = modeEditor.path.startsWith(`${group}.`) ? modeEditor.path : select.options[0]!.value;
  modeEditor.path = select.value;
}

function buildModeEditor(): HTMLElement {
  const container = el("div", "stack");

  const modeSelect = el("select");
  modeSelect.dataset["testid"] = "mode-editor-mode";
  modeSelect.setAttribute("aria-label", "Mode to override");
  for (const mode of ["ios", "md"] as const) {
    const option = el("option", undefined, mode);
    option.value = mode;
    modeSelect.appendChild(option);
  }

  const groupSelect = el("select");
  groupSelect.dataset["testid"] = "mode-editor-group";
  groupSelect.setAttribute("aria-label", "Token group");
  for (const group of MODE_GROUPS) {
    const option = el("option", undefined, group);
    option.value = group;
    groupSelect.appendChild(option);
  }

  const tokenSelect = el("select");
  tokenSelect.dataset["testid"] = "mode-editor-token";
  tokenSelect.setAttribute("aria-label", "Token");

  const selectors = el("div", "row");
  selectors.append(modeSelect, groupSelect, tokenSelect);
  container.appendChild(selectors);

  const valueSlot = el("div");
  container.appendChild(valueSlot);

  const list = el("ul", "override-list");
  list.dataset["testid"] = "mode-editor-list";
  list.setAttribute("aria-label", "Overrides for the selected mode");

  modeEditorElements = { token: tokenSelect, valueSlot, valueWrapper: valueSlot, list };

  modeSelect.addEventListener("change", () => {
    modeEditor.mode = modeSelect.value as ModeName;
    renderModeValueControl();
  });
  groupSelect.addEventListener("change", () => {
    fillTokenOptions(groupSelect.value as ModeGroup);
    renderModeValueControl();
  });
  tokenSelect.addEventListener("change", () => {
    modeEditor.path = tokenSelect.value;
    renderModeValueControl();
  });

  const actions = el("div", "row");
  actions.append(
    button(
      "Set override",
      () => {
        const input = modeEditorInput();
        const entry = findTokenPath(modeEditor.path)!;
        if (input && input.value.trim() !== "") {
          updateModeOverride(modeEditor.mode, entry.path, parseTokenInput(entry.kind, input.value));
        }
      },
      { testId: "mode-editor-set" },
    ),
    button("Clear override", () => updateModeOverride(modeEditor.mode, modeEditor.path, null), {
      testId: "mode-editor-clear",
    }),
  );
  container.appendChild(actions);
  container.appendChild(list);

  groupSelect.value = findTokenPath(modeEditor.path)!.group;
  fillTokenOptions(groupSelect.value as ModeGroup);
  renderModeValueControl();
  return section("Mode overrides", [container], "mode-editor");
}

/** Keeps the mode editor's error and override list in step with the document. */
function refreshModeEditor(state: StoreState): void {
  if (!modeEditorElements) {
    return;
  }
  const { list, valueWrapper } = modeEditorElements;
  applyFieldError(valueWrapper, displayError(state.errors, `modes.${modeEditor.mode}.${modeEditor.path}`));

  list.replaceChildren();
  const overrides = listModeOverrides(state.document, modeEditor.mode);
  if (overrides.length === 0) {
    list.appendChild(el("li", "help", `No ${modeEditor.mode} overrides yet.`));
    return;
  }
  for (const { path, value } of overrides) {
    const item = el("li", "component-item marked");
    item.dataset["testid"] = "mode-override-item";
    item.dataset["path"] = path;
    item.appendChild(el("span", undefined, `${path}: ${value}`));
    const clear = button("Clear", () => updateModeOverride(modeEditor.mode, path, null), {
      testId: `mode-override-clear-${path}`,
    });
    clear.setAttribute("aria-label", `Clear the ${modeEditor.mode} override for ${path}`);
    item.appendChild(clear);
    list.appendChild(item);
  }
}

const COMPONENT_OPTIONS = [
  "button",
  "card",
  "item",
  "input",
  "textarea",
  "select",
  "searchbar",
  "segment-button",
  "toggle",
  "checkbox",
  "radio",
  "chip",
  "toolbar",
  "avatar",
  "modal",
  "popover",
] as const;

function buildComponentEditor(): HTMLElement {
  const state = store.getState();
  const container = el("div", "stack");

  const list = el("ul", "component-list");
  list.dataset["testid"] = "component-list";
  for (const component of COMPONENT_OPTIONS) {
    const item = el("li", "component-item");
    const overridden = Boolean(state.document.components[component]);
    item.dataset["component"] = component;
    if (overridden) {
      item.classList.add("marked");
    }
    const label = el("span", undefined, component);
    item.appendChild(label);
    if (overridden) {
      const mark = el("span", "marker", "overridden");
      mark.dataset["testid"] = `marked-${component}`;
      item.appendChild(mark);
    }
    list.appendChild(item);
  }
  container.appendChild(list);

  const componentSelect = el("select");
  componentSelect.dataset["testid"] = "override-component";
  componentSelect.setAttribute("aria-label", "Component");
  for (const component of COMPONENT_OPTIONS) {
    const option = el("option", undefined, component);
    option.value = component;
    componentSelect.appendChild(option);
  }
  container.appendChild(componentSelect);

  const propertySelect = el("select");
  propertySelect.dataset["testid"] = "override-property";
  propertySelect.setAttribute("aria-label", "Property");
  for (const property of ["radius", "padding", "minHeight", "elevation"]) {
    const option = el("option", undefined, property);
    option.value = property;
    propertySelect.appendChild(option);
  }
  container.appendChild(propertySelect);

  const valueWrapper = field({
    label: "Override value",
    value: "",
    testId: "override-value",
    description: "A length, or ref:radius.md / ref:space.lg / ref:size.button / ref:elevation.1",
  });
  container.appendChild(valueWrapper);
  const valueInput = valueWrapper.querySelector<HTMLInputElement>("[data-role='value']")!;

  const actions = el("div", "row");
  actions.appendChild(
    button(
      "Set override",
      () => {
        updateComponentOverride(componentSelect.value, propertySelect.value, valueInput.value);
      },
      { testId: "set-override" },
    ),
  );
  actions.appendChild(
    button(
      "Clear override",
      () => {
        updateComponentOverride(componentSelect.value, propertySelect.value, null);
      },
      { testId: "clear-override" },
    ),
  );
  container.appendChild(actions);

  return section("Component overrides", [container], "component-editor");
}

function buildCssPane(): HTMLElement {
  const wrapper = el("div", "css-pane");
  const header = el("div", "css-header");
  header.appendChild(el("h2", undefined, "Generated CSS"));
  const actions = el("div", "row");
  elements.copyButton = button("Copy", () => void copyCss(), { testId: "copy-css" });
  elements.downloadButton = button("Download theme.css", downloadCss, {
    testId: "download-css",
    variant: "primary",
  });
  actions.append(elements.copyButton, elements.downloadButton);
  header.appendChild(actions);
  wrapper.appendChild(header);

  elements.invalidBanner = el("div", "invalid-banner");
  elements.invalidBanner.dataset["testid"] = "invalid-banner";
  elements.invalidBanner.hidden = true;
  wrapper.appendChild(elements.invalidBanner);

  elements.cssErrors = el("div", "css-errors");
  elements.cssErrors.dataset["testid"] = "css-errors";
  wrapper.appendChild(elements.cssErrors);

  elements.cssView = document.createElement("textarea");
  elements.cssView.className = "css-view";
  elements.cssView.readOnly = true;
  elements.cssView.spellcheck = false;
  elements.cssView.dataset["testid"] = "css-view";
  elements.cssView.setAttribute("aria-label", "Generated CSS");
  wrapper.appendChild(elements.cssView);

  const exportSection = el("div", "export-options");
  exportSection.appendChild(el("h3", undefined, "Export options"));

  exportSection.appendChild(
    selectField(
      "Dark strategy",
      [
        { value: "none", label: "none" },
        { value: "system", label: "system" },
        { value: "class", label: "class" },
        { value: "always", label: "always" },
      ],
      store.getState().options.darkMode,
      (value) => store.setOptions({ darkMode: value as never }),
    ),
  );

  const darkClassWrapper = field({
    label: "Dark class",
    value: store.getState().options.darkClass,
    testId: "dark-class",
  });
  const darkClassInput = darkClassWrapper.querySelector<HTMLInputElement>("[data-role='value']")!;
  darkClassInput.addEventListener("input", () => store.setOptions({ darkClass: darkClassInput.value }));
  exportSection.appendChild(darkClassWrapper);

  const aliasWrapper = el("label", "checkbox-row");
  const aliasInput = document.createElement("input");
  aliasInput.type = "checkbox";
  aliasInput.checked = store.getState().options.legacyStepAliases;
  aliasInput.dataset["testid"] = "legacy-aliases";
  aliasInput.setAttribute("aria-label", "Emit legacy --ion-color-step-* aliases");
  aliasInput.addEventListener("change", () =>
    store.setOptions({ legacyStepAliases: aliasInput.checked }),
  );
  aliasWrapper.append(aliasInput, el("span", undefined, "Legacy --ion-color-step-* aliases"));
  exportSection.appendChild(aliasWrapper);

  wrapper.appendChild(exportSection);

  return wrapper;
}

function buildPresetPane(): HTMLElement {
  const container = el("div", "stack");
  const presetButtons = el("div", "row");
  for (const preset of BUILT_IN_PRESETS) {
    presetButtons.appendChild(
      button(
        preset.name,
        () => {
          store.applyPreset(preset.apply(), preset.name);
          notify(`Applied ${preset.name}.`);
        },
        { testId: `preset-${preset.id}` },
      ),
    );
  }
  container.appendChild(presetButtons);

  const nameWrapper = field({
    label: "Preset name",
    value: "My theme",
    testId: "preset-name",
  });
  container.appendChild(nameWrapper);
  const nameInput = nameWrapper.querySelector<HTMLInputElement>("[data-role='value']")!;
  nameInput.placeholder = "My theme";

  container.appendChild(
    button("Export presets JSON", downloadPreset, { testId: "download-preset" }),
  );

  const fileInput = document.createElement("input");
  fileInput.type = "file";
  fileInput.accept = "application/json,.json";
  fileInput.dataset["testid"] = "import-file";
  fileInput.setAttribute("aria-label", "Import a presets JSON file");
  fileInput.className = "visually-hidden";
  fileInput.addEventListener("change", () => {
    const file = fileInput.files?.[0];
    if (file) {
      void importFile(file);
    }
    fileInput.value = "";
  });
  container.appendChild(
    button("Import preset", () => fileInput.click(), { testId: "import-preset" }),
  );
  container.appendChild(fileInput);

  elements.dropZone = el("div", "drop-zone", "Drop a presets JSON file here");
  elements.dropZone.dataset["testid"] = "drop-zone";
  elements.dropZone.addEventListener("dragover", (event) => {
    event.preventDefault();
    elements.dropZone.classList.add("active");
  });
  elements.dropZone.addEventListener("dragleave", () => elements.dropZone.classList.remove("active"));
  elements.dropZone.addEventListener("drop", (event) => {
    event.preventDefault();
    elements.dropZone.classList.remove("active");
    const file = event.dataTransfer?.files?.[0];
    if (file) {
      void importFile(file);
    }
  });
  container.appendChild(elements.dropZone);

  elements.importErrors = el("div", "import-errors");
  elements.importErrors.dataset["testid"] = "import-errors";
  elements.importErrors.setAttribute("role", "alert");
  elements.importErrors.hidden = true;
  container.appendChild(elements.importErrors);

  const shareRow = el("div", "row");
  elements.shareButton = button("Copy share link", () => void copyShareLink(), {
    testId: "share-link",
  });
  shareRow.appendChild(elements.shareButton);
  container.appendChild(shareRow);

  elements.shareField = document.createElement("input");
  elements.shareField.type = "text";
  elements.shareField.readOnly = true;
  elements.shareField.className = "share-field";
  elements.shareField.placeholder = "The share link appears here.";
  elements.shareField.dataset["testid"] = "share-link-field";
  elements.shareField.setAttribute("aria-label", "Share link");
  container.appendChild(elements.shareField);

  elements.shareWarning = el(
    "p",
    "help share-warning",
    "This link is very long; some apps may truncate it. Exporting a preset file is more reliable for large themes.",
  );
  elements.shareWarning.dataset["testid"] = "share-link-warning";
  elements.shareWarning.hidden = true;
  container.appendChild(elements.shareWarning);

  return section("Presets", [container], "presets");
}

function buildEditors(): HTMLElement {
  const wrapper = el("div", "editors");
  wrapper.append(
    buildColorEditor(),
    buildRadiusEditor(),
    buildSpaceEditor(),
    buildSizeEditor(),
    buildTypographyEditor(),
    buildElevationEditor(),
    buildModeEditor(),
    buildComponentEditor(),
    buildPresetPane(),
  );
  return wrapper;
}

function buildContrastPanel(): HTMLElement {
  const wrapper = el("div", "contrast-panel");
  wrapper.dataset["testid"] = "contrast-panel";
  wrapper.setAttribute("role", "status");
  wrapper.setAttribute("aria-live", "polite");
  elements.contrast = wrapper;
  return wrapper;
}

function renderContrast(state: StoreState): void {
  // An invalid document can hold unparseable colors; keep the last valid report instead of
  // throwing, which would stop the rest of the update (preview, inline errors) from running.
  if (state.errors.length > 0) {
    return;
  }
  const rows: string[] = [];
  const appRatio = ratioFor(state);
  rows.push(`App text on background: ${appRatio.toFixed(2)}:1`);
  if (appRatio < 4.5) {
    rows.push("Warning: app text contrast is below 4.5:1.");
  }
  for (const role of ["primary", "secondary", "tertiary", "success", "warning", "danger"]) {
    const report = colorContrast(state.document, role);
    if (report.ratio < 4.5) {
      rows.push(`${role} contrast ${report.ratio.toFixed(2)}:1`);
    }
  }
  elements.contrast.replaceChildren();
  for (const row of rows) {
    elements.contrast.appendChild(el("p", undefined, row));
  }
}

function ratioFor(state: StoreState): number {
  return contrastRatio(
    hexToRgb(state.document.app.text),
    hexToRgb(state.document.app.background),
  );
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const normalized = hex.replace("#", "");
  return {
    r: parseInt(normalized.slice(0, 2), 16),
    g: parseInt(normalized.slice(2, 4), 16),
    b: parseInt(normalized.slice(4, 6), 16),
  };
}

function postToPreview(state: StoreState): void {
  const frame = elements.preview?.contentWindow;
  if (!frame) {
    return;
  }
  // The preview is same-origin; address it by its origin rather than "*".
  const origin = new URL(elements.preview.src, window.location.href).origin;
  frame.postMessage({ type: "theme", css: state.lastValidCss }, origin);
  frame.postMessage({ type: "mode", mode: state.ui.mode }, origin);
  frame.postMessage({ type: "scheme", scheme: state.ui.scheme }, origin);
}

function applyUi(state: StoreState): void {
  const { ui } = state;
  for (const mode of ["ios", "md"] as const) {
    const control = elements.root.querySelector<HTMLButtonElement>(`[data-testid='mode-${mode}']`);
    control?.setAttribute("aria-pressed", String(ui.mode === mode));
    control?.classList.toggle("active", ui.mode === mode);
  }
  for (const scheme of ["light", "dark"] as const) {
    const control = elements.root.querySelector<HTMLButtonElement>(`[data-testid='scheme-${scheme}']`);
    control?.setAttribute("aria-pressed", String(ui.scheme === scheme));
    control?.classList.toggle("active", ui.scheme === scheme);
  }
  for (const viewport of ["phone", "tablet", "desktop"] as const) {
    const control = elements.root.querySelector<HTMLButtonElement>(
      `[data-testid='viewport-${viewport}']`,
    );
    control?.setAttribute("aria-pressed", String(ui.viewport === viewport));
    control?.classList.toggle("active", ui.viewport === viewport);
  }
  elements.preview.style.width = `${VIEWPORTS[ui.viewport]}px`;
}

function applyCssView(state: StoreState): void {
  const invalid = state.errors.length > 0;
  elements.cssView.value = state.css;
  elements.invalidBanner.hidden = !invalid;
  elements.invalidBanner.textContent = invalid
    ? "The document is invalid, so the CSS below is the last valid output. Exporting is disabled."
    : "";
  elements.cssErrors.replaceChildren();
  if (invalid) {
    const list = el("ul");
    for (const error of state.errors) {
      const item = el("li", undefined, `${error.path}: ${error.message}`);
      item.dataset["testid"] = "css-error-item";
      list.appendChild(item);
    }
    elements.cssErrors.appendChild(list);
  }
  elements.downloadButton.disabled = invalid;
  elements.copyButton.disabled = invalid;
}

function applyHeader(state: StoreState): void {
  elements.undoButton.disabled = !state.canUndo;
  elements.redoButton.disabled = !state.canRedo;
}

function buildLayout(): void {
  const app = document.getElementById("app");
  if (!app) {
    return;
  }
  app.innerHTML = "";
  elements = {} as Elements;
  errorTargets = [];
  seedElements = null;
  shareSource = null;
  elements.root = app;

  app.appendChild(buildHeader());

  const main = el("main", "layout");
  const editorColumn = el("div", "editor-column");
  editorColumn.appendChild(buildEditors());

  const previewColumn = el("div", "preview-column");
  previewColumn.appendChild(buildPreview());
  previewColumn.appendChild(buildContrastPanel());
  previewColumn.appendChild(buildCssPane());

  main.append(editorColumn, previewColumn);
  app.appendChild(main);

  elements.toast = el("div", "toast");
  elements.toast.dataset["testid"] = "toast";
  elements.toast.setAttribute("role", "status");
  app.appendChild(elements.toast);
}

let ready = false;

function sameDocument(left: TokenDocument, right: TokenDocument): boolean {
  return JSON.stringify(minimalDocument(left)) === JSON.stringify(minimalDocument(right));
}

/** Removes the #theme= fragment while keeping the path and query string. */
function clearShareFragment(): void {
  const url = new URL(window.location.href);
  url.hash = "";
  history.replaceState(history.state, "", url.href);
}

/**
 * Loads a `#theme=` fragment at start-up, as one undo step. Asks before replacing local work
 * that differs from both the defaults and the shared theme. Always clears the fragment.
 */
async function loadSharedTheme(): Promise<void> {
  const fragment = themeFragmentFrom(window.location);
  if (fragment === null) {
    return;
  }
  const decoded = await decodeShareFragment(fragment);
  if (!decoded.ok) {
    clearShareFragment();
    showShareError(decoded.error, decoded.errors);
    notify("The share link could not be opened.");
    return;
  }

  const local = store.getState().document;
  const hasLocalWork = !sameDocument(local, DEFAULT_DOCUMENT);
  const differsFromShared = !sameDocument(local, decoded.document);
  if (hasLocalWork && differsFromShared) {
    const replace = window.confirm(
      "Opening this share link will replace your current theme. Continue?",
    );
    if (!replace) {
      clearShareFragment();
      return;
    }
  }

  store.importShared(decoded.document, decoded.options);
  clearShareFragment();
  notify("Opened the shared theme.");
}

function boot(): void {
  buildLayout();
  elements.preview.addEventListener("load", () => {
    ready = true;
    postToPreview(store.getState());
  });

  store.subscribe((state) => {
    applyHeader(state);
    applyUi(state);
    applyCssView(state);
    renderContrast(state);
    if (ready) {
      postToPreview(state);
    }
    refreshComponentList(state);
    refreshModeEditor(state);
    refreshFieldErrors(state);
    syncEditorValues(state);
    refreshSeedNote(state);
    refreshShareField(state);
    if (elements.shareButton) {
      elements.shareButton.disabled = state.errors.length > 0;
    }
    if (state.storageNotice) {
      const notice = document.querySelector<HTMLElement>("[data-testid='storage-notice']");
      if (!notice) {
        const banner = el("p", "storage-notice", state.storageNotice);
        banner.dataset["testid"] = "storage-notice";
        elements.root.insertBefore(banner, elements.root.querySelector("main"));
      }
    }
  });

  window.addEventListener("keydown", (event) => {
    const mod = event.metaKey || event.ctrlKey;
    if (!mod) {
      return;
    }
    if (event.key.toLowerCase() === "z" && !event.shiftKey) {
      event.preventDefault();
      store.undo();
    } else if ((event.key.toLowerCase() === "z" && event.shiftKey) || event.key.toLowerCase() === "y") {
      event.preventDefault();
      store.redo();
    }
  });

  void loadSharedTheme();
}

function refreshComponentList(state: StoreState): void {
  const list = elements.root.querySelector<HTMLElement>("[data-testid='component-list']");
  if (!list) {
    return;
  }
  for (const component of COMPONENT_OPTIONS) {
    const item = list.querySelector<HTMLElement>(`[data-component='${component}']`);
    if (!item) {
      continue;
    }
    const overridden = Boolean(state.document.components[component]);
    item.classList.toggle("marked", overridden);
    const existing = item.querySelector<HTMLElement>("[data-testid^='marked-']");
    if (overridden && !existing) {
      const mark = document.createElement("span");
      mark.className = "marker";
      mark.dataset["testid"] = `marked-${component}`;
      mark.textContent = "overridden";
      item.appendChild(mark);
    } else if (!overridden && existing) {
      existing.remove();
    }
  }
}

/** Shows a document color in a hex input and its picker, unless the user is typing in it. */
function syncColorControl(testId: string, hex: string): void {
  const input = elements.root.querySelector<HTMLInputElement>(`[data-testid='${testId}']`);
  if (input && input.value !== hex && document.activeElement !== input) {
    input.value = hex;
  }
  const picker = elements.root.querySelector<HTMLInputElement>(`[data-testid='${testId}-picker']`);
  if (picker && /^#[0-9a-f]{6}$/.test(hex) && picker.value !== hex) {
    picker.value = hex;
  }
}

function syncEditorValues(state: StoreState): void {
  for (const role of COLOR_ROLES) {
    syncColorControl(`color-${role}`, state.document.colors[role]);
  }
  for (const key of ["background", "text"] as const) {
    syncColorControl(`app-${key}`, state.document.app[key]);
    syncColorControl(`dark-${key}`, state.document.dark.app?.[key] ?? "");
  }
  for (const step of RADIUS_STEPS) {
    const input = elements.root.querySelector<HTMLInputElement>(`[data-testid='radius-${step}']`);
    if (input && input.value !== state.document.radius[step] && document.activeElement !== input) {
      input.value = state.document.radius[step];
    }
  }
  syncOptionControls(state);
}

/** Reflects export options (e.g. loaded from a share link) in their controls. */
function syncOptionControls(state: StoreState): void {
  const { options } = state;
  const strategy = elements.root.querySelector<HTMLSelectElement>(".export-options select");
  if (strategy && strategy.value !== options.darkMode) {
    strategy.value = options.darkMode;
  }
  const darkClass = elements.root.querySelector<HTMLInputElement>("[data-testid='dark-class']");
  if (darkClass && darkClass.value !== options.darkClass && document.activeElement !== darkClass) {
    darkClass.value = options.darkClass;
  }
  const aliases = elements.root.querySelector<HTMLInputElement>("[data-testid='legacy-aliases']");
  if (aliases && aliases.checked !== options.legacyStepAliases) {
    aliases.checked = options.legacyStepAliases;
  }
}

boot();
