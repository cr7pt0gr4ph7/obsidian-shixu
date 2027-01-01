<script lang="ts" module>
  export interface Segment<T> {
    value: T;
    label: string;
    tip?: string;
    /** Shown instead of the label where space is short (see `data-short` in the styles) */
    short?: string | number;
  }
</script>

<script lang="ts" generics="T extends string | number">
  // Joined buttons with a single choice. As `tabs`, they choose what is shown below them
  import { tooltip } from "./attach";

  let {
    segments,
    selected,
    onSelect,
    class: cls,
    tabs = false,
  }: {
    segments: readonly Segment<T>[];
    selected: T;
    onSelect: (value: T) => void;
    class?: string;
    tabs?: boolean;
  } = $props();
</script>

<div class={["qx-seg-group", cls]} role={tabs ? "tablist" : undefined}>
  {#each segments as s (s.value)}
    {@const on = s.value === selected}
    <button
      class={["qx-seg-btn", { "is-on": on }]}
      role={tabs ? "tab" : undefined}
      aria-selected={tabs ? on : undefined}
      aria-pressed={tabs ? undefined : on}
      data-short={s.short}
      {@attach tooltip(s.tip)}
      onclick={() => onSelect(s.value)}>{#if s.short !== undefined}<span class="qx-seg-long">{s.label}</span>{:else}{s.label}{/if}</button
    >
  {/each}
</div>
