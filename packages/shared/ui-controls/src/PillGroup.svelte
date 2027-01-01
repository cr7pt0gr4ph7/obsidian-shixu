<script lang="ts" module>
  export interface Pill {
    label: string;
    /** Identifies the pill while its label changes; the label by default */
    key?: string;
    /** Extra classes of the pill button, e.g. "qx-pri-pill is-q1" */
    cls?: string;
    /** Show a colored dot before the label (priority pills) */
    dot?: boolean;
  }
</script>

<script lang="ts">
  import { tooltip } from "./attach";

  // Group of pill buttons with a single choice: arrow keys / Home / End / number keys change the selection,
  // and only the selected pill is reachable with Tab (roving tabindex)
  // @tg: implements:: [[openspec:new-task-dialog#Date presets and inputs]] {reviewed: "fp:63f2e0aaf1c7"}
  let {
    pills,
    selected,
    onSelect,
    class: cls = "qx-add-pills",
    focusGroup,
    tip = (label) => label,
  }: {
    pills: Pill[];
    /** Index of the selected pill, -1 for none (the first pill is then the Tab stop) */
    selected: number;
    onSelect: (index: number) => void;
    class?: string;
    /** Adds data-focus-key / data-focus-group attributes, for restoring the focus (see TaskDetail.svelte in the plugin) */
    focusGroup?: string;
    /** Tooltip of a pill from its label and number key (null: it has none), so that the host can name the key */
    tip?: (label: string, key: string | null) => string;
  } = $props();

  const buttons: HTMLButtonElement[] = $state([]);
  const tabStop = $derived(Math.max(0, selected));

  /** Number key of a pill (see onkeydown): 0 for the last one, 1-9 for the others by position */
  function numberKey(i: number): string | null {
    if (i === pills.length - 1) return "0";
    return i < 9 ? String(i + 1) : null;
  }

  function onkeydown(ev: KeyboardEvent) {
    const cur = buttons.indexOf(ev.target as HTMLButtonElement);
    if (cur < 0 || !pills.length) return;
    const n = pills.length;
    let next: number;
    switch (ev.key) {
      case "ArrowLeft":
      case "ArrowUp":
        next = (cur - 1 + n) % n;
        break;
      case "ArrowRight":
      case "ArrowDown":
        next = (cur + 1) % n;
        break;
      case "Home":
        next = 0;
        break;
      case "End":
        next = n - 1;
        break;
      default:
        // Number keys: 1-9 select by position from left to right; 0 selects the default (always the last one: "No date" / "Normal")
        if (!/^[0-9]$/.test(ev.key)) return;
        next = ev.key === "0" ? n - 1 : Number(ev.key) - 1;
        if (next >= n) return;
    }
    if (ev.ctrlKey || ev.metaKey || ev.altKey || ev.shiftKey) return;
    ev.preventDefault();
    // Keep the outer view from treating arrow keys as moving up/down in the task list
    ev.stopPropagation();
    onSelect(next);
    buttons[next]?.focus();
  }
</script>

<!-- The key presses come from the pills inside -->
<!-- svelte-ignore a11y_interactive_supports_focus -->
<div class={cls} role="radiogroup" {onkeydown}>
  {#each pills as p, i (p.key ?? p.label)}
    <button
      bind:this={buttons[i]}
      class="qx-add-pill {p.cls ?? ''}"
      class:is-on={i === selected}
      role="radio"
      aria-checked={i === selected}
      tabindex={i === tabStop ? 0 : -1}
      {@attach tooltip(tip(p.label, numberKey(i)))}
      data-focus-key={focusGroup ? `${focusGroup}:${p.label}` : undefined}
      data-focus-group={focusGroup}
      onclick={() => onSelect(i)}
    >
      {#if p.dot}<span class="qx-pri-dot"></span>{/if}
      <!-- An invisible bold copy of the text (see .qx-pill-label::after) reserves the bold width, so the pill doesn't jitter when selected -->
      <span class="qx-pill-label" data-text={p.label}>{p.label}</span>
    </button>
  {/each}
</div>
