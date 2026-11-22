import "@ionic/core/css/core.css";
import "@ionic/core/css/structure.css";
import "@ionic/core/css/typography.css";

import { defineCustomElements } from "@ionic/core/loader/index.js";
import {
  actionSheetController,
  alertController,
  modalController,
  popoverController,
} from "@ionic/core/components";

const requestedMode = new URLSearchParams(window.location.search).get("mode");
const initialMode = requestedMode === "md" ? "md" : "ios";
document.documentElement.classList.remove("ios", "md");
document.documentElement.classList.add(initialMode);

const componentsReady = defineCustomElements();

export const COLOR_ROLES = [
  "primary",
  "secondary",
  "tertiary",
  "success",
  "warning",
  "danger",
  "light",
  "medium",
  "dark",
] as const;

export function showcaseMarkup(): string {
  const colorButtons = COLOR_ROLES.map(
    (role) => `<ion-button color="${role}" size="small">${role}</ion-button>`,
  ).join("");
  return `
  <section class="row" data-testid="overlays">
    <ion-button data-testid="open-modal" size="small" fill="outline">Modal</ion-button>
    <ion-button data-testid="open-popover" size="small" fill="outline">Popover</ion-button>
    <ion-button data-testid="open-alert" size="small" fill="outline">Alert</ion-button>
    <ion-button data-testid="open-action-sheet" size="small" fill="outline">Action sheet</ion-button>
  </section>

  <section data-testid="colors" class="stack">
    <div class="row">${colorButtons}</div>
    <div class="row">
      <ion-button data-testid="fill-solid">Solid</ion-button>
      <ion-button data-testid="fill-outline" fill="outline">Outline</ion-button>
      <ion-button data-testid="fill-clear" fill="clear">Clear</ion-button>
      <ion-button data-testid="fill-default">Default</ion-button>
    </div>
  </section>

  <section class="stack">
    <ion-card data-testid="card">
      <ion-card-header>
        <ion-card-subtitle data-testid="card-subtitle">Card subtitle</ion-card-subtitle>
        <ion-card-title data-testid="card-title">Card title</ion-card-title>
      </ion-card-header>
      <ion-card-content>
        <p>Cards use the medium radius and the first elevation level.</p>
      </ion-card-content>
    </ion-card>
  </section>

  <section class="stack">
    <ion-list data-testid="list">
      <ion-item data-testid="item">
        <ion-label>List item</ion-label>
      </ion-item>
      <ion-item>
        <ion-label>Second item</ion-label>
      </ion-item>
    </ion-list>
  </section>

  <section class="stack">
    <ion-input data-testid="input-default" label="Default input" value="Value"></ion-input>
    <ion-input data-testid="input-outline" label="Outline input" fill="outline" placeholder="Placeholder"></ion-input>
    <ion-input data-testid="input-solid" label="Solid input" fill="solid" value="Solid"></ion-input>
    <ion-textarea data-testid="textarea" label="Textarea" placeholder="Write something"></ion-textarea>
    <ion-select data-testid="select" label="Select" value="one">
      <ion-select-option value="one">One</ion-select-option>
      <ion-select-option value="two">Two</ion-select-option>
    </ion-select>
    <ion-searchbar data-testid="searchbar"></ion-searchbar>
  </section>

  <section class="stack">
    <ion-segment data-testid="segment" value="one">
      <ion-segment-button value="one"><ion-label>One</ion-label></ion-segment-button>
      <ion-segment-button value="two"><ion-label>Two</ion-label></ion-segment-button>
    </ion-segment>
    <div class="row">
      <ion-toggle data-testid="toggle" checked>Toggle</ion-toggle>
      <ion-checkbox data-testid="checkbox" checked>Checkbox</ion-checkbox>
    </div>
    <ion-radio-group value="a">
      <ion-item>
        <ion-radio data-testid="radio" value="a">Radio</ion-radio>
      </ion-item>
    </ion-radio-group>
    <div class="row">
      <ion-chip data-testid="chip"><ion-label>Chip</ion-label></ion-chip>
      <ion-avatar data-testid="avatar">
        <img alt="Avatar" src="data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0MCIgaGVpZ2h0PSI0MCI+PHJlY3Qgd2lkdGg9IjQwIiBoZWlnaHQ9IjQwIiBmaWxsPSIjMzg4MGZmIi8+PC9zdmc+" />
      </ion-avatar>
    </div>
  </section>

  <section class="stack">
    <ion-toolbar data-testid="toolbar">
      <ion-title data-testid="title">Toolbar title</ion-title>
    </ion-toolbar>
    <ion-tab-bar data-testid="tab-bar">
      <ion-tab-button tab="one">
        <ion-label>Tab</ion-label>
      </ion-tab-button>
      <ion-tab-button tab="two">
        <ion-label>Other</ion-label>
      </ion-tab-button>
    </ion-tab-bar>
  </section>

`;
}

