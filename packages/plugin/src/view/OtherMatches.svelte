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
  import MatchSection from "./MatchSection.svelte";
  import type { ListInfo, TaskNode } from "@quiet-tasks/task-parser/model";
  import { otherMatches, otherMatchesShown } from "./searchMatches.svelte";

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

  /** The task menu of a match, without shelving (My day and My week don't show the task) */
  // @tg: implements:: [[openspec:main-view#Matches in other views]]
  function openMenu(ev: MouseEvent | { x: number; y: number }, task: TaskNode, list: ListInfo) {
    if ("preventDefault" in ev) {
      ev.preventDefault();
      ev.stopPropagation();
    }
    openTaskMenu(ctx, ev, task, list, { shelf: false });
  }

  /** The header: run the search in "All", without the tag filter and quick filters that would hide matches */
  // @tg: implements:: [[openspec:main-view#Matches in other views]]
  function showAll() {
    ctx.activeTag = null;
    ctx.quickFilter = "all";
    ctx.setSection("all");
  }
</script>

<MatchSection {ctx} title={tr("view.otherMatches")} {rows} key={(r) => r.id} onHead={showAll}>
  {#snippet row(r)}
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
  {/snippet}
</MatchSection>
