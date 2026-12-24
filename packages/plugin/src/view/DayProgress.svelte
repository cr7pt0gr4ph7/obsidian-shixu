<script lang="ts">
  // The progress bar of a day card: tasks done of the day's tasks; a click shows or hides the done list
  import { tooltip } from "@quiet-tasks/ui-controls/attach";
  import ProgressBar from "@quiet-tasks/ui-controls/ProgressBar.svelte";
  import { onButtonKey } from "@quiet-tasks/ui-controls/keys";

  let { tip, done, total, pct, expanded, onToggle }: { tip: string; done: number; total: number; pct: number; expanded: boolean; onToggle: () => void } = $props();
</script>

<div
  class="qx-day-progress is-clickable"
  class:is-expanded={expanded}
  role="button"
  tabindex="0"
  aria-expanded={expanded}
  {@attach tooltip(tip)}
  onclick={onToggle}
  onkeydown={onButtonKey(onToggle)}
>
  <ProgressBar class="qx-day-progress-bar" fillClass="qx-day-progress-fill" percent={pct} />
  <span class="qx-day-progress-text">{done}/{total} ({pct}%)</span>
</div>
