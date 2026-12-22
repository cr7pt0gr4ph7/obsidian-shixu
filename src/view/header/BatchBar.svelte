<script lang="ts">
  // Batch mode: completing, moving, rescheduling or deleting the selected tasks together
  import { addDays, fmtDate, parseDateOrToday, today } from "../../parser/dates";
  import { tr } from "../../i18n";
  import type { ShixuViewContext } from "../context.svelte";
  import { batchSelection, runBatch, runBatchOn, type BatchAction } from "../task/batchSelect";
  import { copyToClipboard } from "../task/clipboard";
  import { tooltip } from "../attach";
  import { withShortcut } from "../shortcuts";

  // @tg: implements:: [[openspec:task-operations#Batch actions]] {reviewed: "fp:57a79bf32415"}
  // @tg: implements:: [[openspec:task-clipboard#Clipboard controls]]
  let { ctx }: { ctx: ShixuViewContext } = $props();

  const lists = $derived.by(() => {
    void ctx.rev;
    return ctx.store.lists.map((l) => l.name);
  });

  const run = (fn: (ids: string[]) => Promise<number>, msg: (n: number) => string, action: BatchAction) => runBatch(ctx, fn, msg, action);

  // In My day and My week, the selection can be put on the shelf, or taken off it when every selected top-level task is
  // shelved; subtasks are never shelved and don't count
  // @tg: implements:: [[openspec:planning-boards#Shelving from My day and My week]]
  // Only the selected tasks the board shows count, and only they are changed (see `batchSelection`)
  const selection = $derived.by(() => {
    void ctx.rev;
    return batchSelection(ctx);
  });
  const topLevel = $derived(selection.map((id) => ctx.store.find(id)).filter((h) => !!h && h.list.tasks.includes(h.task)));
  const allShelved = $derived(topLevel.length > 0 && topLevel.every((h) => h!.task.shelved));

  const tomorrow = () => fmtDate(addDays(parseDateOrToday(today()), 1));

  const goals = $derived.by(() => {
    void ctx.rev;
    return ctx.store.activeGoals().map((g) => g.name);
  });

  // Link every selected task to one goal; tasks that name it already are skipped
  // @tg: implements:: [[openspec:task-operations#Batch goal action]]
  function onGoal(ev: Event) {
    const name = (ev.currentTarget as HTMLSelectElement).value;
    const goal = name ? ctx.store.goalByName(name) : undefined;
    if (!goal) return;
    // Not a task change the usage hints know, so nothing is reported to them
    void runBatchOn(ctx, batchSelection(ctx), (ids) => ctx.store.batchAddGoal(ids, goal), (n) => tr("goals.linkedTasks", { count: n, name: goal.name }));
  }

  function onMove(ev: Event) {
    const target = (ev.currentTarget as HTMLSelectElement).value;
    if (!target) return;
    void run((ids) => ctx.store.batchMove(ids, target), (n) => tr("view.movedTasksTo", { count: n, target }), { action: "move", value: target });
  }
</script>

<div class="sx-batchbar">
  <span class="sx-batch-count">{tr("view.selectedCount", { n: selection.length })}</span>
  <div class="sx-batch-acts">
    <button class="sx-btn-primary sx-btn-xs" disabled={!selection.length} onclick={() => run((ids) => ctx.store.batchComplete(ids), (n) => tr("view.completedTasks", { count: n }), { action: "complete" })}>
      {tr("common.complete")}
    </button>
    <button class="sx-btn sx-btn-xs" disabled={!selection.length} onclick={() => run((ids) => ctx.store.batchPostpone(ids, today()), (n) => tr("view.movedTasksToToday", { count: n }), { action: "reschedule", value: "today" })}>
      {tr("common.today")}
    </button>
    <button
      class="sx-btn sx-btn-xs"
      disabled={!selection.length}
      onclick={() => run((ids) => ctx.store.batchPostpone(ids, tomorrow()), (n) => tr("view.movedTasksToTomorrow", { count: n }), { action: "reschedule", value: "tomorrow" })}
    >
      {tr("common.tomorrow")}
    </button>
    {#if (ctx.section === "day" || ctx.section === "week") && topLevel.length}
      <button
        class="sx-btn sx-btn-xs"
        onclick={() => {
          const shelve = !allShelved;
          void run(
            (ids) => ctx.store.setShelved(ids, shelve),
            (n) => tr(shelve ? "view.shelvedTasksNotice" : "view.unshelvedTasksNotice", { count: n }),
            { action: shelve ? "shelve" : "unshelve" }
          );
        }}
      >
        {allShelved ? tr("view.unshelve") : tr("view.shelve")}
      </button>
    {/if}
    <select class="sx-btn sx-btn-xs" disabled={!selection.length} onchange={onMove}>
      <option value="">{tr("view.moveTo")}</option>
      {#each lists as name (name)}<option value={name}>{name}</option>{/each}
    </select>
    {#if goals.length}
      <select class="sx-btn sx-btn-xs sx-batch-goal" disabled={!selection.length} onchange={onGoal}>
        <option value="">{tr("goals.batchGoal")}</option>
        {#each goals as name (name)}<option value={name}>{name}</option>{/each}
      </select>
    {/if}
    <button class="sx-btn sx-btn-xs sx-batch-cut" disabled={!selection.length} {@attach tooltip(withShortcut(tr("view.cut"), "Mod+X"))} onclick={() => void copyToClipboard(ctx, true)}>
      {tr("view.cut")}
    </button>
    <button class="sx-btn sx-btn-xs sx-batch-copy" disabled={!selection.length} {@attach tooltip(withShortcut(tr("view.copy"), "Mod+C"))} onclick={() => void copyToClipboard(ctx, false)}>
      {tr("view.copy")}
    </button>
    <button class="sx-btn sx-btn-xs sx-btn-danger" disabled={!selection.length} onclick={() => run((ids) => ctx.store.batchDelete(ids), (n) => tr("view.deletedTasks", { count: n }), { action: "delete" })}>
      {tr("common.delete")}
    </button>
  </div>
</div>
