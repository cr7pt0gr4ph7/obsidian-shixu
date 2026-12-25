<script lang="ts">
  import { isFailedStatus } from "#obsidian-plugin/statuses";
  // The list below a day's progress bar in "My day" and the Today panel: one slim line per completed or failed task,
  // in the areas of the day (see `doneAreas`)
  import type { TaskHit } from "@quiet-tasks/task-parser/model";
  import { tr } from "@quiet-tasks/i18n";
  import { humanDate } from "@quiet-tasks/task-views/dateLabels";
  import { doneAreas, doneIconHint, linkText } from "@quiet-tasks/task-views/today";
  import { lastPlannedDay } from "@quiet-tasks/task-parser/taskDates";
  import { icon, tooltip } from "@quiet-tasks/ui-controls/attach";
  import { onButtonKey } from "@quiet-tasks/ui-controls/keys";
  import type { TaskHost } from "./host.svelte";
  import DoneAreaHead from "./DoneAreaHead.svelte";
  import { AREA_ICONS } from "./task/statusMenu";

  // @tg: implements:: [[openspec:planning-boards#Day progress bar]] {confidence: partial}
  // @tg: implements:: [[openspec:today-panel#Today panel progress]] {confidence: partial}
  // @tg: implements:: [[openspec:planning-boards#Completed tasks of a day]]
  let { ctx, rows, date, hidden = false }: { ctx: TaskHost; rows: TaskHit[]; /** The day the rows are of */ date: string; hidden?: boolean } = $props();

  const done = $derived(doneAreas(rows, date));

  function open(ev: Event, id: string) {
    ev.stopPropagation();
    ctx.selectTask(id);
  }
</script>

<div class="qx-day-done-list" class:is-hidden={hidden}>
  {#each done.areas as { area, rows: areaRows } (area)}
    {#if done.titled}<DoneAreaHead {area} />{/if}
    {#each areaRows as r (r.task.id)}
      {@const failed = isFailedStatus(r.task.status)}
      {@const areaIcon = AREA_ICONS[area]}
      {@const when = area === "earlier" ? lastPlannedDay(r.task) : area === "other" ? r.task.completedAt : null}
      <div
        class="qx-day-done-item"
        class:is-fail={failed}
        class:is-off-plan={!!areaIcon}
        class:is-selected={r.task.id === ctx.selectedId}
        role="button"
        tabindex="0"
        onclick={(ev) => open(ev, r.task.id)}
        onkeydown={onButtonKey((ev) => open(ev, r.task.id))}
      >
        <span class="qx-day-done-ic" {@attach icon(areaIcon ?? (failed ? "x" : "check"))} {@attach tooltip(doneIconHint(r.task, date))}></span>
        <span class="qx-day-done-title">{linkText(r.task.title)}</span>
        {#if when}<span class="qx-day-done-date">{humanDate(when)}</span>{/if}
        <span class="qx-day-done-list-name">{r.list.name}</span>
      </div>
    {/each}
  {:else}
    <div class="qx-day-done-empty">{tr("common.noCompletedTasks")}</div>
  {/each}
</div>
