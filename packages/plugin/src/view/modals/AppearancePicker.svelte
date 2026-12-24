<script lang="ts">
  // Color and icon picker of the list appearance and context dialogs: theme colors, a custom color (system picker) and icons
  import { tr } from "@quiet-tasks/i18n";
  import { isHexColor, LIST_ICONS, listColorClass, listColorVar, normalizeHexColor, PALETTE } from "@quiet-tasks/task-store/lists/appearance";
  import { icon, tooltip } from "@quiet-tasks/ui-controls/attach";
  import { colorName } from "./modals";

  let {
    color = $bindable(),
    iconId = $bindable(),
    usedBy,
  }: {
    color: string;
    iconId: string;
    /** Names of the other items (lists, contexts) whose color matches `matches`, as a tooltip suffix, or "" */
    usedBy: (matches: (c: string) => boolean) => string;
  } = $props();

  /** The custom color while the dialog is open: the item's hex color, or the last one picked; kept when a theme color is chosen */
  // svelte-ignore state_referenced_locally
  let custom = $state<string | null>(isHexColor(color) ? color : null);
  let picker: HTMLInputElement | undefined = $state();

  /** Tooltip of a color swatch: its name and the items already using it */
  function swatchTitle(c: string) {
    return colorName(c) + usedBy((other) => other === c);
  }

  /** Tooltip of the custom swatch: "Choose a custom color", then the custom color and the items with the same hex color on a second line */
  // @tg: implements:: [[openspec:task-lists#Custom color in the list appearance dialog]] {reviewed: "fp:229712875dd8"}
  function customTitle(): string {
    if (!custom) return tr("modal.customColor");
    const hex = normalizeHexColor(custom);
    return `${tr("modal.customColor")}\n${hex}` + usedBy((other) => normalizeHexColor(other) === hex);
  }

  /** Select a custom color (lowercase #rrggbb, or a hex color from the file as it is) */
  function pickCustom(value: string) {
    custom = value;
    color = value;
  }

  /** Clicking the custom swatch selects the custom color, if there is one, and opens the system color picker */
  // @tg: implements:: [[openspec:task-lists#Custom color in the list appearance dialog]]
  function openPicker() {
    if (custom) pickCustom(custom);
    if (!picker) return;
    picker.value = normalizeHexColor(custom ?? "") ?? "#2563eb";
    try {
      if (typeof picker.showPicker === "function") {
        picker.showPicker();
        return;
      }
    } catch {
      // showPicker can refuse (e.g. outside a user gesture); fall back to a click
    }
    picker.click();
  }

  function onPicked() {
    const hex = picker && normalizeHexColor(picker.value);
    if (hex) pickCustom(hex);
  }
</script>

<div class="qx-appear-sec-title">{tr("modal.color")}</div>
<div class="qx-appear-colors">
  {#each PALETTE as c (c)}
    <button class="qx-appear-swatch {listColorClass(c)}" class:is-on={c === color} {@attach tooltip(swatchTitle(c))} onclick={() => (color = c)}>{c === color ? "✓" : ""}</button>
  {/each}
  <span class="qx-appear-custom-wrap">
    <button
      class="qx-appear-swatch qx-appear-custom"
      class:is-empty={!custom}
      class:is-on={custom !== null && color === custom}
      style:--qx-c={custom ?? undefined}
      {@attach tooltip(customTitle())}
      onclick={openPicker}
      >{#if custom !== null && color === custom}✓{:else}<span class="qx-appear-plus" {@attach icon("plus")}></span>{/if}</button
    >
    <input class="qx-appear-picker" type="color" tabindex="-1" aria-hidden="true" bind:this={picker} oninput={onPicked} onchange={onPicked} />
  </span>
</div>
<div class="qx-appear-sec-title">{tr("modal.icon")}</div>
<div class="qx-appear-icons {listColorClass(color)}" style:--qx-c={listColorVar(color)}>
  {#each LIST_ICONS as ic (ic.id)}
    <!-- svelte-ignore a11y_consider_explicit_label -->
    <button class="qx-appear-icon-btn" class:is-on={ic.id === iconId} {@attach tooltip(ic.label)} onclick={() => (iconId = ic.id)} {@attach icon(ic.id)}></button>
  {/each}
</div>

