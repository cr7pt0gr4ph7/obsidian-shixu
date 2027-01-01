<script lang="ts">
  import { statusMark } from "#obsidian-plugin/view/task/statusMenu";
  import { isCompletedStatus, isFailedStatus, isOpenStatus } from "#obsidian-plugin/statuses";
  // Timeline: the board layout of "My day" and "My week". One column per day under a heading, an "All day" strip of
  // chips and multi-day bars, and one row per hour from 07:00 to 23:00 whose height follows its fullest cell. The
  // board scrolls sideways when the columns need more than its width; the hour labels and headings stay in place
  import { tr } from "@quiet-tasks/i18n";
  import { doneArea, doneIconHint } from "@quiet-tasks/task-views/today";
  import { pad } from "@quiet-tasks/utilities/dates";
  import { listColorClass, listColorVar } from "@quiet-tasks/task-store/lists/appearance";
  import type { TaskHit } from "@quiet-tasks/task-parser/model";
  import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
  import MatchesElsewhere from "#obsidian-plugin/view/MatchesElsewhere.svelte";
  import ColCount from "#obsidian-plugin/view/ColCount.svelte";
  import SectionAdd from "#obsidian-plugin/view/SectionAdd.svelte";
  import { openCardMenu } from "#obsidian-plugin/view/widgets";
  import { longPress, tooltip } from "@quiet-tasks/ui-controls/attach";
  import { openTaskMenu } from "#obsidian-plugin/view/task/row";
  import TaskCircle from "#obsidian-plugin/view/task/TaskCircle.svelte";
  import { pasteFromClipboard } from "#obsidian-plugin/view/task/clipboard";
  import { timelineDrag, timelineDropTarget } from "#obsidian-plugin/view/task/dragDrop";
  import { buildTimeline, FIRST_HOUR, LAST_HOUR, STRIP_CHIP_LIMIT, type TimelineDay } from "./timeline";
  import ShelfCard from "./ShelfCard.svelte";
  import EventRow from "#obsidian-plugin/view/calendar/EventRow.svelte";

  type Item = TaskHit & { id: string; color: string; status: string; time: string | null; title: string };

  // @tg: implements:: [[openspec:planning-boards#Timeline columns]]
  // @tg: implements:: [[openspec:planning-boards#Timeline in narrow panes]]
  let { ctx, days }: { ctx: QxViewContext; days: TimelineDay[] } = $props();

  const data = $derived.by(() => {
    void ctx.rev;
    const item = (r: TaskHit): Item => ({
      list: r.list,
      task: r.task,
      id: r.task.id,
      color: ctx.store.colorOf(r.list.name),
      status: r.task.status,
      time: r.task.time,
      title: r.task.title,
    });
    return buildTimeline(days.map((day) => ({ d: day.d, rows: day.rows.map(item) })));
  });

  // @tg: implements:: [[openspec:planning-boards#All-day strip]]
  const limited = $derived(days.length > 1 && !ctx.timelineStripExpanded);
  const canCollapse = $derived(days.length > 1 && ctx.timelineStripExpanded && data.columns.some((c) => c.chips.length > STRIP_CHIP_LIMIT));

  // @tg: implements:: [[openspec:planning-boards#Current time in the timeline]]
  const now = $derived.by(() => {
    void ctx.rev;
    const n = new Date(ctx.clock);
    return { hour: n.getHours(), top: `${Math.round((n.getMinutes() / 60) * 1000) / 10}%` };
  });

  const hours = Array.from({ length: LAST_HOUR - FIRST_HOUR + 1 }, (_, i) => FIRST_HOUR + i);
  const cols = $derived(`repeat(${days.length}, minmax(var(--qx-tlb-col-min), 1fr))`);

  // @tg: implements:: [[openspec:planning-boards#Timeline clicks]]
  function addAt(ev: MouseEvent, d: string, hour: number | null) {
    if (ev.target !== ev.currentTarget) return;
    ctx.openContextAddModal(hour === null ? { dateStr: d } : { dateStr: d, timeStr: `${pad(hour)}:00` });
  }

  function select(ev: MouseEvent, id: string) {
    ev.stopPropagation();
    ctx.selectedId = id;
  }

  // @tg: implements:: [[openspec:planning-boards#Task menu in the timeline]]
  function openMenu(ev: MouseEvent, it: Item) {
    ev.preventDefault();
    ev.stopPropagation();
    openTaskMenu(ctx, ev, it.task, it.list);
  }

  function onItemKey(ev: KeyboardEvent, id: string) {
    if (ev.key === "Enter" && ev.target === ev.currentTarget) {
      ev.preventDefault();
      ctx.selectedId = id;
    }
  }

  /** The day of a bar that was pressed last: the day it is dragged from */
  let pressedDay: string | null = null;

  /** The day a bar spanning the columns `first` to `last` is dragged from: the pressed one, else its first */
  function barDay(first: number, last: number): string {
    const spanned = data.columns.slice(first, last + 1).map((c) => c.d);
    return pressedDay && spanned.includes(pressedDay) ? pressedDay : spanned[0];
  }

  /** A day's title that breaks only after " ·", so that a narrow column keeps the date in one piece */
  function headTitle(title: string): string {
    return title
      .split(" · ")
      .map((part) => part.replaceAll(" ", "\u00a0"))
      .join("\u00a0· ");
  }

  /**
   * While a task is dragged the bars let the pointer through to the days of the strip below them, which take the drop.
   * Set right after the drag has started: a dragged element that stops taking the pointer any earlier ends the drag
   */
  // @tg: implements:: [[openspec:planning-boards#Timeline drops]] {reviewed: "fp:f5642207e512"}
  let dragging = $state(false);

  /** Mark the whole day of the strip while a task is dragged over its chips */
  const stripLayer = (i: number) => (el: HTMLElement) => el.parentElement?.querySelector<HTMLElement>(`:scope > .qx-tlb-strip-day[data-col="${i}"]`) ?? null;
