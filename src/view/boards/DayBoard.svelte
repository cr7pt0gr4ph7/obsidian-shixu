<script lang="ts">
  // Day board ("My day"): stacked focus feed of one or more upcoming days, with the day's progress and manual task order
  import { addDays, diffDays, fmtDate, fmtMonthDay, parseDateOrToday, today, WEEKDAYS } from "../../parser/dates";
  import { tr } from "../../i18n";
  import type { ShixuViewContext } from "../context.svelte";
  import { icon } from "../attach";
  import ColCount from "../ColCount.svelte";
  import SectionAdd from "../SectionAdd.svelte";
  import { openSectionMenu } from "../widgets";
  import DayRows from "../task/DayRows.svelte";
  import { dateDropTarget } from "../task/dragDrop";
  import { matchesQuery } from "../filters";
  import { dayOrderIds, dayResetOrder, rowsForDay, shelvedRows, sortDayRows } from "./days";

  // @tg: implements:: [[openspec:planning-boards#My day]] {reviewed: "fp:32acff938270"}
  let { ctx }: { ctx: ShixuViewContext } = $props();

  const days = $derived.by(() => {
    void ctx.rev;
    const todayStr = today();
    const base = addDays(parseDateOrToday(todayStr), ctx.planOffset);
    const hideDone = ctx.hideDone();
    const out = [];
    for (let i = 0; i < ctx.daySpan(); i++) {
      const dateObj = addDays(base, i);
      const d = fmtDate(dateObj);
      const isToday = d === todayStr;
      const all = rowsForDay(ctx, d, isToday, true).filter((r) => matchesQuery(ctx, r.task));
      const done = all.filter((r) => r.task.status === "x").length;
      const dist = diffDays(todayStr, d);
      const rel = isToday ? tr("common.today") : dist === 1 ? tr("common.tomorrow") : dist === 2 ? tr("common.in2Days") : "";
      const dayDate = `${fmtMonthDay(dateObj)} ${WEEKDAYS[dateObj.getDay()]}`;
      out.push({
        i,
        d,
        isToday,
        title: rel ? `${rel} · ${dayDate}` : dayDate,
        dayIds: dayOrderIds(ctx, d, isToday, true),
        resetOrder: dayResetOrder(ctx, d, isToday, true),
        open: all.filter((r) => r.task.status === " ").length,
        done,
        total: all.length,
        pct: all.length ? Math.round((done / all.length) * 100) : 0,
        doneRows: ctx.sortRows(all.filter((r) => r.task.status === "x" || r.task.status === "-")),
        rows: sortDayRows(ctx, all.filter((r) => !hideDone || r.task.status === " ")),
      });
    }
    return out;
  });

  // The "Shelved tasks" card below the day cards: shown while any task is shelved
  // @tg: implements:: [[openspec:planning-boards#Shelved tasks card]]
  const shelf = $derived.by(() => {
    void ctx.rev;
    const hideDone = ctx.hideDone();
    const all = shelvedRows(ctx);
    if (!all.length) return null;
    const shown = all.filter((r) => matchesQuery(ctx, r.task));
    return {
      open: shown.filter((r) => r.task.status === " ").length,
      rows: ctx.sortRows(shown.filter((r) => !hideDone || r.task.status === " ")),
    };
  });
  const shelfCollapsed = $derived(ctx.collapsedGroups.has("day:shelf"));

  // @tg: implements:: [[openspec:planning-boards#Day cards]] {reviewed: "fp:32acff938270"}
  function toggleCollapsed(d: string) {
    const key = `day:${d}`;
    if (ctx.collapsedGroups.has(key)) ctx.collapsedGroups.delete(key);
    else ctx.collapsedGroups.add(key);
  }

  // @tg: implements:: [[openspec:planning-boards#Day progress]] {reviewed: "fp:32acff938270"}
  function toggleProgress() {
    ctx.dayProgressExpanded = !ctx.dayProgressExpanded;
  }

  function onProgressKey(ev: KeyboardEvent) {
    if (ev.key === "Enter" || ev.key === " ") {
      ev.preventDefault();
      toggleProgress();
    }
  }
