<script lang="ts">
  // The events of a day card: one compact line (`3 events · 09:30 Standup · 11:00 Review …`) that a click expands to
  // one line per event and collapses again. The expanded state is not saved.
  import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
  import type { DayEvent } from "#obsidian-plugin/calendar/days";
  import { eventLine } from "#obsidian-plugin/calendar/days";
  import { icon } from "#obsidian-plugin/view/attach";
  import EventRow from "./EventRow.svelte";
  import { toggleIn } from "#obsidian-plugin/utilities/collections";
  import { onButtonKey } from "#obsidian-plugin/view/widgets";

  // @tg: implements:: [[openspec:calendar-events#Events in day cards]]
  // @tg: implements:: [[openspec:calendar-events#Events in My month]]
  let { ctx, date, events }: { ctx: QxViewContext; date: string; events: DayEvent[] } = $props();

  const expanded = $derived(ctx.expandedEventLines.has(date));
  const line = $derived(eventLine(events));

  function toggle(ev: Event) {
    ev.stopPropagation();
    toggleIn(ctx.expandedEventLines, date);
  }

</script>

{#if events.length}
  <div class="qx-event-line-wrap" class:is-expanded={expanded}>
    <div class="qx-event-line" role="button" tabindex="0" aria-expanded={expanded} onclick={toggle} onkeydown={onButtonKey(toggle)}
      ><span class="qx-event-line-ic" {@attach icon(expanded ? "chevron-down" : "calendar")}></span><span class="qx-event-line-text">{line}</span></div
    >
    {#if expanded}
      <div class="qx-event-list">
        {#each events as e (e.key)}<EventRow {ctx} event={e} variant="line" />{/each}
      </div>
    {/if}
  </div>
{/if}
