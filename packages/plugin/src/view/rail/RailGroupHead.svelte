<script lang="ts">
  // Sidebar group heading: clicking the heading (including the collapse arrow) collapses / expands the group; state is saved in settings
  import type { Snippet } from "svelte";
  import { tr } from "@quiet-tasks/i18n";
  import type { RailGroupKey } from "@quiet-tasks/task-store/settings";
  import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
  import CollapseToggle from "@quiet-tasks/ui-controls/CollapseToggle.svelte";
  import { longPress } from "@quiet-tasks/ui-controls/attach";
  import { isRailGroupCollapsed, setRailGroupCollapsed } from "./rail";

  let { ctx, key, label, onMenu, children }: { ctx: QxViewContext; key: RailGroupKey; label: string; /** Opens the heading's context menu, for headings that have one */ onMenu?: (at: MouseEvent | { x: number; y: number }) => void; children?: Snippet } = $props();

  const collapsed = $derived.by(() => {
    void ctx.rev;
    return isRailGroupCollapsed(ctx, key);
  });

  // @tg: implements:: [[openspec:sidebar#Collapsible groups]]
  async function toggle() {
    await setRailGroupCollapsed(ctx, key, !collapsed);
    ctx.render();
  }

  // @tg: implements:: [[openspec:sidebar#Group heading menus]]
  function oncontextmenu(ev: MouseEvent) {
    if (!onMenu) return;
    ev.preventDefault();
    ev.stopPropagation();
    onMenu(ev);
  }
</script>

<!-- No ⋯ button: every entry of the menu is also a button of the heading -->
<!-- svelte-ignore a11y_no_static_element_interactions -->
<div class="qx-rail-group qx-rail-group-row" class:is-collapsed={collapsed} data-rail-group={key} {oncontextmenu} {@attach onMenu && longPress(onMenu)}>
  <CollapseToggle
    class="qx-rail-group-toggle"
    chevronClass="qx-rail-group-chevron"
    {label}
    {collapsed}
    onToggle={toggle}
    tip={collapsed ? tr("common.expand") : tr("common.collapse")}
  />
  {@render children?.()}
</div>
