<script lang="ts">
  import type { IconNode } from "lucide";

  let { icon, size = 16 }: { icon: IconNode; size?: number } = $props();
</script>

<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  {#each icon as [tag, attributes], i (i)}
    <svelte:element this={tag} {...attributes} />
  {/each}
</svg>
