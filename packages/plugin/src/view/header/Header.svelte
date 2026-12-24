<script lang="ts">
  // Header: title, date navigation, search, daily/monthly reports, undo, batch mode, sort/hide/layout options and the mobile menu
  import { listColorClass, listColorVar } from "@quiet-tasks/task-store/lists/appearance";
  import { fmtMonth } from "@quiet-tasks/task-views/dateLabels";
  import { tr } from "@quiet-tasks/i18n";
  import { withShortcut, type CommandShortcut } from "@quiet-tasks/ui-obsidian/shortcuts";
  import { fullCommandId, type HeaderCommand } from "#obsidian-plugin/view/headerCommands";
  import { HISTORY_VIEWS, isHistorySection, sectionEntry, sectionTraits } from "#obsidian-plugin/view/sections";
  import { guarded } from "#obsidian-plugin/extensions/guard";
  import { GoalDialogModal } from "#obsidian-plugin/view/goals/goalDialog";
  import { clearLog, historyViewTooltip, logHasEntries, purgeDeleted } from "#obsidian-plugin/view/history";
  import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
  import type { Menu } from "obsidian";
  import { holdMenu, icon, tooltip } from "@quiet-tasks/ui-controls/attach";
  import Checkbox from "@quiet-tasks/ui-controls/Checkbox.svelte";
  import IconButton from "@quiet-tasks/ui-controls/IconButton.svelte";
  import LabelButton from "@quiet-tasks/ui-controls/LabelButton.svelte";
  import Segmented from "@quiet-tasks/ui-controls/Segmented.svelte";
  import SearchBox from "./SearchBox.svelte";
  import UndoButton from "./UndoButton.svelte";
  import { hasTaskOperators, parseQuery, withoutErrors } from "@quiet-tasks/task-query";
  import { batchSelection } from "#obsidian-plugin/view/task/batchSelect";
  import { untrack } from "svelte";
  import { clampRailWidth, RAIL_HANDLE_WIDTH } from "#obsidian-plugin/view/rail/rail";
  import { openListDialog, openListMenu } from "#obsidian-plugin/view/rail/menus";
  import { listPageRowIds } from "#obsidian-plugin/view/boards/listPage";
  import { currentRailWidth, fitLayout, isPhoneWindow, measureHeader } from "./fit";
  import {
    copyDailyReport,
    copyShownMonthReport,
    copyShownWeekReport,
    cycleSortMode,
    moveMonth,
    movePlan,
    moveSchedule,
    openMobileMoreMenu,
    setDaySpan,
    setHideDone,
    sortLabel,
    toggleBatchMode,
    toggleBoardLayout,
    layoutIcon,
    layoutLabel,
    addLayoutItems,
    cycleGrouping,
    groupingIcon,
    groupingLabel,
    addGroupingItems,
    addSortItems,
    addReportItems,
    addBatchItems,
    addWhatNowItems,
    TOGGLE_MENUS,
    openModeMenu,
    hasBatchButton,
    togglePlanLayout,
    hasTaskGroups,
    cycleTaskGrouping,
    taskGroupingLabel,
    fillGroupsMenu,
    toggleRowTags,
    toggleDeadlineOnly,
    toggleRowLists,
    toggleRowDates,
  } from "./actions";
  import { openWhatNow } from "#obsidian-plugin/view/whatnow/screen";
  import { eventsButtonTooltip, hasEventsButton, toggleEvents } from "#obsidian-plugin/view/calendar/events";

  // @tg: implements:: [[openspec:main-view#Header]] {reviewed: "fp:13423c485998"}
  let { ctx }: { ctx: QxViewContext } = $props();

  // Global batch selection: the number of selected tasks in all views, for the chip next to the batch button
  // @tg: implements:: [[openspec:task-rows#Global batch selection]] {reviewed: "fp:13423c485998"}
  const globalSelected = $derived.by(() => {
    void ctx.rev;
    return ctx.batchMode && ctx.globalBatchSelection ? batchSelection(ctx).length : 0;
  });

  const info = $derived.by(() => {
    void ctx.rev;
    const l = ctx.section === "single-list" && ctx.activeListName ? ctx.store.list(ctx.activeListName) : null;
    return {
      list: l ? { name: l.name, color: ctx.store.colorOf(l.name), icon: ctx.store.iconOf(l.name) } : null,
      layout: ctx.boardLayout(),
      grouping: ctx.grouping(),
      statusGrouped: ctx.statusGrouped(),
      planBoard: ctx.planBoard(),
      hasGroups: hasTaskGroups(ctx),
      hasBatch: hasBatchButton(ctx),
      daySpan: ctx.daySpan(),
      sortLabel: sortLabel(ctx),
      hideDone: ctx.hideDone(),
      taskGrouping: ctx.taskGrouping(),
      showTags: ctx.showRowTags(),
      showDeadlineOnly: ctx.store.getSettings().showDeadlineOnly === true,
      showLists: ctx.showRowLists(),
      showDates: ctx.showRowDates(),
      canUndo: ctx.store.canUndo,
      eventsButton: hasEventsButton(ctx),
      showEvents: ctx.store.getSettings().showEvents !== false,
      eventsWarning: !!ctx.calendar?.hasWarning(),
      eventsTooltip: eventsButtonTooltip(ctx),
    };
  });

  const title = $derived.by(() => {
    if (ctx.section === "month") return fmtMonth(ctx.monthCursor.getFullYear(), ctx.monthCursor.getMonth());
    if (ctx.section === "single-list") return info.list ? info.list.name : tr("view.listTitle");
    void ctx.rev;
    const section = sectionEntry(ctx.section);
    return section ? guarded(section, () => section.label(), section.id) : tr("common.pluginName");
  });
  const isTaskView = $derived.by(() => {
    void ctx.rev;
    return sectionTraits(ctx.section).tasks;
  });

  // @tg: implements:: [[openspec:main-view#Header search and toggles]]
  function setHistoryQuery(v: string) {
    ctx.historyQuery = v;
    ctx.render();
  }

  // How many collapse steps fitLayout() applied; only used for tooltips, the layout follows the classes it sets
  let headerEl = $state<HTMLElement>();
  let compact = $state(0);
  // The header's breakpoints (see measureHeader()), measured again whenever its content changes
  let breakpoints: number[] | null = null;

  function fit(el: HTMLElement, remeasure = false) {
    // A view that isn't laid out (a background tab) has nothing to measure: wait until it is shown
    if (ctx.contentEl.clientWidth === 0) {
      breakpoints = null;
      // Phones get the drawer from the window's width alone
      ctx.railDrawer = isPhoneWindow(el);
      return;
    }
    if (remeasure || !breakpoints) breakpoints = measureHeader(el);
    // The width the sidebar has now, not the saved one: while it is dragged, only the CSS variable follows
    const railWidth = currentRailWidth(ctx.contentEl.querySelector(".qx-rail"), clampRailWidth(ctx.store.getSettings().railWidth));
    let { level, drawer } = fitLayout(ctx.contentEl, el, breakpoints, railWidth, isPhoneWindow(el));
    // A hidden sidebar leaves its width to the header, unless the sidebar is a drawer, where hiding it has no effect
    if (!drawer && untrack(() => ctx.sidebarHidden())) ({ level, drawer } = fitLayout(ctx.contentEl, el, breakpoints, RAIL_HANDLE_WIDTH, false));
    ctx.railDrawer = drawer;
    compact = level;
    // A drawer left open would cover the board once the sidebar is shown beside it again
    if (!drawer && untrack(() => ctx.mobileNavOpen)) ctx.mobileNavOpen = false;
  }

  // Measure the breakpoints again after every change of the header's content ...
  $effect(() => {
    void info;
    void title;
    void ctx.section;
    void ctx.batchMode;
    void globalSelected;
    if (headerEl) fit(headerEl, true);
  });

  // ... and once web fonts have loaded, which changes the width of every label
  $effect(() => {
    const el = headerEl;
    const fonts = el?.ownerDocument.fonts;
    if (!el || !fonts?.addEventListener) return;
    const remeasure = () => fit(el, true);
    fonts.addEventListener("loadingdone", remeasure);
    return () => fonts.removeEventListener("loadingdone", remeasure);
  });

  // Compare them with the width there is after every change of the view's size or the header's (the sidebar
  // resized). The level follows from the widths alone, so a refit caused by a refit gives the same result.
  $effect(() => {
    const el = headerEl;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => fit(el));
    ro.observe(ctx.contentEl);
    ro.observe(el);
    return () => ro.disconnect();
  });

  // @tg: implements:: [[openspec:mobile#Phone layout]] {reviewed: "fp:13423c485998"}
  function toggleMobileNav() {
    ctx.mobileNavOpen = !ctx.mobileNavOpen;
  }

  /** The menu of the shown list, from the title's `⋯` or a right-click on it */
  // @tg: implements:: [[openspec:task-lists#List menu]]
  // @tg: implements:: [[openspec:main-view#Menu buttons for context menus]]
  function openTitleMenu(ev: MouseEvent) {
    const list = info.list && ctx.store.list(info.list.name);
    if (!list) return;
    ev.preventDefault();
    openListMenu(ctx, ev, list, listPageRowIds(ctx, list), true);
  }

  // @tg: implements:: [[openspec:list-boards#Layout switch]] {reviewed: "fp:13423c485998"}
  const toggleLayout = () => toggleBoardLayout(ctx);

  // @tg: implements:: [[openspec:main-view#Header search and toggles]] {reviewed: "fp:13423c485998"}
  function toggleMobileSearch() {
    ctx.mobileSearchOpen = !ctx.mobileSearchOpen;
    ctx.render();
    if (ctx.mobileSearchOpen) ctx.contentEl.querySelector<HTMLInputElement>(".qx-header .qx-search")?.focus();
  }

  // @tg: implements:: [[openspec:main-view#Header search and toggles]]
  function setQuery(v: string) {
    ctx.query = v;
    ctx.render();
  }

  // @tg: implements:: [[openspec:memos#Memo list]] {confidence: partial, reviewed: "fp:13423c485998"}
  const memoNote = $derived(hasTaskOperators(withoutErrors(parseQuery(ctx.memoQuery))) ? tr("query.memoNote") : "");

  // @tg: implements:: [[openspec:main-view#Shortcuts in tooltips]]
  // The command whose hotkey a tooltip names after its fixed key; reading hotkeysRev looks the hotkey up again once it changed
  function cmd(command: HeaderCommand): CommandShortcut {
    void ctx.hotkeysRev;
    return { app: ctx.app, command: fullCommandId(command) };
  }

  /** The fixed keys that focus the search box */
  const SEARCH_KEYS = ["/", "Mod+F"];

  const undoTitle = $derived(withShortcut(tr("view.undo"), "Mod+Z", cmd("view-undo")));

  // Hotkeys change only in Obsidian's settings: look them up again before the user reads a tooltip of the header
  $effect(() => {
    const el = headerEl;
    if (!el) return;
    const refresh = () => ctx.refreshHotkeys();
    el.addEventListener("pointerenter", refresh);
    el.addEventListener("focusin", refresh);
    return () => {
      el.removeEventListener("pointerenter", refresh);
      el.removeEventListener("focusin", refresh);
    };
  });

  // "Exit batch" names Esc and the hotkey; "Batch" needs a tooltip only once it names a hotkey or its label is collapsed
  function batchTooltip(on: boolean, level: number): string | undefined {
    if (on) return withShortcut(tr("view.exitBatch"), "Esc", cmd("view-toggle-batch-mode"));
    const tip = withShortcut(tr("view.batch"), null, cmd("view-toggle-batch-mode"));
    return tip !== tr("view.batch") || level >= 1 ? tip : undefined;
  }

  // @tg: implements:: [[openspec:goals#Goals section]] {confidence: partial}
  function setGoalQuery(v: string) {
    ctx.goalQuery = v;
    ctx.render();
  }

  function setMemoQuery(v: string) {
    ctx.memoQuery = v;
    ctx.render();
  }

  // @tg: implements:: [[openspec:main-view#Completed only in My month]] {reviewed: "fp:13423c485998"}
  function setMonthOnlyDone(on: boolean) {
    ctx.monthOnlyDone = on;
    ctx.render();
  }
