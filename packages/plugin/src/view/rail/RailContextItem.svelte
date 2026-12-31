<script lang="ts" module>
  /** Position in "My contexts" of the entry being dragged, so a target can show on which side the entry will land */
  let dragFrom: number | null = null;
</script>

<script lang="ts">
  // A context entry in the sidebar: click to choose the context, click again to clear the choice, Shift+click to show it too, Ctrl/Cmd+click to hide it; takes dropped tasks; right-click or ⋯ for its menu
  import { tr } from "@quiet-tasks/i18n";
  import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
  import { icon, tooltip } from "@quiet-tasks/ui-controls/attach";
  import { keepShiftClickFromSelecting } from "#obsidian-plugin/view/filters";
  import RailMore from "./RailMore.svelte";
  import { listColorClass, listColorVar } from "@quiet-tasks/task-store/lists/appearance";
  import { moveContext } from "@quiet-tasks/task-views/contexts";
  import { openContextDialog, openContextMenu } from "./menus";
  import { CONTEXT, contextDrop } from "./railDrag";
  import { isCoarsePointer } from "@quiet-tasks/ui-controls/touch";

  let {
    ctx,
    name,
    color,
    iconId,
    tip,
    count,
    active,
    negated,
    index,
    draggable,
  }: {
    ctx: QxViewContext;
    name: string;
    color: string;
    iconId: string;
    tip: string;
    count: number;
    active: boolean;
    /** Chosen to hide its tasks */
    negated: boolean;
    index: number;
    /** Only the manual order can be changed by dragging */
    draggable: boolean;
  } = $props();

  const uid = $props.id();
  let dragging = $state(false);
  /** Where a dragged entry would land: before this entry (moved up) or after it (moved down) */
  let dropSide = $state<"before" | "after" | null>(null);

  function ondragstart(ev: DragEvent) {
    if (!draggable) return;
    ev.dataTransfer?.setData(CONTEXT, name);
    if (ev.dataTransfer) ev.dataTransfer.effectAllowed = "move";
    dragFrom = index;
    dragging = true;
  }

  function ondragover(ev: DragEvent) {
    if (!draggable || !ev.dataTransfer?.types.includes(CONTEXT) || dragFrom === null || dragFrom === index) return;
    ev.preventDefault();
    ev.dataTransfer.dropEffect = "move";
    dropSide = dragFrom > index ? "before" : "after";
  }

  // @tg: implements:: [[openspec:contexts#Reorder contexts]]
  async function ondrop(ev: DragEvent) {
    dropSide = null;
    const from = ev.dataTransfer?.getData(CONTEXT);
    if (!draggable || !from || from === name) return;
    ev.preventDefault();
    moveContext(ctx.store.getSettings(), from, name);
    await ctx.saveSettings();
    ctx.refresh();
  }

  function ondragend() {
    dragFrom = null;
    dragging = false;
    dropSide = null;
  }

  // @tg: implements:: [[openspec:contexts#Choosing a context]] {reviewed: "fp:70bd51e06374"}
  // @tg: implements:: [[openspec:contexts#Several and excluded contexts]]
  async function onclick(ev: MouseEvent) {
    if (ctx.pendingMemoFlush) await ctx.pendingMemoFlush();
    ctx.mobileNavOpen = false;
    await ctx.clickContext(ev, { kind: "context", name });
  }

  /** The icon opens "Edit context", where the color and icon are chosen, as a list's icon opens "Edit list" */
  // @tg: implements:: [[openspec:contexts#Context color and icon]] {reviewed: "fp:70bd51e06374"}
  function openEdit(ev: MouseEvent) {
    ev.stopPropagation();
    openContextDialog(ctx, name);
  }

  // @tg: implements:: [[openspec:contexts#Context menu]] {reviewed: "fp:70bd51e06374"}
  function openMenu(ev: MouseEvent) {
    ev.preventDefault();
    ev.stopPropagation();
    openContextMenu(ctx, ev, name);
  }
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div
  role="link"
  tabindex="0"
  aria-current={active ? "true" : undefined}
  aria-labelledby="{uid} {uid}-n"
  class="qx-rail-item qx-rail-context-item qx-rail-has-more"
  class:is-active={active}
  class:is-negated={negated}
  class:is-negating={ctx.negateHeld}
  class:is-dragging={dragging}
  class:is-drop-before={dropSide === "before"}
  class:is-drop-after={dropSide === "after"}
  data-rail-key="contexts:{name}"
  draggable={draggable && !isCoarsePointer() ? "true" : undefined}
  {ondragstart}
  {ondragend}
  {ondragover}
  ondragleave={(ev) => {
    // Not when the pointer only moves onto the entry's icon, name or count
    if (!ev.currentTarget.contains(ev.relatedTarget as Node | null)) dropSide = null;
  }}
  {ondrop}
  {@attach contextDrop(ctx, name)}
  {@attach tooltip(tip, { placement: "right" })}
  {onclick}
  onmouseenter={(ev) => ctx.trackNegate(ev)}
  onmousedown={keepShiftClickFromSelecting}
  oncontextmenu={openMenu}
>
  <div class="qx-rail-left">
    <span class="qx-list-ic qx-list-ic-xs {listColorClass(color)}" style:--qx-c={listColorVar(color)} {@attach tooltip(tr("view.editContext"), { placement: "top" })} onclick={openEdit} {@attach icon(iconId)}></span>
    <span class="qx-rail-label" id={uid}>{negated ? "-" : ""}{name}</span>
  </div>
  <span class="qx-rail-trail">
    <RailMore {count} badgeId="{uid}-n" onclick={openMenu} />
  </span>
</div>
