<script lang="ts">
  import { tooltip } from "@quiet-tasks/ui-controls/attach";
  // `.qx-col-count` badge showing `text` (default: `n`), with an "<n> tasks" tooltip
  import { tr } from "@quiet-tasks/i18n";
  let { n, text }: { n: number; text?: string } = $props();
</script>

<span class="qx-col-count" {@attach tooltip(tr("view.numTasks", { count: n }))}>{text ?? String(n)}</span>
