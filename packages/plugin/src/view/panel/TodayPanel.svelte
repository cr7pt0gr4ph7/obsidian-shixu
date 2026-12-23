<script lang="ts">
  // The Today panel: a header with the day span and "Open My day", and the day cards of "My day" from today on, with
  // only open tasks in them; today's card has the progress bar and its done list
  import { today } from "../../parser/dates";
  import { tr } from "../../i18n";
  import { dayProgress, daysFrom, dayTitle, progressTooltip, rowsOnDay, sortForDay } from "../../today";
  import { icon, tooltip } from "../attach";
  import AddRow from "../AddRow.svelte";
  import ColCount from "../ColCount.svelte";
  import DayRows from "../task/DayRows.svelte";
  import TaskRow from "../task/TaskRow.svelte";
  import type { TodayPanelContext } from "./context.svelte";

  // @tg: implements:: [[openspec:today-panel#Today panel content]]
  // @tg: implements:: [[decisions#The panel shows the day cards of My day]]
  let { ctx }: { ctx: TodayPanelContext } = $props();

  const SPANS: { span: 1 | 3 | 7; label: () => string }[] = [
    { span: 1, label: () => tr("today.spanToday") },
    { span: 3, label: () => tr("today.span3") },
    { span: 7, label: () => tr("today.span7") },
  ];

  const span = $derived.by(() => {
    void ctx.rev;
    return ctx.daySpan();
  });

  const cards = $derived.by(() => {
    void ctx.rev;
    const todayStr = today();
    const mode = ctx.sortMode();
    return daysFrom(todayStr, ctx.daySpan()).map((d, i) => {
      const isToday = i === 0;
      // The tasks of the card of this day in "My day", narrowed by the chosen context but not by the view's search and filters
      const all = rowsOnDay(ctx.store.lists, d, isToday, true, ctx.store.dayOffTag()).filter((r) => ctx.inActiveContext(r.task));
      const progress = dayProgress(all, d, ctx.store.dayOffTag(), (t) => ctx.store.deps.isActionable(t));
      const title = dayTitle(d, todayStr);
      return {
        i,
        d,
        title,
        progress,
        tooltip: progressTooltip(title, progress),
        rows: sortForDay(
          all.filter((r) => r.task.status === " "),
          mode
        ),
        doneRows: ctx.sortRows(all.filter((r) => r.task.status !== " ")),
      };
    });
  });

  function toggleCollapsed(d: string) {
    if (ctx.collapsedCards.has(d)) ctx.collapsedCards.delete(d);
    else ctx.collapsedCards.add(d);
  }

  // @tg: implements:: [[openspec:today-panel#Today panel progress]]
  function toggleProgress() {
    ctx.progressExpanded = !ctx.progressExpanded;
  }

  function onProgressKey(ev: KeyboardEvent) {
    if (ev.key === "Enter" || ev.key === " ") {
      ev.preventDefault();
      toggleProgress();
    }
  }

  function onHeadKey(ev: KeyboardEvent, d: string) {
    if (ev.key === "Enter" || ev.key === " ") {
      ev.preventDefault();
      toggleCollapsed(d);
    }
  }
</script>

<div class="qx-today-head">
  <div class="qx-today-spans" role="group" aria-label={tr("today.spanLabel")}>
    {#each SPANS as s (s.span)}
      <button class="qx-today-span" class:is-active={span === s.span} aria-pressed={span === s.span} onclick={() => void ctx.setDaySpan(s.span)}>{s.label()}</button>
    {/each}
  </div>
  <button class="qx-today-open" onclick={() => ctx.openMyDay()}><span class="qx-today-open-ic" {@attach icon("calendar-check")}></span>{tr("today.openMyDay")}</button>
</div>

<div class="qx-today-cards" data-scroll-key="today:cards">
  {#each cards as card (card.d)}
    {@const collapsed = card.i > 0 && ctx.collapsedCards.has(card.d)}
    <div class="qx-day-card qx-today-card" class:is-today={card.i === 0} data-date={card.d}>
      {#if card.i > 0}
        <div
          class="qx-day-card-head is-clickable"
          role="button"
          tabindex="0"
          aria-expanded={!collapsed}
          onclick={() => toggleCollapsed(card.d)}
          onkeydown={(ev) => onHeadKey(ev, card.d)}
        >
          <span class="qx-agenda-chev" {@attach icon(collapsed ? "chevron-right" : "chevron-down")}></span>
          <span class="qx-day-card-title">{card.title}</span>
          <ColCount n={card.progress.open} />
        </div>
      {:else}
        <div class="qx-day-card-head">
          <span class="qx-day-card-title">{card.title}</span>
          <ColCount n={card.progress.open} />
        </div>
      {/if}

      {#if card.i === 0 && card.progress.total > 0}
        <div
          class="qx-day-progress is-clickable"
          class:is-expanded={ctx.progressExpanded}
          role="button"
          tabindex="0"
          aria-expanded={ctx.progressExpanded}
          {@attach tooltip(card.tooltip)}
          onclick={toggleProgress}
          onkeydown={onProgressKey}
        >
          <div class="qx-day-progress-bar"><div class="qx-day-progress-fill" style:width="{card.progress.pct}%"></div></div>
          <span class="qx-day-progress-text">{card.progress.done}/{card.progress.total} ({card.progress.pct}%)</span>
        </div>
        {#if ctx.progressExpanded}
          <div class="qx-today-done-list">
            {#each card.doneRows as r (r.task.id)}
              <TaskRow {ctx} list={r.list} task={r.task} contextDate={card.d} />
            {:else}
              <div class="qx-day-done-empty">{tr("common.noCompletedTasks")}</div>
            {/each}
          </div>
        {/if}
      {/if}

      {#if !collapsed}
        <div class="qx-day-card-body">
          {#snippet addRow()}<AddRow {ctx} cardKey="day:{card.d}" date={card.d} />{/snippet}
          <DayRows {ctx} rows={card.rows} contextDate={card.d} emptyText={tr("common.noTasks")} {addRow} />
        </div>
      {/if}
    </div>
  {/each}
</div>
