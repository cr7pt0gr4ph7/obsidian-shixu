<script lang="ts">
  // "Waiting for" board: one card per person that open tasks and subtasks wait for, the longest waiting person first
  import { tr } from "../../i18n";
  import type { QxViewContext } from "../context.svelte";
  import { reportBoardTasks } from "../searchMatches.svelte";
  import OtherMatches from "../OtherMatches.svelte";
  import { icon } from "../attach";
  import Empty from "../Empty.svelte";
  import TaskGroup from "../task/TaskGroup.svelte";
  import SelectAll from "../task/SelectAll.svelte";
  import BatchChip from "../task/BatchChip.svelte";
  import { groupRowIds } from "../task/group";
  import { emptyState, listRef, matchesFilters } from "../filters";
  import { matchesDeep } from "../../query";
  import { personDrop } from "../task/dragDrop";
  import { waitingCards } from "../task/waiting";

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
      (t, l, top) => matchesFilters(ctx, top, l.name) && (!ctx.searching || matchesDeep(ctx.compiledQuery, t, listRef(ctx, l.name)))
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
    <div class="qx-list-section qx-waiting-card" data-person={c.person.key} {@attach personDrop(ctx, c)}>
      <div class="qx-list-sec-head qx-waiting-card-head">
        <SelectAll {ctx} ids={groupRowIds(ctx, c.rows, `waiting:${c.person.key}`)} />
        <span class="qx-col-head-ic" {@attach icon("hourglass")}></span>
        <span class="qx-col-name"
          >{#if c.person.path}<a class="qx-waiting-person internal-link" href={c.person.path} onclick={(ev) => {
                ev.preventDefault();
                ctx.openFile(c.person.path!);
              }}>{c.person.display}</a
            >{:else}<span class="qx-waiting-person">{c.person.display}</span>{/if}</span
        ><span class="qx-waiting-card-info">{info(c)}</span>
        <BatchChip {ctx} tasks={c.rows.map((r) => r.task)} />
      </div>
      <div class="qx-list-sec-body">
        <TaskGroup {ctx} rows={c.rows} colKey="waiting:{c.person.key}" headers={false} />
      </div>
    </div>
  {:else}
    <Empty {...emptyState(ctx, tr("view.noWaitingTasks"))} />
  {/each}
  <OtherMatches {ctx} />
</div>
