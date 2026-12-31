<script lang="ts">
  import { isOpenStatus } from "#obsidian-plugin/statuses";
  // A list entry in the sidebar: click to open, Shift+click to show its tasks too, Ctrl/Cmd+click to hide them, context menu, drag to reorder, and accept dropped tasks
  import { Notice } from "obsidian";
  import { tr } from "@quiet-tasks/i18n";
  import { dropGroupInList, listDropSide, refusesTopLevelDrop } from "#obsidian-plugin/view/task/dragDrop";
  import type { RailGroupKey } from "@quiet-tasks/task-store/settings";
  import { listColorClass, listColorVar } from "@quiet-tasks/task-store/lists/appearance";
  import type { ListInfo } from "@quiet-tasks/task-parser/model";
  import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
  import { cutOffTooltip, icon, tooltip } from "@quiet-tasks/ui-controls/attach";
  import { keepShiftClickFromSelecting } from "#obsidian-plugin/view/filters";
  import { addedByClick, railFilterState, toggleRailFilter } from "./filterClicks";
  import PinButton from "./PinButton.svelte";
  import RailMore from "./RailMore.svelte";
  import { openListDialog, openListMenu } from "./menus";
  import { favoriteDrag } from "./railDrag";
  import { isCoarsePointer } from "@quiet-tasks/ui-controls/touch";
  import { reportMove, reportNav } from "#obsidian-plugin/view/hints/report";

  let {
    ctx,
    list,
    label,
    depth,
    group = "lists",
    reorderable = true,
  }: { ctx: QxViewContext; list: ListInfo; label: string; depth: number; group?: RailGroupKey; reorderable?: boolean } = $props();

  const uid = $props.id();
  let row: HTMLElement;
  let dragging = $state(false);
  /** Where a dragged list would land: before this one (moved up) or after it (moved down) */
  let dropSide = $state<"before" | "after" | null>(null);
  let dragOver = $state(false);

  const info = $derived.by(() => {
    void ctx.rev;
    return {
      color: ctx.store.colorOf(list.name),
      icon: ctx.store.iconOf(list.name),
      open: list.tasks.filter((t) => isOpenStatus(t.status) && ctx.inActiveContext(t)).length,
      pinned: ctx.store.isListPinned(list.name),
    };
  });
  const isActive = $derived(ctx.section === "single-list" && ctx.activeListName === list.name);
  const filtered = $derived(railFilterState(ctx, "list", list.name));

  function ondragstart(ev: DragEvent) {
    if (!reorderable) return;
    ev.dataTransfer?.setData("text/qx-col", list.name);
    if (ev.dataTransfer) ev.dataTransfer.effectAllowed = "move";
    ctx.draggingListName = list.name;
    dragging = true;
  }

  function ondragend() {
    ctx.draggingListName = null;
    dragging = dragOver = false;
    dropSide = null;
  }

  // @tg: implements:: [[openspec:task-rows#Drop indicators]]
  function ondragover(ev: DragEvent) {
    if (ev.dataTransfer?.types.includes("text/qx-col")) {
      // Dropped on itself a list keeps its place, and in a sorted "My lists" no list is moved: no mark
      if (ctx.draggingListName === list.name || !reorderable) return;
      ev.preventDefault();
      dropSide = listDropSide(ctx, list.name);
    } else if (ev.dataTransfer?.types.includes("text/qx-task") && !refusesTopLevelDrop(ctx)) {
      ev.preventDefault();
      dragOver = true;
    }
  }

  async function ondrop(ev: DragEvent) {
    dragOver = false;
    dropSide = null;
    const fromList = ev.dataTransfer?.getData("text/qx-col");
    if (fromList && fromList !== list.name && reorderable) {
      ev.preventDefault();
      await ctx.store.reorderList(fromList, list.name);
      return;
    }
    const taskId = ev.dataTransfer?.getData("text/qx-task");
    if (taskId && !refusesTopLevelDrop(ctx)) {
      ev.preventDefault();
      if (ctx.draggingGroup) return dropGroupInList(ctx, ctx.draggingGroup, list.name, null, { keepInList: true });
      reportMove(ctx.store, taskId, list.name, "drag");
      // Dropped on the list it is in, a task stays where it is
      const stays = ctx.store.find(taskId)?.list.name === list.name;
      await ctx.store.moveTask(taskId, list.name);
      if (!stays) new Notice(tr("view.movedToList", { name: list.name }));
    }
  }

  // @tg: implements:: [[openspec:sidebar#Filtering from the sidebar]]
  async function onclick(ev: MouseEvent) {
    if (ctx.pendingMemoFlush) await ctx.pendingMemoFlush();
    const added = addedByClick(ev, "list", list.name);
    if (added) return toggleRailFilter(ctx, added);
    ctx.mobileNavOpen = false;
    reportNav(ctx, "list", list.name, group === "favorites" ? "favorites" : ctx.railSearch.lists.query ? "search" : "sidebar");
    // Only this list: a filter for another one would leave its page empty
    ctx.filters = ctx.filters.filter((f) => f.kind !== "list");
    ctx.activeListName = list.name;
    ctx.section = "single-list";
    ctx.render();
  }

  function openEdit(ev: MouseEvent) {
    ev.stopPropagation();
    openListDialog(ctx, list.name);
  }

  // @tg: implements:: [[openspec:main-view#Menu buttons for context menus]]
  function openMenu(ev: MouseEvent) {
    ev.preventDefault();
    ev.stopPropagation();
    openListMenu(ctx, ev, list);
  }
