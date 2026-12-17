// Memo board: Markdown notes in the memo folder, grouped by subfolder (drag to categorize), with an editor and preview (Ctrl/Cmd+E)
import { normalizePath, Notice, setIcon, TFile, TFolder } from "obsidian";
import { fmtDate, humanDate } from "../../../parser/dates";
import { lang, tr } from "../../../i18n";
import { ConfirmModal } from "../../modals/confirm";
import { TextPromptModal } from "../../modals/prompt";
import { getFolder, isRootFolder } from "../../../store";
import { renderMarkdownPreview } from "../../markdown";
import type { ShixuView } from "../../view";
import { renderEmpty } from "../widgets";

/** Internal key for the memo root folder category (also compatible with legacy subfolders named "未分类") */
const UNCATEGORIZED = "未分类";

/** Memo categories: memos in the root folder go under the internal key UNCATEGORIZED (see memoCategoryLabel for the display name) */
export function memoCategory(view: ShixuView, f: TFile): string {
  const folder = view.store.memoFolder;
  return f.parent?.path === folder ? UNCATEGORIZED : f.parent?.name || UNCATEGORIZED;
}

export function memoCategoryLabel(view: ShixuView, c: string): string {
  return c === UNCATEGORIZED ? tr("view.uncategorized") : c;
}

export function getMemoSubfolders(view: ShixuView): string[] {
  const folder = view.store.memoFolder;
  const rootFolder = getFolder(view.app.vault, folder);
  const names = new Set<string>();
  if (rootFolder) {
    for (const ch of rootFolder.children) {
      if (ch instanceof TFolder && ch.path !== view.store.folder) names.add(ch.name);
    }
  }
  return [...names];
}

