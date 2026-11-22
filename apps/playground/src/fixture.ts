const params = new URLSearchParams(window.location.search);
const version = params.get("version") === "8" ? "8" : "9";

async function boot(): Promise<void> {
  if (version === "8") {
    const { defineCustomElements } = await import("ionic8/loader/index.js");
    await defineCustomElements();
  } else {
    const { defineCustomElements } = await import("@ionic/core/loader/index.js");
    await defineCustomElements();
  }
  await customElements.whenDefined("ion-button");

  const root = document.getElementById("root");
  if (!root) {
    return;
  }
  document.body.style.setProperty("--ion-background-color", param("background", "#ffffff"));
  document.body.style.setProperty("--ion-text-color", param("text", "#000000"));
  root.innerHTML = `
    <ion-button id="solid" color="primary">Solid</ion-button>
    <ion-card id="card"><div>Card</div></ion-card>
    <ion-item id="item"><ion-label>Item</ion-label></ion-item>
    <ion-input id="input" label="Input" value="Value"></ion-input>
    <ion-chip id="chip">Chip</ion-chip>
    <ion-avatar id="avatar"><img alt="" src="data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0MCIgaGVpZ2h0PSI0MCI+PHJlY3Qgd2lkdGg9IjQwIiBoZWlnaHQ9IjQwIiBmaWxsPSIjMzg4MGZmIi8+PC9zdmc+" /></ion-avatar>
  `;

  const theme = document.getElementById("theme");
  const themeCss = params.get("theme");
  if (theme && themeCss) {
    theme.textContent = themeCss;
  }
  window.parent.postMessage({ type: "fixture-ready", version }, window.location.origin);
}

function param(name: string, fallback: string): string {
  return new URLSearchParams(window.location.search).get(name) ?? fallback;
}

window.addEventListener("message", (event: MessageEvent) => {
  // Only the embedding page may drive the fixture.
  if (event.source !== window.parent) {
    return;
  }
  const data = event.data as { type?: string; css?: string; mode?: string } | null;
  if (data?.type === "theme") {
    const theme = document.getElementById("theme");
    if (theme) {
      theme.textContent = data.css ?? "";
    }
  }
  if (data?.type === "mode") {
    document.documentElement.classList.remove("ios", "md");
    document.documentElement.classList.add(data.mode === "md" ? "md" : "ios");
  }
});

void boot();
