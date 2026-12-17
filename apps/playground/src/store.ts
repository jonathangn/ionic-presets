import {
  DEFAULT_DOCUMENT,
  generateCss,
  parseDocument,
  type ExportOptions,
  type ResolvedOptions,
  type TokenDocument,
  type ValidationError,
  resolveOptions,
} from "@ionic-presets/core";

export interface HistoryEntry {
  document: TokenDocument;
  label: string;
  options?: ResolvedOptions;
}

export interface UiState {
  mode: "ios" | "md";
  scheme: "light" | "dark";
  viewport: "phone" | "tablet" | "desktop";
  panel: "tokens" | "css";
}

export interface StoreState {
  document: TokenDocument;
  options: ResolvedOptions;
  ui: UiState;
  errors: ValidationError[];
  css: string;
  lastValidCss: string;
  canUndo: boolean;
  canRedo: boolean;
  storageBlocked: boolean;
  storageNotice: string | null;
}

type Listener = (state: StoreState) => void;

const HISTORY_LIMIT = 100;
const STORAGE_KEY = "ionic-presets.document.v1";
const STORAGE_OPTIONS_KEY = "ionic-presets.options.v1";

export interface StoreDeps {
  storage?: Pick<Storage, "getItem" | "setItem" | "removeItem"> | null;
  schedule?: (callback: () => void) => void;
  debounceMs?: number;
}

function defaultSchedule(callback: () => void): void {
  if (typeof requestAnimationFrame === "function") {
    requestAnimationFrame(callback);
    return;
  }
  setTimeout(callback, 0);
}

export class Store {
  private state: StoreState;
  private listeners = new Set<Listener>();
  private past: HistoryEntry[] = [];
  private future: HistoryEntry[] = [];
  private storage: Pick<Storage, "getItem" | "setItem" | "removeItem"> | null;
  private schedule: (callback: () => void) => void;
  private debounceMs: number;
  private frameScheduled = false;
  private timer: number | null = null;
  private lastHistoryAt = 0;

  constructor(deps: StoreDeps = {}) {
    this.storage = deps.storage === undefined ? detectStorage() : deps.storage;
    this.schedule = deps.schedule ?? defaultSchedule;
    this.debounceMs = deps.debounceMs ?? 100;
    const restored = this.restore();
    this.state = {
      document: restored.document,
      options: resolveOptions(restored.options),
      ui: { mode: "ios", scheme: "light", viewport: "phone", panel: "tokens" },
      errors: [],
      css: "",
      lastValidCss: "",
      canUndo: false,
      canRedo: false,
      storageBlocked: restored.blocked,
      storageNotice: restored.notice,
    };
    this.recompute();
  }

