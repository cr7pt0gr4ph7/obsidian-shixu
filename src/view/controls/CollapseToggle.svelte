<script lang="ts">
  // Section heading that collapses its section: the label followed by a small chevron, in one button
  import { icon } from "../attach";
  let {
    label,
    labelClass,
    collapsed = $bindable(),
  }: { label: string; labelClass: string; collapsed: boolean } = $props();
</script>

<button type="button" class="sx-collapse-toggle" aria-expanded={!collapsed} onclick={() => (collapsed = !collapsed)}>
  <span class={labelClass}>{label}</span>
  <span class="sx-collapse-chev" {@attach icon(collapsed ? "chevron-right" : "chevron-down")}></span>
</button>
