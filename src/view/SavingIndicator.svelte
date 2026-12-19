<script lang="ts">
  // Shows "Saving changes…" while writes to the list and memo files take longer than a moment (see `writeActivity.ts`)
  import type { ShixuViewContext } from "./context.svelte";
  import { tr } from "../i18n";

  // @tg: implements:: [[openspec:main-view#Progress indicator for slow saves]]
  let { ctx }: { ctx: ShixuViewContext } = $props();
</script>

<!-- The live region stays in the DOM so screen readers announce the text when it appears -->
<div class="sx-saving-anchor" role="status">
  {#if ctx.writing}
    <div class="sx-saving"><span class="sx-saving-spinner" aria-hidden="true"></span><span>{tr("view.savingChanges")}</span></div>
  {/if}
</div>
