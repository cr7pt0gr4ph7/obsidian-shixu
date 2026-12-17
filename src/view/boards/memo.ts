// Memo board: Markdown notes in the memo folder, grouped by subfolder (drag to categorize), with an editor and preview (Ctrl/Cmd+E)
import { normalizePath, Notice, setIcon, TFile, TFolder } from "obsidian";
import { fmtDate, humanDate } from "../../parser/dates";
import { lang, tr } from "../../i18n";
import { ConfirmModal } from "../modals/confirm";
import { TextPromptModal } from "../modals/prompt";
import { getFolder, isRootFolder } from "../../store";
import { renderMarkdownPreview } from "../markdown";
import type { ShixuViewContext } from "../context.svelte";
import { renderEmpty } from "../widgets";

/** Internal key for the memo root folder category (also compatible with legacy subfolders named "未分类") */
const UNCATEGORIZED = "未分类";

export class MemoBoard {
  static async render(ctx: ShixuViewContext, board: HTMLElement) {
    const token = ++ctx.memoRenderToken;
    board.empty();
    const folder = ctx.store.memoFolder;
    const files = ctx.store.memoFiles();
    const catSet = new Set<string>([...files.map((f) => MemoBoard.category(ctx, f)), ...MemoBoard.subfolders(ctx)]);
    const categories = [...catSet].sort((a, b) => (a === UNCATEGORIZED ? 1 : b === UNCATEGORIZED ? -1 : a.localeCompare(b, "zh")));

    const wrap = board.createDiv("sx-memo");
    const side = wrap.createDiv("sx-memo-side");

    const mk = (label: string, value: string | null, count: number) => {
      const it = side.createDiv("sx-rail-item" + (ctx.memoFolder === value ? " is-active" : ""));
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
          const f = ctx.app.vault.getAbstractFileByPath(memoPath);
          if (!(f instanceof TFile)) return;
          if (ctx.pendingMemoFlush) await ctx.pendingMemoFlush();
          const dir = value === UNCATEGORIZED ? folder : `${folder}/${value}`;
          if (!isRootFolder(normalizePath(dir))) await ctx.app.vault.createFolder(normalizePath(dir)).catch(() => {});
          const target = normalizePath(`${dir}/${f.name}`);
          if (target === f.path) return;
          await ctx.app.fileManager.renameFile(f, target);
          if (ctx.selectedMemo === f.path) ctx.selectedMemo = target;
          new Notice(tr("view.movedToCategory", { category: MemoBoard.categoryLabel(ctx, value) }));
          ctx.render();

      })();
    });
      }

      it.addEventListener("click", () => {
      void (async () => {
        if (ctx.pendingMemoFlush) {
          await ctx.pendingMemoFlush();
          ctx.pendingMemoFlush = null;
        }
        ctx.memoFolder = value;
        ctx.selectedMemo = null;
        ctx.render();

      })();
    });
    };

    mk(tr("common.all"), null, files.length);
    for (const c of categories) mk(MemoBoard.categoryLabel(ctx, c), c, files.filter((x) => MemoBoard.category(ctx, x) === c).length);

    const addCat = side.createDiv("sx-rail-item sx-rail-add");
    addCat.setText(tr("view.newCategory"));
    addCat.addEventListener("click", () => {
      new TextPromptModal(ctx.app, {
        title: tr("view.newMemoCategory"),
        onSubmit: async (name) => {
          const safe = name.replace(/[\\/:*?"<>|]/g, "_");
          await ctx.app.vault.createFolder(normalizePath(`${folder}/${safe}`)).catch(() => {});
          ctx.memoFolder = safe;
          ctx.selectedMemo = null;
          ctx.render();
        },
      }).open();
    });

    const listEl = wrap.createDiv("sx-memo-list");
    listEl.dataset.scrollKey = "memo:list";
    const q = ctx.memoQuery.toLowerCase();
    const shown = files
      .filter((f) => (ctx.memoFolder === null || MemoBoard.category(ctx, f) === ctx.memoFolder) && (!q || f.basename.toLowerCase().includes(q)))
      .sort((a, b) => b.stat.mtime - a.stat.mtime);

    const addBtn = listEl.createDiv("sx-memo-add");
    setIcon(addBtn.createSpan("sx-btn-ic"), "plus");
    addBtn.createSpan().setText(tr("common.newMemo"));
    addBtn.addEventListener("click", () => MemoBoard.createMemo(ctx));

    if (!shown.length) {
      renderEmpty(listEl, tr("view.noMemos"));
    } else {
      for (const f of shown) {
        const it = listEl.createDiv("sx-memo-item" + (ctx.selectedMemo === f.path ? " is-selected" : ""));
        it.draggable = true;
        it.addEventListener("dragstart", (ev) => {
          ev.dataTransfer?.setData("text/shixu-memo", f.path);
          if (ev.dataTransfer) ev.dataTransfer.effectAllowed = "move";
        });
        it.createDiv("sx-memo-title").setText(f.basename);
        it.createDiv("sx-memo-meta").setText(MemoBoard.categoryLabel(ctx, MemoBoard.category(ctx, f)) + " · " + humanDate(fmtDate(new Date(f.stat.mtime))));
        it.addEventListener("click", () => {
      void (async () => {
          if (ctx.pendingMemoFlush) {
            await ctx.pendingMemoFlush();
            ctx.pendingMemoFlush = null;
          }
          ctx.selectedMemo = f.path;
          ctx.render();

      })();
    });
      }
    }

    const detail = wrap.createDiv("sx-memo-detail");
    const file = shown.find((f) => f.path === ctx.selectedMemo) || shown[0];
    if (!file) {
      renderEmpty(detail, tr("view.selectOrCreateAMemo"));
      return;
    }
    ctx.selectedMemo = file.path;

    let content = "";
    try {
      content = await ctx.app.vault.read(file);
    } catch {
      return;
    }
    if (token !== ctx.memoRenderToken || !detail.isConnected) return;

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
      if (ctx.app.vault.getAbstractFileByPath(target)) {
        new Notice(tr("common.aMemoWithThisNameAlready"));
        title.value = file.basename;
        return;
      }
      await ctx.app.fileManager.renameFile(file, target);
      ctx.selectedMemo = target;
      ctx.render();
      })();
    });

    const modeBtn = headRow.createEl("button", { cls: "sx-btn sx-btn-xs", text: ctx.memoPreview ? tr("view.memoEdit") : tr("view.preview"), title: "Ctrl/Cmd + E" });
    modeBtn.addEventListener("click", () => {
      void (async () => {
      if (ctx.pendingMemoFlush) await ctx.pendingMemoFlush();
      ctx.memoPreview = !ctx.memoPreview;
      ctx.render();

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
      await ctx.app.vault.modify(file, currentVal);
      const nowD = new Date();
      const hm = `${String(nowD.getHours()).padStart(2, "0")}:${String(nowD.getMinutes()).padStart(2, "0")}`;
      if (statusEl.isConnected) updateCount(currentVal, tr("view.memoSaved", { hm }));
    };
    ctx.pendingMemoFlush = flushSave;

    if (ctx.memoPreview) {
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
    const others = categories.filter((c) => c !== MemoBoard.category(ctx, file));
    if (others.length) {
      const sel = btns.createEl("select", { cls: "sx-btn" });
      sel.createEl("option", { text: tr("view.moveToCategory"), value: "" });
      for (const o of others) sel.createEl("option", { value: o, text: MemoBoard.categoryLabel(ctx, o) });
      sel.addEventListener("change", () => {
      void (async () => {
        if (!sel.value) return;
        await flushSave();
        const dir = sel.value === UNCATEGORIZED ? folder : `${folder}/${sel.value}`;
        if (!isRootFolder(normalizePath(dir))) await ctx.app.vault.createFolder(normalizePath(dir)).catch(() => {});
        const target = normalizePath(`${dir}/${file.name}`);
        await ctx.app.fileManager.renameFile(file, target);
        ctx.selectedMemo = target;
        ctx.render();

      })();
    });
    }
    btns.createEl("button", { cls: "sx-btn", text: tr("view.openNote") }).addEventListener("click", () => {
      void (async () => {
      await flushSave();
      ctx.openFile(file.path);

      })();
    });
    btns.createEl("button", { cls: "sx-btn sx-btn-danger", text: tr("common.delete") }).addEventListener("click", () => {
      new ConfirmModal(ctx.app, {
        title: tr("view.deleteMemo"),
        message: tr("view.deleteTheMemo", { basename: file.basename }),
        confirmText: tr("common.delete"),
        danger: true,
        onConfirm: async () => {
          dirty = false;
          if (saveTimer !== null) window.clearTimeout(saveTimer);
          await ctx.app.fileManager.trashFile(file);
          ctx.selectedMemo = null;
          ctx.render();
          new Notice(tr("common.deleted"));
        },
      }).open();
    });
  }

  /** Memo categories: memos in the root folder go under the internal key UNCATEGORIZED (see MemoBoard.categoryLabel for the display name) */
  private static category(ctx: ShixuViewContext, f: TFile): string {
    const folder = ctx.store.memoFolder;
    return f.parent?.path === folder ? UNCATEGORIZED : f.parent?.name || UNCATEGORIZED;
  }

  private static categoryLabel(ctx: ShixuViewContext, c: string): string {
    return c === UNCATEGORIZED ? tr("view.uncategorized") : c;
  }

  private static subfolders(ctx: ShixuViewContext): string[] {
    const folder = ctx.store.memoFolder;
    const rootFolder = getFolder(ctx.app.vault, folder);
    const names = new Set<string>();
    if (rootFolder) {
      for (const ch of rootFolder.children) {
        if (ch instanceof TFolder && ch.path !== ctx.store.folder) names.add(ch.name);
      }
    }
    return [...names];
  }

  private static createMemo(ctx: ShixuViewContext) {
    const folder = ctx.store.memoFolder;
    const dir = ctx.memoFolder === null || ctx.memoFolder === UNCATEGORIZED ? folder : `${folder}/${ctx.memoFolder}`;
    new TextPromptModal(ctx.app, {
      title: tr("common.newMemo"),
      onSubmit: async (name) => {
        const safe = name.replace(/[\\/:*?"<>|]/g, "_").slice(0, 80);
        if (!safe) return;
        if (!isRootFolder(normalizePath(dir))) await ctx.app.vault.createFolder(normalizePath(dir)).catch(() => {});
        const target = normalizePath(`${dir}/${safe}.md`);
        if (ctx.app.vault.getAbstractFileByPath(target)) {
          new Notice(tr("common.aMemoWithThisNameAlready"));
          return;
        }
        const f = await ctx.app.vault.create(target, "");
        ctx.selectedMemo = f.path;
        ctx.memoPreview = false;
        ctx.render();
      },
    }).open();
  }
}

