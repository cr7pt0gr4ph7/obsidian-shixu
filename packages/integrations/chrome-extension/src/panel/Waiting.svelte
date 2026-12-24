<script lang="ts">
  import { X } from "lucide";
  import type { WaitingTask } from "#chrome-extension/backend/backend";
  import { tr } from "#chrome-extension/i18n";
  import Icon from "./Icon.svelte";

  let { tasks, onDiscard }: { tasks: WaitingTask[]; onDiscard: (key: string) => void } = $props();
</script>

<section>
  <h2>{tr("waiting", { count: tasks.length })}</h2>
  <ul class="card">
    {#each tasks as task (task.key)}
      <li>
        <div>
          <p dir="auto">{task.text}</p>
          {#if task.refused}<p class="refused">{tr("refused")}</p>{/if}
        </div>
        <button class="icon-button" aria-label={tr("discard", { title: task.text })} title={tr("discard", { title: task.text })} onclick={() => onDiscard(task.key)}>
          <Icon icon={X} size={14} />
        </button>
      </li>
    {/each}
  </ul>
</section>

<style>
  h2 {
    margin-bottom: 6px;
    color: var(--meta);
    font-size: 12px;
  }

  li {
    display: flex;
    justify-content: space-between;
    gap: 8px;
    padding: 6px 6px 6px 12px;
    overflow-wrap: anywhere;
  }

  li + li {
    border-top: 1px solid var(--line);
  }

  div {
    min-width: 0;
    padding: 3px 0;
  }

  button {
    align-self: start;
  }

  .refused {
    color: var(--red);
  }
</style>
