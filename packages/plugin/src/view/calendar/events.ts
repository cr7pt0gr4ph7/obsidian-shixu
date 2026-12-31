// Calendar events in the view: whether they are shown, the events of the days a board shows, filtered by the search,
// and the actions of an event (details, "Create task")
import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
import type { DayEvent } from "@quiet-tasks/calendar/days";
import type { QueryNode } from "@quiet-tasks/task-query";
import { tr } from "@quiet-tasks/i18n";

/** Sections that show calendar events */
export const EVENT_SECTIONS = ["day", "week", "month", "schedule"] as const;

/** Whether the header offers the events button: a planning board while at least one feed exists and the host has calendars */
// @tg: implements:: [[openspec:calendar-events#Events button]]
export function hasEventsButton(ctx: QxViewContext): boolean {
  return !!ctx.calendar && (EVENT_SECTIONS as readonly string[]).includes(ctx.section) && (ctx.store.getSettings().calendarFeeds?.length ?? 0) > 0;
}

/** Whether calendar events are shown (the events button's choice), on a board that shows them */
export function eventsShown(ctx: QxViewContext): boolean {
  void ctx.rev;
  return hasEventsButton(ctx) && ctx.store.getSettings().showEvents !== false;
}

/** Show or hide calendar events on the planning boards; the choice is saved */
// @tg: implements:: [[openspec:calendar-events#Events button]]
// @tg: implements:: [[openspec:settings#View preferences]] {confidence: partial}
export async function toggleEvents(ctx: QxViewContext) {
  const st = ctx.store.getSettings();
  st.showEvents = st.showEvents === false;
  ctx.eventDetails = null;
  await ctx.saveSettings();
  ctx.render();
}

/** The events button's tooltip: what a click does, and a warning while a feed's last refresh failed */
// @tg: implements:: [[openspec:calendar-events#Feed errors]]
export function eventsButtonTooltip(ctx: QxViewContext): string {
  const label = ctx.store.getSettings().showEvents !== false ? tr("calendar.hideEvents") : tr("calendar.showEvents");
  return ctx.calendar?.hasWarning() ? `${label} · ${tr("calendar.someFailed")}` : label;
}

/**
 * Whether an event matches a search tree: its words, phrases and patterns are looked for in the title and the
 * location, case ignored unless the search asks for case. Terms about tasks (tags, lists, dates, status, …) neither
 * keep nor hide events, also when negated; null means the tree has no term about text.
 */
// @tg: implements:: [[openspec:calendar-events#Searching events]]
export function eventMatch(node: QueryNode, ev: { title: string; location: string }, caseSensitive = false): boolean | null {
  const has = (text: string, inTitleOnly = false) => {
    const fields = inTitleOnly ? [ev.title] : [ev.title, ev.location];
    return fields.some((f) => (caseSensitive ? f.includes(text) : f.toLowerCase().includes(text.toLowerCase())));
  };
  switch (node.type) {
    case "word":
    case "phrase":
      return has(node.value);
    case "regex":
      try {
        const re = new RegExp(node.source, caseSensitive ? "" : "i");
        return re.test(ev.title) || re.test(ev.location);
      } catch {
        return null;
      }
    case "and": {
      let any: boolean | null = null;
      for (const t of node.terms) {
        const r = eventMatch(t, ev, caseSensitive);
        if (r === false) return false;
        if (r === true) any = true;
      }
      return any;
    }
    case "or": {
      let any: boolean | null = null;
      for (const t of node.terms) {
        const r = eventMatch(t, ev, caseSensitive);
        if (r === true) return true;
        if (r === false) any = false;
      }
      return any;
    }
    case "not": {
      const r = eventMatch(node.term, ev, caseSensitive);
      return r === null ? null : !r;
    }
    case "in":
      return node.field === "title" ? (node.term.type === "word" || node.term.type === "phrase" ? has(node.term.value, true) : eventMatch(node.term, ev, caseSensitive)) : null;
    case "case":
      return eventMatch(node.term, ev, node.sensitive);
    case "scope":
      return eventMatch(node.term, ev, caseSensitive);
    default:
      return null;
  }
}

/**
 * The calendar events of every day from `from` to `to` that the board shows: none while events are hidden, and only
 * those matching the search text while one is entered. Tag, list and quick filters and "Hide completed" leave them.
 */
// @tg: implements:: [[openspec:calendar-events#Searching events]]
// @tg: implements:: [[openspec:calendar-events#Events button]]
export function boardEvents(ctx: QxViewContext, from: string, to: string): Map<string, DayEvent[]> {
  void ctx.rev;
  if (!eventsShown(ctx) || !ctx.calendar) return new Map();
  const all = ctx.calendar.eventsByDay(from, to);
  if (!ctx.searching) return all;
  const out = new Map<string, DayEvent[]>();
  for (const [d, list] of all) out.set(d, list.filter((e) => eventMatch(ctx.searchTree, e) !== false));
  return out;
}

/** Open the details of an event, or close them when they are open for it already */
// @tg: implements:: [[openspec:calendar-events#Event details]]
export function toggleEventDetails(ctx: QxViewContext, event: DayEvent, anchor: HTMLElement) {
  ctx.eventDetails = ctx.eventDetails?.event.key === event.key ? null : { event, anchor };
}

/**
 * "Create task": the "New task" dialog with "Prepare for <title>", the shown day and, for an event that starts that
 * day, its start time. The task is an ordinary task: nothing links it to the event.
 */
// @tg: implements:: [[openspec:calendar-events#Task from an event]]
export function createTaskFromEvent(ctx: QxViewContext, event: DayEvent) {
  ctx.eventDetails = null;
  ctx.openContextAddModal({
    title: tr("calendar.prepareFor", { title: event.title }),
    dateStr: event.date,
    ...(event.startTime ? { timeStr: event.startTime } : {}),
  });
}
