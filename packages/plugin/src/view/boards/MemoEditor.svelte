<script lang="ts">
  import { tooltip } from "@quiet-tasks/ui-controls/attach";
  // Editor of one memo: title (renames the file), text area or Markdown preview, status line and actions
  import type { TFile } from "obsidian";
  import { onDestroy, untrack } from "svelte";
  import { lang, tr } from "@quiet-tasks/i18n";
  import { withShortcut } from "@quiet-tasks/ui-obsidian/shortcuts";
  import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
  import MarkdownPreview from "./MarkdownPreview.svelte";
  import { categoryLabel, confirmDeleteMemo, moveMemoTo, openMemoNote, renameMemo } from "./memo";
  import { fmtTime } from "@quiet-tasks/utilities/dates";
  import { hostSupports } from "#obsidian-plugin/hostFeatures";

  // @tg: implements:: [[openspec:memos#Editing memos]] {reviewed: "fp:96ac6b536ae9"}
  let { ctx, file, categories }: { ctx: QxViewContext; file: TFile; categories: string[] } = $props();

  let content: string | null = $state(null);
  let status = $state(tr("view.memoSynced"));
  let dirty = false;
  let saveTimer: number | null = null;
  let textarea: HTMLTextAreaElement | undefined = $state();

  // (Re)load the file: initially and on store updates, unless there are unsaved edits or the text area has the focus
  $effect(() => {
    void ctx.rev;
    untrack(() => {
      if (dirty || (textarea && document.activeElement === textarea)) return;
      ctx.app.vault.read(file).then(
        (txt) => {
          if (!dirty) content = txt;
        },
        () => {},
      );
    });
  });

  // @tg: implements:: [[openspec:localization#Language-aware text measures]] {reviewed: "fp:96ac6b536ae9"}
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
    dirty = false;
    await ctx.app.vault.modify(file, content);
    status = tr("view.memoSaved", { hm: fmtTime(new Date()) });
  }
  $effect.pre(() => {
    ctx.pendingMemoFlush = flushSave;
  });
  onDestroy(() => {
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

  // @tg: implements:: [[openspec:memos#Preview]] {reviewed: "fp:96ac6b536ae9"}
  async function togglePreview() {
    await flushSave();
    ctx.memoPreview = !ctx.memoPreview;
  }

  // @tg: implements:: [[openspec:memos#Moving, opening and deleting memos]]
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
