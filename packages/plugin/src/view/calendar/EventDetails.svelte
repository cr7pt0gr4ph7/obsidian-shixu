<script lang="ts">
  // The details of a calendar event: a small panel next to the event (across the screen on phones) with its title,
  // date and time, location, calendar and the beginning of its description, and "Create task". Read-only.
  import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
  import { tr } from "@quiet-tasks/i18n";
  import { parseDateOrToday, fmtTime } from "@quiet-tasks/utilities/dates";
  import { weekdayShort } from "#obsidian-plugin/dateLabels";
  import { icon, tooltip } from "#obsidian-plugin/view/attach";
  import { createTaskFromEvent } from "./events";
  import type { DayEvent } from "#obsidian-plugin/calendar/days";

  // @tg: implements:: [[openspec:calendar-events#Event details]]
  // @tg: implements:: [[openspec:calendar-events#Events on phones]]
  let { ctx }: { ctx: QxViewContext } = $props();

  const open = $derived(ctx.eventDetails);
  let panel = $state<HTMLElement>();

  const day = (d: string) => `${d} ${weekdayShort(parseDateOrToday(d).getDay())}`;
  const hm = (ms: number) => fmtTime(new Date(ms));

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
    // A transformed or contained ancestor (Obsidian's workspace) becomes the containing block of a fixed element:
    // subtract its origin, measured below, so the panel still lands at these viewport coordinates
    return { top: `${Math.round(top - origin.y)}px`, left: `${Math.round(left - origin.x)}px`, want: { top, left } };
  });

  // Where `top: 0; left: 0` of the fixed panel is in the viewport (0, 0 without a transformed ancestor). Measured
  // once per opened event, from a panel that has a layout: it never chases its own result.
  let origin = $state({ x: 0, y: 0 });
  let measuredFor: string | null = null;
  $effect(() => {
    if (!panel || !position || !open) return;
    if (measuredFor === open.event.key) return;
    // Phones place the panel with CSS (`!important`)
    if (getComputedStyle(panel).getPropertyValue("--qx-ev-placed").trim() === "css") return;
    const r = panel.getBoundingClientRect();
    if (!r.width && !r.height) return; // no layout (hidden, or a DOM without one)
    measuredFor = open.event.key;
    // The style holds the wanted place minus the old origin, so this is the origin whatever the old one was
    const x = Math.round(r.left - parseFloat(panel.style.left));
    const y = Math.round(r.top - parseFloat(panel.style.top));
    if (Math.abs(x - origin.x) > 1 || Math.abs(y - origin.y) > 1) origin = { x, y };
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
  <div class="qx-event-details" role="dialog" aria-label={e.title} bind:this={panel} style:top={position.top} style:left={position.left} style:--qx-ev={e.color}>
    <div class="qx-event-details-head">
      <span class="qx-event-details-ic" {@attach icon("calendar")}></span>
      <span class="qx-event-details-title">{e.title}</span>
      <!-- svelte-ignore a11y_consider_explicit_label -->
      <button class="clickable-icon qx-event-details-close" {@attach tooltip(tr("calendar.close"))} onclick={close} {@attach icon("x")}></button>
    </div>
    <div class="qx-event-details-when">{when(e)}</div>
    {#if e.location}<div class="qx-event-details-location"><span class="qx-event-details-row-ic" {@attach icon("map-pin")}></span><span>{e.location}</span></div>{/if}
    <div class="qx-event-details-feed"><span class="qx-event-details-dot"></span><span>{e.feedName}</span></div>
    {#if description}<div class="qx-event-details-desc">{description}</div>{/if}
    <div class="qx-event-details-actions">
      <button class="mod-cta qx-event-create-task" onclick={() => createTaskFromEvent(ctx, e)}>{tr("calendar.createTask")}</button>
    </div>
  </div>
{/if}
