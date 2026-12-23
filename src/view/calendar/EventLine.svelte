<script lang="ts">
  // The events of a day card: one compact line (`3 events · 09:30 Standup · 11:00 Review …`) that a click expands to
  // one line per event and collapses again. The expanded state is not saved.
  import type { ShixuViewContext } from "../context.svelte";
  import type { DayEvent } from "../../calendar/days";
  import { eventLine } from "../../calendar/days";
  import { icon } from "../attach";
  import EventRow from "./EventRow.svelte";

  // @tg: implements:: [[openspec:calendar-events#Events in day cards]]
  // @tg: implements:: [[openspec:calendar-events#Events in My month]]
  let { ctx, date, events }: { ctx: ShixuViewContext; date: string; events: DayEvent[] } = $props();

  const expanded = $derived(ctx.expandedEventLines.has(date));
  const line = $derived(eventLine(events));

  function toggle(ev: Event) {
    ev.stopPropagation();
    if (ctx.expandedEventLines.has(date)) ctx.expandedEventLines.delete(date);
    else ctx.expandedEventLines.add(date);
  }

  function onKey(ev: KeyboardEvent) {
    if (ev.key === "Enter" || ev.key === " ") {
      ev.preventDefault();
      toggle(ev);
    }
  }
</script>

{#if events.length}
  <div class="sx-event-line-wrap" class:is-expanded={expanded}>
    <div class="sx-event-line" role="button" tabindex="0" aria-expanded={expanded} onclick={toggle} onkeydown={onKey}
      ><span class="sx-event-line-ic" {@attach icon(expanded ? "chevron-down" : "calendar")}></span><span class="sx-event-line-text">{line}</span></div
    >
    {#if expanded}
      <div class="sx-event-list">
        {#each events as e (e.key)}<EventRow {ctx} event={e} variant="line" />{/each}
      </div>
    {/if}
  </div>
{/if}
