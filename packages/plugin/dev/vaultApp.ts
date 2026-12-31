// The web app at quiet-tasks.md/app/: a vault from the computer, on the page docs/website/src/pages/app/index.astro. It
// changes real notes, so whatever is not certain to be safe is refused, or explained first
import type { UndoStep } from "@quiet-tasks/task-store/store";
import { FolderStorage, type Unavailable } from "@quiet-tasks/obsidian-browser/vault/folder";
import { StorageError } from "@quiet-tasks/obsidian-browser/vault/storage";
import { Notice } from "@quiet-tasks/obsidian-browser/ui/notice";
import manifest from "../../../manifest.json";
import { GuardedStorage } from "./guardedStorage";
import { checkVault, CONFIG, WORKSPACE } from "./vaultCheck";
import { deviceKey, forget, knownVaults, remember, takeVault, type KnownVault } from "./vaultList";
import { type AppTexts, fill, type Refusal } from "./vaultPage";
import { VaultPlugin } from "./vaultPlugin";
import { startWebApp } from "./webApp.svelte";

const element = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const texts = JSON.parse(element("app-texts").textContent!) as AppTexts;

/** Shows a dialog of the page and resolves with the value of the button that closed it, "" with Escape */
function ask(id: string): Promise<string> {
  const dialog = element<HTMLDialogElement>(id);
  dialog.returnValue = "";
  if (!dialog.open) dialog.showModal();
  return new Promise((resolve) => dialog.addEventListener("close", () => resolve(dialog.returnValue), { once: true }));
}
const nameOfError = (e: unknown) => (e as { name?: string } | null)?.name;

// ---------- The start page ----------

const chooseButton = element<HTMLButtonElement>("app-choose");
const message = element("app-message");
const list = element("app-vaults");

function say(text: string) {
  message.textContent = text;
  message.hidden = !text;
}
/** Only one vault can be opened at a time */
function setBusy(busy: boolean) {
  for (const button of element("app-start").querySelectorAll("button")) button.disabled = busy;
}

function button(text: string, label: string, onClick: () => unknown): HTMLButtonElement {
  const el = document.createElement("button");
  el.type = "button";
  el.textContent = text;
  el.ariaLabel = label;
  el.addEventListener("click", onClick);
  return el;
}

async function showKnown() {
  const vaults = await knownVaults();
  list.replaceChildren(
    ...vaults.map((vault) => {
      const item = document.createElement("li");
      const name = document.createElement("span");
      name.textContent = vault.name;
      const open = button(texts.open, fill(texts.openVault, { vault: vault.name }), () => openVault(vault.handle));
      const remove = button(texts.forget, fill(texts.forgetVault, { vault: vault.name }), async () => {
        await forget(vault);
        await showKnown();
        chooseButton.focus();
      });
      remove.className = "app-quiet";
      item.append(name, open, remove);
      return item;
    })
  );
  element("app-known").hidden = !vaults.length;
  chooseButton.classList.toggle("app-quiet", vaults.length > 0);
}

class Refused extends Error {
  constructor(readonly why: Refusal) {
    super(why);
  }
}

/** The folder has to be a vault: the app makes none, and must not write into other folders */
async function requireVault(handle: FileSystemDirectoryHandle) {
  if (handle.name === CONFIG) throw new Refused("configFolder");
  try {
    await handle.getDirectoryHandle(CONFIG);
  } catch (e) {
    if (nameOfError(e) === "NotAllowedError") throw new Refused("denied");
    try {
      for await (const _ of handle.keys()) break;
    } catch {
      throw new Refused("gone");
    }
    throw new Refused("notAVault");
  }
}

chooseButton.addEventListener("click", async () => {
  say("");
  let handle: FileSystemDirectoryHandle;
  try {
    handle = await window.showDirectoryPicker({ id: "vault", mode: "readwrite" });
  } catch (e) {
    // Closed without a choice, or the browser asked for the permission and did not get it
    if (nameOfError(e) !== "AbortError") say(texts.refused[nameOfError(e) === "NotAllowedError" ? "denied" : "failed"]);
    return;
  }
  await openVault(handle);
});

