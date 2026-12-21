<script lang="ts">
  import { tooltip } from "../attach";
  // Editor of one memo: title (renames the file), text area or Markdown preview, status line and actions
  import { normalizePath, Notice, type TFile } from "obsidian";
  import { onDestroy, untrack } from "svelte";
  import { lang, tr } from "../../i18n";
  import { withShortcut } from "../shortcuts";
  import { ConfirmModal } from "../modals/confirm";
  import type { ShixuViewContext } from "../context.svelte";
  import MarkdownPreview from "./MarkdownPreview.svelte";
  import { categoryLabel, moveMemo } from "./memo";

  // @tg: implements:: [[openspec:memos#Editing memos]] {reviewed: "fp:96ac6b536ae9"}
  let { ctx, file, categories }: { ctx: ShixuViewContext; file: TFile; categories: string[] } = $props();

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
    const now = new Date();
    const hm = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    status = tr("view.memoSaved", { hm });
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
    const v = input.value.trim().replace(/[\\/:*?"<>|]/g, "_");
    if (!v || v === file.basename) {
      input.value = file.basename;
      return;
    }
    const parentPath = file.parent ? file.parent.path : "";
    const target = normalizePath(parentPath ? `${parentPath}/${v}.md` : `${v}.md`);
    if (ctx.app.vault.getAbstractFileByPath(target)) {
      new Notice(tr("common.aMemoWithThisNameAlready"));
      input.value = file.basename;
      return;
    }
    await flushSave();
    await ctx.store.writes.track(() => ctx.app.fileManager.renameFile(file, target));
    ctx.selectedMemo = target;
    ctx.refresh();
  }

  // @tg: implements:: [[openspec:memos#Preview]] {reviewed: "fp:96ac6b536ae9"}
  async function togglePreview() {
    await flushSave();
    ctx.memoPreview = !ctx.memoPreview;
  }

  // @tg: implements:: [[openspec:memos#Moving, opening and deleting memos]] {reviewed: "fp:96ac6b536ae9"}
  async function move(ev: Event) {
    const sel = ev.currentTarget as HTMLSelectElement;
    if (!sel.value) return;
    await flushSave();
    const from = file.path;
    const target = await moveMemo(ctx, file, sel.value);
    ctx.selectedMemo = target;
    if (target !== from) new Notice(tr("view.movedToCategory", { category: categoryLabel(sel.value) }));
    ctx.refresh();
  }

  // @tg: implements:: [[openspec:memos#Moving, opening and deleting memos]]
  async function openNote() {
    await flushSave();
    ctx.openFile(file.path);
  }

  // @tg: implements:: [[openspec:memos#Moving, opening and deleting memos]]
  function remove() {
    new ConfirmModal(ctx.app, {
      title: tr("view.deleteMemo"),
      message: tr("view.deleteTheMemo", { basename: file.basename }),
      confirmText: tr("common.delete"),
      danger: true,
      onConfirm: async () => {
        dirty = false;
        if (saveTimer !== null) window.clearTimeout(saveTimer);
        await ctx.store.writes.track(() => ctx.app.fileManager.trashFile(file));
        ctx.selectedMemo = null;
        ctx.refresh();
        new Notice(tr("common.deleted"));
      },
    }).open();
  }
</script>

{#if content !== null}
  <div class="sx-memo-head">
    <input class="sx-detail-title" type="text" value={file.basename} onchange={(ev) => void rename(ev)} />
    <button class="sx-btn sx-btn-xs" {@attach tooltip(withShortcut(ctx.memoPreview ? tr("view.memoEdit") : tr("view.preview"), "Mod+E"))} onclick={() => void togglePreview()}>
      {ctx.memoPreview ? tr("view.memoEdit") : tr("view.preview")}
    </button>
  </div>
  {#if ctx.memoPreview}
    <div class="sx-memo-preview"><MarkdownPreview text={content} /></div>
  {:else}
    <textarea class="sx-memo-content" value={content} oninput={onInput} bind:this={textarea}></textarea>
  {/if}
  <div class="sx-memo-foot">
    <span class="sx-memo-status">{tr("view.memoLength", { count, status })}</span>
    <div class="sx-detail-btns">
      {#if categories.length}
        <select class="sx-btn" onchange={(ev) => void move(ev)}>
          <option value="">{tr("view.moveToCategory")}</option>
          {#each categories as c (c)}
            <option value={c}>{categoryLabel(c)}</option>
          {/each}
        </select>
      {/if}
      <button class="sx-btn" onclick={() => void openNote()}>{tr("view.openNote")}</button>
      <button class="sx-btn sx-btn-danger" onclick={remove}>{tr("common.delete")}</button>
    </div>
  </div>
{/if}
