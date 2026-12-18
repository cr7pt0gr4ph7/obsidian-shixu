<script lang="ts">
  // Header: title, date navigation, search, daily/monthly reports, undo, batch mode, sort/hide/layout options and the mobile menu
  import { listColorClass, listColorVar } from "../../store";
  import { fmtMonth } from "../../parser/dates";
  import { tr } from "../../i18n";
  import { withShortcut } from "../shortcuts";
  import { ListAppearanceModal } from "../modals/appearance";
  import { SECTIONS } from "../sections";
  import type { ShixuViewContext } from "../context.svelte";
  import { icon } from "../attach";
  import SearchBox from "./SearchBox.svelte";
  import {
    copyDailyReport,
    copyMonthlyReport,
    cycleSortMode,
    moveMonth,
    movePlan,
    moveSchedule,
    openMobileMoreMenu,
    setDaySpan,
    setHideDone,
    sortLabel,
    toggleBatchMode,
    hasTaskGroups,
    toggleGroupTasks,
  } from "./actions";

  // @tg: implements:: [[openspec:main-view#Header]]
  let { ctx }: { ctx: ShixuViewContext } = $props();

  const info = $derived.by(() => {
    void ctx.rev;
    const l = ctx.section === "single-list" && ctx.activeListName ? ctx.store.list(ctx.activeListName) : null;
    return {
      list: l ? { name: l.name, color: ctx.store.colorOf(l.name), icon: ctx.store.iconOf(l.name) } : null,
      layout: ctx.boardLayout(),
      daySpan: ctx.daySpan(),
      sortLabel: sortLabel(ctx),
      hideDone: ctx.hideDone(),
      groupTasks: ctx.groupTasks(),
      canUndo: ctx.store.canUndo,
      undoLabel: ctx.store.lastUndoLabel,
    };
  });

  const title = $derived.by(() => {
    if (ctx.section === "month") return fmtMonth(ctx.monthCursor.getFullYear(), ctx.monthCursor.getMonth());
    if (ctx.section === "single-list") return info.list ? info.list.name : tr("view.listTitle");
    return SECTIONS.find((x) => x.key === ctx.section)?.label ?? tr("common.shixu");
  });
  const isTaskView = $derived(ctx.section !== "memo" && ctx.section !== "stats");

  // @tg: implements:: [[openspec:mobile#Phone layout]] {reviewed: "fp:a4e7709c6726"}
  function toggleMobileNav() {
    ctx.mobileNavOpen = !ctx.mobileNavOpen;
  }

  // @tg: implements:: [[openspec:list-boards#Layout switch]] {reviewed: "fp:a4e7709c6726"}
  async function toggleLayout() {
    ctx.store.getSettings().boardLayout = info.layout === "list" ? "kanban" : "list";
    await ctx.saveSettings();
    ctx.render();
  }

  // @tg: implements:: [[openspec:main-view#Header search and toggles]] {reviewed: "fp:a4e7709c6726"}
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

  function setMemoQuery(v: string) {
    ctx.memoQuery = v;
    ctx.render();
  }

  // @tg: implements:: [[openspec:main-view#Completed only in My month]] {reviewed: "fp:a4e7709c6726"}
  function setMonthOnlyDone(ev: Event) {
    ctx.monthOnlyDone = (ev.currentTarget as HTMLInputElement).checked;
    ctx.render();
  }
</script>

