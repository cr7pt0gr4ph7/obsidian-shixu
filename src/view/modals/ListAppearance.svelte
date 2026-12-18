<script lang="ts">
  // Content of the list appearance modal: live preview, theme colors, a custom color (system picker and hex field) and icons
  import { tr } from "../../i18n";
  import { isHexColor, LIST_ICONS, listColorClass, listColorVar, normalizeHexColor, PALETTE, type TaskStore } from "../../store";
  import { icon } from "../attach";
  import { colorName } from "./modals";

  // @tg: implements:: [[openspec:task-lists#List appearance dialog]]
  let { store, listName, close }: { store: TaskStore; listName: string; close: () => void } = $props();

  // svelte-ignore state_referenced_locally
  let color = $state(store.colorOf(listName));
  // svelte-ignore state_referenced_locally
  let iconId = $state(store.iconOf(listName));
  /** The custom color while the dialog is open: the list's hex color, or the last one picked or typed; kept when a theme color is chosen */
  // svelte-ignore state_referenced_locally
  let custom = $state<string | null>(isHexColor(color) ? color : null);
  /** Text of the hex field: the selected custom color as #rrggbb, empty for a theme color */
  // svelte-ignore state_referenced_locally
  let hexText = $state(isHexColor(color) ? normalizeHexColor(color)! : "");
  let hexInvalid = $state(false);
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

  /** Tooltip of the custom swatch: "Custom color", its value and the lists with the same hex color */
  // @tg: implements:: [[openspec:task-lists#Custom color in the list appearance dialog]]
  function customTitle(): string {
    if (!custom) return tr("modal.customColor");
    const hex = normalizeHexColor(custom);
    return `${tr("modal.customColor")}: ${hex}` + usedBy((other) => normalizeHexColor(other) === hex);
  }

  function pickTheme(c: string) {
    color = c;
    hexText = "";
    hexInvalid = false;
  }

  /** Select a custom color (lowercase #rrggbb, or a hex color from the file as it is) and show it in the hex field */
  function pickCustom(value: string) {
    custom = value;
    color = value;
    hexText = normalizeHexColor(value)!;
    hexInvalid = false;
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

  /** A valid typed or pasted value becomes the selected color; an invalid one is only marked */
  // @tg: implements:: [[openspec:task-lists#Hex color field]]
  function onHexInput() {
    const text = hexText.trim();
    if (!text) {
      hexInvalid = false;
      return;
    }
    const hex = normalizeHexColor(text);
    hexInvalid = !hex;
    if (hex) {
      custom = hex;
      color = hex;
    }
  }

  /** Leaving the field shows the selected color again (an invalid value is dropped) */
  function onHexBlur() {
    hexText = isHexColor(color) ? normalizeHexColor(color)! : "";
    hexInvalid = false;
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
    <button class="sx-appear-swatch {listColorClass(c)}" class:is-on={c === color} title={swatchTitle(c)} onclick={() => pickTheme(c)}>{c === color ? "✓" : ""}</button>
  {/each}
  <span class="sx-appear-custom-wrap">
    <button
      class="sx-appear-swatch sx-appear-custom"
      class:is-empty={!custom}
      class:is-on={custom !== null && color === custom}
      style:--sx-c={custom ?? undefined}
      title={customTitle()}
      aria-label={tr("modal.customColor")}
      onclick={openPicker}>{custom === null ? "+" : color === custom ? "✓" : ""}</button
    >
    <input class="sx-appear-picker" type="color" tabindex="-1" aria-hidden="true" bind:this={picker} oninput={onPicked} onchange={onPicked} />
  </span>
</div>
<div class="sx-appear-hex-row">
  <input
    class="sx-appear-hex"
    class:is-invalid={hexInvalid}
    type="text"
    spellcheck="false"
    autocomplete="off"
    maxlength="7"
    placeholder={tr("modal.hexPlaceholder")}
    aria-label={tr("modal.hexLabel")}
    aria-invalid={hexInvalid}
    title={tr("modal.hexLabel")}
    bind:value={hexText}
    oninput={onHexInput}
    onblur={onHexBlur}
  />
  {#if hexInvalid}<span class="sx-appear-hex-hint">{tr("modal.hexInvalid")}</span>{/if}
</div>

<div class="sx-appear-sec-title">{tr("modal.icon")}</div>
<div class="sx-appear-icons {listColorClass(color)}" style:--sx-c={listColorVar(color)}>
  {#each LIST_ICONS as ic (ic.id)}
    <button class="sx-appear-icon-btn" class:is-on={ic.id === iconId} title={ic.label} onclick={() => (iconId = ic.id)} {@attach icon(ic.id)}></button>
  {/each}
</div>

<div class="sx-modal-btns">
  <button class="sx-btn" onclick={close}>{tr("common.cancel")}</button>
  <button class="sx-btn-primary" onclick={() => void apply()}>{tr("modal.apply")}</button>
</div>
