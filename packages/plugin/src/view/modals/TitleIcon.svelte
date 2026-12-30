<script lang="ts">
  // The icon of the edited list or context in front of the dialog's title, in its color. The title is Obsidian's own element
  // outside the mounted content, so the icon is moved there; it shows what is chosen in the dialog, before it is saved
  import { listColorClass, listColorVar } from "@quiet-tasks/task-store/lists/appearance";
  import { icon } from "@quiet-tasks/ui-controls/attach";

  let { titleEl, color, iconId }: { titleEl: HTMLElement; color: string; iconId: string } = $props();

  function inTitle(el: HTMLElement) {
    titleEl.prepend(el);
    return () => el.remove();
  }
</script>

<span class="qx-list-ic qx-title-ic {listColorClass(color)}" style:--qx-c={listColorVar(color)} aria-hidden="true" {@attach inTitle} {@attach icon(iconId)}></span>
