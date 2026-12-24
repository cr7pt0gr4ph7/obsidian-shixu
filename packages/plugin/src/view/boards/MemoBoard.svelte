<script lang="ts">
  // Memo board: Markdown notes in the memo folder, grouped by subfolder (drag to categorize), with an editor and preview (Ctrl/Cmd+E)
  import { TFile } from "obsidian";
  import { fmtDate } from "@quiet-tasks/utilities/dates";
  import { humanDate } from "@quiet-tasks/task-views/dateLabels";
  import { tr } from "@quiet-tasks/i18n";
  import { icon, longPress, tooltip } from "@quiet-tasks/ui-controls/attach";
  import { isCoarsePointer } from "@quiet-tasks/ui-controls/touch";
  import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
  import Empty from "@quiet-tasks/ui-controls/Empty.svelte";
  import { matchesName, parseQuery, withoutErrors } from "@quiet-tasks/task-query";
  import MemoEditor from "./MemoEditor.svelte";
  import { categoryLabel, memoCategories, memoCategory, moveMemoTo, openMemoMenu, promptNewCategory, promptNewMemo } from "./memo";

  // @tg: implements:: [[openspec:memos#Memo list]] {reviewed: "fp:a06580ea4e09"}
  let { ctx }: { ctx: QxViewContext } = $props();

  const files = $derived.by(() => {
    void ctx.rev;
    return ctx.store.memoFiles();
  });
  const categories = $derived(memoCategories(ctx, files));
  const shown = $derived.by(() => {
    // The words, phrases, regular expressions and groups of the query are tested against the name; operators count as matching
    const q = withoutErrors(parseQuery(ctx.memoQuery));
    return files
      .filter((f) => (ctx.memoFolder === null || memoCategory(ctx, f) === ctx.memoFolder) && matchesName(q, f.basename))
      .sort((a, b) => b.stat.mtime - a.stat.mtime);
  });
  const file = $derived(shown.find((f) => f.path === ctx.selectedMemo) ?? shown[0]);
  // The first memo is selected when none is
  $effect.pre(() => {
    if (file && ctx.selectedMemo !== file.path) ctx.selectedMemo = file.path;
  });

  let dragOver: string | null = $state(null);
  /** Path of the memo being dragged */
  let dragging: string | null = $state(null);

  async function selectCategory(value: string | null) {
    if (ctx.pendingMemoFlush) await ctx.pendingMemoFlush();
    ctx.memoFolder = value;
    ctx.selectedMemo = null;
    // Re-read the memo folder, like every other click on the board
    ctx.refresh();
  }

  async function selectMemo(f: TFile) {
    if (ctx.pendingMemoFlush) await ctx.pendingMemoFlush();
    ctx.selectedMemo = f.path;
    ctx.refresh();
  }

  function onDragOver(ev: DragEvent, value: string) {
    if (!ev.dataTransfer?.types.includes("text/qx-memo")) return;
    ev.preventDefault();
    dragOver = value;
  }

  // @tg: implements:: [[openspec:memos#Moving, opening and deleting memos]] {reviewed: "fp:a06580ea4e09"}
  async function onDrop(ev: DragEvent, value: string) {
    dragOver = null;
    const memoPath = ev.dataTransfer?.getData("text/qx-memo");
    if (!memoPath) return;
    ev.preventDefault();
    const f = ctx.app.vault.getAbstractFileByPath(memoPath);
    if (!(f instanceof TFile)) return;
    await moveMemoTo(ctx, f, value);
  }

  // @tg: implements:: [[openspec:memos#Memo menu]]
  function openMenu(ev: MouseEvent, f: TFile) {
    ev.preventDefault();
    ev.stopPropagation();
    openMemoMenu(ctx, ev, f, categories);
  }
</script>

{#snippet category(label: string, value: string | null, count: number)}
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
  <div
    class="qx-rail-item"
    class:is-active={ctx.memoFolder === value}
    class:is-drag-over={value !== null && dragOver === value}
    onclick={() => void selectCategory(value)}
    ondragover={value !== null ? (ev) => onDragOver(ev, value) : undefined}
    ondragleave={value !== null
      ? (ev) => {
          if (!ev.currentTarget.contains(ev.relatedTarget as Node | null)) dragOver = null;
        }
      : undefined}
    ondrop={value !== null ? (ev) => void onDrop(ev, value) : undefined}
  >
    <span>{label}</span>
    <span class="qx-col-count">{count}</span>
  </div>
{/snippet}

<div class="qx-memo">
  <div class="qx-memo-side">
    {@render category(tr("common.all"), null, files.length)}
    {#each categories as c (c)}
      {@render category(categoryLabel(c), c, files.filter((x) => memoCategory(ctx, x) === c).length)}
    {/each}
    <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
    <div class="qx-rail-item qx-rail-add" onclick={() => promptNewCategory(ctx)}>{tr("view.newCategory")}</div>
  </div>

  <div class="qx-memo-list" data-scroll-key="memo:list">
    <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
    <div class="qx-memo-add" onclick={() => promptNewMemo(ctx)}>
      <span class="qx-btn-ic" {@attach icon("plus")}></span><span>{tr("common.newMemo")}</span>
    </div>
    {#each shown as f (f.path)}
      <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
      <div
        class="qx-memo-item"
        class:is-selected={ctx.selectedMemo === f.path}
        class:is-dragging={dragging === f.path}
        draggable={isCoarsePointer() ? undefined : "true"}
        ondragstart={(ev) => {
          ev.dataTransfer?.setData("text/qx-memo", f.path);
          if (ev.dataTransfer) ev.dataTransfer.effectAllowed = "move";
          dragging = f.path;
        }}
        ondragend={() => (dragging = null)}
        onclick={() => void selectMemo(f)}
        oncontextmenu={(ev) => openMenu(ev, f)}
        {@attach longPress((pos) => openMemoMenu(ctx, pos, f, categories))}
      >
        <div class="qx-memo-title">{f.basename}</div>
        <div class="qx-memo-meta">{categoryLabel(memoCategory(ctx, f)) + " · " + humanDate(fmtDate(new Date(f.stat.mtime)))}</div>
        <!-- svelte-ignore a11y_consider_explicit_label -->
        <button class="qx-memo-more" {@attach tooltip(tr("view.moreOptions"))} onclick={(ev) => openMenu(ev, f)} {@attach icon("ellipsis")}></button>
      </div>
    {:else}
      {#if ctx.memoQuery.trim()}<Empty text={tr("history.noMatches")} icon="search" />{:else}<Empty text={tr("view.noMemos")} />{/if}
    {/each}
  </div>

  <div class="qx-memo-detail">
    {#if file}
      {#key file.path}
        <MemoEditor {ctx} {file} categories={categories.filter((c) => c !== memoCategory(ctx, file))} />
      {/key}
    {:else}
      <Empty text={tr("view.selectOrCreateAMemo")} />
    {/if}
  </div>
</div>
