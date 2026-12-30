<script lang="ts">
  // Batch mode: completing, moving, rescheduling or deleting the selected tasks together
  import { tr } from "@quiet-tasks/i18n";
  import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
  import { batchSelection, runBatch, runBatchOn, type BatchAction } from "#obsidian-plugin/view/task/batchSelect";
  import { batchDuplicate, batchEditDetails, batchHasOpen, batchSetStatus, batchToToday, batchToTomorrow } from "#obsidian-plugin/view/task/actions";
  import { copyToClipboard } from "#obsidian-plugin/view/task/clipboard";
  import { batchTaskMenu } from "#obsidian-plugin/view/task/row";
  import { tooltip } from "@quiet-tasks/ui-controls/attach";
  import IconButton from "@quiet-tasks/ui-controls/IconButton.svelte";
  import { withShortcut } from "@quiet-tasks/ui-obsidian/shortcuts";
  import { addStatusItems } from "#obsidian-plugin/view/task/statusMenu";
  import { Menu } from "obsidian";

  // @tg: implements:: [[openspec:task-operations#Batch actions]] {reviewed: "fp:57a79bf32415"}
  // @tg: implements:: [[openspec:task-clipboard#Clipboard controls]]
  let { ctx }: { ctx: QxViewContext } = $props();

  const lists = $derived.by(() => {
    void ctx.rev;
    return ctx.store.lists.map((l) => l.name);
  });

  // @tg: implements:: [[openspec:task-statuses#Status menu]]
  function openStatus(ev: MouseEvent) {
    const menu = new Menu();
    addStatusItems(menu, null, (box) => void batchSetStatus(ctx, box));
    menu.showAtMouseEvent(ev);
  }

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

  // Completed and failed tasks can't be moved to a later day
  // @tg: implements:: [[openspec:task-rows#Completion date from the task menu]]
  const hasOpen = $derived.by(() => {
    void ctx.rev;
    return batchHasOpen(ctx);
  });

  const goals = $derived.by(() => {
    void ctx.rev;
    return ctx.store.activeGoals().map((g) => g.name);
  });

  /** The entry chosen in a select of the bar, which then shows its label again and gives up the focus, so keys reach the view */
  function takeChoice(ev: Event): string {
    const el = ev.currentTarget as HTMLSelectElement;
    const value = el.value;
    el.value = "";
    el.blur();
    return value;
  }

  // Link every selected task to one goal; tasks that name it already are skipped
  // @tg: implements:: [[openspec:task-operations#Batch goal action]]
  function onGoal(ev: Event) {
    const name = takeChoice(ev);
    const goal = name ? ctx.store.goalByName(name) : undefined;
    if (!goal) return;
    // Not a task change the usage hints know, so nothing is reported to them
    void runBatchOn(ctx, batchSelection(ctx), (ids) => ctx.store.batchAddGoal(ids, goal), (n) => tr("goals.linkedTasks", { count: n, name: goal.name }));
  }

  function onMove(ev: Event) {
    const target = takeChoice(ev);
    if (!target) return;
    void run((ids) => ctx.store.batchMove(ids, target), (n) => tr("view.movedTasksTo", { count: n, target }), { action: "move", value: target });
  }

  /** The menu of the selection, as a right-click on a selected row opens it */
  // @tg: implements:: [[openspec:task-operations#Batch bar menu]]
  function openMenu(ev: MouseEvent) {
    const r = (ev.currentTarget as HTMLElement).getBoundingClientRect();
    batchTaskMenu(ctx).showAtPosition({ x: r.left, y: r.top });
  }
</script>

<!-- Its actions would change the tasks under what is entered in the batch details -->
<div class="qx-batchbar" inert={!!ctx.batchDetail}>
  <span class="qx-batch-count">{tr("view.selectedCount", { n: selection.length })}</span>
  <div class="qx-batch-acts">
    <button class="qx-btn-primary qx-btn-xs" disabled={!selection.length} onclick={() => run((ids) => ctx.store.batchComplete(ids), (n) => tr("view.completedTasks", { count: n }), { action: "complete" })}>
      {tr("common.complete")}
    </button>
    <button class="qx-btn qx-btn-xs" disabled={!selection.length} onclick={() => batchToToday(ctx)}>
      {tr("common.today")}
    </button>
    <button class="qx-btn qx-btn-xs" disabled={!hasOpen} onclick={() => batchToTomorrow(ctx)}>
      {tr("common.tomorrow")}
    </button>
    {#if (ctx.section === "day" || ctx.section === "week") && topLevel.length}
      <button
        class="qx-btn qx-btn-xs"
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
    <select class="qx-btn qx-btn-xs" disabled={!selection.length} onchange={onMove}>
      <option value="">{tr("view.moveTo")}</option>
      {#each lists as name (name)}<option value={name}>{name}</option>{/each}
    </select>
    {#if goals.length}
      <select class="qx-btn qx-btn-xs qx-batch-goal" disabled={!selection.length} onchange={onGoal}>
        <option value="">{tr("goals.batchGoal")}</option>
        {#each goals as name (name)}<option value={name}>{name}</option>{/each}
      </select>
    {/if}
    <!-- @tg: implements:: [[openspec:task-statuses#Status menu]] -->
    <button class="qx-btn qx-btn-xs qx-batch-status" disabled={!selection.length} aria-haspopup="menu" onclick={openStatus}>
      {tr("statuses.menu")}
    </button>
    <button class="qx-btn qx-btn-xs qx-batch-details" disabled={!selection.length} onclick={() => void batchEditDetails(ctx)}>
      {tr("view.editDetails")}
    </button>
    <button class="qx-btn qx-btn-xs qx-batch-cut" disabled={!selection.length} {@attach tooltip(withShortcut(tr("view.cut"), "Mod+X"))} onclick={() => void copyToClipboard(ctx, true)}>
      {tr("view.cut")}
    </button>
    <button class="qx-btn qx-btn-xs qx-batch-copy" disabled={!selection.length} {@attach tooltip(withShortcut(tr("view.copy"), "Mod+C"))} onclick={() => void copyToClipboard(ctx, false)}>
      {tr("view.copy")}
    </button>
    <button class="qx-btn qx-btn-xs qx-batch-duplicate" disabled={!selection.length} onclick={() => void batchDuplicate(ctx)}>
      {tr("view.duplicate")}
    </button>
    <button class="qx-btn qx-btn-xs qx-btn-danger" disabled={!selection.length} onclick={() => run((ids) => ctx.store.batchDelete(ids), (n) => tr("view.deletedTasks", { count: n }), { action: "delete" })}>
      {tr("common.delete")}
    </button>
    <IconButton class="qx-btn qx-btn-xs qx-batch-more" icon="ellipsis" tip={tr("view.moreOptions")} placement="top" disabled={!selection.length} aria-haspopup="menu" onclick={openMenu} />
  </div>
</div>
