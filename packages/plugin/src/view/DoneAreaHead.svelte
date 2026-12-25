<script lang="ts">
  // The heading of an area of a day's completed tasks, in the day cards and the list below the progress bar, with a
  // tooltip on which tasks the area holds. The tooltip takes the `aria-label`, so the heading is named by its text
  import { doneAreaHint, doneAreaTitle, type DoneArea } from "@quiet-tasks/task-views/today";
  import { description, tooltip } from "@quiet-tasks/ui-controls/attach";

  // @tg: implements:: [[openspec:planning-boards#Completed tasks of a day]] {confidence: partial}
  let { area }: { area: DoneArea } = $props();

  const uid = $props.id();
</script>

<div class="qx-done-area-head" role="heading" aria-level={4} aria-labelledby="{uid}-title" {@attach description(doneAreaHint(area))} {@attach tooltip(doneAreaHint(area))}>
  <span id="{uid}-title">{doneAreaTitle(area)}</span>
</div>
