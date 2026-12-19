<script lang="ts">
  // "Matches in other views": compact, grayed out list of the tasks matching the search that the current board doesn't
  // show, below the board's cards (at the end of its `.sx-stream-wrap`, or below the board for boards without one).
  // Clicking a task opens it in the detail drawer
  import { humanDate } from "../parser/dates";
  import { tr } from "../i18n";
  import type { ShixuViewContext } from "./context.svelte";
  import { icon } from "./attach";
  import { otherMatches, otherMatchesListed, otherMatchesShown } from "./searchMatches.svelte";

  // @tg: implements:: [[openspec:main-view#Matches in other views]]
  let { ctx }: { ctx: ShixuViewContext } = $props();

  const rows = $derived.by(() => {
    void ctx.rev;
    if (!otherMatchesShown(ctx)) return [];
    return otherMatches(ctx).map(({ list, task }) => ({
      id: task.id,
      title: task.title,
      list: list.name,
      date: task.due ? humanDate(task.due) : "",
      status: task.status,
    }));
  });
  const shown = $derived(rows.slice(0, otherMatchesListed(rows.length)));

  /** "And N more": run the search in "All", without the tag filter and quick filters that would hide matches */
  // @tg: implements:: [[openspec:main-view#Matches in other views]]
  function showAll() {
    ctx.activeTag = null;
    ctx.quickFilter = "all";
    ctx.setSection("list");
  }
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
      <button class="sx-other-matches-more" onclick={showAll}>{tr("view.moreMatches", { n: rows.length - shown.length })}</button>
    {/if}
  </section>
{/if}