  getState(): StoreState {
    return this.state;
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener(this.state);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(): void {
    for (const listener of this.listeners) {
      listener(this.state);
    }
  }

  private recompute(): void {
    const { document, options } = this.state;
    const result = generateCss(document, options);
    if (result.ok) {
      this.state = {
        ...this.state,
        errors: [],
        css: result.css,
        lastValidCss: result.css,
      };
      if (!this.state.storageBlocked) {
        this.persist(document, options);
      }
    } else {
      this.state = {
        ...this.state,
        errors: result.errors,
        css: this.state.lastValidCss,
      };
    }
    this.state.canUndo = this.past.length > 0;
    this.state.canRedo = this.future.length > 0;
  }

  private requestRender(): void {
    if (this.debounceMs <= 0) {
      this.recompute();
      this.emit();
      return;
    }
    if (this.frameScheduled) {
      return;
    }
    this.frameScheduled = true;
    this.schedule(() => {
      this.frameScheduled = false;
      if (this.timer !== null) {
        clearTimeout(this.timer);
      }
      this.timer = setTimeout(() => {
        this.timer = null;
        this.recompute();
        this.emit();
      }, this.debounceMs) as unknown as number;
    });
  }

  flush(): void {
    if (this.timer !== null) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    this.frameScheduled = false;
    this.recompute();
    this.emit();
  }

  setDocument(document: TokenDocument, label: string, options: { recordHistory?: boolean } = {}): void {
    if (options.recordHistory !== false) {
      this.past.push({ document: this.state.document, label });
      if (this.past.length > HISTORY_LIMIT) {
        this.past.shift();
      }
      this.future = [];
      this.lastHistoryAt = Date.now();
    }
    this.state = { ...this.state, document };
    this.requestRender();
  }

  updateDocument(mutator: (draft: TokenDocument) => TokenDocument, label: string): void {
    this.setDocument(mutator(structuredClone(this.state.document)), label);
  }

  setOptions(options: ExportOptions): void {
    this.state = {
      ...this.state,
      options: resolveOptions({ ...this.state.options, ...options }),
    };
    this.requestRender();
  }

  setUi(patch: Partial<UiState>): void {
    this.state = { ...this.state, ui: { ...this.state.ui, ...patch } };
    this.emit();
  }

  undo(): void {
    const previous = this.past.pop();
    if (!previous) {
      return;
    }
    this.future.push({
      document: this.state.document,
      label: "redo",
      ...(previous.options ? { options: this.state.options } : {}),
    });
    this.state = {
      ...this.state,
      document: previous.document,
      ...(previous.options ? { options: previous.options } : {}),
    };
    this.recompute();
    this.emit();
  }

  redo(): void {
    const next = this.future.pop();
    if (!next) {
      return;
    }
    this.past.push({
      document: this.state.document,
      label: "undo",
      ...(next.options ? { options: this.state.options } : {}),
    });
    this.state = {
      ...this.state,
      document: next.document,
      ...(next.options ? { options: next.options } : {}),
    };
    this.recompute();
    this.emit();
  }

  resetAll(): void {
    this.setDocument(structuredClone(DEFAULT_DOCUMENT), "reset all");
  }

  applyPreset(document: TokenDocument, name: string): void {
    this.setDocument(document, `apply preset ${name}`);
  }

  importDocument(document: TokenDocument, name: string): void {
    this.setDocument(document, `import ${name}`);
  }

  /** Replaces the document and export options together as one undoable step. */
  importShared(document: TokenDocument, options: ExportOptions): void {
    this.past.push({
      document: this.state.document,
      label: "open share link",
      options: this.state.options,
    });
    if (this.past.length > HISTORY_LIMIT) {
      this.past.shift();
    }
    this.future = [];
    this.lastHistoryAt = Date.now();
    this.state = {
      ...this.state,
      document,
      options: resolveOptions(options),
    };
    this.requestRender();
  }

  historyDepth(): number {
    return this.past.length;
  }

  private detectStorageNotice(): string | null {
    if (this.state.storageBlocked) {
      return "Changes will not be saved: local storage is unavailable.";
    }
    return this.state.storageNotice;
  }

  storageMessage(): string | null {
    return this.detectStorageNotice();
  }

  private restore(): {
    document: TokenDocument;
    options: ExportOptions;
    blocked: boolean;
    notice: string | null;
  } {
    if (!this.storage) {
      return {
        document: structuredClone(DEFAULT_DOCUMENT),
        options: {},
        blocked: true,
        notice: "Local storage is unavailable, so this session will not be saved.",
      };
    }
    let raw: string | null = null;
    try {
      raw = this.storage.getItem(STORAGE_KEY);
    } catch {
      return {
        document: structuredClone(DEFAULT_DOCUMENT),
        options: {},
        blocked: true,
        notice: "Local storage is blocked, so this session will not be saved.",
      };
    }
    if (!raw) {
      return { document: structuredClone(DEFAULT_DOCUMENT), options: {}, blocked: false, notice: null };
    }
    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(raw);
    } catch {
      return {
        document: structuredClone(DEFAULT_DOCUMENT),
        options: {},
        blocked: false,
        notice: "Saved theme was corrupt and has been reset to the defaults.",
      };
    }
    const parsed = parseDocument(parsedJson);
    if (!parsed.ok) {
      return {
        document: structuredClone(DEFAULT_DOCUMENT),
        options: {},
        blocked: false,
        notice: "Saved theme was invalid and has been reset to the defaults.",
      };
    }
    let options: ExportOptions = {};
    try {
      const rawOptions = this.storage.getItem(STORAGE_OPTIONS_KEY);
      if (rawOptions) {
        options = JSON.parse(rawOptions) as ExportOptions;
      }
    } catch {
      options = {};
    }
    return {
      document: parsed.document,
      options,
      blocked: false,
      notice: parsed.migrated ? "Saved theme was migrated to the current schema version." : null,
    };
  }

  private persist(document: TokenDocument, options: ResolvedOptions): void {
    if (!this.storage) {
      return;
    }
    try {
      this.storage.setItem(STORAGE_KEY, JSON.stringify(document));
      this.storage.setItem(STORAGE_OPTIONS_KEY, JSON.stringify(options));
    } catch {
      this.state = {
        ...this.state,
        storageBlocked: true,
        storageNotice: "Changes will not be saved: local storage is unavailable.",
      };
    }
  }

  lastEditAt(): number {
    return this.lastHistoryAt;
  }
}

function detectStorage(): Pick<Storage, "getItem" | "setItem" | "removeItem"> | null {
  try {
    if (typeof localStorage === "undefined") {
      return null;
    }
    const probe = "__ionic_presets_probe__";
    localStorage.setItem(probe, "1");
    localStorage.removeItem(probe);
    return localStorage;
  } catch {
    return null;
  }
}
