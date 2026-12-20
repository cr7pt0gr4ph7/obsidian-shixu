<script lang="ts">
  // Content of the list appearance modal: live preview, then the color and icon picker
  import { tr } from "../../i18n";
  import { withShortcut } from "../shortcuts";
  import { listColorClass, listColorVar, type TaskStore } from "../../store";
  import AppearancePicker from "./AppearancePicker.svelte";
  import { icon, tooltip } from "../attach";
  import { colorName } from "./modals";

  // @tg: implements:: [[openspec:task-lists#List appearance dialog]] {reviewed: "fp:94cbb87806d0"}
  let { store, listName, close }: { store: TaskStore; listName: string; close: () => void } = $props();

  // svelte-ignore state_referenced_locally
  let color = $state(store.colorOf(listName));
  // svelte-ignore state_referenced_locally
  let iconId = $state(store.iconOf(listName));

  /** Lists other than this one whose color matches `matches` */
  function usedBy(matches: (c: string) => boolean): string {
    const taken = store.lists.filter((l) => l.name !== listName && matches(store.colorOf(l.name))).map((l) => l.name);
    return taken.length ? tr("modal.usedBy", { takenNames: taken.join(tr("common.listSeparator")) }) : "";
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

<AppearancePicker bind:color bind:iconId {usedBy} />

<div class="sx-modal-btns">
  <button class="sx-btn" {@attach tooltip(withShortcut(tr("common.cancel"), "Esc"), { placement: "top" })} onclick={close}>{tr("common.cancel")}</button>
  <button class="sx-btn-primary" onclick={() => void apply()}>{tr("modal.apply")}</button>
</div>
