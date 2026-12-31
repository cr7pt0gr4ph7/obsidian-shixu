<script lang="ts">
  // Body of the main view: the filter bar over the top of the board, the board of the current section and the
  // floating detail drawer of the selected task, or of the batch selection
  import { untrack } from "svelte";
  import type { QxViewContext } from "./context.svelte";
  import MemoBoard from "#obsidian-plugin/view/boards/MemoBoard.svelte";
  import DayBoard from "#obsidian-plugin/view/boards/DayBoard.svelte";
  import KanbanBoard from "#obsidian-plugin/view/boards/KanbanBoard.svelte";
  import ColumnBoard from "#obsidian-plugin/view/boards/ColumnBoard.svelte";
  import ListBoard from "#obsidian-plugin/view/boards/ListBoard.svelte";
  import MonthBoard from "#obsidian-plugin/view/boards/MonthBoard.svelte";
  import QuadrantBoard from "#obsidian-plugin/view/boards/QuadrantBoard.svelte";
  import RepeatBoard from "#obsidian-plugin/view/boards/RepeatBoard.svelte";
  import ScheduleBoard from "#obsidian-plugin/view/boards/ScheduleBoard.svelte";
  import SingleListBoard from "#obsidian-plugin/view/boards/SingleListBoard.svelte";
  import StatsBoard from "#obsidian-plugin/view/boards/StatsBoard.svelte";
  import GoalBoard from "#obsidian-plugin/view/goals/GoalBoard.svelte";
  import UndatedBoard from "#obsidian-plugin/view/boards/UndatedBoard.svelte";
  import WeekBoard from "#obsidian-plugin/view/boards/WeekBoard.svelte";
  import WaitingBoard from "#obsidian-plugin/view/boards/WaitingBoard.svelte";
  import DeletedBoard from "#obsidian-plugin/features/history/boards/DeletedBoard.svelte";
  import ActivityBoard from "#obsidian-plugin/features/history/boards/ActivityBoard.svelte";
  import BatchDetail from "#obsidian-plugin/view/task/BatchDetail.svelte";
  import TaskDetail from "#obsidian-plugin/view/task/TaskDetail.svelte";
  import MatchesElsewhere from "./MatchesElsewhere.svelte";
  import { boardHasStream, otherMatchesShown } from "./searchMatches.svelte";
  import FilterBar from "#obsidian-plugin/view/header/FilterBar.svelte";
  import { filterBarOverlay } from "#obsidian-plugin/view/header/overlay";
  import { rowSwipes } from "#obsidian-plugin/view/task/swipe";

  // @tg: implements:: [[openspec:main-view#Sections]] {reviewed: "fp:6ccf0d09d068"}
  let { ctx }: { ctx: QxViewContext } = $props();

  let board: HTMLElement;

  /** The layout of "All" or the shown list (List, Board or Matrix) and how its List or Board layout groups tasks */
  const mode = $derived.by(() => {
    void ctx.rev;
    return { layout: ctx.boardLayout(), grouping: ctx.grouping(), list: ctx.shownList() };
  });


  const timeline = $derived.by(() => {
    void ctx.rev;
    return ctx.planBoard();
  });

  const boardClass = $derived.by(() => {
    if (timeline) return "qx-timeline-board";
    switch (ctx.section) {
      case "all":
      case "single-list":
        if (mode.layout !== "list") return "";
      // falls through
      case "unscheduled":
      case "waiting":
      case "schedule":
      case "day":
      case "week":
        return "qx-single-col-board";
      case "month":
        return "qx-month-board";
      case "stats":
        return "qx-stats-board";
      case "goals":
        return "qx-single-col-board qx-goals-board";
      case "deleted":
      case "activity":
        return "qx-single-col-board qx-history-board";
      default:
        return "";
    }
  });

  // Swipes on task rows (touch devices, the setting on, not in batch mode): not in "My month" or on a timeline. Turning
  // them off detaches the recognizer, which moves a swiped row back and closes its tray
  // @tg: implements:: [[openspec:mobile#Where swipes apply]] {confidence: partial}
  const swipes = $derived.by(() => {
    void ctx.rev;
    return ctx.swipesOn() && ctx.section !== "month" && !timeline;
  });

  // A search lists the matches the board doesn't show, and the matching lists, below the board's cards: boards with a
  // `.qx-stream-wrap` show them at its end themselves, the others below the board
  // @tg: implements:: [[openspec:main-view#Matches in other views]]
  // @tg: implements:: [[openspec:main-view#Matching lists]] {confidence: partial}
  const belowBoard = $derived(otherMatchesShown(ctx) && !boardHasStream(ctx, mode.layout === "list" && mode.grouping === "list"));

  // Floating drawer-style detail panel of the selected task (doesn't squeeze the main view). Turning batch mode on
  // closes it, but "Edit details" in a row's menu opens it in batch mode too, over the kept selection. In
  // "Statistics" a task opens from the completed log, in "Activity" from the log; "Recently deleted" has none
  // @tg: implements:: [[openspec:task-rows#Edit details in batch mode]]
  // @tg: implements:: [[openspec:statistics-and-reports#Opening a task from the completed log]]
  // While the "What now?" screen is shown, the drawer opens above it, from the screen (see whatnow/WhatNow.svelte)
  const drawerShown = $derived(!!ctx.selectedId && !ctx.whatNow && ctx.section !== "memos" && ctx.section !== "deleted");
  const selectedHit = $derived.by(() => {
    void ctx.rev;
    return drawerShown && ctx.selectedId ? ctx.store.find(ctx.selectedId) : null;
  });
  const hit = $derived(ctx.detailId ? selectedHit : null);
  $effect(() => {
    if (drawerShown && !selectedHit) ctx.selectedId = null;
  });

  /**
   * Scroll today's card of "My day" or "My week" into view: centered when it fits in the board,
   * otherwise with its top at the top of the board (inside the board's padding)
   */
  // @tg: implements:: [[openspec:planning-boards#Scrolling to today]] {reviewed: "fp:4d8127031cea"}
  function scrollTodayIntoView() {
    const card = board.querySelector<HTMLElement>(".qx-day-card.is-today");
    if (!card) return;
    // Rows off screen skip their layout (`content-visibility: auto`) and measure as a placeholder height, then
    // change height once shown, e.g. while the smooth scroll passes over them. Lay out the rows of today's card
    // and of the cards above it for real while measuring and until two frames later, so that the browser
    // remembers their real height and the card stays where it was scrolled to
    const lines = [...board.querySelectorAll<HTMLElement>(".qx-task-line")].filter(
      (l) => card.contains(l) || l.compareDocumentPosition(card) & Node.DOCUMENT_POSITION_FOLLOWING
    );
    for (const l of lines) l.style.contentVisibility = "visible";
    const release = () => {
      for (const l of lines) l.style.contentVisibility = "";
    };
    if (typeof requestAnimationFrame === "function") requestAnimationFrame(() => requestAnimationFrame(release));
    else setTimeout(release);
    const style = getComputedStyle(board);
    const padTop = parseFloat(style.paddingTop) || 0;
    const padBottom = parseFloat(style.paddingBottom) || 0;
    const visible = board.clientHeight - padTop - padBottom;
    const cardTop = card.getBoundingClientRect().top - board.getBoundingClientRect().top + board.scrollTop;
    const height = card.getBoundingClientRect().height;
    const top = height <= visible ? cardTop - padTop - (visible - height) / 2 : cardTop - padTop;
    board.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
  }

  /**
   * Scroll the timeline to today's column and the current hour (or only to today's column outside the hours shown)
   */
  // @tg: implements:: [[openspec:planning-boards#Current time in the timeline]]
  function scrollTimelineToNow() {
    const target = board.querySelector<HTMLElement>(".qx-tlb-cell.is-now") ?? board.querySelector<HTMLElement>(".qx-tlb-head.is-today");
    target?.scrollIntoView({ block: "center", inline: "center", behavior: "smooth" });
  }

  // Another section or list starts at its top: every board is shown in the same scrolling element
  // @tg: implements:: [[openspec:main-view#Stable scroll and focus]] {confidence: partial, reviewed: "fp:d8e392b41ea0"}
  $effect(() => {
    void ctx.section;
    void ctx.activeListName;
    board.scrollTop = 0;
    board.scrollLeft = 0;
  });

  /** Scroll requested by date navigation: the month's selected day, today's day card or the current hour */
  $effect(() => {
    void ctx.rev;
    const section = ctx.section;
    const month = ctx.needScrollMonthToSelected;
    const todayCard = ctx.needScrollToToday;
    const schedule = ctx.needScrollScheduleToNow;
    untrack(() => {
      // The calendar's selected day only scrolls within the feed, never pushing the heatmap calendar off screen
      if (section === "month" && month) {
        ctx.needScrollMonthToSelected = false;
        const stream = board.querySelector<HTMLElement>(".qx-month-stream");
        const targetDay = stream?.querySelector<HTMLElement>(`.qx-month-day-card[data-date="${ctx.monthSelectedDate}"]`);
        if (stream && targetDay) {
          const top = targetDay.offsetTop - Math.max(0, (stream.clientHeight - targetDay.offsetHeight) / 2);
          stream.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
        }
      }
      if ((section === "day" || section === "week") && todayCard) {
        ctx.needScrollToToday = false;
        if (timeline) scrollTimelineToNow();
        else scrollTodayIntoView();
      }
      if (section === "schedule" && schedule) {
        ctx.needScrollScheduleToNow = false;
        board.querySelector(".qx-tl-row.is-now-hour")?.scrollIntoView({ block: "center", behavior: "smooth" });
      }
    });
  });
