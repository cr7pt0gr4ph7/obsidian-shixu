// The plugin as an app of its own on a web page: its view fills the page, on phones with a bar at the bottom. The
// development page (page.ts) and the website's demo (demo.ts) use it; each passes the files it works on
import "@quiet-tasks/obsidian-browser/app.css";
import "../src/styles/main.scss";
import "@quiet-tasks/obsidian-browser/index";
import { onLanguageChange, setNeutralTexts, tr } from "@quiet-tasks/i18n";
import type { VaultStorage } from "@quiet-tasks/obsidian-browser/vault/storage";
import { Vault } from "@quiet-tasks/obsidian-browser/vault/vault";
import { App } from "@quiet-tasks/obsidian-browser/workspace/app";
import manifest from "../../../manifest.json";
import { type HostFeature, setHostFeatures } from "../src/hostFeatures";
import QxPlugin from "../src/main";
import type { QxViewContext } from "../src/view/context.svelte";
import { type SectionName, SECTIONS } from "../src/view/sections";

/**
 * What packages/obsidian-browser has in a page without its frame, of which a page names what makes sense on it. The
 * plugin leaves out the rest. "statusBar" and "sidebars" are missing with the frame: "My day" shows the same, and the
 * header shows the focus timer
 */
export type WebFeature = Extract<HostFeature, "openNotes" | "vaultFiles" | "notifications">;

/** The bar on phones: the sections one goes back and forth between. The sidebar's drawer has them all */
const NAV_BAR: SectionName[] = ["day", "week", "schedule", "all"];

export interface WebAppOptions {
  storage: VaultStorage;
  /** The name of the vault */
  name: string;
  features: WebFeature[];
  /** The element the app fills, by default the page */
  parent?: HTMLElement;
  /** Names what is kept in the browser for the vault, by default its name */
  deviceKey?: string;
  /** Whether other programs write to the files while the app is open */
  isShared?: boolean;
  /** How many notes are read of how many */
  onProgress?: (done: number, all: number) => void;
  /** The plugin, if the page needs more than Obsidian does */
  PluginClass?: new (app: never, manifest: never) => QxPlugin;
}

/** Light or dark, as the system has it, also when that changes */
function followSystemTheme() {
  const dark = matchMedia("(prefers-color-scheme: dark)");
  const apply = () => {
    document.body.classList.toggle("theme-dark", dark.matches);
    document.body.classList.toggle("theme-light", !dark.matches);
  };
  dark.addEventListener("change", apply);
  apply();
}

function show(ctx: QxViewContext, section: SectionName) {
  // What lies over the board: the drawers of the sidebar and of a task's details
  ctx.mobileNavOpen = false;
  if (ctx.selectedId) ctx.closeDetail();
  ctx.setSection(section);
}

// @tg: implements:: [[decisions#Web page without Obsidian's frame]] {reviewed: "fp:665123015ba7"}
/** Shows the app and resolves once the tasks are there */
export async function startWebApp({ storage, name, features, parent = document.body, deviceKey, isShared = false, onProgress, PluginClass = QxPlugin }: WebAppOptions) {
  followSystemTheme();
  setNeutralTexts(true);
  setHostFeatures(features);
  const vault = new Vault(storage, name);
  vault.checksWrites = isShared;
  const app = new App(vault, deviceKey);
  app.mount(parent, { frame: false });
  await app.load(onProgress);
  const plugin = (await app.enablePlugin(PluginClass as never, manifest)) as unknown as QxPlugin;
  const view = await plugin.activate();
  if (!view) throw new Error("The plugin did not open its view");
  const { ctx } = view;

  const applyTexts = () => {
    app.setTexts({ settings: tr("web.settings"), close: tr("view.close"), back: tr("settings.back"), navigation: tr("web.navigation"), noResults: tr("web.noResults") });
    const items = SECTIONS.filter((s) => NAV_BAR.includes(s.key as SectionName)).sort((a, b) => NAV_BAR.indexOf(a.key as SectionName) - NAV_BAR.indexOf(b.key as SectionName));
    app.setNavBar(items.map(({ key, label, icon }) => ({ id: key, icon, title: label, onClick: () => show(ctx, key as SectionName) }))).setActive(ctx.section);
  };
  applyTexts();
  onLanguageChange(applyTexts);
  $effect.root(() => {
    $effect(() => app.navBar?.setActive(ctx.section));
  });
  return {
    app,
    plugin,
    /** Writes what is typed but not saved yet, e.g. in the details of a task, which stay open */
    savePendingEdits: () => ctx.savePendingEdits(),
  };
}
