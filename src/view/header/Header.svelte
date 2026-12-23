<script lang="ts">
  // Header: title, date navigation, search, daily/monthly reports, undo, batch mode, sort/hide/layout options and the mobile menu
  import { listColorClass, listColorVar } from "../../store";
  import { fmtMonth } from "../../parser/dates";
  import { tr } from "../../i18n";
  import { withShortcut, type CommandShortcut, type HeaderCommand } from "../shortcuts";
  import { ListAppearanceModal } from "../modals/appearance";
  import { SECTIONS, isHistorySection } from "../sections";
  import { GoalDialogModal } from "../goals/goalDialog";
  import { clearLog, logHasEntries, purgeDeleted } from "../history";
  import type { ShixuViewContext } from "../context.svelte";
  import { icon, tooltip } from "../attach";
  import SearchBox from "./SearchBox.svelte";
  import { hasTaskOperators, parseQuery, withoutErrors } from "../../query";
  import { batchSelection } from "../task/batchSelect";
  import { untrack } from "svelte";
  import { clampRailWidth, RAIL_HANDLE_WIDTH } from "../rail/rail";
  import { currentRailWidth, fitLayout, isPhoneWindow, measureHeader } from "./fit";
  import {
    copyDailyReport,
    copyShownMonthReport,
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
    hasBatchButton,
    togglePlanLayout,
    hasTaskGroups,
    toggleGroupTasks,
    toggleRowTags,
    toggleDeadlineOnly,
    toggleRowLists,
    rowsShowLists,
  } from "./actions";
  import { openWhatNow } from "../whatnow/screen";
  import { eventsButtonTooltip, hasEventsButton, toggleEvents } from "../calendar/events";

  // @tg: implements:: [[openspec:main-view#Header]] {reviewed: "fp:13423c485998"}
  let { ctx }: { ctx: ShixuViewContext } = $props();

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
      planBoard: ctx.planBoard(),
      hasGroups: hasTaskGroups(ctx),
      hasBatch: hasBatchButton(ctx),
      daySpan: ctx.daySpan(),
      sortLabel: sortLabel(ctx),
      hideDone: ctx.hideDone(),
      groupTasks: ctx.groupTasks(),
      showTags: ctx.showRowTags(),
      showDeadlineOnly: ctx.store.getSettings().showDeadlineOnly === true,
      showLists: ctx.showRowLists(),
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
    return SECTIONS.find((x) => x.key === ctx.section)?.label ?? tr("common.shixu");
  });
  const isTaskView = $derived(ctx.section !== "memos" && ctx.section !== "stats" && ctx.section !== "goals" && !isHistorySection(ctx.section));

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
    const railWidth = currentRailWidth(ctx.contentEl.querySelector(".sx-rail"), clampRailWidth(ctx.store.getSettings().railWidth));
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

  // @tg: implements:: [[openspec:list-boards#Layout switch]] {reviewed: "fp:13423c485998"}
  const toggleLayout = () => toggleBoardLayout(ctx);

  // @tg: implements:: [[openspec:main-view#Header search and toggles]] {reviewed: "fp:13423c485998"}
  function toggleMobileSearch() {
    ctx.mobileSearchOpen = !ctx.mobileSearchOpen;
    ctx.render();
    if (ctx.mobileSearchOpen) ctx.contentEl.querySelector<HTMLInputElement>(".sx-header .sx-search")?.focus();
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
    return { app: ctx.app, command };
  }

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

  function setMemoQuery(v: string) {
    ctx.memoQuery = v;
    ctx.render();
  }

  // @tg: implements:: [[openspec:main-view#Completed only in My month]] {reviewed: "fp:13423c485998"}
  function setMonthOnlyDone(ev: Event) {
    ctx.monthOnlyDone = (ev.currentTarget as HTMLInputElement).checked;
    ctx.render();
  }
</script>

