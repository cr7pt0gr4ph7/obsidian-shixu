<script lang="ts">
  // The narrow handle at the left edge of the view that stands in for the sidebar while "Toggle sidebar" hides it
  import { tr } from "../../i18n";
  import { tooltip } from "../attach";
  import type { ShixuViewContext } from "../context.svelte";

  // @tg: implements:: [[openspec:sidebar#Hiding the sidebar]]
  // @tg: implements:: [[decisions#Sidebar hidden only by command]]
  let { ctx }: { ctx: ShixuViewContext } = $props();
</script>

<button class="sx-rail-handle" aria-label={tr("view.showSidebar")} {@attach tooltip(tr("view.showSidebar"), { placement: "right" })} onclick={() => void ctx.setSidebarHidden(false)}></button>
