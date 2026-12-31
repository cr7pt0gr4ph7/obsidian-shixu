// Choices of the fields that the task details and the details of several tasks share
import { tr } from "@quiet-tasks/i18n";
import { Notice } from "obsidian";
import { dateChipDate, dateChipLabel, type DateChip } from "#obsidian-plugin/dateChips";
import { parseDateOrToday, today } from "@quiet-tasks/utilities/dates";
import { isValidTag } from "@quiet-tasks/task-parser/text/tags";

const REPEATS = ["", "every day", "every weekday", "every week", "every month", "every year"];

/** The repeat rules offered ("" for none), and the rule the task has if it is another one */
export function repeatOptions(current: string | null | undefined): string[] {
  return current && !REPEATS.includes(current) ? [...REPEATS, current] : REPEATS;
}

/** The priority pills with the flags each stands for */
export function priorityOptions() {
  return [
    { label: tr("common.importantUrgent"), imp: true, urg: true, cls: "qx-pri-pill is-q1", dot: true },
    { label: tr("common.important"), imp: true, urg: false, cls: "qx-pri-pill is-q2", dot: true },
    { label: tr("common.urgent"), imp: false, urg: true, cls: "qx-pri-pill is-q3", dot: true },
    { label: tr("common.normal"), imp: false, urg: false, cls: "qx-pri-pill is-q4", dot: true },
  ];
}

/** The quick date buttons chosen in the settings, with the date each sets; "Clear" (null) only with `clear` */
export function quickDateOptions(chips: DateChip[], clear = true): { label: string; date: string | null }[] {
  const base = parseDateOrToday(today());
  return chips
    .filter((c) => clear || c !== "none")
    .map((c) => ({ label: c === "none" ? tr("common.clear") : dateChipLabel(c), date: dateChipDate(c, base) }));
}

/** A typed tag without `#` and spaces ("" for none) */
export const cleanTag = (raw: string): string => raw.trim().replace(/^#+/, "").replace(/\s+/g, "");

/** A typed tag without `#` and spaces ("" for none); null, with a notice, when it can't be a tag */
export function typedTag(raw: string): string | null {
  const tag = cleanTag(raw);
  if (!tag || isValidTag(tag)) return tag;
  new Notice(tr("view.invalidTag"));
  return null;
}