{#snippet navBtn(label: string, onclick: () => void, title?: string)}
  <button class="sx-btn" {title} {onclick}>{label}</button>
{/snippet}

{#snippet iconBtn(cls: string, ic: string, label: string, onclick: () => void, title?: string)}
  <button class={cls} {title} {onclick}><span class="sx-btn-ic" {@attach icon(ic)}></span><span>{label}</span></button>
{/snippet}

<div class="sx-header">
  <div class="sx-title-wrap">
    <button class="sx-mobile-menu-btn" title={tr("view.menu")} onclick={toggleMobileNav} {@attach icon("menu")}></button>
    {#if info.list}
      {@const l = info.list}
      <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
      <span
        class="sx-list-ic {listColorClass(l.color)}" style:--sx-c={listColorVar(l.color)}
        title={tr("view.changeIconColor")}
        onclick={() => new ListAppearanceModal(ctx.app, ctx.store, l.name).open()}
        {@attach icon(l.icon)}
      ></span>
    {/if}
    <div class="sx-title">{title}</div>
  </div>

  <div class="sx-nav">
    {#if ctx.section === "list"}
      {@render iconBtn(
        "sx-btn",
        info.layout === "list" ? "columns" : "list",
        info.layout === "list" ? tr("view.board") : tr("view.listLayout"),
        toggleLayout,
        tr("view.switchBetweenListAndBoard")
      )}
    {:else if ctx.section === "month"}
      {@render navBtn("‹", () => moveMonth(ctx, -1))}
      {@render navBtn(tr("common.thisMonth"), () => moveMonth(ctx, null))}
      {@render navBtn("›", () => moveMonth(ctx, 1))}
      {@render iconBtn("sx-btn", "copy", tr("view.monthlyReportButton"), () => copyMonthlyReport(ctx), tr("view.copyMonthlyReportMarkdown"))}
    {:else if ctx.section === "day"}
      {@render navBtn("‹", () => movePlan(ctx, -1))}
      {@render navBtn(tr("common.today"), () => movePlan(ctx, null))}
      {@render navBtn("›", () => movePlan(ctx, 1))}
      <div class="sx-seg-group">
        {#each [1, 3, 7] as const as sp (sp)}
          <button class="sx-seg-btn" class:is-on={info.daySpan === sp} onclick={() => setDaySpan(ctx, sp)}>
            {sp === 1 ? tr("common.todayOnly") : tr("view.daySpan", { sp })}
          </button>
        {/each}
      </div>
      {@render iconBtn("sx-btn", "copy", tr("view.dailyReportButton"), () => copyDailyReport(ctx), tr("common.copyDailyReport"))}
    {:else if ctx.section === "week"}
      {@render navBtn("‹", () => movePlan(ctx, -7))}
      {@render navBtn(tr("common.thisWeek"), () => movePlan(ctx, null))}
      {@render navBtn("›", () => movePlan(ctx, 7))}
    {:else if ctx.section === "schedule"}
      {@render navBtn("‹", () => moveSchedule(ctx, -1))}
      {@render navBtn(tr("common.today"), () => moveSchedule(ctx, null))}
      {@render navBtn("›", () => moveSchedule(ctx, 1))}
    {/if}

    {#if isTaskView}
      {#if ctx.section !== "schedule"}
        {@render iconBtn("sx-btn sx-sort", "arrow-up-down", info.sortLabel, () => cycleSortMode(ctx))}
      {/if}
      {#if ctx.section !== "month" && ctx.section !== "schedule"}
        {@render iconBtn(
          "sx-btn" + (ctx.batchMode ? " is-active-btn" : ""),
          "check-square",
          ctx.batchMode ? tr("view.exitBatch") : tr("view.batch"),
          () => toggleBatchMode(ctx),
          ctx.batchMode ? withShortcut(tr("view.exitBatch"), "Esc") : undefined
        )}
      {/if}
      {#if hasTaskGroups(ctx)}
        {@render iconBtn(
          "sx-btn sx-groups-btn" + (info.groupTasks ? " is-active-btn" : ""),
          "heading",
          tr("view.groups"),
          () => void toggleGroupTasks(ctx),
          tr("view.groupsTitle")
        )}
      {/if}
      {#if info.canUndo}
        {@render iconBtn("sx-btn sx-undo-btn", "undo-2", tr("view.undo"), () => void ctx.doUndo(), withShortcut(info.undoLabel || tr("view.undo"), "Mod+Z"))}
      {/if}
    {/if}
  </div>

  <div class="sx-header-right">
    {#if isTaskView}
      <button
        class="sx-mobile-search-btn"
        class:is-on={ctx.mobileSearchOpen || !!ctx.query}
        title={withShortcut(tr("view.search"), "/")}
        onclick={toggleMobileSearch}
        {@attach icon("search")}
      ></button>
      <SearchBox value={ctx.query} onChange={setQuery} mobileOpen={ctx.mobileSearchOpen} title={withShortcut(tr("view.search"), "/")} />
      {#if ctx.section === "month"}
        <label class="sx-toggle">
          <input type="checkbox" checked={ctx.monthOnlyDone} onchange={setMonthOnlyDone} />
          <span>{tr("view.completedOnly")}</span>
        </label>
      {:else}
        <label class="sx-toggle">
          <input type="checkbox" checked={info.hideDone} onchange={(ev) => setHideDone(ctx, ev.currentTarget.checked)} />
          <span>{tr("common.hideCompleted")}</span>
        </label>
      {/if}
      <button
        class="sx-mobile-more-btn"
        title={tr("view.moreOptions")}
        onclick={(ev) => openMobileMoreMenu(ctx, ev)}
        {@attach icon("ellipsis")}
      ></button>
      <button class="sx-header-add" title={withShortcut(tr("common.newTask"), "N")} onclick={() => ctx.openContextAddModal()} {@attach icon("plus")}></button>
    {:else if ctx.section === "memo"}
      <SearchBox value={ctx.memoQuery} onChange={setMemoQuery} mobileOpen={ctx.mobileSearchOpen} />
    {/if}
  </div>
</div>
