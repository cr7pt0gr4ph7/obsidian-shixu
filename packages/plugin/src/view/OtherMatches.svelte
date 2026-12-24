<script lang="ts">
  import { isCompletedStatus, isFailedStatus, isOpenStatus } from "#obsidian-plugin/statuses";
  // "Matches in other views": compact, grayed out list of the tasks matching the search that the current board doesn't
  // show, below the board's cards (at the end of its `.qx-stream-wrap`, or below the board for boards without one).
  // Clicking a task opens it in the detail drawer; right-clicking or long-pressing it opens the task menu. Clicking
  // the header runs the search in "All"; clicking "and N more" lists more of the matches
  import { humanDate } from "@quiet-tasks/task-views/dateLabels";
  import { tr } from "@quiet-tasks/i18n";
  import type { QxViewContext } from "./context.svelte";
  import { icon, longPress } from "@quiet-tasks/ui-controls/attach";
  import { openTaskMenu } from "./task/row";
  import type { ListInfo, TaskNode } from "@quiet-tasks/task-parser/model";
  import { otherMatches, otherMatchesListed, otherMatchesListedMore, otherMatchesShown } from "./searchMatches.svelte";

  // @tg: implements:: [[openspec:main-view#Matches in other views]]
  let { ctx }: { ctx: QxViewContext } = $props();

  const rows = $derived.by(() => {
    void ctx.rev;
    if (!otherMatchesShown(ctx)) return [];
    return otherMatches(ctx).map(({ list, task }) => ({
      id: task.id,
      title: task.title,
      listName: list.name,
      date: task.due ? humanDate(task.due) : "",
      status: task.status,
      task,
      listInfo: list,
    }));
  });
  /** The board and search the matches are listed for: "and N more" lists more of them until either changes */
  const listKey = $derived(`${ctx.section}\n${ctx.query.trim().toLowerCase()}`);
  /** How many matches "and N more" made listed, and for which board and search */
  let expanded = $state<{ key: string; listed: number } | null>(null);
  const listed = $derived(
    expanded?.key === listKey ? Math.min(expanded.listed, rows.length) : otherMatchesListed(rows.length)
  );
  const shown = $derived(rows.slice(0, listed));

  /** The task menu of a match, without shelving (My day and My week don't show the task) */
  // @tg: implements:: [[openspec:main-view#Matches in other views]]
  function openMenu(ev: MouseEvent | { x: number; y: number }, task: TaskNode, list: ListInfo) {
    if ("preventDefault" in ev) {
      ev.preventDefault();
      ev.stopPropagation();
    }
    openTaskMenu(ctx, ev, task, list, { shelf: false });
  }

  /** "And N more": list 5 more matches while at least 10 are left, otherwise all of them */
  // @tg: implements:: [[openspec:main-view#Matches in other views]]
  function listMore() {
    expanded = { key: listKey, listed: otherMatchesListedMore(listed, rows.length) };
  }

  /** The header: run the search in "All", without the tag filter and quick filters that would hide matches */
  // @tg: implements:: [[openspec:main-view#Matches in other views]]
  function showAll() {
    ctx.activeTag = null;
    ctx.quickFilter = "all";
    ctx.setSection("all");
  }
</script>

{#if rows.length}
  <section class="qx-other-matches" aria-label={tr("view.otherMatches")}>
    <button class="qx-other-matches-head" onclick={showAll}>
      <span>{tr("view.otherMatches")}</span>
      <span class="qx-other-matches-count">{rows.length}</span>
    </button>
    <ul class="qx-other-matches-list">
      {#each shown as r (r.id)}
        <li>
          <button
            class="qx-other-match"
            class:is-done={!isOpenStatus(r.status)}
            data-task-id={r.id}
            onclick={() => {
              ctx.selectedId = r.id;
            }}
            oncontextmenu={(ev) => openMenu(ev, r.task, r.listInfo)}
            {@attach longPress((pos) => openMenu(pos, r.task, r.listInfo))}
          >
            <span class="qx-other-match-ic" {@attach icon(isCompletedStatus(r.status) ? "check-circle-2" : isFailedStatus(r.status) ? "x-circle" : "circle")}></span>
            <span class="qx-other-match-title">{r.title}</span>
            <span class="qx-other-match-meta">{r.listName}{r.date ? ` · ${r.date}` : ""}</span>
          </button>
        </li>
      {/each}
    </ul>
    {#if rows.length > shown.length}
      <button class="qx-other-matches-more" onclick={listMore}>{tr("view.moreMatches", { n: rows.length - shown.length })}</button>
    {/if}
  </section>
{/if}
