<script lang="ts">
  import { Check, Repeat, X } from "lucide";
  import type { PanelTask } from "#chrome-extension/backend/backend";
  import { lang, tr } from "#chrome-extension/i18n";
  import Icon from "./Icon.svelte";

  interface Props {
    task: PanelTask;
    today: string;
    /** Leave out what the chosen view says already */
    hideList: boolean;
    busy: boolean;
    onToggle: () => void;
  }

  let { task, today, hideList, busy, onToggle }: Props = $props();

  // @tg: implements:: [[openspec:chrome-extension#Page text is only text]]
  const closed = $derived(task.status !== "open");
  // Noon, so that the day is the same in every time zone
  const date = $derived(
    task.date && task.date !== today ? new Date(`${task.date}T12:00`).toLocaleDateString(lang(), { month: "short", day: "numeric" }) : "",
  );
  const when = $derived([date, task.time].filter(Boolean).join(" "));
</script>

<li class:closed class:busy>
  <button
    class="check"
    class:urgent={task.urgent && !closed}
    aria-label={tr(closed ? "reopen" : "complete", { title: task.title })}
    aria-disabled={busy}
    onclick={() => !busy && onToggle()}
  >
    {#if closed !== busy}<Icon icon={task.status === "failed" ? X : Check} size={12} />{/if}
  </button>
  <div class="text">
    <!-- `auto`: a title can be in a script that runs from right to left -->
    <p class="title" dir="auto">{task.title}</p>
    <p class="meta">
      {#if task.status === "failed"}<span>{tr("failedTask")}</span>{/if}
      {#if task.progress && !closed}<span>{tr(task.progress === "waiting" ? "waitingTask" : "inProgress")}</span>{/if}
      {#if task.overdue && !closed}<span class="red">{tr("overdue")}</span>{/if}
      {#if when}<span class:red={task.overdue && !closed}>{when}</span>{/if}
      {#if !hideList}<span dir="auto">{task.list}</span>{/if}
      {#if task.important}<span>{tr("important")}</span>{/if}
      {#if task.urgent}<span>{tr("urgent")}</span>{/if}
      {#if task.repeats}<span class="icon" role="img" aria-label={tr("repeats")} title={tr("repeats")}><Icon icon={Repeat} size={11} /></span>{/if}
      {#if task.subtasks.total}
        {@const label = tr("subtasks", task.subtasks)}
        <span role="img" aria-label={label} title={label}>{task.subtasks.done}/{task.subtasks.total}</span>
      {/if}
      {#each task.tags as tag (tag)}<span dir="auto">#{tag}</span>{/each}
    </p>
  </div>
</li>

<style>
  li {
    display: flex;
    gap: 10px;
    padding: 9px 12px;
  }

  li + :global(li) {
    border-top: 1px solid var(--line);
  }

  .check {
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    width: 18px;
    height: 18px;
    margin-top: 1px;
    padding: 0;
    border: 1.5px solid var(--ring);
    border-radius: 50%;
  }

  .check:hover {
    border-color: var(--primary);
  }

  .check.urgent {
    border-color: var(--red);
  }

  .closed .check {
    border-color: transparent;
    background: var(--ring);
    color: var(--card);
  }

  .busy {
    opacity: 0.6;
  }

  .text {
    min-width: 0;
  }

  .title {
    overflow-wrap: anywhere;
  }

  .closed .title {
    color: var(--meta);
    text-decoration: line-through;
  }

  .meta {
    display: flex;
    flex-wrap: wrap;
    gap: 0 8px;
    color: var(--meta);
    font-size: 11.5px;
  }

  .icon {
    display: inline-flex;
    align-items: center;
  }

  .red {
    color: var(--red);
  }
</style>