</script>

<!-- A link, not a button: a button may not hold the buttons of the row -->
<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div
  bind:this={row}
  role="link"
  tabindex="0"
  aria-current={isActive ? "page" : filtered === "shown" ? "true" : undefined}
  aria-labelledby="{uid} {uid}-n"
  class="qx-rail-item qx-rail-list-item"
  class:is-active={isActive || filtered === "shown"}
  class:is-negated={filtered === "hidden"}
  class:is-negating={ctx.negateHeld}
  class:is-dragging={dragging}
  class:is-drop-before={dropSide === "before"}
  class:is-drop-after={dropSide === "after"}
  class:is-drag-over={dragOver}
  class:is-pinned={info.pinned}
  data-rail-key="{group}:list:{list.name}"
  {@attach depth > 0 ? tooltip(list.name, { placement: "right" }) : cutOffTooltip(list.name, { label: ".qx-rail-label", placement: "right" })}
  draggable={reorderable && !isCoarsePointer() ? "true" : undefined}
  {ondragstart}
  {ondragend}
  {ondragover}
  ondragleave={(ev) => {
    // Not when the pointer only moves onto the entry's icon, name or count
    if (row.contains(ev.relatedTarget as Node | null)) return;
    dragOver = false;
    dropSide = null;
  }}
  {ondrop}
  {onclick}
  onmouseenter={(ev) => ctx.trackNegate(ev)}
  onmousedown={keepShiftClickFromSelecting}
  oncontextmenu={openMenu}
  {@attach group === "favorites" && favoriteDrag(ctx, "list", list.name)}
>
  <div class="qx-rail-left" style:--qx-depth={String(depth)}>
    <span class="qx-list-ic qx-list-ic-xs {listColorClass(info.color)}" style:--qx-c={listColorVar(info.color)} {@attach tooltip(tr("view.editList"), { placement: "top" })} onclick={openEdit} {@attach icon(info.icon)}></span>
    <span class="qx-rail-label" id={uid}>{filtered === "hidden" ? "-" : ""}{label}</span>
  </div>
  <span class="qx-rail-trail">
    <PinButton {ctx} pinned={info.pinned} row={() => row} toggle={() => ctx.store.setListPinned(list.name, !info.pinned)} />
    <RailMore count={info.open} badgeId="{uid}-n" onclick={openMenu} />
  </span>
</div>
