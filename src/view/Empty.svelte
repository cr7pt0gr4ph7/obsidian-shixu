<script lang="ts">
  // Empty state of a board or column
  import { icon as iconAttach } from "./attach";
  let { text, icon = "check-circle-2" }: { text: string; icon?: string } = $props();
</script>

<div class="sx-empty">
  <div class="sx-empty-ic" {@attach iconAttach(icon)}></div>
  <div class="sx-empty-text">{text}</div>
</div>