</script>

{#snippet navBtn(label: string, onclick: () => void, title?: string)}
  <button class="qx-btn" {@attach tooltip(title)} {onclick}>{label}</button>
{/snippet}

<!-- `modes`: fills the menu that the button opens when held, long-pressed or right-clicked (see `holdMenu`), such as the modes a click cycles through -->
{#snippet iconBtn(cls: string, ic: string, label: string, onclick: (ev: MouseEvent) => void, title?: string, hintTarget?: string, modes?: (menu: Menu) => void)}
  <LabelButton
    class={cls}
    icon={ic}
    {label}
    tip={title}
    {onclick}
    data-hint-target={hintTarget}
    {@attach modes ? holdMenu((button) => openModeMenu(button, modes)) : undefined}
  />
{/snippet}

<!-- The layout switch of "My day" and "My week": like the one of "All", it shows the current layout -->
{#snippet planLayoutBtn()}
  {@render iconBtn(
    "qx-btn qx-plan-layout-btn",
    info.planBoard ? "columns" : "list",
    info.planBoard ? tr("view.board") : tr("view.listLayout"),
    () => void togglePlanLayout(ctx),
    withShortcut(tr("view.layoutModeTip", { mode: info.planBoard ? tr("view.board") : tr("view.listLayout") }), null, cmd("view-switch-layout")),
    undefined,
    (menu) => addLayoutItems(menu, ctx)
  )}
{/snippet}

<!-- "What now?": in every section, right before `+`; icon only from the first collapse step, in the `⋯` menu on phones -->
{#snippet whatNowBtn()}
  {@render iconBtn("qx-btn qx-whatnow-btn", "sparkles", tr("whatNow.title"), () => void openWhatNow(ctx), withShortcut(tr("whatNow.title"), "W", cmd("open-what-now")), undefined, (menu) => addWhatNowItems(menu, ctx))}
{/snippet}

<div class="qx-header" bind:this={headerEl}>
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div class="qx-title-wrap" oncontextmenu={openTitleMenu}>
    <IconButton class="qx-mobile-menu-btn" icon="menu" tip={tr("view.menu")} onclick={toggleMobileNav} />
    {#if info.list}
      {@const l = info.list}
      <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
      <span
        class="qx-list-ic {listColorClass(l.color)}" style:--qx-c={listColorVar(l.color)}
        {@attach tooltip(tr("view.editList"))}
        onclick={() => openListDialog(ctx, l.name)}
        {@attach icon(l.icon)}
      ></span>
    {/if}
    <div class="qx-title">{title}</div>
    {#if info.list}
      <IconButton class="qx-title-more clickable-icon" icon="ellipsis" tip={tr("view.moreOptions")} onclick={openTitleMenu} />
    {/if}
  </div>

  <div class="qx-nav">
    {#if ctx.section === "all" || ctx.section === "single-list"}
      <!-- The layout (List, Board, Matrix), and in the List and Board layouts the grouping next to it; each shows the current one -->
      <!-- @tg: implements:: [[openspec:list-boards#Layout switch]] -->
      {@render iconBtn(
        "qx-btn qx-layout-btn",
        layoutIcon(info.layout),
        layoutLabel(info.layout),
        toggleLayout,
        withShortcut(tr("view.layoutModeTip", { mode: layoutLabel(info.layout) }), null, cmd("view-switch-layout")),
        undefined,
        (menu) => addLayoutItems(menu, ctx)
      )}
      {#if info.grouping}
        <!-- @tg: implements:: [[openspec:list-boards#Grouping choice]] -->
        {@render iconBtn(
          "qx-btn qx-grouping-btn",
          groupingIcon(info.grouping),
          groupingLabel(info.grouping),
          () => void cycleGrouping(ctx),
          tr("view.groupingTip", { mode: groupingLabel(info.grouping) }),
          undefined,
          (menu) => addGroupingItems(menu, ctx)
        )}
      {/if}
    {:else if ctx.section === "month"}
      {@render navBtn("‹", () => moveMonth(ctx, -1), tr("view.previousMonth"))}
      {@render navBtn(tr("common.thisMonth"), () => moveMonth(ctx, null))}
      {@render navBtn("›", () => moveMonth(ctx, 1), tr("view.nextMonth"))}
      {@render iconBtn("qx-btn qx-collapsible", "copy", tr("view.monthlyReportButton"), () => copyShownMonthReport(ctx), tr("view.copyMonthlyReportMarkdown"), undefined, (menu) => addReportItems(menu, ctx))}
    {:else if ctx.section === "day"}
      {@render navBtn("‹", () => movePlan(ctx, -1), tr("common.previousDay"))}
      {@render navBtn(tr("common.today"), () => movePlan(ctx, null))}
      {@render navBtn("›", () => movePlan(ctx, 1), tr("common.nextDay"))}
      <Segmented
        segments={([1, 3, 7] as const).map((sp) => {
          const label = sp === 1 ? tr("common.todayOnly") : tr("view.daySpan", { sp });
          return { value: sp, label, short: sp, tip: compact >= 2 ? label : undefined };
        })}
        selected={info.daySpan}
        onSelect={(sp) => setDaySpan(ctx, sp)}
      />
      {@render planLayoutBtn()}
      {@render iconBtn("qx-btn qx-collapsible", "copy", tr("view.dailyReportButton"), () => copyDailyReport(ctx.store), withShortcut(tr("common.copyDailyReport"), null, cmd("copy-daily-report")), undefined, (menu) => addReportItems(menu, ctx))}
    {:else if ctx.section === "week"}
      {@render navBtn("‹", () => movePlan(ctx, -7), tr("view.previousWeek"))}
      {@render navBtn(tr("common.thisWeek"), () => movePlan(ctx, null))}
      {@render navBtn("›", () => movePlan(ctx, 7), tr("view.nextWeek"))}
      {@render planLayoutBtn()}
      {@render iconBtn("qx-btn qx-collapsible", "copy", tr("view.weeklyReportButton"), () => copyShownWeekReport(ctx), tr("view.copyWeeklyReportMarkdown"), undefined, (menu) => addReportItems(menu, ctx))}
    {:else if ctx.section === "schedule"}
      {@render navBtn("‹", () => moveSchedule(ctx, -1), tr("common.previousDay"))}
      {@render navBtn(tr("common.today"), () => moveSchedule(ctx, null))}
      {@render navBtn("›", () => moveSchedule(ctx, 1), tr("common.nextDay"))}
    {/if}

    <!-- "Activity": the switch between its two views, before the buttons of the shown one -->
    {#if isHistorySection(ctx.section)}
      <Segmented
        class="qx-history-views"
        segments={HISTORY_VIEWS.map((view) => ({ value: view.key, label: view.label, tip: historyViewTooltip(ctx, view.key) }))}
        selected={ctx.section}
        onSelect={(view) => ctx.setSection(view)}
      />
    {/if}
    {#if ctx.section === "deleted"}
      {#if ctx.deletedEntries.length}
        {@render iconBtn("qx-btn qx-empty-deleted-btn qx-collapsible", "trash-2", tr("deleted.empty"), () => purgeDeleted(ctx, null))}
      {/if}
    {:else if ctx.section === "activity"}
      {#if logHasEntries(ctx)}
        {@render iconBtn("qx-btn qx-clear-log-btn qx-collapsible", "eraser", tr("activity.clearLog"), () => clearLog(ctx))}
      {/if}
    {/if}
    {#if isHistorySection(ctx.section) && info.canUndo}
      <UndoButton {ctx} title={undoTitle} collapsible />
    {/if}
    {#if isTaskView}
      {#if ctx.section !== "schedule"}
        {@render iconBtn(
          "qx-btn qx-sort qx-collapsible",
          "arrow-up-down",
          info.sortLabel,
          () => cycleSortMode(ctx),
          compact >= 1 ? tr("view.changeSortCurrent", { sort: info.sortLabel }) : undefined,
          undefined,
          (menu) => addSortItems(menu, ctx)
        )}
      {/if}
      {#if info.hasGroups}
        {@render iconBtn(
          "qx-btn qx-groups-btn qx-collapsible" + (info.taskGrouping !== "none" ? " is-active-btn" : ""),
          "group",
          tr("view.groups"),
          () => void cycleTaskGrouping(ctx),
          tr("view.groupsTip", { mode: taskGroupingLabel(info.taskGrouping) }),
          undefined,
          (menu) => fillGroupsMenu(menu, ctx)
        )}
      {/if}
      {#if info.canUndo}
        <UndoButton {ctx} title={undoTitle} collapsible />
      {/if}
      {#if info.hasBatch}
        {@render iconBtn(
          "qx-btn qx-collapsible" + (ctx.batchMode ? " is-active-btn qx-exit-batch-btn" : ""),
          "check-square",
          ctx.batchMode ? tr("view.exitBatch") : tr("view.batch"),
          () => toggleBatchMode(ctx),
          batchTooltip(ctx.batchMode, compact),
          "batch",
          (menu) => addBatchItems(menu, ctx)
        )}
      {/if}
      <!-- Global batch selection: how many tasks are selected in all views; it stays when the button collapses -->
      {#if globalSelected > 0}<span class="qx-batch-chip qx-header-batch-chip">{tr("view.tasksSelected", { count: globalSelected })}</span>{/if}
    {/if}
  </div>

  <div class="qx-header-right">
    {#if isTaskView}
      <IconButton
        class={["qx-mobile-search-btn", { "is-on": ctx.mobileSearchOpen || !!ctx.query }]}
        icon="search"
        tip={withShortcut(tr("view.search"), SEARCH_KEYS, cmd("search-tasks"))}
        onclick={toggleMobileSearch}
      />
      <SearchBox placeholder={tr("view.search")} value={ctx.query} onChange={setQuery} mobileOpen={ctx.mobileSearchOpen} title={withShortcut(tr("view.search"), SEARCH_KEYS, cmd("search-tasks"))} query operators />
      {#if ctx.section === "month"}
        <Checkbox class="qx-toggle qx-month-done-toggle" label={tr("view.completedOnly")} checked={ctx.monthOnlyDone} onChange={setMonthOnlyDone} />
      {/if}
      <div class="qx-view-toggles">
      {#if ctx.section !== "month" && !info.statusGrouped}
        <IconButton
          class={["qx-btn qx-hide-done-btn", { "is-on": !info.hideDone }]}
          icon={info.hideDone ? "square" : "square-check-big"}
          tip={withShortcut(info.hideDone ? tr("view.showCompleted") : tr("common.hideCompleted"), null, cmd("view-toggle-hide-completed"))}
          aria-pressed={!info.hideDone}
          onclick={() => setHideDone(ctx, !info.hideDone)}
          {@attach holdMenu((button) => openModeMenu(button, (menu) => TOGGLE_MENUS.completed(menu, ctx)))}
        />
      {/if}
      <IconButton
        class="qx-btn qx-row-tags-btn"
        icon={info.showTags ? "tag" : "tag-off-alt"}
        tip={info.showTags ? tr("view.hideTags") : tr("view.showTags")}
        aria-pressed={info.showTags}
        onclick={() => void toggleRowTags(ctx)}
        {@attach holdMenu((button) => openModeMenu(button, (menu) => TOGGLE_MENUS.tags(menu, ctx)))}
      />
      {#if ctx.section === "unscheduled"}
        <IconButton
          class={["qx-btn qx-deadline-only-btn", { "is-on": info.showDeadlineOnly }]}
          icon="calendar-clock"
          tip={info.showDeadlineOnly ? tr("view.hideDeadlineOnly") : tr("view.showDeadlineOnly")}
          aria-pressed={info.showDeadlineOnly}
          onclick={() => void toggleDeadlineOnly(ctx)}
          {@attach holdMenu((button) => openModeMenu(button, (menu) => TOGGLE_MENUS.deadlineOnly(menu, ctx)))}
        />
      {/if}
      {#if ctx.rowsNameLists()}
        <IconButton
          class="qx-btn qx-row-lists-btn"
          icon={info.showLists ? "folder" : "folder-open-off-alt"}
          tip={info.showLists ? tr("view.hideLists") : tr("view.showLists")}
          aria-pressed={info.showLists}
          onclick={() => void toggleRowLists(ctx)}
          {@attach holdMenu((button) => openModeMenu(button, (menu) => TOGGLE_MENUS.lists(menu, ctx)))}
        />
      {/if}
      <IconButton
        class="qx-btn qx-row-dates-btn"
        icon={info.showDates ? "calendar" : "calendar-off-alt"}
        tip={info.showDates ? tr("view.hideDates") : tr("view.showDates")}
        aria-pressed={info.showDates}
        onclick={() => void toggleRowDates(ctx)}
        {@attach holdMenu((button) => openModeMenu(button, (menu) => TOGGLE_MENUS.dates(menu, ctx)))}
      />
      <!-- Calendar events on the planning boards, while a feed exists; a dot while a feed's last refresh failed -->
      {#if info.eventsButton}
        <IconButton
          class={["qx-btn qx-events-btn", { "is-on": info.showEvents, "has-warning": info.eventsWarning }]}
          icon="calendar"
          tip={info.eventsTooltip}
          aria-pressed={info.showEvents}
          onclick={() => void toggleEvents(ctx)}
          {@attach holdMenu((button) => openModeMenu(button, (menu) => TOGGLE_MENUS.events(menu, ctx)))}
        />
      {/if}
      </div>
      <IconButton
        class="qx-mobile-more-btn"
        icon="ellipsis"
        tip={tr("view.moreOptions")}
        data-hint-target="batch"
        onclick={(ev) => openMobileMoreMenu(ctx, ev)}
      />
      {@render whatNowBtn()}
      <IconButton class="qx-header-add" icon="plus" tip={withShortcut(tr("common.newTask"), "N", cmd("view-new-task"))} onclick={() => ctx.openContextAddModal()} />
    {:else if ctx.section === "memos"}
      <IconButton
        class={["qx-mobile-search-btn", { "is-on": ctx.mobileSearchOpen || !!ctx.memoQuery }]}
        icon="search"
        tip={withShortcut(tr("view.search"), SEARCH_KEYS)}
        onclick={toggleMobileSearch}
      />
      <SearchBox placeholder={tr("view.search")} value={ctx.memoQuery} onChange={setMemoQuery} mobileOpen={ctx.mobileSearchOpen} title={withShortcut(tr("view.search"), SEARCH_KEYS)} query note={memoNote} />
      {@render whatNowBtn()}
    {:else if ctx.section === "goals"}
      <!-- Goals: search by name, undo of goal changes and "New goal" -->
      <IconButton
        class={["qx-mobile-search-btn", { "is-on": ctx.mobileSearchOpen || !!ctx.goalQuery }]}
        icon="search"
        tip={withShortcut(tr("view.search"), SEARCH_KEYS)}
        onclick={toggleMobileSearch}
      />
      <SearchBox placeholder={tr("view.search")} value={ctx.goalQuery} onChange={setGoalQuery} mobileOpen={ctx.mobileSearchOpen} title={withShortcut(tr("view.search"), SEARCH_KEYS)} />
      {#if info.canUndo}
        <UndoButton {ctx} title={undoTitle} />
      {/if}
      {@render whatNowBtn()}
      {@render iconBtn("qx-btn qx-goals-new", "plus", tr("goals.newGoal"), () => new GoalDialogModal(ctx.app, ctx.store).open())}
    {:else if isHistorySection(ctx.section)}
      <IconButton
        class={["qx-mobile-search-btn", { "is-on": ctx.mobileSearchOpen || !!ctx.historyQuery }]}
        icon="search"
        tip={withShortcut(tr("view.search"), SEARCH_KEYS)}
        onclick={toggleMobileSearch}
      />
      <SearchBox placeholder={tr("view.search")} value={ctx.historyQuery} onChange={setHistoryQuery} mobileOpen={ctx.mobileSearchOpen} title={withShortcut(tr("view.search"), SEARCH_KEYS)} />
      <IconButton class="qx-mobile-more-btn" icon="ellipsis" tip={tr("view.moreOptions")} onclick={(ev) => openMobileMoreMenu(ctx, ev)} />
      {@render whatNowBtn()}
    {:else}
      <!-- "Statistics" -->
      {@render whatNowBtn()}
    {/if}
  </div>
</div>
