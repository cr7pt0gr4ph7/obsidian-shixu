<script lang="ts">
  // Heading that collapses its section: the label followed by a small chevron, in one button
  import { tick } from "svelte";
  import { chevron, tooltip } from "./attach";
  import { typedText } from "./keys";
  let {
    label,
    labelClass,
    collapsed = $bindable(),
    onToggle = () => (collapsed = !collapsed),
    class: cls = "qx-collapse-toggle",
    chevronClass = "qx-collapse-chev",
    tip,
    typeTarget,
  }: {
    label: string;
    labelClass?: string;
    collapsed: boolean;
    /** What a click does, for a state that isn't bound */
    onToggle?: () => void;
    class?: string;
    chevronClass?: string;
    /** Tooltip above the heading; the label stays its accessible name */
    tip?: string;
    /** The section's input that text typed on the heading goes to; the section is expanded first */
    typeTarget?: () => HTMLInputElement | null | undefined;
  } = $props();
  const uid = $props.id();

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

<button type="button" class={cls} aria-expanded={!collapsed} aria-labelledby={tip ? uid : undefined} {@attach tooltip(tip, { placement: "top" })} onclick={onToggle} {onkeydown}>
  <span id={tip ? uid : undefined} class={labelClass}>{label}</span>
  <span class={chevronClass} {@attach chevron(!collapsed)}></span>
</button>
