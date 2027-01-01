<script lang="ts">
  // "Waiting for" board: one card per person that open tasks and subtasks wait for, the longest waiting person first
  import { tr } from "@quiet-tasks/i18n";
  import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
  import { reportBoardTasks } from "#obsidian-plugin/view/searchMatches.svelte.js";
  import MatchesElsewhere from "#obsidian-plugin/view/MatchesElsewhere.svelte";
  import { icon } from "@quiet-tasks/ui-controls/attach";
  import Empty from "@quiet-tasks/ui-controls/Empty.svelte";
  import TaskGroup from "#obsidian-plugin/view/task/TaskGroup.svelte";
  import SelectAll from "#obsidian-plugin/view/task/SelectAll.svelte";
  import { batchHead } from "#obsidian-plugin/view/task/batchSelect";
  import SectionAdd from "#obsidian-plugin/view/SectionAdd.svelte";
  import { openCardMenu } from "#obsidian-plugin/view/widgets";
  import BatchChip from "#obsidian-plugin/view/task/BatchChip.svelte";
  import { groupRowIds } from "#obsidian-plugin/view/task/group";
  import { emptyState, listRef, matchesFilters } from "#obsidian-plugin/view/filters";
  import { matchesDeep } from "@quiet-tasks/task-query";
  import { personDrop } from "#obsidian-plugin/view/task/dragDrop";
  import { waitingCards } from "#obsidian-plugin/view/task/waiting";
  import { hostSupports } from "#obsidian-plugin/hostFeatures";

  // @tg: implements:: [[openspec:waiting-for#Waiting for board]] {reviewed: "fp:34eeddf9ecc6"}
  // @tg: implements:: [[openspec:waiting-for#Waiting for board on phones]] {reviewed: "fp:34eeddf9ecc6"}
  // @tg: implements:: [[openspec:main-view#Sections]] {reviewed: "fp:34eeddf9ecc6"}
  // @tg: implements:: [[openspec:waiting-for#Dragging in Waiting for]]
  let { ctx }: { ctx: QxViewContext } = $props();

  const cards = $derived.by(() => {
    void ctx.rev;
    // The chosen context and the list and tag filters apply as on the other boards, through the top-level task; the
    // search looks at the waiting task itself
    return waitingCards(
      ctx,
      (t, l, top) => matchesFilters(ctx, top, l.name) && (!ctx.searching || matchesDeep(ctx.compiledQuery, t, listRef(ctx, l.name), { subtask: t !== top, root: top }))
    );
  });

  /** " · 3 tasks · oldest 9 days" after the person's name */
  function info(c: (typeof cards)[number]): string {
    const parts = [tr("view.waitingTaskCount", { count: c.open })];
    if (c.oldest !== null) parts.push(tr("view.waitingOldest", { count: c.oldest }));
    return parts.map((p) => ` · ${p}`).join("");
  }

  reportBoardTasks(() => ctx, () => cards.flatMap((c) => c.rows));
</script>

<div class="qx-stream-wrap qx-waiting-board" data-scroll-key="waiting:main">
  {#each cards as c (c.person.key)}
    {@const rowIds = groupRowIds(ctx, c.rows, `waiting:${c.person.key}`)}
    {@const onMenu = (ev: MouseEvent) => openCardMenu(ctx, ev, { rowIds })}
    <div class="qx-list-section qx-waiting-card" data-person={c.person.key} {@attach personDrop(ctx, c)}>
      <!-- svelte-ignore a11y_no_static_element_interactions -->
      <div class="qx-list-sec-head qx-waiting-card-head" oncontextmenu={onMenu} {@attach batchHead(ctx, () => rowIds)}>
        <SelectAll {ctx} ids={rowIds} />
        <span class="qx-col-head-ic" {@attach icon("hourglass")}></span>
        <span class="qx-col-name"
          >{#if c.person.path && hostSupports("openNotes")}<a class="qx-waiting-person internal-link" href={c.person.path} onclick={(ev) => {
                ev.preventDefault();
                ctx.openFile(c.person.path!);
              }}>{c.person.display}</a
            >{:else}<span class="qx-waiting-person">{c.person.display}</span>{/if}</span
        ><span class="qx-waiting-card-info">{info(c)}</span>
        <BatchChip {ctx} tasks={c.rows.map((r) => r.task)} />
        <SectionAdd onMore={onMenu} />
      </div>
      <div class="qx-list-sec-body">
        <TaskGroup {ctx} rows={c.rows} colKey="waiting:{c.person.key}" headers={false} />
      </div>
    </div>
  {:else}
    <Empty {...emptyState(ctx, tr("view.noWaitingTasks"))} />
  {/each}
  <MatchesElsewhere {ctx} />
</div>
