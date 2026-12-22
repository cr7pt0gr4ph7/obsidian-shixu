<script lang="ts">
  // The details of a calendar event: a small panel next to the event (across the screen on phones) with its title,
  // date and time, location, calendar and the beginning of its description, and "Create task". Read-only.
  import type { ShixuViewContext } from "../context.svelte";
  import { tr } from "../../i18n";
  import { pad, parseDateOrToday, weekdayShort } from "../../parser/dates";
  import { icon, tooltip } from "../attach";
  import { createTaskFromEvent } from "./events";
  import type { DayEvent } from "../../calendar/days";

  // @tg: implements:: [[openspec:calendar-events#Event details]]
  // @tg: implements:: [[openspec:calendar-events#Events on phones]]
  let { ctx }: { ctx: ShixuViewContext } = $props();

  const open = $derived(ctx.eventDetails);
  let panel = $state<HTMLElement>();

  const day = (d: string) => `${d} ${weekdayShort(parseDateOrToday(d).getDay())}`;
  const hm = (ms: number) => {
    const d = new Date(ms);
    return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  };

  /** `2026-12-18 Fri 11:00–12:30`, `2026-12-18 Fri · All day`, or the first and last day of a longer event */
  function when(e: DayEvent): string {
    if (!e.timed) return e.startDate === e.endDate ? `${day(e.startDate)} · ${tr("calendar.allDay")}` : `${day(e.startDate)} – ${day(e.endDate)}`;
    return e.startDate === e.endDate ? `${day(e.startDate)} ${hm(e.whenStart)}–${hm(e.whenEnd)}` : `${day(e.startDate)} ${hm(e.whenStart)} – ${day(e.endDate)} ${hm(e.whenEnd)}`;
  }

  const description = $derived.by(() => {
    const d = open?.event.description ?? "";
    return d.length > 240 ? `${d.slice(0, 240).trimEnd()}…` : d;
  });

  function close() {
    ctx.eventDetails = null;
  }

  // Place the panel below the event (above it when there is no room); phones place it with CSS across the screen
  const position = $derived.by(() => {
    if (!open) return null;
    const r = open.anchor.getBoundingClientRect();
    const below = r.bottom + 6;
    const vh = typeof window !== "undefined" ? window.innerHeight : 800;
    const vw = typeof window !== "undefined" ? window.innerWidth : 1200;
    const top = below + 220 > vh && r.top > 240 ? Math.max(8, r.top - 6 - 220) : below;
    const left = Math.max(8, Math.min(r.left, vw - 328));
    return { top: `${Math.round(top)}px`, left: `${Math.round(left)}px` };
  });

  // Escape and a click outside close the panel; a click on its event toggles it (see `toggleEventDetails`)
  $effect(() => {
    if (!open) return;
    const anchor = open.anchor;
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key !== "Escape") return;
      ev.preventDefault();
      ev.stopImmediatePropagation();
      close();
      anchor.isConnected && anchor.focus();
    };
    const onDown = (ev: Event) => {
      const t = ev.target as Node | null;
      if (!t || panel?.contains(t) || anchor.contains(t)) return;
      close();
    };
    document.addEventListener("keydown", onKey, true);
    document.addEventListener("mousedown", onDown, true);
    document.addEventListener("touchstart", onDown, true);
    return () => {
      document.removeEventListener("keydown", onKey, true);
      document.removeEventListener("mousedown", onDown, true);
      document.removeEventListener("touchstart", onDown, true);
    };
  });

  // The panel closes when the event's board is left or its element goes away
  $effect(() => {
    void ctx.section;
    void ctx.rev;
    if (open && !open.anchor.isConnected) {
      const key = open.event.key;
      const again = ctx.contentEl.querySelector<HTMLElement>(`[data-event-key="${CSS.escape(key)}"]`);
      if (again) ctx.eventDetails = { event: open.event, anchor: again };
      else close();
    }
  });
</script>

{#if open && position}
  {@const e = open.event}
  <div class="sx-event-details" role="dialog" aria-label={e.title} bind:this={panel} style:top={position.top} style:left={position.left} style:--sx-ev={e.color}>
    <div class="sx-event-details-head">
      <span class="sx-event-details-ic" {@attach icon("calendar")}></span>
      <span class="sx-event-details-title">{e.title}</span>
      <!-- svelte-ignore a11y_consider_explicit_label -->
      <button class="clickable-icon sx-event-details-close" {@attach tooltip(tr("calendar.close"))} onclick={close} {@attach icon("x")}></button>
    </div>
    <div class="sx-event-details-when">{when(e)}</div>
    {#if e.location}<div class="sx-event-details-location"><span class="sx-event-details-row-ic" {@attach icon("map-pin")}></span><span>{e.location}</span></div>{/if}
    <div class="sx-event-details-feed"><span class="sx-event-details-dot"></span><span>{e.feedName}</span></div>
    {#if description}<div class="sx-event-details-desc">{description}</div>{/if}
    <div class="sx-event-details-actions">
      <button class="mod-cta sx-event-create-task" onclick={() => createTaskFromEvent(ctx, e)}>{tr("calendar.createTask")}</button>
    </div>
  </div>
{/if}
