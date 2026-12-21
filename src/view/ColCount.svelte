<script lang="ts">
  import { tooltip } from "./attach";
  // `.sx-col-count` badge showing `text` (default: `n`), with an "<n> tasks" tooltip
  import { tr } from "../i18n";
  let { n, text }: { n: number; text?: string } = $props();
</script>

<span class="sx-col-count" {@attach tooltip(tr("view.numTasks", { count: n }))}>{text ?? String(n)}</span>
