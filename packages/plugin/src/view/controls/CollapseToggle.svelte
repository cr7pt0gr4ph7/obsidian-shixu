<script lang="ts">
  // Section heading that collapses its section: the label followed by a small chevron, in one button
  import { tick } from "svelte";
  import { icon } from "#obsidian-plugin/view/attach";
  import { typedText } from "./typedText";
  let {
    label,
    labelClass,
    collapsed = $bindable(),
    typeTarget,
  }: {
    label: string;
    labelClass: string;
    collapsed: boolean;
    /** The section's input that text typed on the heading goes to; the section is expanded first */
    typeTarget?: () => HTMLInputElement | null | undefined;
  } = $props();

  // @tg: implements:: [[openspec:task-detail#Collapsible subtasks section]]
  // @tg: implements:: [[openspec:new-task-dialog#Collapsible subtasks section]]
  async function onkeydown(ev: KeyboardEvent) {
    if (!typeTarget) return;
    const text = typedText(ev);
    if (text === null) return;
    // Enter and Space still toggle the section, and Tab moves on; other keys are text for the input
    ev.preventDefault();
    ev.stopPropagation();
    collapsed = false;
    await tick();
    const el = typeTarget();
    if (!el) return;
    el.focus();
    el.setRangeText(text, el.value.length, el.value.length, "end");
    el.dispatchEvent(new Event("input", { bubbles: true }));
  }
</script>

<button type="button" class="qx-collapse-toggle" aria-expanded={!collapsed} onclick={() => (collapsed = !collapsed)} {onkeydown}>
  <span class={labelClass}>{label}</span>
  <span class="qx-collapse-chev" {@attach icon(collapsed ? "chevron-right" : "chevron-down")}></span>
</button>
