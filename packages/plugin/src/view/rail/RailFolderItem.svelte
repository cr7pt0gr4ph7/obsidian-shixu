<script lang="ts">
  // Folder entry of "My lists" in tree display: a click collapses or expands it, right-click, a long press and its ⋯ button
  // open its menu
  import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
  import { chevron, longPress, tooltip } from "@quiet-tasks/ui-controls/attach";
  import { openFolderMenu } from "./menus";
  import RailMore from "./RailMore.svelte";

  // @tg: implements:: [[openspec:sidebar#List tree display]]
  // @tg: implements:: [[openspec:sidebar#Folder menu]]
  let {
    ctx,
    path,
    name,
    depth,
    collapsed,
    count,
    toggle,
  }: {
    ctx: QxViewContext;
    /** Relative to the task folder */
    path: string;
    name: string;
    depth: number;
    collapsed: boolean;
    /** Open tasks in the folder and below it */
    count: number;
    toggle: () => void;
  } = $props();

  const uid = $props.id();

  const openMenu = (ev: MouseEvent) => {
    ev.preventDefault();
    ev.stopPropagation();
    openFolderMenu(ctx, ev, path);
  };
</script>

<!-- svelte-ignore a11y_click_events_have_key_events -->
<div
  class="qx-rail-item qx-rail-folder-item qx-rail-has-more"
  role="button"
  tabindex="0"
  aria-labelledby="{uid} {uid}-n"
  aria-expanded={!collapsed}
  data-rail-folder={path}
  {@attach tooltip(path, { placement: "right" })}
  {@attach longPress((pos) => openFolderMenu(ctx, pos, path))}
  onclick={toggle}
  oncontextmenu={openMenu}
>
  <div class="qx-rail-left" style:--qx-depth={String(depth)}>
    <span class="qx-rail-icon" {@attach chevron(!collapsed)}></span>
    <span class="qx-rail-label" id={uid}>{name}</span>
  </div>
  <span class="qx-rail-trail">
    <RailMore {count} badgeId="{uid}-n" onclick={openMenu} />
  </span>
</div>