function setTheme(css: string): void {
  const element = document.getElementById("theme");
  if (element) {
    element.textContent = css;
  }
}

function setMode(mode: string): void {
  document.documentElement.classList.remove("ios", "md");
  document.documentElement.classList.add(mode === "md" ? "md" : "ios");
}

function setScheme(scheme: string): void {
  document.documentElement.classList.toggle("ion-palette-dark", scheme === "dark");
}

async function openModal(): Promise<void> {
  const element = await modalController.create({
    component: (() => {
      const wrapper = document.createElement("div");
      wrapper.className = "ion-padding";
      wrapper.dataset["testid"] = "modal-content";
      wrapper.textContent = "Themed modal";
      return wrapper;
    })(),
    cssClass: "themed-modal",
  });
  await element.present();
}

async function openPopover(event: Event): Promise<void> {
  const element = await popoverController.create({
    component: (() => {
      const wrapper = document.createElement("div");
      wrapper.className = "ion-padding";
      wrapper.dataset["testid"] = "popover-content";
      wrapper.textContent = "Themed popover";
      return wrapper;
    })(),
    event,
  });
  await element.present();
}

async function openAlert(): Promise<void> {
  const element = await alertController.create({
    header: "Themed alert",
    message: "This alert uses the current theme.",
    buttons: ["OK"],
  });
  await element.present();
}

async function openActionSheet(): Promise<void> {
  const element = await actionSheetController.create({
    header: "Themed action sheet",
    buttons: [{ text: "One" }, { text: "Cancel", role: "cancel" }],
  });
  await element.present();
}

function wireOverlays(root: HTMLElement): void {
  root.querySelector("#open-modal, [data-testid='open-modal']")?.addEventListener("click", () => {
    void openModal();
  });
  root.querySelector("#open-popover, [data-testid='open-popover']")?.addEventListener("click", (event) => {
    void openPopover(event);
  });
  root.querySelector("#open-alert, [data-testid='open-alert']")?.addEventListener("click", () => {
    void openAlert();
  });
  root.querySelector("#open-action-sheet, [data-testid='open-action-sheet']")?.addEventListener("click", () => {
    void openActionSheet();
  });
}

async function boot(): Promise<void> {
  await componentsReady;
  await customElements.whenDefined("ion-button");
  const root = document.getElementById("root");
  if (root) {
    root.innerHTML = showcaseMarkup();
    wireOverlays(root);
  }
  window.addEventListener("message", (event: MessageEvent) => {
    // Only the playground window that embeds the preview may change it.
    if (event.source !== window.parent || window.parent === window) {
      return;
    }
    const data = event.data as { type?: string; css?: string; mode?: string; scheme?: string } | null;
    if (!data || typeof data !== "object") {
      return;
    }
    switch (data.type) {
      case "theme":
        setTheme(data.css ?? "");
        break;
      case "mode":
        setMode(data.mode ?? "ios");
        break;
      case "scheme":
        setScheme(data.scheme ?? "light");
        break;
      default:
        break;
    }
  });
  window.parent.postMessage({ type: "preview-ready" }, window.location.origin);
}

void boot();

declare global {
  interface Window {
    __showcaseReady?: boolean;
  }
}

window.__showcaseReady = true;
