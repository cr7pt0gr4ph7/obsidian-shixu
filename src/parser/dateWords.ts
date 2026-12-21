// Date words shared by quick add and the search query language: the keyword tables of relative days (today, weekdays,
// weekends, end of month) per language, and how one such word resolves to a day
import { addDays, nextSaturday } from "./dates";

/** Languages with date words */
export type DateWordLang = "zh" | "en" | "de";

/** Relative days named by a date word */
export type DayWordKey =
  | "today" | "tomorrow" | "yesterday" | "dayAfterTomorrow" | "inThreeDays"
  | "weekend" | "thisWeekend" | "comingWeekend" | "nextWeekend" | "endOfMonth";

/** Weekday words; index in `WEEKDAY_KEYS` is `Date.getDay()` */
export type WeekdayKey = "sunday" | "monday" | "tuesday" | "wednesday" | "thursday" | "friday" | "saturday";

/** Words put before a weekday: "next friday", "this friday", "coming friday" */
export type WeekdayPrefixKey = "next" | "this" | "coming";

export type DateWordKey = DayWordKey | WeekdayKey | WeekdayPrefixKey;

export const WEEKDAY_KEYS: WeekdayKey[] = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];

/** Date words per language. "yesterday" is not a quick-add word (new tasks are not planned for the past); the search reads it */
// @tg: implements:: [[openspec:quick-add-parsing#Dates]] {confidence: partial}
// @tg: implements:: [[openspec:quick-add-parsing#Weekday dates]] {confidence: partial}
export const DATE_WORDS: Record<DateWordLang, Record<DateWordKey, string[]>> = {
  zh: {
    today: ["今天"],
    tomorrow: ["明天"],
    yesterday: ["昨天"],
    dayAfterTomorrow: ["后天"],
    inThreeDays: ["大后天"],
    weekend: ["周末"],
    thisWeekend: ["本周末", "这周末"],
    comingWeekend: [],
    nextWeekend: ["下周末", "下个周末"],
    endOfMonth: ["月底"],
    monday: ["周一", "星期一"],
    tuesday: ["周二", "星期二"],
    wednesday: ["周三", "星期三"],
    thursday: ["周四", "星期四"],
    friday: ["周五", "星期五"],
    saturday: ["周六", "星期六"],
    sunday: ["周日", "周天", "星期日", "星期天"],
    next: ["下"],
    this: ["本"],
    coming: [],
  },
  en: {
    today: ["today"],
    tomorrow: ["tomorrow", "tmr"],
    yesterday: ["yesterday"],
    dayAfterTomorrow: ["day after tomorrow"],
    inThreeDays: ["in 3 days"],
    weekend: ["weekend"],
    thisWeekend: ["this weekend"],
    comingWeekend: ["coming weekend"],
    nextWeekend: ["next weekend"],
    endOfMonth: ["end of month", "eom"],
    monday: ["monday"],
    tuesday: ["tuesday"],
    wednesday: ["wednesday"],
    thursday: ["thursday"],
    friday: ["friday"],
    saturday: ["saturday"],
    sunday: ["sunday"],
    next: ["next"],
    this: ["this"],
    coming: ["coming"],
  },
  // Umlauts may also be typed as ae/oe/ue
  de: {
    today: ["heute"],
    tomorrow: ["morgen"],
    yesterday: ["gestern"],
    dayAfterTomorrow: ["übermorgen", "uebermorgen"],
    inThreeDays: ["in 3 tagen"],
    weekend: ["wochenende", "am wochenende"],
    thisWeekend: ["dieses wochenende"],
    comingWeekend: ["kommendes wochenende"],
    nextWeekend: ["nächstes wochenende", "naechstes wochenende"],
    endOfMonth: ["monatsende", "ende des monats"],
    monday: ["montag"],
    tuesday: ["dienstag"],
    wednesday: ["mittwoch"],
    thursday: ["donnerstag"],
    friday: ["freitag"],
    saturday: ["samstag", "sonnabend"],
    sunday: ["sonntag"],
    next: ["nächsten", "nächster", "nächste", "naechsten", "naechster", "naechste"],
    this: ["diesen", "dieser", "diese", "am"],
    coming: ["kommenden", "kommender", "kommende"],
  },
};

/** The given weekday (0 = Sunday) in the calendar week after the one containing `d`; weeks run from Monday to Sunday */
export function inNextWeek(d: Date, weekday: number): Date {
  const monday = addDays(d, -((d.getDay() + 6) % 7));
  return addDays(monday, 7 + ((weekday + 6) % 7));
}

/** The Monday of the calendar week containing `d` */
export function mondayOf(d: Date): Date {
  return addDays(d, -((d.getDay() + 6) % 7));
}

/** The day a relative day word names, seen from `t` */
// @tg: implements:: [[openspec:quick-add-parsing#Dates]] {confidence: partial}
export function resolveDayWord(key: DayWordKey, t: Date): Date {
  switch (key) {
    case "today":
      return addDays(t, 0);
    case "tomorrow":
      return addDays(t, 1);
    case "yesterday":
      return addDays(t, -1);
    case "dayAfterTomorrow":
      return addDays(t, 2);
    case "inThreeDays":
      return addDays(t, 3);
    case "thisWeekend":
      // Sunday is still part of this weekend: today; otherwise the coming Saturday (today on a Saturday)
      return t.getDay() === 0 ? addDays(t, 0) : nextSaturday(t);
    case "nextWeekend":
      // Same as "next saturday": Saturday of the next calendar week (Monday to Sunday)
      return inNextWeek(t, 6);
    case "comingWeekend":
      // The next Saturday after today, 1–7 days ahead
      return nextSaturday(addDays(t, 1));
    case "weekend":
      return nextSaturday(t);
    case "endOfMonth":
      return new Date(t.getFullYear(), t.getMonth() + 1, 0);
  }
}

/**
 * The day a weekday word names, seen from `t`: without a prefix (or with "this") the next such weekday, today
 * included; "next" the weekday of the next calendar week; "coming" the next such weekday after today, 1–7 days ahead
 */
// @tg: implements:: [[openspec:quick-add-parsing#Weekday dates]] {confidence: partial}
export function resolveWeekday(weekday: number, t: Date, prefix: WeekdayPrefixKey | null = null): Date {
  if (prefix === "next") return inNextWeek(t, weekday);
  if (prefix === "coming") return addDays(t, (weekday - t.getDay() + 7) % 7 || 7);
  return addDays(t, (weekday - t.getDay() + 7) % 7);
}

/**
 * The date of month `mo` (1–12) and day `da` in the year of `t`, or null when there is no such day. With `rollOver`,
 * a date more than 180 days before `t` moves to the next year, as quick add plans new tasks ahead
 */
// @tg: implements:: [[openspec:quick-add-parsing#Numeric dates]] {confidence: partial}
export function monthDayDate(mo: number, da: number, t: Date, rollOver: boolean): Date | null {
  if (mo < 1 || mo > 12 || da < 1 || da > 31) return null;
  const d = new Date(t.getFullYear(), mo - 1, da);
  if (d.getMonth() !== mo - 1 || d.getDate() !== da) return null;
  if (rollOver && d < addDays(t, -180)) d.setFullYear(d.getFullYear() + 1);
  return d;
}
