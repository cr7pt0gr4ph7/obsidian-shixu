<script lang="ts">
  // Live preview of the list and context dialogs: the icon in its color, with the name and the color's name next to it
  import { tr } from "@quiet-tasks/i18n";
  import { listColorClass, listColorVar } from "@quiet-tasks/task-store/lists/appearance";
  import { icon } from "@quiet-tasks/ui-controls/attach";
  import { colorName } from "./modals";

  // @tg: implements:: [[openspec:task-lists#List appearance dialog]]
  // @tg: implements:: [[openspec:contexts#Context color and icon]]
  let { name, color, iconId }: { name: string; color: string; iconId: string } = $props();
</script>

<div class="qx-appear-preview">
  <div class="qx-appear-badge {listColorClass(color)}" style:--qx-c={listColorVar(color)} {@attach icon(iconId)}></div>
  <div class="qx-appear-info">
    <div class="qx-appear-name">{name}</div>
    <div class="qx-appear-sub">{tr("modal.colorLabel", { color: colorName(color) })}</div>
  </div>
</div>
