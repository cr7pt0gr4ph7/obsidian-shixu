<script lang="ts">
  // Button with only an icon. Its tooltip is also its accessible name; other attributes and attachments go to the button
  import type { HTMLButtonAttributes } from "svelte/elements";
  import { icon, tooltip, type TooltipOptions } from "./attach";

  let {
    icon: name,
    tip,
    placement,
    ...rest
  }: HTMLButtonAttributes & {
    icon: string;
    tip: string | undefined;
    placement?: TooltipOptions["placement"];
  } = $props();
</script>

<!-- svelte-ignore a11y_consider_explicit_label (the tooltip attachment sets aria-label) -->
<button {...rest} {@attach tooltip(tip, { placement })} {@attach icon(name)}></button>
