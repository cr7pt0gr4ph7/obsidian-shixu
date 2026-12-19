<script lang="ts">
  // Batch mode: completing, moving, rescheduling or deleting the selected tasks together
  import { Notice } from "obsidian";
  import { addDays, fmtDate, parseDateOrToday, today } from "../../parser/dates";
  import { tr } from "../../i18n";
  import type { ShixuViewContext } from "../context.svelte";
  import { setBatchMode } from "../task/batchSelect";

  // @tg: implements:: [[openspec:task-operations#Batch actions]] {reviewed: "fp:57a79bf32415"}
  let { ctx }: { ctx: ShixuViewContext } = $props();

  const lists = $derived.by(() => {
    void ctx.rev;
    return ctx.store.lists.map((l) => l.name);
  });

  async function run(fn: (ids: string[]) => Promise<number>, msg: (n: number) => string) {
    const ids = [...ctx.batchIds];
    if (!ids.length) return;
    const n = await fn(ids);
    setBatchMode(ctx, false);
    ctx.render();
    if (n > 0) new Notice(msg(n));
  }

  // In My day and My week, the selection can be put on the shelf, or taken off it when every selected task is shelved
  // @tg: implements:: [[openspec:planning-boards#Shelving from My day and My week]]
  const allShelved = $derived.by(() => {
    void ctx.rev;
    const ids = [...ctx.batchIds];
    return ids.length > 0 && ids.every((id) => ctx.store.find(id)?.task.shelved);
  });

  const tomorrow = () => fmtDate(addDays(parseDateOrToday(today()), 1));

  function onMove(ev: Event) {
    const target = (ev.currentTarget as HTMLSelectElement).value;
    if (!target) return;
    void run((ids) => ctx.store.batchMove(ids, target), (n) => tr("view.movedTasksTo", { count: n, target }));
  }
</script>

<div class="sx-batchbar">
  <span class="sx-batch-count">{tr("view.selectedCount", { n: ctx.batchIds.size })}</span>
  <div class="sx-batch-acts">
    <button class="sx-btn-primary sx-btn-xs" onclick={() => run((ids) => ctx.store.batchComplete(ids), (n) => tr("view.completedTasks", { count: n }))}>
      {tr("common.complete")}
    </button>
    <button class="sx-btn sx-btn-xs" onclick={() => run((ids) => ctx.store.batchPostpone(ids, today()), (n) => tr("view.movedTasksToToday", { count: n }))}>
      {tr("common.today")}
    </button>
    <button
      class="sx-btn sx-btn-xs"
      onclick={() => run((ids) => ctx.store.batchPostpone(ids, tomorrow()), (n) => tr("view.movedTasksToTomorrow", { count: n }))}
    >
      {tr("common.tomorrow")}
    </button>
    {#if ctx.section === "day" || ctx.section === "week"}
      <button
        class="sx-btn sx-btn-xs"
        onclick={() => {
          const shelve = !allShelved;
          void run(
            (ids) => ctx.store.setShelved(ids, shelve),
            (n) => tr(shelve ? "view.shelvedTasksNotice" : "view.unshelvedTasksNotice", { count: n })
          );
        }}
      >
        {allShelved ? tr("view.unshelve") : tr("view.shelve")}
      </button>
    {/if}
    <select class="sx-btn sx-btn-xs" onchange={onMove}>
      <option value="">{tr("view.moveTo")}</option>
      {#each lists as name (name)}<option value={name}>{name}</option>{/each}
    </select>
    <button class="sx-btn sx-btn-xs sx-btn-danger" onclick={() => run((ids) => ctx.store.batchDelete(ids), (n) => tr("view.deletedTasks", { count: n }))}>
      {tr("common.delete")}
    </button>
  </div>
</div>
