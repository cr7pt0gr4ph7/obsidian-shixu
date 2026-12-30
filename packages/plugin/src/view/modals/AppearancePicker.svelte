<script lang="ts">
  // Color and icon picker of the list appearance and context dialogs: theme colors, a random one, a custom color (system picker) and icons
  import { tick } from "svelte";
  import { tr } from "@quiet-tasks/i18n";
  import { ICONS_PER_PAGE, isHexColor, LIST_ICONS, listColorClass, listColorVar, normalizeHexColor, PALETTE, randomColor } from "@quiet-tasks/task-store/lists/appearance";
  import { icon, tooltip } from "@quiet-tasks/ui-controls/attach";
  import IconButton from "@quiet-tasks/ui-controls/IconButton.svelte";
  import { colorName } from "./modals";
  import { pageSwipes, paletteColumns, paletteMove } from "./palette";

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
  // @tg: implements:: [[openspec:task-lists#Custom color in the list appearance dialog]] {reviewed: "fp:0e8e0134e4ba"}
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

  // ---------- Pages of icons ----------

  const lastPage = Math.ceil(LIST_ICONS.length / ICONS_PER_PAGE) - 1;
  /** The page shown; the dialog opens with that of the chosen icon */
  // @tg: implements:: [[openspec:task-lists#Pages of icons]] {reviewed: "fp:0e8e0134e4ba"}
  // svelte-ignore state_referenced_locally
  let page = $state(Math.max(0, Math.floor(LIST_ICONS.findIndex((ic) => ic.id === iconId) / ICONS_PER_PAGE)));
  const icons = $derived(LIST_ICONS.slice(page * ICONS_PER_PAGE, (page + 1) * ICONS_PER_PAGE));

  function turnPage(by: number): boolean {
    if (page + by < 0 || page + by > lastPage) return false;
    page += by;
    return true;
  }

  // ---------- Arrow keys ----------

  // Each palette is one Tab stop, like the date pills: its chosen button, or the first if none is on the page
  const iconStop = $derived(Math.max(0, icons.findIndex((ic) => ic.id === iconId)));
  const isCustom = $derived(custom !== null && color === custom);
  const colorStop = $derived(isCustom ? PALETTE.length : Math.max(0, PALETTE.indexOf(color)));

  const radios = (palette: HTMLElement) => [...palette.querySelectorAll<HTMLButtonElement>("button")];

  /** The move of an arrow key in a palette, whose key press is then used up; null if there is none */
  function moveOf(ev: KeyboardEvent & { currentTarget: HTMLElement }) {
    if (ev.ctrlKey || ev.metaKey || ev.altKey || ev.shiftKey || !ev.key.startsWith("Arrow")) return null;
    const buttons = radios(ev.currentTarget);
    const from = buttons.indexOf(ev.target as HTMLButtonElement);
    if (from < 0) return null;
    ev.preventDefault();
    const columns = paletteColumns(buttons);
    const move = paletteMove(ev.key, from, buttons.length, columns);
    return move && { move, buttons, columns };
  }

  // @tg: implements:: [[openspec:task-lists#Keyboard in the color and icon palettes]] {reviewed: "fp:0e8e0134e4ba"}
  function onColorKey(ev: KeyboardEvent & { currentTarget: HTMLElement }) {
    const m = moveOf(ev);
    if (!m || !("to" in m.move)) return;
    const { to } = m.move;
    // The custom swatch without a color only takes the focus: Enter opens the system picker
    if (to < PALETTE.length) color = PALETTE[to];
    else if (custom) color = custom;
    m.buttons[to].focus();
  }

  // @tg: implements:: [[openspec:task-lists#Keyboard in the color and icon palettes]]
  async function onIconKey(ev: KeyboardEvent & { currentTarget: HTMLElement }) {
    const palette = ev.currentTarget;
    const m = moveOf(ev);
    if (!m) return;
    let to: number;
    if ("to" in m.move) to = m.move.to;
    else {
      const back = m.move.past === "left";
      if (!turnPage(back ? -1 : 1)) return;
      // On in the same row, from the other side
      to = Math.min(m.move.row * m.columns + (back ? m.columns - 1 : 0), icons.length - 1);
    }
    iconId = icons[to].id;
    await tick();
    radios(palette)[to]?.focus();
  }
</script>

<div class="qx-appear-sec-title qx-appear-head">
  {tr("modal.color")}
  <span class="qx-appear-head-btns">
    <IconButton class="qx-appear-random clickable-icon" icon="refresh-cw" tip={tr("modal.randomColor")} placement="top" onclick={() => (color = randomColor(color))} />
  </span>
</div>
<!-- The key presses come from the swatches and icons inside -->
<!-- svelte-ignore a11y_interactive_supports_focus -->
<div class="qx-appear-colors" role="radiogroup" aria-label={tr("modal.color")} onkeydown={onColorKey}>
  {#each PALETTE as c, i (c)}
    <button class="qx-appear-swatch {listColorClass(c)}" class:is-on={c === color} role="radio" aria-checked={c === color} tabindex={i === colorStop ? 0 : -1} {@attach tooltip(swatchTitle(c))} onclick={() => (color = c)}>{c === color ? "✓" : ""}</button>
  {/each}
  <span class="qx-appear-custom-wrap">
    <button
      class="qx-appear-swatch qx-appear-custom"
      class:is-empty={!custom}
      class:is-on={isCustom}
      role="radio"
      aria-checked={isCustom}
      tabindex={colorStop === PALETTE.length ? 0 : -1}
      style:--qx-c={custom ?? undefined}
      {@attach tooltip(customTitle())}
      onclick={openPicker}
      >{#if isCustom}✓{:else}<span class="qx-appear-plus" {@attach icon("plus")}></span>{/if}</button
    >
    <input class="qx-appear-picker" type="color" tabindex="-1" aria-hidden="true" bind:this={picker} oninput={onPicked} onchange={onPicked} />
  </span>
</div>
<div class="qx-appear-sec-title qx-appear-head">
  {tr("modal.icon")}
  <!-- aria-disabled, not disabled: the button would lose the keyboard focus on the first or last page -->
  <span class="qx-appear-head-btns">
    <IconButton class="qx-appear-page clickable-icon" icon="chevron-left" tip={tr("modal.iconsPrevious")} placement="top" aria-disabled={page === 0} onclick={() => turnPage(-1)} />
    <IconButton class="qx-appear-page clickable-icon" icon="chevron-right" tip={tr("modal.iconsNext")} placement="top" aria-disabled={page === lastPage} onclick={() => turnPage(1)} />
  </span>
</div>
<!-- svelte-ignore a11y_interactive_supports_focus -->
<div class="qx-appear-icons {listColorClass(color)}" style:--qx-c={listColorVar(color)} role="radiogroup" aria-label={tr("modal.icon")} onkeydown={onIconKey} {@attach pageSwipes(turnPage)}>
  {#each icons as ic, i (ic.id)}
    <IconButton class={["qx-appear-icon-btn", { "is-on": ic.id === iconId }]} role="radio" aria-checked={ic.id === iconId} tabindex={i === iconStop ? 0 : -1} icon={ic.id} tip={ic.label} onclick={() => (iconId = ic.id)} />
  {/each}
</div>

