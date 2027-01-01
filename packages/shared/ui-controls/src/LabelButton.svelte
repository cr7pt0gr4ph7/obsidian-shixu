<script lang="ts">
  // Button with an icon and a label, or only a label. Where space is short, the styles hide the label (`qx-btn-label`),
  // so such a button needs a tooltip
  import type { HTMLButtonAttributes } from "svelte/elements";
  import { icon, tooltip, type TooltipOptions } from "./attach";

  let {
    icon: name,
    label,
    tip,
    placement,
    element = $bindable(),
    ...rest
  }: HTMLButtonAttributes & {
    icon?: string | null;
    label: string;
    tip?: string;
    placement?: TooltipOptions["placement"];
    /** The button element */
    element?: HTMLButtonElement | null;
  } = $props();
</script>

<button bind:this={element} {...rest} {@attach tooltip(tip, { placement })}
  >{#if name}<span class="qx-btn-ic" {@attach icon(name)}></span>{/if}<span class="qx-btn-label">{label}</span></button
>
