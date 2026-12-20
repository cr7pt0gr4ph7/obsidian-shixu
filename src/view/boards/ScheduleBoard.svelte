<script lang="ts">
  // Schedule board: hourly timeline (07:00–23:00) of timed tasks, with drop targets for each hour
  import { Notice } from "obsidian";
  import { addDays, fmtDate, pad, parseDateOrToday, today, weekdayShort } from "../../parser/dates";
  import { tr } from "../../i18n";
  import { AddTaskModal } from "../modals/addTask";
  import { taskCoversDate, type ListInfo, type TaskNode, listColorClass, listColorVar } from "../../store";
  import type { ShixuViewContext } from "../context.svelte";
  import { reportBoardTasks } from "../searchMatches.svelte";
  import ColCount from "../ColCount.svelte";
  import TaskRow from "../task/TaskRow.svelte";
  import SelectAll from "../task/SelectAll.svelte";
  import { isPopping, toggleFromCircle } from "../task/checkPop";
  import { taskDrag } from "../task/dragDrop";
  import { matchesQuery } from "../filters";

  // @tg: implements:: [[openspec:planning-boards#Schedule timeline]] {reviewed: "fp:2b62e96564fc"}
  // @tg: implements:: [[openspec:planning-boards#Current time in the schedule]] {reviewed: "fp:2b62e96564fc"}
  let { ctx }: { ctx: ShixuViewContext } = $props();

  type Row = { list: ListInfo; task: TaskNode; color: string; status: string; time: string | null; title: string };

  const data = $derived.by(() => {
    void ctx.rev;
    const todayStr = today();
    const dateObj = addDays(parseDateOrToday(todayStr), ctx.scheduleOffset);
    const dStr = fmtDate(dateObj);
    const isToday = dStr === todayStr;
    const hideDone = ctx.hideDone();
    const allDay: { list: ListInfo; task: TaskNode }[] = [];
    const byHour = new Map<number, Row[]>();
    for (const l of ctx.store.lists) {
      for (const t of l.tasks) {
        if (hideDone && t.status !== " ") continue;
        if (!matchesQuery(ctx, t, l.name, false)) continue;
        const matchDay = taskCoversDate(t, dStr) || (isToday && t.due && t.due < dStr && t.status === " ");
        if (!matchDay) continue;
        if (t.time) {
          const h = Math.max(7, Math.min(23, Number(t.time.split(":")[0]) || 9));
          if (!byHour.has(h)) byHour.set(h, []);
          byHour.get(h)?.push({ list: l, task: t, color: ctx.store.colorOf(l.name), status: t.status, time: t.time, title: t.title });
        } else {
          allDay.push({ list: l, task: t });
        }
      }
    }
    const now = new Date();
    const hours = [];
    for (let h = 7; h <= 23; h++) {
      hours.push({
        h,
        label: `${pad(h)}:00`,
        isNow: isToday && h === now.getHours(),
        items: (byHour.get(h) || []).sort((a, b) => (a.time || "").localeCompare(b.time || "")),
      });
    }
    return {
      dStr,
      title: `${dStr} ${weekdayShort(dateObj.getDay())}${isToday ? tr("common.todaySuffix") : ""}`,
      allDay: ctx.sortRows(allDay),
      hours,
      nowTop: `${Math.round((now.getMinutes() / 60) * 100)}%`,
    };
  });

  let dragOverHour = $state<number | null>(null);

  // Drag a task onto an hour slot → set it to this date + HH:00
  // @tg: implements:: [[openspec:planning-boards#Schedule interactions]] {reviewed: "fp:2b62e96564fc"}
  async function ondrop(ev: DragEvent, hourStr: string) {
    dragOverHour = null;
    const taskId = ev.dataTransfer?.getData("text/shixu-task");
    if (taskId) {
      ev.preventDefault();
      await ctx.store.update(taskId, { due: data.dStr, time: hourStr });
      new Notice(tr("view.scheduledFor", { hourStr }));
    }
  }

  // Click an empty slot to create an event at that time directly
  // @tg: implements:: [[openspec:planning-boards#Schedule interactions]]
  function onSlotClick(ev: MouseEvent, hourStr: string) {
    if (ev.target !== ev.currentTarget) return;
    new AddTaskModal(ctx.app, ctx.store, {
      dateStr: data.dStr,
      timeStr: hourStr,
      defaultList: ctx.lastAddList,
      onDone: (ln) => (ctx.lastAddList = ln),
    }).open();
  }

  function toggle(ev: MouseEvent, id: string) {
    ev.stopPropagation();
    void toggleFromCircle(ctx, id);
  }

  function select(ev: MouseEvent, id: string) {
    ev.stopPropagation();
    ctx.selectedId = id;
  }

  reportBoardTasks(() => ctx, () => [...data.allDay, ...data.hours.flatMap((h) => h.items)]);
</script>

<div class="sx-timeline-wrap" data-scroll-key="schedule:timeline">
  <div class="sx-timeline-datebar"><span class="sx-timeline-date">{data.title}</span></div>

  <!-- All-day / no specific time (can be dragged to an hour slot below to set the time) -->
  <div class="sx-timeline-allday">
    <div class="sx-timeline-allday-head">
      <SelectAll {ctx} ids={data.allDay.map((r) => r.task.id)} />
      <span>{tr("view.allDayNoTime")}</span><ColCount n={data.allDay.length} />
    </div>
    {#if data.allDay.length}
      <div class="sx-timeline-allday-body">
        {#each data.allDay as r (r.task.id)}
          <TaskRow {ctx} list={r.list} task={r.task} contextDate={data.dStr} />
        {/each}
      </div>
    {/if}
  </div>

  <div class="sx-timeline-grid">
    {#each data.hours as hour (hour.h)}
      <div class="sx-tl-row" class:is-now-hour={hour.isNow}>
        <div class="sx-tl-label">{hour.label}</div>
        <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
        <div
          class="sx-tl-slot"
          class:is-drag-over={dragOverHour === hour.h}
          ondragover={(ev) => {
            if (ev.dataTransfer?.types.includes("text/shixu-task")) {
              ev.preventDefault();
              dragOverHour = hour.h;
            }
          }}
          ondragleave={() => (dragOverHour = null)}
          ondrop={(ev) => ondrop(ev, hour.label)}
          onclick={(ev) => onSlotClick(ev, hour.label)}
        >
          {#if hour.isNow}<div class="sx-tl-nowline" style:top={data.nowTop}></div>{/if}
          {#each hour.items as r (r.task.id)}
            <div class="sx-tl-event {listColorClass(r.color)}" style:--sx-c={listColorVar(r.color)} class:is-done={r.status !== " "} onclick={(ev) => select(ev, r.task.id)} {@attach taskDrag(ctx, r.task.id)}>
              <button class="sx-circle {listColorClass(r.color)}" class:is-popping={isPopping(r.task.id)} style:--sx-c={listColorVar(r.color)} onclick={(ev) => toggle(ev, r.task.id)}>{r.status === "x" || isPopping(r.task.id) ? "✓" : r.status === "-" ? "✕" : ""}</button>
              <span class="sx-tl-time">{r.time || hour.label}</span>
              <span class="sx-tl-title">{r.title}</span>
            </div>
          {/each}
        </div>
      </div>
    {/each}
  </div>
</div>
