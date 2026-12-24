<script lang="ts">
  // Content of the details dialog: the detail component for the host's selected task, mounted anew when the task
  // changes (moving it to another list gives it a new id), and closing the dialog once no task is selected or the
  // task no longer exists
  import type { TaskHost } from "#obsidian-plugin/view/host.svelte.js";
  import TaskDetail from "#obsidian-plugin/view/task/TaskDetail.svelte";

  // @tg: implements:: [[openspec:task-detail#Details dialog]]
  let { host, close }: { host: TaskHost; close: () => void } = $props();

  const hit = $derived.by(() => {
    void host.rev;
    return host.selectedId ? host.store.find(host.selectedId) : null;
  });

  $effect(() => {
    if (!hit) close();
  });
</script>

<div class="qx-root qx-detail-dialog">
  {#if hit}
    {#key hit.task.id}
      <TaskDetail ctx={host} list={hit.list} task={hit.task} />
    {/key}
  {/if}
</div>
