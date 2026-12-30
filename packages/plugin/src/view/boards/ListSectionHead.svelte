<script lang="ts">
  // Heading of a list's section in "All" and "Unscheduled": a click collapses it, the icon opens the list appearance dialog
  import { listColorClass, listColorVar } from "@quiet-tasks/task-store/lists/appearance";
  import type { ListInfo } from "@quiet-tasks/task-parser/model";
  import { tr } from "@quiet-tasks/i18n";
  import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
  import { chevron, icon } from "@quiet-tasks/ui-controls/attach";
  import ColCount from "#obsidian-plugin/view/ColCount.svelte";
  import SectionAdd from "#obsidian-plugin/view/SectionAdd.svelte";
  import SelectAll from "#obsidian-plugin/view/task/SelectAll.svelte";
  import { batchHead } from "#obsidian-plugin/view/task/batchSelect";
  import BatchChip from "#obsidian-plugin/view/task/BatchChip.svelte";
  import { groupRowIds, type GroupRow } from "#obsidian-plugin/view/task/group";
  import { openListDialog, openListMenu } from "#obsidian-plugin/view/rail/menus";
  import { toggleIn } from "@quiet-tasks/utilities/collections";

  let {
    ctx,
    list: l,
    rows,
    open,
    groupKey,
  }: {
    ctx: QxViewContext;
    list: ListInfo;
    rows: GroupRow[];
    /** Number of open tasks */
    open: number;
    /** Identifies the section among the collapsed ones (`ctx.collapsedGroups`), e.g. `all:Home` */
    groupKey: string;
  } = $props();

  const look = $derived.by(() => {
    void ctx.rev;
    return { color: ctx.store.colorOf(l.name), icon: ctx.store.iconOf(l.name) };
  });
  const collapsed = $derived(ctx.collapsedGroups.has(groupKey));

  const rowIds = $derived(groupRowIds(ctx, rows, groupKey));

  function toggle() {
    toggleIn(ctx.collapsedGroups, groupKey);
  }

  function onMenu(ev: MouseEvent) {
    ev.preventDefault();
    ev.stopPropagation();
    openListMenu(ctx, ev, l, rowIds);
  }

  function openEdit(ev: MouseEvent) {
    ev.stopPropagation();
    openListDialog(ctx, l.name);
  }
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class="qx-list-sec-head" onclick={toggle} oncontextmenu={onMenu} {@attach batchHead(ctx, () => rowIds)}>
  <SelectAll {ctx} ids={rowIds} />
  <span class="qx-agenda-chev" {@attach chevron(!collapsed)}></span>
  <span class="qx-list-ic {listColorClass(look.color)}" style:--qx-c={listColorVar(look.color)} onclick={openEdit} {@attach icon(look.icon)}></span>
  <span class="qx-col-name">{l.name}</span>
  <ColCount n={open} />
  <BatchChip {ctx} tasks={rows.map((r) => r.task)} />
  <SectionAdd title={tr("common.newTaskIn", { name: l.name })} onAdd={() => ctx.openContextAddModal({ defaultList: l.name })} onMore={onMenu} />
</div>
