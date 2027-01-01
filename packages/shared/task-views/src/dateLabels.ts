// Dates and repeat rules as the interface shows them, in its language
import { tr } from "@quiet-tasks/i18n";
import { diffDays, parseDate, today } from "@quiet-tasks/utilities/dates";
import { standardRepeat } from "@quiet-tasks/task-parser/text/repeat";

/** Short weekday name of `Date.getDay()`'s day (0 = Sunday): 周三 / Wed */
export const weekdayShort = (day: number): string => tr("date.weekdaysShort", { returnObjects: true })[day];

const monthName = (monthIndex: number): string => tr("date.monthsShort", { returnObjects: true })[monthIndex];

/** Year-month heading: 2026年12月 / Dec 2026 */
export function fmtMonth(year: number, monthIndex: number): string {
  const month = monthIndex + 1;
  return tr("date.monthYear", { year, month, monthName: monthName(monthIndex) });
}

/** Month-day: 12月9日 / Dec 9 */
export function fmtMonthDay(d: Date): string {
  const month = d.getMonth() + 1;
  const day = d.getDate();
  return tr("date.monthDay", { month, day, monthName: monthName(d.getMonth()) });
}

/** Today / tomorrow / day after tomorrow / yesterday / day before yesterday / weekday / M/D weekday */
export function humanDate(dateStr: string, now: string = today()): string {
  if (dateStr === now) return tr("common.today");
  const d = parseDate(dateStr);
  const t = parseDate(now);
  if (!d || !t) return dateStr;
  const diff = diffDays(now, dateStr);
  if (diff === 1) return tr("common.tomorrow");
  if (diff === 2) return tr("common.in2Days");
  if (diff === -1) return tr("date.yesterday");
  if (diff === -2) return tr("date.twoDaysAgo");
  if (diff > 2 && diff < 7) return weekdayShort(d.getDay());
  if (d.getFullYear() !== t.getFullYear()) {
    return `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}`;
  }
  return `${d.getMonth() + 1}/${d.getDate()} ${weekdayShort(d.getDay())}`;
}

// @tg: implements:: [[openspec:recurrence#Human-readable rule names]]
export function humanRepeat(rule: string | null): string {
  if (!rule) return "";
  const r = standardRepeat(rule);
  // A name such as "Monthly" would hide the continuation
  if (!r || r.continued) return rule;
  return r.interval > 1 ? tr(`repeat.everyN.${r.unit}`, { n: r.interval }) : tr(`repeat.every.${r.unit}`);
}
