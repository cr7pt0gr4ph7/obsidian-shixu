// The demo at quiet-tasks.md/demo/: the example vault, with the visitor's changes kept in the browser, on the page
// docs/website/src/pages/demo/index.astro. That page resets the demo itself, so that it can also if the app doesn't start
import { browser, state } from "./demoStorage";
import { Notice } from "@quiet-tasks/obsidian-browser/ui/notice";
import type { DemoTexts, Saving } from "./demoPage";
import { exampleStorage } from "./exampleStorage";
import { startWebApp } from "./webApp.svelte";

/** The script with `zipVault`, a file of its own next to this one (build.mjs) */
declare const ZIP_SCRIPT: string;

const element = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const texts = JSON.parse(element("demo-texts").textContent!) as DemoTexts;

const storage = state.vault ?? exampleStorage();
state.start(storage);
// Visitors have no files to look after, and no reason yet to let the site send notifications
const { savePendingEdits } = await startWebApp({ storage, name: "Example vault", parent: element("demo-app"), features: ["openNotes"] });

// ---------- Saving ----------

function show(saving: Saving) {
  if (saving === "outdated") {
    const dialog = element<HTMLDialogElement>("demo-outdated");
    if (!dialog.open) dialog.showModal();
    return;
  }
  element("demo-note").textContent = texts.notes[saving];
  if (saving === "failing" || saving === "unreadable") new Notice(texts.notices[saving], 15_000);
}
state.onSaving = show;
show(state.saving);

/** The page may be closed next. Files in memory are written before the browser goes on */
function saveNow() {
  state.save();
  void savePendingEdits().then(() => state.save());
}
addEventListener("pagehide", saveNow);
document.addEventListener("visibilitychange", () => (document.visibilityState === "hidden" ? saveNow() : state.isUpToDate()));
// Back on the page with the browser's button, which may show it as it was left
addEventListener("pageshow", () => state.isUpToDate());
addEventListener("storage", (ev) => {
  if (ev.storageArea === browser) state.isUpToDate();
});

// ---------- Export ----------

const exportButton = element<HTMLButtonElement>("demo-export");
let tries = 0;

async function exportTasks() {
  // A browser may remember that an address failed, so another try has another address
  const address = tries++ ? `${ZIP_SCRIPT}?${tries}` : ZIP_SCRIPT;
  const { zipVault } = (await import(address)) as typeof import("@quiet-tasks/obsidian-browser/vault/zip");
  tries = 0;
  await savePendingEdits();
  const url = URL.createObjectURL(new Blob([await zipVault(storage)], { type: "application/zip" }));
  const now = new Date();
  const day = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, "0")).join("-");
  Object.assign(document.createElement("a"), { href: url, download: `quiet-tasks-demo-${day}.zip` }).click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
exportButton.addEventListener("click", () => {
  if (exportButton.ariaBusy === "true") return;
  exportButton.ariaBusy = "true";
  exportTasks()
    .catch(() => new Notice(texts.exportFailed, 10_000))
    .finally(() => (exportButton.ariaBusy = null));
});

exportButton.disabled = false;
element("demo-export-hint").hidden = false;
// Until here it says that the demo is loading, or that it could not start
element("demo-state").remove();
