// Which list a name in the activity log or the deleted tasks file means today: the entries keep the name the list had
// then, and the renames logged after them lead to the name it has now.
import { movedList } from "#task-store/lists/rename";
import { logRecords, type LogDay, type LogEntry } from "./log";

/** Where an entry stands in the log: its day and time, and a test that finds the entry itself */
export interface LogPlace {
  day: string;
  /** `HH:MM` */
  time: string;
  is: (e: LogEntry) => boolean;
}

/**
 * The entries logged after a place: those after the last entry of that minute `is` accepts, or, if the log holds none,
 * those from that minute on. By position, not by time, because a rename and the entry can share a minute
 */
export function entriesAfter(days: readonly LogDay[], at: LogPlace): LogEntry[] {
  const all = days.flatMap((d) => d.lines.flatMap((l) => (l.kind === "entry" ? [{ day: d.day, entry: l.entry }] : [])));
  let start = -1;
  all.forEach((x, i) => {
    if (x.day === at.day && x.entry.time === at.time && at.is(x.entry)) start = i;
  });
  if (start < 0) {
    const next = all.findIndex((x) => x.day > at.day || (x.day === at.day && x.entry.time >= at.time));
    start = next < 0 ? all.length : next - 1;
  }
  return all.slice(start + 1).map((x) => x.entry);
}

/** The deletion of the task `title` from the list `list` in the log */
export const isDeletionOf = (title: string, list: string) => (e: LogEntry) =>
  e.kind === "delete" && logRecords(e).some((r) => r.title === title && r.fields.list === list);

/**
 * The name the list called `name` got by the renames among `later`, in the order they were logged. Once the list is
 * deleted, its name can be another list's: renames count again only when that deletion is undone
 */
// @tg: implements:: [[openspec:activity-log#Lists renamed since]]
export function followRenames(later: readonly LogEntry[], name: string): string {
  let now = name;
  /** Deletions of lists of that name that are not undone, the followed list's first */
  let deleted = 0;
  for (const e of later) {
    // A deleted list follows its folder too: undoing the deletion brings it back there
    if (e.kind === "rename-folder" && e.fields.from && e.title) now = movedList(now, e.fields.from, e.title);
    else if (e.kind === "rename-list" && !deleted && e.fields.from === now && e.title) now = e.title;
    else if (e.kind === "delete-folder" && e.title && now.startsWith(`${e.title}/`)) deleted++;
    else if (e.kind === "undo" && e.fields.of === "delete-folder" && e.title && now.startsWith(`${e.title}/`) && deleted) {
      deleted--;
      const back = e.tasks.find((t) => t.title === now);
      if (!deleted && back?.fields.list) now = back.fields.list;
    } else if (e.title !== now) continue;
    else if (e.kind === "delete-list") deleted++;
    else if (e.kind === "undo" && e.fields.of === "delete-list" && deleted) {
      deleted--;
      if (!deleted && e.fields.list) now = e.fields.list;
    }
  }
  return now;
}