{#snippet navBtn(label: string, onclick: () => void, title?: string)}
  <button class="sx-btn" {@attach tooltip(title)} {onclick}>{label}</button>
{/snippet}

{#snippet iconBtn(cls: string, ic: string, label: string, onclick: () => void, title?: string, hintTarget?: string)}
  <button class={cls} {@attach tooltip(title)} {onclick} data-hint-target={hintTarget}><span class="sx-btn-ic" {@attach icon(ic)}></span><span class="sx-btn-label">{label}</span></button>
{/snippet}

<!-- The layout switch of "My day" and "My week": same label, icon and tooltip as the one of "All" -->
{#snippet planLayoutBtn()}
  {@render iconBtn(
    "sx-btn sx-plan-layout-btn",
    info.planBoard ? "list" : "columns",
    info.planBoard ? tr("view.listLayout") : tr("view.board"),
    () => void togglePlanLayout(ctx),
    withShortcut(tr("view.switchBetweenListAndBoard"), null, cmd("view-switch-layout"))
  )}
{/snippet}

<!-- "What now?": in every section, right before `+`; icon only from the first collapse step, in the `⋯` menu on phones -->
{#snippet whatNowBtn()}
  {@render iconBtn("sx-btn sx-whatnow-btn", "sparkles", tr("whatNow.title"), () => void openWhatNow(ctx), withShortcut(tr("whatNow.title"), "W", cmd("open-what-now")))}
{/snippet}

<div class="sx-header" bind:this={headerEl}>
  <div class="sx-title-wrap">
    <!-- svelte-ignore a11y_consider_explicit_label -->
    <button class="sx-mobile-menu-btn" {@attach tooltip(tr("view.menu"))} onclick={toggleMobileNav} {@attach icon("menu")}></button>
    {#if info.list}
      {@const l = info.list}
      <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
      <span
        class="sx-list-ic {listColorClass(l.color)}" style:--sx-c={listColorVar(l.color)}
        {@attach tooltip(tr("view.changeIconColor"))}
        onclick={() => new ListAppearanceModal(ctx.app, ctx.store, l.name).open()}
        {@attach icon(l.icon)}
      ></span>
    {/if}
    <div class="sx-title">{title}</div>
  </div>

  <div class="sx-nav">
    {#if ctx.section === "all"}
      {@render iconBtn(
        "sx-btn",
        info.layout === "list" ? "columns" : "list",
        info.layout === "list" ? tr("view.board") : tr("view.listLayout"),
        toggleLayout,
        withShortcut(tr("view.switchBetweenListAndBoard"), null, cmd("view-switch-layout"))
      )}
    {:else if ctx.section === "month"}
      {@render navBtn("‹", () => moveMonth(ctx, -1), tr("view.previousMonth"))}
      {@render navBtn(tr("common.thisMonth"), () => moveMonth(ctx, null))}
      {@render navBtn("›", () => moveMonth(ctx, 1), tr("view.nextMonth"))}
      {@render iconBtn("sx-btn sx-collapsible", "copy", tr("view.monthlyReportButton"), () => copyShownMonthReport(ctx), tr("view.copyMonthlyReportMarkdown"))}
    {:else if ctx.section === "day"}
      {@render navBtn("‹", () => movePlan(ctx, -1), tr("common.previousDay"))}
      {@render navBtn(tr("common.today"), () => movePlan(ctx, null))}
      {@render navBtn("›", () => movePlan(ctx, 1), tr("common.nextDay"))}
      <div class="sx-seg-group">
        {#each [1, 3, 7] as const as sp (sp)}
          {@const label = sp === 1 ? tr("common.todayOnly") : tr("view.daySpan", { sp })}
          <button
            class="sx-seg-btn"
            class:is-on={info.daySpan === sp}
            {@attach tooltip(compact >= 2 ? label : undefined)}
            data-short={sp}
            onclick={() => setDaySpan(ctx, sp)}
          >
            <span class="sx-seg-long">{label}</span>
          </button>
        {/each}
      </div>
      {@render planLayoutBtn()}
      {@render iconBtn("sx-btn sx-collapsible", "copy", tr("view.dailyReportButton"), () => copyDailyReport(ctx.store), withShortcut(tr("common.copyDailyReport"), null, cmd("copy-daily-report")))}
    {:else if ctx.section === "week"}
      {@render navBtn("‹", () => movePlan(ctx, -7), tr("view.previousWeek"))}
      {@render navBtn(tr("common.thisWeek"), () => movePlan(ctx, null))}
      {@render navBtn("›", () => movePlan(ctx, 7), tr("view.nextWeek"))}
      {@render planLayoutBtn()}
    {:else if ctx.section === "schedule"}
      {@render navBtn("‹", () => moveSchedule(ctx, -1), tr("common.previousDay"))}
      {@render navBtn(tr("common.today"), () => moveSchedule(ctx, null))}
      {@render navBtn("›", () => moveSchedule(ctx, 1), tr("common.nextDay"))}
    {/if}

    {#if ctx.section === "deleted"}
      {#if ctx.deletedEntries.length}
        {@render iconBtn("sx-btn sx-empty-deleted-btn sx-collapsible", "trash-2", tr("deleted.empty"), () => purgeDeleted(ctx, null))}
      {/if}
    {:else if ctx.section === "activity"}
      {#if logHasEntries(ctx)}
        {@render iconBtn("sx-btn sx-clear-log-btn sx-collapsible", "eraser", tr("activity.clearLog"), () => clearLog(ctx))}
      {/if}
    {/if}
    {#if isHistorySection(ctx.section) && info.canUndo}
      {@render iconBtn("sx-btn sx-undo-btn sx-collapsible", "undo-2", tr("view.undo"), () => void ctx.doUndo(), withShortcut(tr("view.undo"), "Mod+Z", cmd("view-undo")))}
    {/if}
    {#if isTaskView}
      {#if ctx.section !== "schedule"}
        {@render iconBtn(
          "sx-btn sx-sort sx-collapsible",
          "arrow-up-down",
          info.sortLabel,
          () => cycleSortMode(ctx),
          compact >= 1 ? tr("view.changeSortCurrent", { sort: info.sortLabel }) : undefined
        )}
      {/if}
      {#if info.hasGroups}
        {@render iconBtn(
          "sx-btn sx-groups-btn sx-collapsible" + (info.groupTasks ? " is-active-btn" : ""),
          "group",
          tr("view.groups"),
          () => void toggleGroupTasks(ctx),
          tr("view.groupsTitle")
        )}
      {/if}
      {#if info.canUndo}
        {@render iconBtn(
          "sx-btn sx-undo-btn sx-collapsible",
          "undo-2",
          tr("view.undo"),
          () => void ctx.doUndo(),
          withShortcut(tr("view.undo"), "Mod+Z", cmd("view-undo"))
        )}
      {/if}
      {#if info.hasBatch}
        {@render iconBtn(
          "sx-btn sx-collapsible" + (ctx.batchMode ? " is-active-btn" : ""),
          "check-square",
          ctx.batchMode ? tr("view.exitBatch") : tr("view.batch"),
          () => toggleBatchMode(ctx),
          batchTooltip(ctx.batchMode, compact),
          "batch"
        )}
      {/if}
      <!-- Global batch selection: how many tasks are selected in all views; it stays when the button collapses -->
      {#if globalSelected > 0}<span class="sx-batch-chip sx-header-batch-chip">{tr("view.tasksSelected", { count: globalSelected })}</span>{/if}
    {/if}
  </div>

  <div class="sx-header-right">
    {#if isTaskView}
      <!-- svelte-ignore a11y_consider_explicit_label -->
      <button
        class="sx-mobile-search-btn"
        class:is-on={ctx.mobileSearchOpen || !!ctx.query}
        {@attach tooltip(withShortcut(tr("view.search"), "/", cmd("search-tasks")))}
        onclick={toggleMobileSearch}
        {@attach icon("search")}
      ></button>
      <SearchBox placeholder={tr("view.search")} value={ctx.query} onChange={setQuery} mobileOpen={ctx.mobileSearchOpen} title={withShortcut(tr("view.search"), "/", cmd("search-tasks"))} query operators />
      {#if ctx.section === "month"}
        <label class="sx-toggle sx-month-done-toggle">
          <input type="checkbox" checked={ctx.monthOnlyDone} onchange={setMonthOnlyDone} />
          <span>{tr("view.completedOnly")}</span>
        </label>
      {/if}
      <div class="sx-view-toggles">
      {#if ctx.section !== "month"}
        <!-- svelte-ignore a11y_consider_explicit_label -->
        <button
          class="sx-btn sx-hide-done-btn"
          class:is-on={!info.hideDone}
          {@attach tooltip(withShortcut(info.hideDone ? tr("view.showCompleted") : tr("common.hideCompleted"), null, cmd("view-toggle-hide-completed")))}
          aria-pressed={!info.hideDone}
          onclick={() => setHideDone(ctx, !info.hideDone)}
          {@attach icon(info.hideDone ? "square" : "square-check-big")}
        ></button>
      {/if}
      <!-- svelte-ignore a11y_consider_explicit_label -->
      <button
        class="sx-btn sx-row-tags-btn"
        class:is-on={info.showTags}
        {@attach tooltip(info.showTags ? tr("view.hideTags") : tr("view.showTags"))}
        aria-pressed={info.showTags}
        onclick={() => void toggleRowTags(ctx)}
        {@attach icon("tag")}
      ></button>
      {#if ctx.section === "unscheduled"}
        <!-- svelte-ignore a11y_consider_explicit_label -->
        <button
          class="sx-btn sx-deadline-only-btn"
          class:is-on={info.showDeadlineOnly}
          {@attach tooltip(info.showDeadlineOnly ? tr("view.hideDeadlineOnly") : tr("view.showDeadlineOnly"))}
          aria-pressed={info.showDeadlineOnly}
          onclick={() => void toggleDeadlineOnly(ctx)}
          {@attach icon("calendar-clock")}
        ></button>
      {/if}
      {#if rowsShowLists(ctx)}
        <!-- svelte-ignore a11y_consider_explicit_label -->
        <button
          class="sx-btn sx-row-lists-btn"
          class:is-on={info.showLists}
          {@attach tooltip(info.showLists ? tr("view.hideLists") : tr("view.showLists"))}
          aria-pressed={info.showLists}
          onclick={() => void toggleRowLists(ctx)}
          {@attach icon("folder")}
        ></button>
      {/if}
      <!-- Calendar events on the planning boards, while a feed exists; a dot while a feed's last refresh failed -->
      {#if info.eventsButton}
        <!-- svelte-ignore a11y_consider_explicit_label -->
        <button
          class="sx-btn sx-events-btn"
          class:is-on={info.showEvents}
          class:has-warning={info.eventsWarning}
          {@attach tooltip(info.eventsTooltip)}
          aria-pressed={info.showEvents}
          onclick={() => void toggleEvents(ctx)}
          {@attach icon("calendar")}
        ></button>
      {/if}
      </div>
      <!-- svelte-ignore a11y_consider_explicit_label -->
      <button
        class="sx-mobile-more-btn"
        data-hint-target="batch"
        {@attach tooltip(tr("view.moreOptions"))}
        onclick={(ev) => openMobileMoreMenu(ctx, ev)}
        {@attach icon("ellipsis")}
      ></button>
      {@render whatNowBtn()}
      <!-- svelte-ignore a11y_consider_explicit_label -->
      <button class="sx-header-add" {@attach tooltip(withShortcut(tr("common.newTask"), "N", cmd("view-new-task")))} onclick={() => ctx.openContextAddModal()} {@attach icon("plus")}></button>
    {:else if ctx.section === "memos"}
      <!-- svelte-ignore a11y_consider_explicit_label -->
      <button
        class="sx-mobile-search-btn"
        class:is-on={ctx.mobileSearchOpen || !!ctx.memoQuery}
        {@attach tooltip(withShortcut(tr("view.search"), "/"))}
        onclick={toggleMobileSearch}
        {@attach icon("search")}
      ></button>
      <SearchBox placeholder={tr("view.search")} value={ctx.memoQuery} onChange={setMemoQuery} mobileOpen={ctx.mobileSearchOpen} title={withShortcut(tr("view.search"), "/")} query note={memoNote} />
      {@render whatNowBtn()}
    {:else if ctx.section === "goals"}
      <!-- Goals: search by name, undo of goal changes and "New goal" -->
      <!-- svelte-ignore a11y_consider_explicit_label -->
      <button
        class="sx-mobile-search-btn"
        class:is-on={ctx.mobileSearchOpen || !!ctx.query}
        {@attach tooltip(withShortcut(tr("view.search"), "/"))}
        onclick={toggleMobileSearch}
        {@attach icon("search")}
      ></button>
      <SearchBox placeholder={tr("view.search")} value={ctx.query} onChange={setQuery} mobileOpen={ctx.mobileSearchOpen} title={withShortcut(tr("view.search"), "/")} />
      {#if info.canUndo}
        {@render iconBtn("sx-btn sx-undo-btn", "undo-2", tr("view.undo"), () => void ctx.doUndo(), withShortcut(tr("view.undo"), "Mod+Z", cmd("view-undo")))}
      {/if}
      {@render whatNowBtn()}
      {@render iconBtn("sx-btn sx-goals-new", "plus", tr("goals.newGoal"), () => new GoalDialogModal(ctx.app, ctx.store).open())}
    {:else if isHistorySection(ctx.section)}
      <!-- svelte-ignore a11y_consider_explicit_label -->
      <button
        class="sx-mobile-search-btn"
        class:is-on={ctx.mobileSearchOpen || !!ctx.historyQuery}
        {@attach tooltip(withShortcut(tr("view.search"), "/"))}
        onclick={toggleMobileSearch}
        {@attach icon("search")}
      ></button>
      <SearchBox placeholder={tr("view.search")} value={ctx.historyQuery} onChange={setHistoryQuery} mobileOpen={ctx.mobileSearchOpen} title={withShortcut(tr("view.search"), "/")} />
      <!-- svelte-ignore a11y_consider_explicit_label -->
      <button
        class="sx-mobile-more-btn"
        {@attach tooltip(tr("view.moreOptions"))}
        onclick={(ev) => openMobileMoreMenu(ctx, ev)}
        {@attach icon("ellipsis")}
      ></button>
      {@render whatNowBtn()}
    {:else}
      <!-- "Statistics" -->
      {@render whatNowBtn()}
    {/if}
  </div>
</div>
