<script lang="ts">
  // Search button in the "My lists" / "Tags" header: expands or collapses the search box below it (collapsing clears the filter)
  import { tr } from "#obsidian-plugin/i18n";
  import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
  import { icon, tooltip } from "#obsidian-plugin/view/attach";
  import { isRailGroupCollapsed, setRailGroupCollapsed } from "./rail";

  let { ctx, key }: { ctx: QxViewContext; key: "lists" | "tags" } = $props();

  const state = $derived(ctx.railSearch[key]);
  const collapsed = $derived.by(() => {
    void ctx.rev;
    return isRailGroupCollapsed(ctx, key);
  });
  // While the group is collapsed, the search box isn't shown and the button isn't shown as open
  const shown = $derived(state.open && !collapsed);

  // @tg: implements:: [[openspec:sidebar#Sidebar search]]
  async function toggle() {
    state.open = !shown;
    state.query = "";
    // When opening search on a collapsed group, expand the group first
    if (state.open && collapsed) await setRailGroupCollapsed(ctx, key, false);
    ctx.render();
    if (state.open) {
      ctx.contentEl.querySelector<HTMLInputElement>(`.qx-rail-search[data-rail-search="${key}"] input`)?.focus();
    }
  }
</script>

<!-- svelte-ignore a11y_consider_explicit_label -->
<button
  class="qx-rail-plus qx-rail-search-toggle"
  class:is-active={shown}
  {@attach tooltip(tr("view.search"), { placement: "top" })}
  aria-pressed={shown}
  onclick={toggle}
  {@attach icon("search")}
></button>
