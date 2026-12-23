<script lang="ts">
  // Empty state of a board or column
  import { icon as iconAttach } from "./attach";
  let { text, icon = "check-circle-2" }: { text: string; icon?: string } = $props();
</script>

<div class="qx-empty">
  <div class="qx-empty-ic" {@attach iconAttach(icon)}></div>
  <div class="qx-empty-text">{text}</div>
</div>