async function openVault(handle: FileSystemDirectoryHandle) {
  say("");
  const values = { vault: handle.name, app: manifest.version };
  try {
    // A folder just chosen can be looked at already. What the browser still has to ask for comes with the next click
    if ((await handle.queryPermission({ mode: "readwrite" })) === "granted") await requireVault(handle);
    for (const el of document.querySelectorAll("[data-vault]")) el.textContent = handle.name;
    // @tg: implements:: [[decisions#The web app needs Obsidian closed]]
    if ((await ask("app-confirm")) !== "open") return;
    if ((await handle.requestPermission({ mode: "readwrite" })) !== "granted") throw new Refused("denied");
    await requireVault(handle);
    setBusy(true);
    const vault = await remember(handle);
    if (!(await takeVault(vault))) {
      await ask("app-taken");
      return;
    }
    await start(vault);
  } catch (e) {
    const why = e instanceof Refused ? e.why : e instanceof StorageError && e.code === "unavailable" ? (e.message === "permission" ? "denied" : "gone") : "failed";
    if (why === "failed") console.error(e);
    // What was started can't be taken back, and the vault stays taken by this tab: another try begins with a new page
    if (isStarted) {
      element("app-failed-text").textContent = fill(texts.refused[why], values);
      element("app-start").hidden = true;
      element("app-failed").hidden = false;
      element("app-progress").hidden = true;
      return;
    }
    say(fill(texts.refused[why], values));
  } finally {
    setBusy(false);
    if (!isStarted) void showKnown();
  }
}

// ---------- The app ----------

let isStarted = false;

