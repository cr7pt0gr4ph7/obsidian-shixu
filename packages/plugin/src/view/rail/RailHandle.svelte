<script lang="ts">
  // The narrow handle at the left edge of the view that stands in for the sidebar while "Toggle sidebar" hides it
  import { tr } from "#obsidian-plugin/i18n";
  import { tooltip } from "#obsidian-plugin/view/attach";
  import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";

  // @tg: implements:: [[openspec:sidebar#Hiding the sidebar]]
  // @tg: implements:: [[decisions#Sidebar hidden only by command]]
  let { ctx }: { ctx: QxViewContext } = $props();
</script>

<button class="qx-rail-handle" aria-label={tr("view.showSidebar")} {@attach tooltip(tr("view.showSidebar"), { placement: "right" })} onclick={() => void ctx.setSidebarHidden(false)}></button>
