<script lang="ts">
  // Root component of the main view, mounted into the view's content element
  import { untrack } from "svelte";
  import type { ShixuViewContext } from "./context.svelte";
  import { renderView } from "./render";

  let { ctx }: { ctx: ShixuViewContext } = $props();

  // Parts not yet converted to Svelte are rebuilt imperatively on every refresh
  $effect(() => {
    void ctx.rev;
    untrack(() => renderView(ctx));
  });
</script>
