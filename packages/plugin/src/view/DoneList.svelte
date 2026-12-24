<script lang="ts">
  import { isFailedStatus } from "#obsidian-plugin/statuses";
  // The list below a day's progress bar in "My day" and the Today panel: one slim line per completed or failed task
  import type { TaskHit } from "@quiet-tasks/task-parser/model";
  import { tr } from "@quiet-tasks/i18n";
  import { linkText } from "#obsidian-plugin/features/today/today";
  import { icon } from "@quiet-tasks/ui-controls/attach";
  import type { TaskHost } from "./host.svelte";

  // @tg: implements:: [[openspec:planning-boards#Day progress bar]] {confidence: partial}
  // @tg: implements:: [[openspec:today-panel#Today panel progress]] {confidence: partial}
  let { ctx, rows, hidden = false }: { ctx: TaskHost; rows: TaskHit[]; hidden?: boolean } = $props();

  function open(ev: Event, id: string) {
    ev.stopPropagation();
    ctx.selectTask(id);
  }

  function onKey(ev: KeyboardEvent, id: string) {
    if (ev.key !== "Enter" && ev.key !== " ") return;
    ev.preventDefault();
    open(ev, id);
  }
</script>

<div class="qx-day-done-list" class:is-hidden={hidden}>
  {#each rows as r (r.task.id)}
    {@const failed = isFailedStatus(r.task.status)}
    <div
      class="qx-day-done-item"
      class:is-fail={failed}
      class:is-selected={r.task.id === ctx.selectedId}
      role="button"
      tabindex="0"
      onclick={(ev) => open(ev, r.task.id)}
      onkeydown={(ev) => onKey(ev, r.task.id)}
    >
      <span class="qx-day-done-ic" {@attach icon(failed ? "x" : "check")}></span>
      <span class="qx-day-done-title">{linkText(r.task.title)}</span>
      <span class="qx-day-done-list-name">{r.list.name}</span>
    </div>
  {:else}
    <div class="qx-day-done-empty">{tr("common.noCompletedTasks")}</div>
  {/each}
</div>
