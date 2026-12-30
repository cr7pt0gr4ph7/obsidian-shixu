<script lang="ts">
  import { isOpenStatus } from "#obsidian-plugin/statuses";
  // Recurring board: repeating tasks grouped by repeat rule
  import { today } from "@quiet-tasks/utilities/dates";
  import { canonicalRepeat } from "@quiet-tasks/task-parser/text/repeat";
  import { humanRepeat } from "@quiet-tasks/task-views/dateLabels";
  import { tr } from "@quiet-tasks/i18n";
  import type { TaskHit } from "@quiet-tasks/task-parser/model";
  import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
  import { reportBoardTasks } from "#obsidian-plugin/view/searchMatches.svelte.js";
  import { icon } from "@quiet-tasks/ui-controls/attach";
  import ColCount from "#obsidian-plugin/view/ColCount.svelte";
  import SectionAdd from "#obsidian-plugin/view/SectionAdd.svelte";
  import { openCardMenu } from "#obsidian-plugin/view/widgets";
  import TaskGroup from "#obsidian-plugin/view/task/TaskGroup.svelte";
  import SelectAll from "#obsidian-plugin/view/task/SelectAll.svelte";
  import { batchHead } from "#obsidian-plugin/view/task/batchSelect";
  import BatchChip from "#obsidian-plugin/view/task/BatchChip.svelte";
  import { groupRowIds } from "#obsidian-plugin/view/task/group";
  import { repeatDrop } from "#obsidian-plugin/view/task/dragDrop";
  import { matchesQuery } from "#obsidian-plugin/view/filters";

  // @tg: implements:: [[openspec:recurring-board#Recurring board]]
  let { ctx }: { ctx: QxViewContext } = $props();

  const buckets = $derived.by(() => {
    void ctx.rev;
    const hideDone = ctx.hideDone();
    // key is the standard repeat rule (custom rules go under "custom"), label is the display name
    const buckets: { key: string; label: string; icon: string; items: TaskHit[] }[] = [
      { key: "every day", label: humanRepeat("every day"), icon: "sun", items: [] },
      { key: "every weekday", label: humanRepeat("every weekday"), icon: "briefcase", items: [] },
      { key: "every week", label: humanRepeat("every week"), icon: "calendar-days", items: [] },
      { key: "every month", label: humanRepeat("every month"), icon: "calendar", items: [] },
      { key: "every year", label: humanRepeat("every year"), icon: "sparkles", items: [] },
      { key: "custom", label: tr("view.custom"), icon: "sliders", items: [] },
    ];
    for (const l of ctx.store.lists) {
      for (const t of l.tasks) {
        if (!t.repeat || (hideDone && !isOpenStatus(t.status)) || !matchesQuery(ctx, t, l.name)) continue;
        const r = canonicalRepeat(t.repeat);
        const bucket = buckets.find((b) => b.key === r) || buckets[buckets.length - 1];
        bucket.items.push({ list: l, task: t });
      }
    }
    return buckets
      .filter((b) => b.key !== "every year" || b.items.length)
      .map((b) => ({ ...b, items: ctx.sortRows(b.items), open: b.items.filter((x) => isOpenStatus(x.task.status)).length }));
  });

  reportBoardTasks(() => ctx, () => buckets.flatMap((b) => b.items));
</script>

{#each buckets as b (b.key)}
  {@const onAdd = b.key !== "custom" ? () => ctx.openContextAddModal({ dateStr: today(), repeat: b.key }) : undefined}
  {@const rowIds = groupRowIds(ctx, b.items, `repeat:${b.key}`)}
  {@const onMenu = (ev: MouseEvent) => openCardMenu(ctx, ev, { onAdd, rowIds })}
  <div class="qx-col" {@attach repeatDrop(ctx, b.key === "custom" ? null : b.key, b.label)}>
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div class="qx-col-head" oncontextmenu={onMenu} {@attach batchHead(ctx, () => rowIds)}>
      <SelectAll {ctx} ids={rowIds} />
      <span class="qx-col-head-ic" {@attach icon(b.icon)}></span>
      <span class="qx-col-name">{b.label}</span>
      <ColCount n={b.open} />
      <BatchChip {ctx} tasks={b.items.map((r) => r.task)} />
      <SectionAdd title={tr("view.newRecurringTask", { label: b.label })} {onAdd} onMore={onMenu} />
    </div>
    <div class="qx-col-body" data-scroll-key="repeat:{b.key}"><TaskGroup {ctx} rows={b.items} colKey="repeat:{b.key}" /></div>
  </div>
{/each}