</script>

{#snippet itemBody(it: Item, showTime: boolean, day?: string)}
  <TaskCircle {ctx} id={it.id} status={it.status} color={it.color} area={day ? doneArea(it.task, day) : null} hint={day ? doneIconHint(it.task, day) : null} />
  {#if showTime && it.time}<span class="qx-tlb-time">{it.time}</span>{/if}
  <span class="qx-tlb-title">{it.title}</span>
  <!-- svelte-ignore a11y_consider_explicit_label -->
  <button class="qx-tlb-more" {@attach tooltip(tr("view.moreOptions"))} onclick={(ev) => openMenu(ev, it)}></button>
{/snippet}

{#snippet item(it: Item, kind: "chip" | "event", day: string, order: number)}
  <div
    class="qx-tlb-item qx-tlb-{kind} {listColorClass(it.color)}"
    class:is-done={!isOpenStatus(it.status)}
    class:is-selected={ctx.selectedId === it.id}
    style:--qx-c={listColorVar(it.color)}
    data-id={it.id}
    data-nav-order={order}
    role="button"
    tabindex="0"
    {@attach tooltip(it.title)}
    onclick={(ev) => select(ev, it.id)}
    onkeydown={(ev) => onItemKey(ev, it.id)}
    oncontextmenu={(ev) => openMenu(ev, it)}
    {@attach longPress((pos) => openTaskMenu(ctx, pos, it.task, it.list))}
    {@attach timelineDrag(ctx, it.id, () => day)}
  >
    {@render itemBody(it, kind === "event", day)}
  </div>
{/snippet}

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
  class="qx-tlb"
  class:is-task-dragged={dragging}
  style:--qx-tlb-days={days.length}
  data-scroll-key="plan:timeline"
  ondragstartcapture={() => window.setTimeout(() => (dragging = true))}
  ondragendcapture={() => window.setTimeout(() => (dragging = false))}
  ondropcapture={() => window.setTimeout(() => (dragging = false))}
>
  <div class="qx-tlb-grid" style:grid-template-columns="var(--qx-tlb-label-w) {cols}">
    <div class="qx-tlb-corner"></div>
    {#each days as day (day.d)}
      {@const onAdd = () => ctx.openContextAddModal({ dateStr: day.d })}
      {@const onMenu = (ev: MouseEvent) => openCardMenu(ctx, ev, { onAdd, onPaste: () => void pasteFromClipboard(ctx, { card: { date: day.d } }) })}
      <!-- svelte-ignore a11y_no_static_element_interactions -->
      <div class="qx-tlb-head" class:is-today={day.isToday} data-date={day.d} oncontextmenu={onMenu} {@attach timelineDropTarget(ctx, day.d, "keep")}>
        <span class="qx-tlb-head-title">{headTitle(day.title)}</span>
        <ColCount n={day.open} />
        <SectionAdd title={tr("common.newTaskOn", { d: day.d })} {onAdd} onMore={onMenu} />
      </div>
    {/each}

    <div class="qx-tlb-strip-label">
      <span>{tr("view.allDay")}</span>
      {#if canCollapse}
        <button class="qx-tlb-less" onclick={() => (ctx.timelineStripExpanded = false)}>{tr("view.showLess")}</button>
      {/if}
    </div>
    <div class="qx-tlb-strip" style:grid-template-columns={cols}>
      {#each data.columns as col, i (col.d)}
        <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
        <div
          class="qx-tlb-strip-day"
          class:is-today={days[i]?.isToday}
          data-date={col.d}
          data-col={i}
          style:grid-column={i + 1}
          style:grid-row="1 / span {data.lanes + 1}"
          onclick={(ev) => addAt(ev, col.d, null)}
          {@attach timelineDropTarget(ctx, col.d, null)}
        ></div>
      {/each}
      {#each data.bars as bar, b (bar.row.id)}
        {@const it = bar.row}
        <div
          class="qx-tlb-item qx-tlb-bar {listColorClass(it.color)}"
          class:is-done={!isOpenStatus(it.status)}
          class:is-selected={ctx.selectedId === it.id}
          class:continues-before={bar.before}
          class:continues-after={bar.after}
          style:--qx-c={listColorVar(it.color)}
          style:grid-column="{bar.first + 1} / {bar.last + 2}"
          style:grid-row={bar.lane + 1}
          data-id={it.id}
          data-nav-order={bar.first * 10000 + b}
          role="button"
          tabindex="0"
          {@attach tooltip(it.title)}
          onclick={(ev) => select(ev, it.id)}
          onkeydown={(ev) => onItemKey(ev, it.id)}
          oncontextmenu={(ev) => openMenu(ev, it)}
          {@attach longPress((pos) => openTaskMenu(ctx, pos, it.task, it.list))}
          {@attach timelineDrag(ctx, it.id, () => barDay(bar.first, bar.last))}
        >
          <!-- The days the bar spans, to know which one a drag starts from -->
          <div class="qx-tlb-bar-days" aria-hidden="true">
            {#each data.columns.slice(bar.first, bar.last + 1) as c (c.d)}
              <!-- svelte-ignore a11y_no_static_element_interactions -->
              <span class="qx-tlb-bar-day" data-date={c.d} onmousedown={() => (pressedDay = c.d)}></span>
            {/each}
          </div>
          {#if bar.before}<span class="qx-tlb-cont" {@attach tooltip(tr("view.continuesBefore"))}>‹</span>{/if}
          {@render itemBody(it, false)}
          {#if bar.after}<span class="qx-tlb-cont" {@attach tooltip(tr("view.continuesAfter"))}>›</span>{/if}
        </div>
      {/each}
      {#each data.columns as col, i (col.d)}
        {@const shown = limited ? col.chips.slice(0, STRIP_CHIP_LIMIT) : col.chips}
        <div class="qx-tlb-chips" data-date={col.d} style:grid-column={i + 1} style:grid-row={data.lanes + 1} {@attach timelineDropTarget(ctx, col.d, null, { markEl: stripLayer(i) })}>
          {#each (days[i]?.events ?? []).filter((e) => e.hour === null) as e (e.key)}<EventRow {ctx} event={e} variant="chip" />{/each}
          {#each shown as it, j (it.id)}
            {@render item(it, "chip", col.d, i * 10000 + 100 + j)}
          {/each}
          {#if limited && col.chips.length > STRIP_CHIP_LIMIT}
            <button class="qx-tlb-more-chips" onclick={() => (ctx.timelineStripExpanded = true)}>
              {tr("view.moreChips", { n: col.chips.length - STRIP_CHIP_LIMIT })}
            </button>
          {/if}
        </div>
      {/each}
    </div>

    {#each hours as h, hi (h)}
      {@const nowHour = now.hour === h}
      <div class="qx-tlb-label" class:is-now-hour={nowHour && days.some((d) => d.isToday)}>{pad(h)}:00</div>
      {#each data.columns as col, i (col.d)}
        {@const today = days[i]?.isToday}
        <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
        <div
          class="qx-tlb-cell"
          class:is-today={today}
          class:is-now={today && nowHour}
          data-date={col.d}
          data-hour={h}
          onclick={(ev) => addAt(ev, col.d, h)}
          {@attach timelineDropTarget(ctx, col.d, h)}
        >
          {#if today && nowHour}<div class="qx-tlb-nowline" style:top={now.top}></div>{/if}
          <!-- Calendar events in the row of their start hour, before the tasks -->
          {#each (days[i]?.events ?? []).filter((e) => e.hour !== null && Math.max(FIRST_HOUR, Math.min(LAST_HOUR, e.hour)) === h) as e (e.key)}<EventRow {ctx} event={e} variant="slot" />{/each}
          {#each col.hours[hi].items as it, k (it.id)}
            {@render item(it, "event", col.d, i * 10000 + 1000 + hi * 100 + k)}
          {/each}
        </div>
      {/each}
    {/each}
  </div>
  <div class="qx-tlb-below">
    <ShelfCard {ctx} />
    <MatchesElsewhere {ctx} />
  </div>
</div>