async function start(vault: KnownVault) {
  const files = new FolderStorage(vault.handle, CONFIG);
  const state = await checkVault(files, manifest);
  const values = { vault: vault.name, installed: state.installed ?? "?", app: manifest.version };
  if (state.refusal) throw new Refused(state.refusal);
  const readOnly = state.readOnly !== null;
  const notes = [...(state.readOnly ? [texts.readOnly[state.readOnly]] : []), ...state.warnings.filter((w) => !readOnly || w === "recentlyUsed").map((w) => texts.warnings[w])];
  if (notes.length) {
    element("app-warnings").replaceChildren(
      ...notes.map((note) => {
        const p = document.createElement("p");
        p.textContent = fill(note, values);
        return p;
      })
    );
    if ((await ask("app-notes")) !== "open") return location.reload();
  }

  isStarted = true;
  element("app-start").hidden = true;
  const progress = element("app-progress");
  progress.hidden = false;
  element("app-progress-text").textContent = fill(texts.opening, values);
  document.title = `${vault.name} – Quiet Tasks`;

  files.onUnavailable = (why) => void lost(why);
  const storage = new GuardedStorage(files, readOnly);
  let isNotSavedShown = false;
  let showUsual = () => {};
  class ThisPlugin extends VaultPlugin {
    constructor(app: never, own: typeof manifest) {
      super(app, { ...own, dir: state.dir }, { files, readOnly, onNotSaved, settings: state.settings, onUnknownFormat });
      storage.beforeFirstChange = () => this.saveInitialSettings();
    }
  }
  let isReadOnly = readOnly;
  /** The settings were changed by a newer version while the vault is open */
  function onUnknownFormat() {
    storage.readOnly = isReadOnly = true;
    document.body.classList.add("app-read-only");
    showUsual();
    new Notice(fill(texts.readOnly.format, values), 0);
  }
  function onNotSaved() {
    if (isNotSavedShown) return;
    isNotSavedShown = true;
    new Notice(texts.settingsNotSaved, 10_000);
    setTimeout(() => (isNotSavedShown = false), 10_000);
  }

  const bar = element<HTMLProgressElement>("app-progress-bar");
  const web = await startWebApp({
    storage,
    name: vault.name,
    deviceKey: deviceKey(vault.id),
    isShared: true,
    parent: element("app-frame"),
    features: ["openNotes", "vaultFiles", "notifications"],
    PluginClass: ThisPlugin as never,
    onProgress: (done, all) => {
      [bar.max, bar.value] = [Math.max(all, 1), done];
      element("app-progress-text").textContent = fill(texts.progress, { vault: vault.name, done, all });
    },
  });
  const { app, savePendingEdits } = web;
  const plugin = web.plugin as VaultPlugin;
  const { store } = plugin;

  for (const type of ["pointerdown", "keydown"]) addEventListener(type, () => plugin.used(), { capture: true, once: true });
  app.fileManager.onLinksLeft = (paths) => new Notice(fill(texts.linksLeft, { files: paths.join(", ") }), 0);

  // ---------- Changes by other programs ----------

  app.vault.on("outside", (path: string) => store.changedOutside(path));
  /** A list of a step was changed by another program, and the step's changes to the other lists are written */
  // @tg: implements:: [[decisions#Steps that are saved by half are taken back]]
  store.on("half-saved", async (step: UndoStep) => {
    await store.whenSaved();
    const change = { change: step.label };
    const isUndone = store.lastUndoStep === step && (await store.undo()) !== null;
    new Notice(fill(isUndone ? texts.halfSaved : texts.halfSavedKept, change), 0);
  });

  const workspaceTime = async () => {
    const stat = await files.stat(WORKSPACE);
    return stat?.type === "file" ? stat.mtime : 0;
  };
  const before = await workspaceTime();
  let isAsked = false;
  // @tg: implements:: [[decisions#The web app needs Obsidian closed]]
  async function lookForObsidian() {
    if (isAsked || (await workspaceTime()) === before) return;
    isAsked = true;
    if ((await ask("app-running")) === "leave") await leave();
  }
  app.vault.on("raw", (path: string) => {
    const isAll = path === CONFIG;
    if (isAll || path === WORKSPACE) void lookForObsidian().catch(() => {});
    if (isAll || path === `${state.dir}/data.json`) void plugin.lookAtSettings();
  });

  // ---------- Losing the folder ----------

  let isLost = false;
  async function lost(why: Unavailable) {
    if (isLost || !isStarted) return;
    isLost = true;
    const [text, again] = [element("app-lost-text"), element<HTMLButtonElement>("app-lost-again")];
    const dialog = element<HTMLDialogElement>("app-lost");
    const show = (reason: Unavailable) => {
      text.textContent = fill(texts.lost[reason], values);
      again.textContent = reason === "permission" ? texts.lost.allow : texts.lost.retry;
    };
    show(why);
    dialog.showModal();
    await new Promise<void>((resolve) => {
      again.onclick = async () => {
        await vault.handle.requestPermission({ mode: "readwrite" }).catch(() => {});
        if (await files.recover()) return resolve();
        show((await vault.handle.queryPermission({ mode: "readwrite" })) === "granted" ? "gone" : "permission");
        text.append(` ${texts.lost.failed}`);
      };
    });
    isLost = false;
    dialog.close();
    await plugin.lookAtSettings();
    await plugin.savePending();
    await plugin.loadTasks();
    store.trigger("update");
  }

  // ---------- Closing ----------

  const isSaving = () => files.changing > 0 || app.vault.isBusy || store.writes.isWriting || plugin.hasUnsavedSettings;
  // The first listener begins the last changes; the second sees them, and has the browser ask whether to close the page
  addEventListener("beforeunload", () => void savePendingEdits().catch(() => {}));
  addEventListener("beforeunload", (ev) => {
    if (isSaving()) ev.preventDefault();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") void savePendingEdits().catch(() => {});
  });

  /** Back to the start page, with everything saved */
  async function leave() {
    try {
      await savePendingEdits();
      await store.whenSaved();
      await store.whenHistorySaved();
      await plugin.savePending();
    } finally {
      // If something can't be saved, the browser asks first
      location.reload();
    }
  }
  element("app-leave").addEventListener("click", () => void leave());

  // ---------- The bar ----------

  const note = element("app-note");
  let timer: ReturnType<typeof setTimeout> | null = null;
  const showNote = (text: string) => {
    if (note.textContent !== text) note.textContent = text;
  };
  const usual = () => fill(isReadOnly ? texts.notes.readOnly : texts.notes.editing, values);
  showUsual = () => showNote(usual());
  showUsual();
  files.onChanging = () => {
    if (timer !== null) clearTimeout(timer);
    // Most changes are quicker than one can read
    timer = setTimeout(() => showNote(files.changing ? texts.notes.saving : usual()), files.changing ? 500 : 0);
  };
  document.body.classList.toggle("app-read-only", isReadOnly);
  element("app-leave").hidden = false;
  progress.hidden = true;
}

// ---------- Whether it works here ----------

// Chrome on phones has the function as well, but the app is not made or tried for them
// @tg: implements:: [[decisions#Web app only in desktop browsers with folder access]]
const isPhone = (navigator as { userAgentData?: { mobile?: boolean } }).userAgentData?.mobile || /Android|iPhone|iPad/.test(navigator.userAgent);
const isSupported = "showDirectoryPicker" in window && "locks" in navigator && "createWritable" in FileSystemFileHandle.prototype && !isPhone;
element("app-loading").hidden = true;
element(isSupported ? "app-ready" : "app-unsupported").hidden = false;
if (isSupported) {
  await showKnown();
  chooseButton.disabled = false;
}
