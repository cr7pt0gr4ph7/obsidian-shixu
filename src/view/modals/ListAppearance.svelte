<script lang="ts">
  // Content of the list appearance modal: live preview, theme colors, a custom color (system picker) and icons
  import { tr } from "../../i18n";
  import { withShortcut } from "../shortcuts";
  import { isHexColor, LIST_ICONS, listColorClass, listColorVar, normalizeHexColor, PALETTE, type TaskStore } from "../../store";
  import { icon, tooltip } from "../attach";
  import { colorName } from "./modals";

  // @tg: implements:: [[openspec:task-lists#List appearance dialog]] {reviewed: "fp:94cbb87806d0"}
  let { store, listName, close }: { store: TaskStore; listName: string; close: () => void } = $props();

  // svelte-ignore state_referenced_locally
  let color = $state(store.colorOf(listName));
  // svelte-ignore state_referenced_locally
  let iconId = $state(store.iconOf(listName));
  /** The custom color while the dialog is open: the list's hex color, or the last one picked; kept when a theme color is chosen */
  // svelte-ignore state_referenced_locally
  let custom = $state<string | null>(isHexColor(color) ? color : null);
  let picker: HTMLInputElement | undefined = $state();

  /** Lists other than this one whose color matches `matches` */
  function usedBy(matches: (c: string) => boolean): string {
    const taken = store.lists.filter((l) => l.name !== listName && matches(store.colorOf(l.name))).map((l) => l.name);
    return taken.length ? tr("modal.usedBy", { takenNames: taken.join(tr("common.listSeparator")) }) : "";
  }

  /** Tooltip of a color swatch: its name and the lists already using it */
  function swatchTitle(c: string) {
    return colorName(c) + usedBy((other) => other === c);
  }

  /** Tooltip of the custom swatch: "Choose a custom color", then the custom color and the lists with the same hex color on a second line */
  // @tg: implements:: [[openspec:task-lists#Custom color in the list appearance dialog]]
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

  async function apply() {
    await store.setListAppearance(listName, color, iconId);
    close();
  }
</script>

<div class="sx-appear-preview">
  <div class="sx-appear-badge {listColorClass(color)}" style:--sx-c={listColorVar(color)} {@attach icon(iconId)}></div>
  <div class="sx-appear-info">
    <div class="sx-appear-name">{listName}</div>
    <div class="sx-appear-sub">{tr("modal.colorLabel", { color: colorName(color) })}</div>
  </div>
</div>

<div class="sx-appear-sec-title">{tr("modal.color")}</div>
<div class="sx-appear-colors">
  {#each PALETTE as c (c)}
    <button class="sx-appear-swatch {listColorClass(c)}" class:is-on={c === color} {@attach tooltip(swatchTitle(c))} onclick={() => (color = c)}>{c === color ? "✓" : ""}</button>
  {/each}
  <span class="sx-appear-custom-wrap">
    <button
      class="sx-appear-swatch sx-appear-custom"
      class:is-empty={!custom}
      class:is-on={custom !== null && color === custom}
      style:--sx-c={custom ?? undefined}
      {@attach tooltip(customTitle())}
      onclick={openPicker}
      >{#if custom !== null && color === custom}✓{:else}<span class="sx-appear-plus" {@attach icon("plus")}></span>{/if}</button
    >
    <input class="sx-appear-picker" type="color" tabindex="-1" aria-hidden="true" bind:this={picker} oninput={onPicked} onchange={onPicked} />
  </span>
</div>
<div class="sx-appear-sec-title">{tr("modal.icon")}</div>
<div class="sx-appear-icons {listColorClass(color)}" style:--sx-c={listColorVar(color)}>
  {#each LIST_ICONS as ic (ic.id)}
    <!-- svelte-ignore a11y_consider_explicit_label -->
    <button class="sx-appear-icon-btn" class:is-on={ic.id === iconId} {@attach tooltip(ic.label)} onclick={() => (iconId = ic.id)} {@attach icon(ic.id)}></button>
  {/each}
</div>

<div class="sx-modal-btns">
  <button class="sx-btn" {@attach tooltip(withShortcut(tr("common.cancel"), "Esc"), { placement: "top" })} onclick={close}>{tr("common.cancel")}</button>
  <button class="sx-btn-primary" onclick={() => void apply()}>{tr("modal.apply")}</button>
</div>
