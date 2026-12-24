<script lang="ts">
  // Pill in a field, such as a tag: a label, which may open what it names, and a × that removes it
  import type { Snippet } from "svelte";
  import type { ClassValue, HTMLAttributes } from "svelte/elements";
  import { tooltip } from "./attach";

  let {
    label,
    labelClass,
    onOpen,
    onRemove,
    removeClass = "qx-tag-rm",
    removeTip,
    children,
    ...rest
  }: HTMLAttributes<HTMLSpanElement> & {
    label: string;
    labelClass?: ClassValue;
    onOpen?: () => void;
    /** Without it, the pill has no × */
    onRemove?: () => void;
    removeClass?: string;
    removeTip?: string;
    /** Between the label and the × */
    children?: Snippet;
  } = $props();
</script>

<span {...rest}>
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
  <span class={labelClass} onclick={onOpen}>{label}</span>
  {@render children?.()}
  {#if onRemove}
    <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
    <span class={removeClass} {@attach tooltip(removeTip)} onclick={onRemove}>×</span>
  {/if}
</span>