</script>

<div class="qx-body" class:has-other-matches={belowBoard}>
  <div class="qx-filterbar-overlay" {@attach filterBarOverlay(() => board)}><FilterBar {ctx} /></div>
  <div class="qx-board {boardClass}" bind:this={board} class:qx-row-swipes={swipes} {@attach swipes && rowSwipes(ctx)}>
    {#if ctx.section === "all" || ctx.section === "single-list"}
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
    {:else if ctx.section === "unscheduled"}
      <UndatedBoard {ctx} />
    {:else if ctx.section === "recurring"}
      <RepeatBoard {ctx} />
    {:else if ctx.section === "waiting"}
      <WaitingBoard {ctx} />
    {:else if ctx.section === "matrix"}
      <QuadrantBoard {ctx} />
    {:else if ctx.section === "schedule"}
      <ScheduleBoard {ctx} />
    {:else if ctx.section === "month"}
      <MonthBoard {ctx} />
    {:else if ctx.section === "day"}
      <DayBoard {ctx} />
    {:else if ctx.section === "week"}
      <WeekBoard {ctx} />
    {:else if ctx.section === "memos"}
      <MemoBoard {ctx} />
    {:else if ctx.section === "stats"}
      <StatsBoard {ctx} />
    {:else if ctx.section === "goals"}
      <GoalBoard {ctx} />
    {:else if ctx.section === "deleted"}
      <DeletedBoard {ctx} />
    {:else if ctx.section === "activity"}
      <ActivityBoard {ctx} />
    {/if}
  </div>
  {#if belowBoard}<div class="qx-below-board"><MatchesElsewhere {ctx} /></div>{/if}
  {#if hit}
    <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
    <div class="qx-drawer-backdrop" onclick={() => ctx.closeDetail()}></div>
    {#key hit.task.id}
      <TaskDetail {ctx} list={hit.list} task={hit.task} />
    {/key}
  {:else if ctx.batchDetail}
    <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
    <div class="qx-drawer-backdrop" onclick={() => (ctx.batchDetail = null)}></div>
    {#key ctx.batchDetail}
      <BatchDetail {ctx} details={ctx.batchDetail} close={() => (ctx.batchDetail = null)} />
    {/key}
  {/if}
</div>
