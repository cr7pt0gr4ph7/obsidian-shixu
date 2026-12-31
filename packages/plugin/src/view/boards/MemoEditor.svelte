<script lang="ts">
  import { tooltip } from "@quiet-tasks/ui-controls/attach";
  // Editor of one memo: title (renames the file), text area or Markdown preview, status line and actions
  import { Notice, type TFile } from "obsidian";
  import { onDestroy, untrack } from "svelte";
  import { lang, tr } from "@quiet-tasks/i18n";
  import { withShortcut } from "@quiet-tasks/ui-obsidian/shortcuts";
  import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
  import MarkdownPreview from "./MarkdownPreview.svelte";
  import { categoryLabel, confirmDeleteMemo, moveMemoTo, openMemoNote, renameMemo } from "./memo";
  import { fmtTime } from "@quiet-tasks/utilities/dates";
  import { changedFile, checksWrites, replaceText } from "@quiet-tasks/task-store/checkedWrites";
  import { freePath } from "@quiet-tasks/task-store/lists/undo";
  import { hostSupports } from "#obsidian-plugin/hostFeatures";

  // @tg: implements:: [[openspec:memos#Editing memos]] {reviewed: "fp:bc7bd68b6056"}
  let { ctx, file, categories }: { ctx: QxViewContext; file: TFile; categories: string[] } = $props();

  let content: string | null = $state(null);
  let status = $state(tr("view.memoSynced"));
  let dirty = false;
  /** The text the file had when it was last read or written here */
  let known = "";
  /** The save under way */
  let saving: Promise<void> = Promise.resolve();
  let closed = false;
  /** Goes up with each checked save that begins or ends: a text that was read across it may be older than the editor's */
  let saves = 0;
  let isSaving = false;
  /** Told about once, not with every attempt */
  let isFailureShown = false;
  let saveTimer: number | null = null;
  let textarea: HTMLTextAreaElement | undefined = $state();

  // (Re)load the file: initially and on store updates, unless there are unsaved edits or the text area has the focus
  $effect(() => {
    void ctx.rev;
    untrack(() => {
      if (dirty || (textarea && document.activeElement === textarea)) return;
      if (isSaving) return;
      const before = saves;
      ctx.app.vault.read(file).then(
        (txt) => {
          if (dirty || saves !== before) return;
          content = txt;
          known = txt;
        },
        () => {},
      );
    });
  });

  // @tg: implements:: [[openspec:localization#Language-aware text measures]] {reviewed: "fp:bc7bd68b6056"}
  const count = $derived.by(() => {
    const txt = content ?? "";
    // Count characters for Chinese, words for other languages
    return lang() === "zh" ? txt.replace(/\s/g, "").length : txt.trim() ? txt.trim().split(/\s+/).length : 0;
  });

  // @tg: implements:: [[openspec:memos#Editing memos]]
  async function flushSave() {
    if (saveTimer !== null) {
      window.clearTimeout(saveTimer);
      saveTimer = null;
    }
    if (!dirty || content === null) return;
    if (checksWrites(ctx.app.vault)) return (saving = saving.then(saveChecked));
    dirty = false;
    await ctx.app.vault.modify(file, content);
    status = tr("view.memoSaved", { hm: fmtTime(new Date()) });
  }

  /**
   * Save where other programs may have written the memo meanwhile: then what was typed goes into a memo of its own. What
   * can't be written stays in the editor, and is tried again until it is saved if the editor closed meanwhile
   */
  // @tg: implements:: [[decisions#Text replaces only the text it came from]]
  async function saveChecked(): Promise<void> {
    if (!dirty || content === null) return;
    const { vault } = ctx.app;
    const text = content;
    dirty = false;
    isSaving = true;
    saves++;
    try {
      await ctx.store.writes.track(() => replaceText(vault, file, known, text));
      known = text;
      isFailureShown = false;
      status = tr("view.memoSaved", { hm: fmtTime(new Date()) });
    } catch (err) {
      try {
        const gone = !vault.getAbstractFileByPath(file.path);
        const isChanged = changedFile(err) !== null || gone;
        // What never can be saved, e.g. in a file with another encoding, stays in the editor as long as there is one
        const isRefused = (err as { code?: unknown } | null)?.code === "denied";
        if (!isChanged && !(closed && isRefused)) throw err;
        const path = freePath(file.path, vault.getMarkdownFiles().map((f) => f.path));
        const copy = gone ? file.path : path === file.path ? file.path.replace(/\.md$/, " 2.md") : path;
        await vault.create(copy, text);
        new Notice(tr(isChanged ? "view.memoChanged" : "view.memoKept", { name: file.basename, copy: copy.slice(copy.lastIndexOf("/") + 1, -".md".length) }), 0);
        if (dirty || gone) return;
        const theirs = await vault.read(file);
        // With more typed meanwhile, the next save has to notice as well that the file is another
        if (dirty) return;
        known = theirs;
        content = theirs;
      } catch (reason) {
        dirty = true;
        content ??= text;
        status = tr("view.memoNotSaved");
        const refused = (reason as { code?: unknown } | null)?.code === "denied";
        const willRetry = closed && !refused;
        if (!willRetry || !isFailureShown) new Notice(tr(willRetry ? "view.memoSaveWaits" : "view.memoSaveFailed", { name: file.basename }), 10_000);
        if (!willRetry) return;
        isFailureShown = true;
        await ctx.store.writes.track(() => new Promise((resolve) => setTimeout(resolve, 3000)));
        return saveChecked();
      }
    } finally {
      isSaving = false;
      saves++;
    }
  }
  $effect.pre(() => {
    ctx.pendingMemoFlush = flushSave;
  });
  onDestroy(() => {
    closed = true;
    // Leaving the memo another way than through ctx.pendingMemoFlush (e.g. switching sections) still saves it
    if (dirty) void flushSave();
    if (ctx.pendingMemoFlush === flushSave) ctx.pendingMemoFlush = null;
  });

  function onInput(ev: Event) {
    content = (ev.currentTarget as HTMLTextAreaElement).value;
    dirty = true;
    status = tr("view.memoSaving");
    if (saveTimer !== null) window.clearTimeout(saveTimer);
    saveTimer = window.setTimeout(() => void flushSave(), 600);
  }

  async function rename(ev: Event) {
    const input = ev.currentTarget as HTMLInputElement;
    if (!(await renameMemo(ctx, file, input.value))) input.value = file.basename;
  }

  // @tg: implements:: [[openspec:memos#Preview]] {reviewed: "fp:bc7bd68b6056"}
  async function togglePreview() {
    await flushSave();
    ctx.memoPreview = !ctx.memoPreview;
  }

  // @tg: implements:: [[openspec:memos#Moving, opening and deleting memos]] {reviewed: "fp:bc7bd68b6056"}
  function move(ev: Event) {
    const category = (ev.currentTarget as HTMLSelectElement).value;
    if (category) void moveMemoTo(ctx, file, category);
  }
