// The date chips of the "New task" dialog and of the task details: every chip there is, the date each sets, and which
// ones each of the two shows (settings "Date chips in \"New task\"" and "Date chips in the task details")
import { tr } from "@quiet-tasks/i18n";
import { addDays, fmtDate, nextSaturday } from "@quiet-tasks/utilities/dates";

/** Every date chip, in the order they are shown; `none` removes the date */
export const DATE_CHIPS = ["today", "tomorrow", "in2Days", "weekend", "nextMonday", "nextWeek", "nextMonth", "none"] as const;
export type DateChip = (typeof DATE_CHIPS)[number];

export const DEFAULT_NEW_TASK_DATE_CHIPS: readonly DateChip[] = ["today", "tomorrow", "in2Days", "nextMonday", "none"];
export const DEFAULT_DETAIL_DATE_CHIPS: readonly DateChip[] = ["today", "tomorrow", "weekend", "nextWeek", "nextMonth", "none"];

/** Saved chips: the known ones in the order they are shown (an empty list stays empty); the defaults if none were ever saved */
// @tg: implements:: [[openspec:settings#Date chip settings]]
export function toDateChips(value: unknown, defaults: readonly DateChip[]): DateChip[] {
  return Array.isArray(value) ? DATE_CHIPS.filter((c) => value.includes(c)) : [...defaults];
}

/** The date a chip sets, counted from `base` (today); null for `none` */
// @tg: implements:: [[openspec:new-task-dialog#Dialog fields]] {confidence: partial}
// @tg: implements:: [[openspec:task-detail#Quick date buttons]] {confidence: partial}
export function dateChipDate(chip: DateChip, base: Date): string | null {
  switch (chip) {
    case "today":
      return fmtDate(base);
    case "tomorrow":
      return fmtDate(addDays(base, 1));
    case "in2Days":
      return fmtDate(addDays(base, 2));
    case "weekend":
      return fmtDate(nextSaturday(base));
    case "nextMonday":
      // The coming Monday, 1–7 days ahead
      return fmtDate(addDays(base, (8 - base.getDay()) % 7 || 7));
    case "nextWeek":
      return fmtDate(addDays(base, 7));
    case "nextMonth": {
      // The same day of the next month, or its last day
      const [y, m] = [base.getFullYear(), base.getMonth()];
      return fmtDate(new Date(y, m + 1, Math.min(base.getDate(), new Date(y, m + 2, 0).getDate())));
    }
    case "none":
      return null;
  }
}

export function dateChipLabel(chip: DateChip): string {
  switch (chip) {
    case "today":
      return tr("common.today");
    case "tomorrow":
      return tr("common.tomorrow");
    case "in2Days":
      return tr("common.in2Days");
    case "weekend":
      return tr("view.weekend");
    case "nextMonday":
      return tr("modal.nextMonday");
    case "nextWeek":
      return tr("view.nextWeek");
    case "nextMonth":
      return tr("view.nextMonth");
    case "none":
      return tr("common.noDate");
  }
}
