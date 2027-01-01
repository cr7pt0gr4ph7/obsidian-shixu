<script lang="ts">
  // The board of "All" and of a list, in the chosen layout (List, Board or Matrix) and grouping
  import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
  import ColumnBoard from "./ColumnBoard.svelte";
  import KanbanBoard from "./KanbanBoard.svelte";
  import ListBoard from "./ListBoard.svelte";
  import QuadrantBoard from "./QuadrantBoard.svelte";
  import SingleListBoard from "./SingleListBoard.svelte";

  let { ctx }: { ctx: QxViewContext } = $props();

  const mode = $derived.by(() => {
    void ctx.rev;
    return { layout: ctx.boardLayout(), grouping: ctx.grouping(), list: ctx.shownList() };
  });
</script>

<!-- @tg: implements:: [[openspec:list-boards#Grouping choice]] -->
{#if mode.layout === "matrix"}
  <QuadrantBoard {ctx} />
{:else if mode.grouping === "status"}
  <ColumnBoard {ctx} stacked={mode.layout === "list"} />
{:else if mode.layout === "kanban"}
  <KanbanBoard {ctx} list={mode.list} />
{:else if ctx.section === "all"}
  <ListBoard {ctx} />
{:else}
  <SingleListBoard {ctx} />
{/if}