</script>

{#if content !== null}
  <div class="qx-memo-head">
    <input class="qx-detail-title" type="text" value={file.basename} onchange={(ev) => void rename(ev)} />
    <button class="qx-btn qx-btn-xs" {@attach tooltip(withShortcut(ctx.memoPreview ? tr("view.memoEdit") : tr("view.preview"), "Mod+E"))} onclick={() => void togglePreview()}>
      {ctx.memoPreview ? tr("view.memoEdit") : tr("view.preview")}
    </button>
  </div>
  {#if ctx.memoPreview}
    <div class="qx-memo-preview"><MarkdownPreview text={content} /></div>
  {:else}
    <textarea class="qx-memo-content" value={content} oninput={onInput} bind:this={textarea}></textarea>
  {/if}
  <div class="qx-memo-foot">
    <span class="qx-memo-status">{tr("view.memoLength", { count, status })}</span>
    <div class="qx-detail-btns">
      {#if categories.length}
        <select class="qx-btn" onchange={move}>
          <option value="">{tr("view.moveToCategory")}</option>
          {#each categories as c (c)}
            <option value={c}>{categoryLabel(c)}</option>
          {/each}
        </select>
      {/if}
      {#if hostSupports("openNotes")}
        <button class="qx-btn" onclick={() => void openMemoNote(ctx, file)}>{tr("view.openNote")}</button>
      {/if}
      <button class="qx-btn qx-btn-danger" onclick={() => confirmDeleteMemo(ctx, file)}>{tr("common.delete")}</button>
    </div>
  </div>
{/if}
