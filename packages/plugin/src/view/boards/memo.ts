// Memo board helpers: categories (subfolders of the memo folder), creating and moving memos
import { Menu, normalizePath, Notice, TFile, TFolder, type MenuItem } from "obsidian";
import { tr } from "../../i18n";
import { ConfirmModal } from "../modals/confirm";
import { TextPromptModal } from "../modals/prompt";
import { getFolder, isRootFolder } from "../../lists/folders";
import type { QxViewContext } from "../context.svelte";

/** Internal key for the memo root folder category (also compatible with legacy subfolders named "未分类") */
export const UNCATEGORIZED = "未分类";

/** Memo categories: memos in the root folder go under the internal key UNCATEGORIZED (see categoryLabel for the display name) */
// @tg: implements:: [[openspec:memos#Memo files and categories]]
export function memoCategory(ctx: QxViewContext, f: TFile): string {
  return f.parent?.path === ctx.store.memoFolder ? UNCATEGORIZED : f.parent?.name || UNCATEGORIZED;
}

export function categoryLabel(c: string): string {
  return c === UNCATEGORIZED ? tr("view.uncategorized") : c;
}

/** All categories: those of the memos and the (possibly empty) subfolders, "Uncategorized" last */
// @tg: implements:: [[openspec:memos#Memo categories]]
export function memoCategories(ctx: QxViewContext, files: TFile[]): string[] {
  const names = new Set<string>(files.map((f) => memoCategory(ctx, f)));
  const rootFolder = getFolder(ctx.app.vault, ctx.store.memoFolder);
  if (rootFolder) {
    for (const ch of rootFolder.children) {
      if (ch instanceof TFolder && ch.path !== ctx.store.folder) names.add(ch.name);
    }
  }
  return [...names].sort((a, b) => (a === UNCATEGORIZED ? 1 : b === UNCATEGORIZED ? -1 : a.localeCompare(b, "zh")));
}

/** Save pending edits of the open memo */
export async function flushMemo(ctx: QxViewContext) {
  if (ctx.pendingMemoFlush) {
    const fn = ctx.pendingMemoFlush;
    ctx.pendingMemoFlush = null;
    await fn();
  }
}

/** Write the open memo's pending edits; unlike `flushMemo`, its editor stays */
async function saveMemo(ctx: QxViewContext) {
  if (ctx.pendingMemoFlush) await ctx.pendingMemoFlush();
}

/** Move a memo to a category folder (created if needed); returns the new path */
async function moveMemo(ctx: QxViewContext, f: TFile, category: string): Promise<string> {
  const folder = ctx.store.memoFolder;
  const dir = category === UNCATEGORIZED ? folder : `${folder}/${category}`;
  const target = normalizePath(`${dir}/${f.name}`);
  await ctx.store.writes.track(async () => {
    if (!isRootFolder(normalizePath(dir))) await ctx.app.vault.createFolder(normalizePath(dir)).catch(() => {});
    if (target !== f.path) await ctx.app.fileManager.renameFile(f, target);
  });
  return target;
}

/** Move a memo to another category, naming it in a notice; a selected memo stays selected */
// @tg: implements:: [[openspec:memos#Moving, opening and deleting memos]]
export async function moveMemoTo(ctx: QxViewContext, f: TFile, category: string) {
  await saveMemo(ctx);
  const from = f.path;
  const target = await moveMemo(ctx, f, category);
  if (target === from) return;
  if (ctx.selectedMemo === from) ctx.selectedMemo = target;
  new Notice(tr("view.movedToCategory", { category: categoryLabel(category) }));
  ctx.refresh();
}

/** Open a memo in Obsidian's editor */
// @tg: implements:: [[openspec:memos#Moving, opening and deleting memos]]
export async function openMemoNote(ctx: QxViewContext, f: TFile) {
  await saveMemo(ctx);
  ctx.openFile(f.path);
}

/**
 * Rename a memo's file, with characters not allowed in file names replaced; returns whether it was renamed (not to the
 * name of another memo, which a notice says)
 */
