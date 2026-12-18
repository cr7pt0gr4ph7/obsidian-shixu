<script lang="ts">
  // Content of the list appearance modal: live preview, theme colors and icons
  import { tr } from "../../i18n";
  import { LIST_ICONS, PALETTE, type TaskStore } from "../../store";
  import { icon } from "../attach";
  import { colorName } from "./modals";

  // @tg: implements:: [[openspec:task-lists#List appearance dialog]]
  let { store, listName, close }: { store: TaskStore; listName: string; close: () => void } = $props();

  // svelte-ignore state_referenced_locally
  let color = $state(store.colorOf(listName));
  // svelte-ignore state_referenced_locally
  let iconId = $state(store.iconOf(listName));

  /** Tooltip of a color swatch: its name and the lists already using it */
  function swatchTitle(c: string) {
    const taken = store.lists.filter((l) => l.name !== listName && store.colorOf(l.name) === c).map((l) => l.name);
    return colorName(c) + (taken.length ? tr("modal.usedBy", { takenNames: taken.join(tr("common.listSeparator")) }) : "");
  }

  async function apply() {
    await store.setListAppearance(listName, color, iconId);
    close();
  }
</script>

<div class="sx-appear-preview">
  <div class="sx-appear-badge c-{color}" {@attach icon(iconId)}></div>
  <div class="sx-appear-info">
    <div class="sx-appear-name">{listName}</div>
    <div class="sx-appear-sub">{tr("modal.colorLabel", { color: colorName(color) })}</div>
  </div>
</div>

<div class="sx-appear-sec-title">{tr("modal.color")}</div>
<div class="sx-appear-colors">
  {#each PALETTE as c (c)}
    <button class="sx-appear-swatch c-{c}" class:is-on={c === color} title={swatchTitle(c)} onclick={() => (color = c)}>{c === color ? "✓" : ""}</button>
  {/each}
</div>

<div class="sx-appear-sec-title">{tr("modal.icon")}</div>
<div class="sx-appear-icons c-{color}">
  {#each LIST_ICONS as ic (ic.id)}
    <button class="sx-appear-icon-btn" class:is-on={ic.id === iconId} title={ic.label} onclick={() => (iconId = ic.id)} {@attach icon(ic.id)}></button>
  {/each}
</div>

<div class="sx-modal-btns">
  <button class="sx-btn" onclick={close}>{tr("common.cancel")}</button>
  <button class="sx-btn-primary" onclick={() => void apply()}>{tr("modal.apply")}</button>
</div>
