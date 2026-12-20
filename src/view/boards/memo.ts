// Memo board helpers: categories (subfolders of the memo folder), creating and moving memos
import { normalizePath, Notice, TFile, TFolder } from "obsidian";
import { tr } from "../../i18n";
import { TextPromptModal } from "../modals/prompt";
import { getFolder, isRootFolder } from "../../store";
import type { ShixuViewContext } from "../context.svelte";

/** Internal key for the memo root folder category (also compatible with legacy subfolders named "未分类") */
export const UNCATEGORIZED = "未分类";

/** Memo categories: memos in the root folder go under the internal key UNCATEGORIZED (see categoryLabel for the display name) */
// @tg: implements:: [[openspec:memos#Memo files and categories]]
export function memoCategory(ctx: ShixuViewContext, f: TFile): string {
  return f.parent?.path === ctx.store.memoFolder ? UNCATEGORIZED : f.parent?.name || UNCATEGORIZED;
}

export function categoryLabel(c: string): string {
  return c === UNCATEGORIZED ? tr("view.uncategorized") : c;
}

/** All categories: those of the memos and the (possibly empty) subfolders, "Uncategorized" last */
// @tg: implements:: [[openspec:memos#Memo categories]]
export function memoCategories(ctx: ShixuViewContext, files: TFile[]): string[] {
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
export async function flushMemo(ctx: ShixuViewContext) {
  if (ctx.pendingMemoFlush) {
    const fn = ctx.pendingMemoFlush;
    ctx.pendingMemoFlush = null;
    await fn();
  }
}

/** Move a memo to a category folder (created if needed); returns the new path */
export async function moveMemo(ctx: ShixuViewContext, f: TFile, category: string): Promise<string> {
  const folder = ctx.store.memoFolder;
  const dir = category === UNCATEGORIZED ? folder : `${folder}/${category}`;
  const target = normalizePath(`${dir}/${f.name}`);
  await ctx.store.writes.track(async () => {
    if (!isRootFolder(normalizePath(dir))) await ctx.app.vault.createFolder(normalizePath(dir)).catch(() => {});
    if (target !== f.path) await ctx.app.fileManager.renameFile(f, target);
  });
  return target;
}

// @tg: implements:: [[openspec:memos#Creating memos and categories]]
export function promptNewCategory(ctx: ShixuViewContext) {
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
export function promptNewMemo(ctx: ShixuViewContext) {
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
