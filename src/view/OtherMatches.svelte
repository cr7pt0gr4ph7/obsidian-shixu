<script lang="ts">
  // "Matches in other views": compact, grayed out list of the tasks matching the search outside the current board,
  // shown below the cards of a board that has no task for the search (at the end of its `.sx-stream-wrap`, or below
  // the board for boards without one). Clicking a task opens it in the detail drawer
  import { humanDate } from "../parser/dates";
  import { tr } from "../i18n";
  import type { ShixuViewContext } from "./context.svelte";
  import { icon } from "./attach";
  import { noBoardMatches, OTHER_MATCHES_LIMIT, otherMatches } from "./searchMatches.svelte";

  // @tg: implements:: [[openspec:main-view#Matches in other views]]
  let { ctx }: { ctx: ShixuViewContext } = $props();

  const rows = $derived.by(() => {
    void ctx.rev;
    if (!noBoardMatches(ctx)) return [];
    return otherMatches(ctx).map(({ list, task }) => ({
      id: task.id,
      title: task.title,
      list: list.name,
      date: task.due ? humanDate(task.due) : "",
      status: task.status,
    }));
  });
  const shown = $derived(rows.slice(0, OTHER_MATCHES_LIMIT));
</script>

{#if rows.length}
  <section class="sx-other-matches" aria-label={tr("view.otherMatches")}>
    <div class="sx-other-matches-head">
      <span>{tr("view.otherMatches")}</span>
      <span class="sx-other-matches-count">{rows.length}</span>
    </div>
    <ul class="sx-other-matches-list">
      {#each shown as r (r.id)}
        <li>
          <button
            class="sx-other-match"
            class:is-done={r.status !== " "}
            data-task-id={r.id}
            onclick={() => {
              ctx.selectedId = r.id;
            }}
          >
            <span class="sx-other-match-ic" {@attach icon(r.status === "x" ? "check-circle-2" : r.status === "-" ? "x-circle" : "circle")}></span>
            <span class="sx-other-match-title">{r.title}</span>
            <span class="sx-other-match-meta">{r.list}{r.date ? ` · ${r.date}` : ""}</span>
          </button>
        </li>
      {/each}
    </ul>
    {#if rows.length > shown.length}
      <div class="sx-other-matches-more">{tr("view.moreMatches", { n: rows.length - shown.length })}</div>
    {/if}
  </section>
{/if}