</script>

<div class="sx-stream-wrap" data-scroll-key="day:stack">
  {#each days as day (day.d)}
    {@const collapsed = day.i > 0 && ctx.collapsedGroups.has(`day:${day.d}`)}
    {@const onAdd = () => ctx.openContextAddModal({ dateStr: day.d })}
    <div class="sx-day-card" class:is-today={day.isToday} class:is-primary-day={day.i === 0} {@attach dateDropTarget(ctx, day.d, day.dayIds)}>
      <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
      <div
        class="sx-day-card-head"
        class:is-clickable={day.i > 0}
        onclick={day.i > 0 ? () => toggleCollapsed(day.d) : undefined}
        oncontextmenu={(ev) => openSectionMenu(ev, onAdd, day.resetOrder)}
      >
        {#if day.i > 0}<span class="sx-agenda-chev" {@attach icon(collapsed ? "chevron-right" : "chevron-down")}></span>{/if}
        <span class="sx-day-card-title">{day.title}</span>
        <ColCount n={day.open} />
        <SectionAdd title={tr("common.newTaskOn", { d: day.d })} {onAdd} resetOrder={day.resetOrder} />
      </div>

      {#if day.i === 0 && day.total > 0}
        <div
          class="sx-day-progress is-clickable"
          class:is-expanded={ctx.dayProgressExpanded}
          role="button"
          tabindex="0"
          aria-expanded={ctx.dayProgressExpanded}
          title="{day.title} · {tr('common.tasksCompleted', { done: day.done, count: day.total, pct: day.pct })}"
          onclick={toggleProgress}
          onkeydown={onProgressKey}
        >
          <div class="sx-day-progress-bar"><div class="sx-day-progress-fill" style:width="{day.pct}%"></div></div>
          <span class="sx-day-progress-text">{day.done}/{day.total} ({day.pct}%)</span>
        </div>
        <div class="sx-day-done-list" class:is-hidden={!ctx.dayProgressExpanded}>
          {#each day.doneRows as r (r.task.id)}
            {@const failed = r.task.status === "-"}
            <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
            <div
              class="sx-day-done-item"
              class:is-fail={failed}
              class:is-selected={r.task.id === ctx.selectedId}
              onclick={(ev) => {
                ev.stopPropagation();
                ctx.selectedId = r.task.id;
              }}
            >
              <span class="sx-day-done-ic" {@attach icon(failed ? "x" : "check")}></span>
              <span class="sx-day-done-title">{r.task.title}</span>
              <span class="sx-day-done-list-name">{r.list.name}</span>
            </div>
          {:else}
            <div class="sx-day-done-empty">{tr("common.noCompletedTasks")}</div>
          {/each}
        </div>
      {/if}

      {#if !collapsed}
        <div class="sx-day-card-body">
          <DayRows {ctx} rows={day.rows} contextDate={day.d} dayIds={day.dayIds} emptyText={tr("common.noTasks")} />
        </div>
      {/if}
    </div>
  {/each}
  {#if shelf}
    <div class="sx-day-card sx-shelf-card">
      <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
      <div class="sx-day-card-head is-clickable" onclick={() => toggleCollapsed("shelf")}>
        <span class="sx-agenda-chev" {@attach icon(shelfCollapsed ? "chevron-right" : "chevron-down")}></span>
        <span class="sx-day-card-title">{tr("view.shelvedTasks")}</span>
        <ColCount n={shelf.open} />
      </div>
      {#if !shelfCollapsed}
        <div class="sx-day-card-body">
          <DayRows {ctx} rows={shelf.rows} emptyText={tr("common.noTasks")} />
        </div>
      {/if}
    </div>
  {/if}
</div>
