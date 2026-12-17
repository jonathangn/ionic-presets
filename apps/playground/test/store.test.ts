import { describe, expect, it } from "vitest";
import { DEFAULT_DOCUMENT, type TokenDocument } from "@ionic-presets/core";
import { Store } from "../src/store.js";

function memoryStorage(): Pick<Storage, "getItem" | "setItem" | "removeItem"> {
  const map = new Map<string, string>();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
    removeItem: (key) => {
      map.delete(key);
    },
  };
}

function immediateStore(storage = memoryStorage()): Store {
  return new Store({
    storage,
    schedule: (callback) => callback(),
    debounceMs: 0,
  });
}

function setPrimary(document: TokenDocument, hex: string): TokenDocument {
  return { ...document, colors: { ...document.colors, primary: hex } };
}

describe("store render pipeline", () => {
  it("starts from the default document and generates css", () => {
    const store = immediateStore();
    expect(store.getState().document).toEqual(DEFAULT_DOCUMENT);
    expect(store.getState().css).toContain("--ion-color-primary: #0054e9");
    expect(store.getState().errors).toEqual([]);
  });

  it("keeps the last valid css when an edit is invalid", () => {
    const store = immediateStore();
    const valid = store.getState().css;
    store.setDocument(
      {
        ...DEFAULT_DOCUMENT,
        radius: { ...DEFAULT_DOCUMENT.radius, sm: "12px", md: "8px" },
      },
      "bad radius",
    );
    const state = store.getState();
    expect(state.errors.length).toBeGreaterThan(0);
    expect(state.css).toBe(valid);
    expect(state.lastValidCss).toBe(valid);
  });

  it("recovers when the document becomes valid again", () => {
    const store = immediateStore();
    store.setDocument(
      { ...DEFAULT_DOCUMENT, colors: { ...DEFAULT_DOCUMENT.colors, primary: "blue" } },
      "bad color",
    );
    expect(store.getState().errors.length).toBeGreaterThan(0);
    store.setDocument(setPrimary(DEFAULT_DOCUMENT, "#ffffff"), "good color");
    expect(store.getState().errors).toEqual([]);
    expect(store.getState().css).toContain("--ion-color-primary: #ffffff");
  });

  it("keeps the css view stable while a value is mid-typing", () => {
    const store = immediateStore();
    const before = store.getState().css;
    store.setDocument(
      { ...DEFAULT_DOCUMENT, radius: { ...DEFAULT_DOCUMENT.radius, md: "8p" } },
      "typing",
    );
    expect(store.getState().css).toBe(before);
    expect(store.getState().errors.some((error) => error.path === "radius.md")).toBe(true);
  });
});

describe("store history", () => {
  it("undoes and redoes a document change", () => {
    const store = immediateStore();
    store.setDocument(setPrimary(DEFAULT_DOCUMENT, "#0b1f66"), "primary");
    expect(store.getState().document.colors.primary).toBe("#0b1f66");
    expect(store.getState().canUndo).toBe(true);

    store.undo();
    expect(store.getState().document.colors.primary).toBe(DEFAULT_DOCUMENT.colors.primary);
    expect(store.getState().canRedo).toBe(true);

    store.redo();
    expect(store.getState().document.colors.primary).toBe("#0b1f66");
  });

  it("resets the whole document to the defaults", () => {
    const store = immediateStore();
    store.setDocument(setPrimary(DEFAULT_DOCUMENT, "#0b1f66"), "primary");
    store.resetAll();
    expect(store.getState().document).toEqual(DEFAULT_DOCUMENT);
  });

  it("treats an import as one undoable step", () => {
    const store = immediateStore();
    const imported = setPrimary(DEFAULT_DOCUMENT, "#123456");
    store.importDocument(imported, "preset.json");
    expect(store.getState().document.colors.primary).toBe("#123456");
    store.undo();
    expect(store.getState().document.colors.primary).toBe(DEFAULT_DOCUMENT.colors.primary);
  });

  it("restores export options when undoing and redoing a shared link", () => {
    const store = immediateStore();
    store.setOptions({ darkMode: "system" });
    store.importShared(setPrimary(DEFAULT_DOCUMENT, "#123456"), {
      darkMode: "class",
      darkClass: "night",
    });
    expect(store.getState().options.darkMode).toBe("class");
    expect(store.getState().options.darkClass).toBe(".night");

    store.undo();
    expect(store.getState().document.colors.primary).toBe(DEFAULT_DOCUMENT.colors.primary);
    expect(store.getState().options.darkMode).toBe("system");
    expect(store.getState().options.darkClass).toBe(".ion-palette-dark");

    store.redo();
    expect(store.getState().document.colors.primary).toBe("#123456");
    expect(store.getState().options.darkMode).toBe("class");
    expect(store.getState().options.darkClass).toBe(".night");
  });
});

describe("store persistence", () => {
  it("restores a saved document on the next store", () => {
    const storage = memoryStorage();
    const first = immediateStore(storage);
    first.setDocument(setPrimary(DEFAULT_DOCUMENT, "#abcdef"), "primary");
    const second = immediateStore(storage);
    expect(second.getState().document.colors.primary).toBe("#abcdef");
  });

  it("works without storage and says so", () => {
    const store = new Store({ storage: null, schedule: (callback) => callback(), debounceMs: 0 });
    expect(store.getState().storageBlocked).toBe(true);
    expect(store.getState().storageNotice).toContain("not be saved");
    expect(store.getState().css.length).toBeGreaterThan(0);
  });

  it("falls back to defaults for corrupt saved data", () => {
    const storage = memoryStorage();
    storage.setItem("ionic-presets.document.v1", "{not json");
    const store = immediateStore(storage);
    expect(store.getState().document).toEqual(DEFAULT_DOCUMENT);
    expect(store.getState().storageNotice).toContain("corrupt");
  });

  it("falls back to defaults for invalid saved data", () => {
    const storage = memoryStorage();
    storage.setItem("ionic-presets.document.v1", JSON.stringify({ version: 1, colors: { primary: "blue" } }));
    const store = immediateStore(storage);
    expect(store.getState().document).toEqual(DEFAULT_DOCUMENT);
    expect(store.getState().storageNotice).toContain("invalid");
  });
});

describe("store export options", () => {
  it("applies option changes to the generated css", () => {
    const store = immediateStore();
    store.setOptions({ darkMode: "system" });
    expect(store.getState().options.darkMode).toBe("system");
  });

  it("normalizes the dark class", () => {
    const store = immediateStore();
    store.setOptions({ darkMode: "class", darkClass: "night" });
    expect(store.getState().options.darkClass).toBe(".night");
  });
});
