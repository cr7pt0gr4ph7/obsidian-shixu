<script lang="ts">
  // A calendar event on a board: a calendar icon where a task has its circle, the time range and the title in the
  // feed's color. Read-only: it cannot be completed, dragged, selected or dropped on; a click opens its details.
  import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
  import type { DayEvent } from "#obsidian-plugin/calendar/days";
  import { icon, tooltip } from "#obsidian-plugin/view/attach";
  import { toggleEventDetails } from "./events";

  // @tg: implements:: [[openspec:calendar-events#Event appearance]]
  let { ctx, event, variant = "row" }: { ctx: QxViewContext; event: DayEvent; variant?: "row" | "line" | "chip" | "slot" } = $props();

  function open(ev: Event) {
    ev.stopPropagation();
    ev.preventDefault();
    toggleEventDetails(ctx, event, ev.currentTarget as HTMLElement);
  }

  function onKey(ev: KeyboardEvent) {
    if (ev.key === "Enter" || ev.key === " ") open(ev);
  }

  // Not a drop target: the slot or card around it must not take a task dropped here
  function noDrop(ev: DragEvent) {
    ev.stopPropagation();
    if (ev.dataTransfer) ev.dataTransfer.dropEffect = "none";
  }
</script>

<div
  class="qx-event qx-event-{variant}"
  class:is-open={ctx.eventDetails?.event.key === event.key}
  style:--qx-ev={event.color}
  data-event-key={event.key}
  role="button"
  tabindex="0"
  draggable="false"
  {@attach tooltip(event.feedName ? `${event.title} · ${event.feedName}` : event.title)}
  onclick={open}
  onkeydown={onKey}
  ondragover={noDrop}
  ondrop={noDrop}
  onmousedown={(ev) => ev.stopPropagation()}
  ontouchstart={(ev) => ev.stopPropagation()}
><span class="qx-event-ic" {@attach icon("calendar")}></span>{#if event.range}<span class="qx-event-time">{event.range}</span>{/if}<span class="qx-event-title">{event.title}</span>{#if event.span}<span class="qx-event-span">{event.span}</span>{/if}</div>