// @tg: implements:: [[openspec:memos#Editing memos]]
export async function renameMemo(ctx: QxViewContext, f: TFile, name: string): Promise<boolean> {
  const v = name.trim().replace(/[\\/:*?"<>|]/g, "_");
  if (!v || v === f.basename) return false;
  const parentPath = f.parent ? f.parent.path : "";
  const target = normalizePath(parentPath ? `${parentPath}/${v}.md` : `${v}.md`);
  if (ctx.app.vault.getAbstractFileByPath(target)) {
    new Notice(tr("common.aMemoWithThisNameAlready"));
    return false;
  }
  await saveMemo(ctx);
  const selected = ctx.selectedMemo === f.path;
  await ctx.store.writes.track(() => ctx.app.fileManager.renameFile(f, target));
  if (selected) ctx.selectedMemo = target;
  ctx.refresh();
  return true;
}

/** "Delete": move a memo to the trash after confirmation */
// @tg: implements:: [[openspec:memos#Moving, opening and deleting memos]]
export function confirmDeleteMemo(ctx: QxViewContext, f: TFile) {
  new ConfirmModal(ctx.app, {
    title: tr("view.deleteMemo"),
    message: tr("view.deleteTheMemo", { basename: f.basename }),
    confirmText: tr("common.delete"),
    danger: true,
    onConfirm: async () => {
      await saveMemo(ctx);
      const selected = ctx.selectedMemo === f.path;
      await ctx.store.writes.track(() => ctx.app.fileManager.trashFile(f));
      if (selected) ctx.selectedMemo = null;
      ctx.refresh();
      new Notice(tr("common.deleted"));
    },
  }).open();
}

/** The menu of a memo in the list: right-click, its `⋯` button or a long press */
// @tg: implements:: [[openspec:memos#Memo menu]]
// @tg: implements:: [[decisions#Menu button for every context menu]]
export function openMemoMenu(ctx: QxViewContext, ev: MouseEvent | { x: number; y: number }, f: TFile, categories: string[]) {
  const menu = new Menu();
  menu.addItem((m) => m.setTitle(tr("view.openNote")).setIcon("file-text").onClick(() => void openMemoNote(ctx, f)));
  menu.addItem((m) =>
    m.setTitle(tr("view.renameMemo")).setIcon("pencil").onClick(() => {
      new TextPromptModal(ctx.app, { title: tr("view.renameMemo"), initial: f.basename, onSubmit: async (name) => void (await renameMemo(ctx, f, name)) }).open();
    })
  );
  const others = categories.filter((c) => c !== memoCategory(ctx, f));
  if (others.length) {
    menu.addItem((m) => {
      m.setTitle(tr("view.moveToCategoryMenu")).setIcon("folder-input");
      const sub = (m as MenuItem & { setSubmenu?: () => Menu }).setSubmenu?.();
      for (const c of sub ? others : []) sub!.addItem((s) => s.setTitle(categoryLabel(c)).onClick(() => void moveMemoTo(ctx, f, c)));
    });
  }
  menu.addSeparator();
  menu.addItem((m) => m.setTitle(tr("common.delete")).setIcon("trash-2").onClick(() => confirmDeleteMemo(ctx, f)));
  if ("pageX" in ev) menu.showAtMouseEvent(ev);
  else menu.showAtPosition(ev);
}

// @tg: implements:: [[openspec:memos#Creating memos and categories]]
export function promptNewCategory(ctx: QxViewContext) {
  new TextPromptModal(ctx.app, {
    title: tr("view.newMemoCategory"),
    onSubmit: async (name) => {
      const safe = name.replace(/[\\/:*?"<>|]/g, "_");
      await ctx.app.vault.createFolder(normalizePath(`${ctx.store.memoFolder}/${safe}`)).catch(() => {});
      ctx.memoFolder = safe;
      ctx.selectedMemo = null;
      ctx.refresh();
    },
  }).open();
}

// @tg: implements:: [[openspec:memos#Creating memos and categories]] {reviewed: "fp:bf58f78d353f"}
export function promptNewMemo(ctx: QxViewContext) {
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
      const f = await ctx.store.writes.track(() => ctx.app.vault.create(target, ""));
      ctx.selectedMemo = f.path;
      ctx.memoPreview = false;
      ctx.refresh();
    },
  }).open();
}