export async function renderMemo(view: ShixuView, board: HTMLElement) {
  const token = ++view.memoRenderToken;
  board.empty();
  const folder = view.store.memoFolder;
  const files = view.store.memoFiles();
  const catSet = new Set<string>([...files.map((f) => memoCategory(view, f)), ...getMemoSubfolders(view)]);
  const categories = [...catSet].sort((a, b) => (a === UNCATEGORIZED ? 1 : b === UNCATEGORIZED ? -1 : a.localeCompare(b, "zh")));

  const wrap = board.createDiv("sx-memo");
  const side = wrap.createDiv("sx-memo-side");

  const mk = (label: string, value: string | null, count: number) => {
    const it = side.createDiv("sx-rail-item" + (view.memoFolder === value ? " is-active" : ""));
    it.createSpan().setText(label);
    it.createSpan("sx-col-count").setText(String(count));

    // Support dragging memos onto categories on the left to categorize them
    if (value !== null) {
      it.addEventListener("dragover", (ev) => {
        if (ev.dataTransfer?.types.includes("text/shixu-memo")) {
          ev.preventDefault();
          it.classList.add("is-drag-over");
        }
      });
      it.addEventListener("dragleave", () => it.classList.remove("is-drag-over"));
      it.addEventListener("drop", (ev) => {
    void (async () => {
        it.classList.remove("is-drag-over");
        const memoPath = ev.dataTransfer?.getData("text/shixu-memo");
        if (!memoPath) return;
        ev.preventDefault();
        const f = view.app.vault.getAbstractFileByPath(memoPath);
        if (!(f instanceof TFile)) return;
        if (view.pendingMemoFlush) await view.pendingMemoFlush();
        const dir = value === UNCATEGORIZED ? folder : `${folder}/${value}`;
        if (!isRootFolder(normalizePath(dir))) await view.app.vault.createFolder(normalizePath(dir)).catch(() => {});
        const target = normalizePath(`${dir}/${f.name}`);
        if (target === f.path) return;
        await view.app.fileManager.renameFile(f, target);
        if (view.selectedMemo === f.path) view.selectedMemo = target;
        new Notice(tr("view.movedToCategory", { category: memoCategoryLabel(view, value) }));
        view.render();

    })();
  });
    }

    it.addEventListener("click", () => {
    void (async () => {
      if (view.pendingMemoFlush) {
        await view.pendingMemoFlush();
        view.pendingMemoFlush = null;
      }
      view.memoFolder = value;
      view.selectedMemo = null;
      view.render();

    })();
  });
  };

  mk(tr("common.all"), null, files.length);
  for (const c of categories) mk(memoCategoryLabel(view, c), c, files.filter((x) => memoCategory(view, x) === c).length);

  const addCat = side.createDiv("sx-rail-item sx-rail-add");
  addCat.setText(tr("view.newCategory"));
  addCat.addEventListener("click", () => {
    new TextPromptModal(view.app, {
      title: tr("view.newMemoCategory"),
      onSubmit: async (name) => {
        const safe = name.replace(/[\\/:*?"<>|]/g, "_");
        await view.app.vault.createFolder(normalizePath(`${folder}/${safe}`)).catch(() => {});
        view.memoFolder = safe;
        view.selectedMemo = null;
        view.render();
      },
    }).open();
  });

  const listEl = wrap.createDiv("sx-memo-list");
  listEl.dataset.scrollKey = "memo:list";
  const q = view.memoQuery.toLowerCase();
  const shown = files
    .filter((f) => (view.memoFolder === null || memoCategory(view, f) === view.memoFolder) && (!q || f.basename.toLowerCase().includes(q)))
    .sort((a, b) => b.stat.mtime - a.stat.mtime);

  const addBtn = listEl.createDiv("sx-memo-add");
  setIcon(addBtn.createSpan("sx-btn-ic"), "plus");
  addBtn.createSpan().setText(tr("common.newMemo"));
  addBtn.addEventListener("click", () => createMemo(view));

  if (!shown.length) {
    renderEmpty(listEl, tr("view.noMemos"));
  } else {
    for (const f of shown) {
      const it = listEl.createDiv("sx-memo-item" + (view.selectedMemo === f.path ? " is-selected" : ""));
      it.draggable = true;
      it.addEventListener("dragstart", (ev) => {
        ev.dataTransfer?.setData("text/shixu-memo", f.path);
        if (ev.dataTransfer) ev.dataTransfer.effectAllowed = "move";
      });
      it.createDiv("sx-memo-title").setText(f.basename);
      it.createDiv("sx-memo-meta").setText(memoCategoryLabel(view, memoCategory(view, f)) + " · " + humanDate(fmtDate(new Date(f.stat.mtime))));
      it.addEventListener("click", () => {
    void (async () => {
        if (view.pendingMemoFlush) {
          await view.pendingMemoFlush();
          view.pendingMemoFlush = null;
        }
        view.selectedMemo = f.path;
        view.render();

    })();
  });
    }
  }

  const detail = wrap.createDiv("sx-memo-detail");
  const file = shown.find((f) => f.path === view.selectedMemo) || shown[0];
  if (!file) {
    renderEmpty(detail, tr("view.selectOrCreateAMemo"));
    return;
  }
  view.selectedMemo = file.path;

  let content = "";
  try {
    content = await view.app.vault.read(file);
  } catch {
    return;
  }
  if (token !== view.memoRenderToken || !detail.isConnected) return;

  const headRow = detail.createDiv("sx-memo-head");
  const title = headRow.createEl("input", { cls: "sx-detail-title", type: "text", value: file.basename });
  title.addEventListener("change", () => {
    void (async () => {
    const v = title.value.trim().replace(/[\\/:*?"<>|]/g, "_");
    if (!v || v === file.basename) {
      title.value = file.basename;
      return;
    }
    const parentPath = file.parent ? file.parent.path : "";
    const target = normalizePath(parentPath ? `${parentPath}/${v}.md` : `${v}.md`);
    if (view.app.vault.getAbstractFileByPath(target)) {
      new Notice(tr("common.aMemoWithThisNameAlready"));
      title.value = file.basename;
      return;
    }
    await view.app.fileManager.renameFile(file, target);
    view.selectedMemo = target;
    view.render();
    })();
  });

  const modeBtn = headRow.createEl("button", { cls: "sx-btn sx-btn-xs", text: view.memoPreview ? tr("view.memoEdit") : tr("view.preview"), title: "Ctrl/Cmd + E" });
  modeBtn.addEventListener("click", () => {
    void (async () => {
    if (view.pendingMemoFlush) await view.pendingMemoFlush();
    view.memoPreview = !view.memoPreview;
    view.render();

    })();
  });

  let saveTimer: number | null = null;
  let dirty = false;
  let currentVal = content;

  const foot = detail.createDiv("sx-memo-foot");
  const statusEl = foot.createSpan("sx-memo-status");
  const updateCount = (txt: string, suffix = tr("view.memoSynced")) => {
    // Count characters for Chinese, words for other languages
    const count = lang() === "zh" ? txt.replace(/\s/g, "").length : txt.trim() ? txt.trim().split(/\s+/).length : 0;
    statusEl.setText(tr("view.memoLength", { count, status: suffix }));
  };

  const flushSave = async () => {
    if (saveTimer !== null) {
      window.clearTimeout(saveTimer);
      saveTimer = null;
    }
    if (!dirty) return;
    dirty = false;
    await view.app.vault.modify(file, currentVal);
    const nowD = new Date();
    const hm = `${String(nowD.getHours()).padStart(2, "0")}:${String(nowD.getMinutes()).padStart(2, "0")}`;
    if (statusEl.isConnected) updateCount(currentVal, tr("view.memoSaved", { hm }));
  };
  view.pendingMemoFlush = flushSave;

  if (view.memoPreview) {
    const prevEl = detail.createDiv("sx-memo-preview");
    renderMarkdownPreview(prevEl, content);
    detail.insertBefore(prevEl, foot);
  } else {
    const ta = detail.createEl("textarea", { cls: "sx-memo-content" });
    ta.value = content;
    ta.addEventListener("input", () => {
      currentVal = ta.value;
      dirty = true;
      updateCount(currentVal, tr("view.memoSaving"));
      if (saveTimer !== null) window.clearTimeout(saveTimer);
      saveTimer = window.setTimeout(() => void flushSave(), 600);
    });
    detail.insertBefore(ta, foot);
  }
  updateCount(content);

  const btns = foot.createDiv("sx-detail-btns");
  const others = categories.filter((c) => c !== memoCategory(view, file));
  if (others.length) {
    const sel = btns.createEl("select", { cls: "sx-btn" });
    sel.createEl("option", { text: tr("view.moveToCategory"), value: "" });
    for (const o of others) sel.createEl("option", { value: o, text: memoCategoryLabel(view, o) });
    sel.addEventListener("change", () => {
    void (async () => {
      if (!sel.value) return;
      await flushSave();
      const dir = sel.value === UNCATEGORIZED ? folder : `${folder}/${sel.value}`;
      if (!isRootFolder(normalizePath(dir))) await view.app.vault.createFolder(normalizePath(dir)).catch(() => {});
      const target = normalizePath(`${dir}/${file.name}`);
      await view.app.fileManager.renameFile(file, target);
      view.selectedMemo = target;
      view.render();

    })();
  });
  }
  btns.createEl("button", { cls: "sx-btn", text: tr("view.openNote") }).addEventListener("click", () => {
    void (async () => {
    await flushSave();
    view.openFile(file.path);

    })();
  });
  btns.createEl("button", { cls: "sx-btn sx-btn-danger", text: tr("common.delete") }).addEventListener("click", () => {
    new ConfirmModal(view.app, {
      title: tr("view.deleteMemo"),
      message: tr("view.deleteTheMemo", { basename: file.basename }),
      confirmText: tr("common.delete"),
      danger: true,
      onConfirm: async () => {
        dirty = false;
        if (saveTimer !== null) window.clearTimeout(saveTimer);
        await view.app.fileManager.trashFile(file);
        view.selectedMemo = null;
        view.render();
        new Notice(tr("common.deleted"));
      },
    }).open();
  });
}

export function createMemo(view: ShixuView) {
  const folder = view.store.memoFolder;
  const dir = view.memoFolder === null || view.memoFolder === UNCATEGORIZED ? folder : `${folder}/${view.memoFolder}`;
  new TextPromptModal(view.app, {
    title: tr("common.newMemo"),
    onSubmit: async (name) => {
      const safe = name.replace(/[\\/:*?"<>|]/g, "_").slice(0, 80);
      if (!safe) return;
      if (!isRootFolder(normalizePath(dir))) await view.app.vault.createFolder(normalizePath(dir)).catch(() => {});
      const target = normalizePath(`${dir}/${safe}.md`);
      if (view.app.vault.getAbstractFileByPath(target)) {
        new Notice(tr("common.aMemoWithThisNameAlready"));
        return;
      }
      const f = await view.app.vault.create(target, "");
      view.selectedMemo = f.path;
      view.memoPreview = false;
      view.render();
    },
  }).open();
}
