<script lang="ts">
  // Body of the main view: the board of the current section and the floating detail drawer of the selected task
  import { untrack } from "svelte";
  import type { ShixuViewContext } from "./context.svelte";
  import MemoBoard from "./boards/MemoBoard.svelte";
  import DayBoard from "./boards/DayBoard.svelte";
  import KanbanBoard from "./boards/KanbanBoard.svelte";
  import ListBoard from "./boards/ListBoard.svelte";
  import MonthBoard from "./boards/MonthBoard.svelte";
  import QuadrantBoard from "./boards/QuadrantBoard.svelte";
  import RepeatBoard from "./boards/RepeatBoard.svelte";
  import ScheduleBoard from "./boards/ScheduleBoard.svelte";
  import SingleListBoard from "./boards/SingleListBoard.svelte";
  import StatsBoard from "./boards/StatsBoard.svelte";
  import UndatedBoard from "./boards/UndatedBoard.svelte";
  import WeekBoard from "./boards/WeekBoard.svelte";
  import { noPinnedLists } from "./boards/lists";
  import TaskDetail from "./task/TaskDetail.svelte";

  // @tg: implements:: [[openspec:main-view#Sections]]
  let { ctx }: { ctx: ShixuViewContext } = $props();

  let board: HTMLElement;

  const kanban = $derived.by(() => {
    void ctx.rev;
    return ctx.boardLayout() === "kanban" && !noPinnedLists(ctx);
  });

  const boardClass = $derived.by(() => {
    switch (ctx.section) {
      case "list":
        return kanban ? "" : "sx-single-col-board";
      case "single-list":
      case "undated":
      case "schedule":
      case "day":
      case "week":
        return "sx-single-col-board";
      case "month":
        return "sx-month-board";
      case "stats":
        return "sx-stats-board";
      default:
        return "";
    }
  });

  // Floating drawer-style detail panel of the selected task (doesn't squeeze the main view)
  const drawerShown = $derived(!!ctx.selectedId && ctx.section !== "memo" && ctx.section !== "stats" && !ctx.batchMode);
  const hit = $derived.by(() => {
    void ctx.rev;
    return drawerShown && ctx.selectedId ? ctx.store.find(ctx.selectedId) : null;
  });
  $effect(() => {
    if (drawerShown && !hit) ctx.selectedId = null;
  });

  // @tg: implements:: [[openspec:mobile#Detail drawer on phones]]
  function closeDrawer() {
    void ctx.flushPendingEdits().then(() => {
      ctx.selectedId = null;
    });
  }

  /** Scroll requested by date navigation: the month's selected day, this week's today card or the current hour */
  $effect(() => {
    void ctx.rev;
    const section = ctx.section;
    const month = ctx.needScrollMonthToSelected;
    const week = ctx.needScrollWeekToToday;
    const schedule = ctx.needScrollScheduleToNow;
    untrack(() => {
      // The calendar's selected day only scrolls within the feed, never pushing the heatmap calendar off screen
      if (section === "month" && month) {
        ctx.needScrollMonthToSelected = false;
        const stream = board.querySelector<HTMLElement>(".sx-month-stream");
        const targetDay = stream?.querySelector<HTMLElement>(`.sx-month-day-card[data-date="${ctx.monthSelectedDate}"]`);
        if (stream && targetDay) {
          const top = targetDay.offsetTop - Math.max(0, (stream.clientHeight - targetDay.offsetHeight) / 2);
          stream.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
        }
      }
      if (section === "week" && week) {
        ctx.needScrollWeekToToday = false;
        board.querySelector(".sx-day-card.is-today")?.scrollIntoView({ block: "center", behavior: "smooth" });
      }
      if (section === "schedule" && schedule) {
        ctx.needScrollScheduleToNow = false;
        board.querySelector(".sx-tl-row.is-now-hour")?.scrollIntoView({ block: "center", behavior: "smooth" });
      }
    });
  });
</script>

<div class="sx-body">
  <div class="sx-board {boardClass}" bind:this={board}>
    {#if ctx.section === "list"}
      {#if kanban}<KanbanBoard {ctx} />{:else}<ListBoard {ctx} />{/if}
    {:else if ctx.section === "single-list"}
      <SingleListBoard {ctx} />
    {:else if ctx.section === "undated"}
      <UndatedBoard {ctx} />
    {:else if ctx.section === "repeat"}
      <RepeatBoard {ctx} />
    {:else if ctx.section === "quadrant"}
      <QuadrantBoard {ctx} />
    {:else if ctx.section === "schedule"}
      <ScheduleBoard {ctx} />
    {:else if ctx.section === "month"}
      <MonthBoard {ctx} />
    {:else if ctx.section === "day"}
      <DayBoard {ctx} />
    {:else if ctx.section === "week"}
      <WeekBoard {ctx} />
    {:else if ctx.section === "memo"}
      <MemoBoard {ctx} />
    {:else if ctx.section === "stats"}
      <StatsBoard {ctx} />
    {/if}
  </div>
  {#if hit}
    <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
    <div class="sx-drawer-backdrop" onclick={closeDrawer}></div>
    {#key hit.task.id}
      <TaskDetail {ctx} list={hit.list} task={hit.task} />
    {/key}
  {/if}
</div>
