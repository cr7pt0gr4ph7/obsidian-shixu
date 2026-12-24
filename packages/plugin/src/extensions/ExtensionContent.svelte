<script lang="ts">
  // The component of an extension. If it throws while it is drawn or updated, only it is left out
  import type { Component } from "svelte";
  import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
  import { reportExtensionError } from "./guard";
  import type { Extension } from "./types";

  let { ctx, extension, content: Content }: { ctx: QxViewContext; extension: Extension; content: Component<{ ctx: QxViewContext }> } = $props();
</script>

<svelte:boundary onerror={(e) => reportExtensionError(extension, e)}>
  <Content {ctx} />
</svelte:boundary>
