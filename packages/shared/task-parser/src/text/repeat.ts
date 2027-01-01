// Repeat rules (`every 2 weeks`, `every month on the 15th`): reading them and the next date they give
import { addDays, addMonthsClamped, fmtDate, parseDate, today } from "@quiet-tasks/utilities/dates";

const WEEKDAY_NAME = "(?:mon(?:days?)?|tue(?:s(?:days?)?)?|wed(?:nesdays?)?|thu(?:rs?(?:days?)?)?|fri(?:days?)?|sat(?:urdays?)?|sun(?:days?)?)";
const MONTH_NAME =
  "(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)";
const NTH = "(?:\\d{1,2}(?:st|nd|rd|th)|first|second|third)";
const WORD_END = "(?![\\p{L}\\p{N}_-])";
/** `Monday`, `January`, `the 15th`, `the last`, `the 2nd Tuesday`, `the 2nd last Friday` */
const ON_ITEM = `(?:the\\s+)?(?:(?:${NTH}(?:\\s+last)?|last)(?:\\s+(?:${WEEKDAY_NAME}|(?:week)?days?))?|${WEEKDAY_NAME}|weekdays?|${MONTH_NAME})${WORD_END}`;
const HOUR = `\\d{1,2}(?::\\d{2})?(?:\\s*[ap]m)?${WORD_END}`;
const LIST_SEP = "(?:\\s*,\\s*|\\s+)(?:(?:and|or)\\s+)?";
const UNTIL_DATE = `(?:\\d{4}-\\d{1,2}-\\d{1,2}|${MONTH_NAME}\\s+\\d{1,2}(?:st|nd|rd|th)?(?:,?\\s*\\d{4})?|\\d{1,2}(?:st|nd|rd|th)?\\s+${MONTH_NAME}(?:,?\\s*\\d{4})?)`;

const STANDARD_REPEAT_RE = /^every\s+(?:(\d+)\s+)?(day|weekday|week|month|year)s?\b/i;
/** One part the Obsidian Tasks plugin allows after a standard rule; any other words after the rule are not part of it */
const REPEAT_CONTINUATION_RE = new RegExp(
  `\\s+(?:(?:on|in)\\s+${ON_ITEM}(?:${LIST_SEP}${ON_ITEM})*|at\\s+${HOUR}(?:${LIST_SEP}${HOUR})*|until\\s+${UNTIL_DATE}|for\\s+\\d+\\s+times?|when\\s+done)${WORD_END}`,
  "iuy"
);

type RepeatUnit = "day" | "weekday" | "week" | "month" | "year";

/**
 * The standard rule at the start of `text` with the continuations after it (`on the 15th`, `until June 30, 2027`,
 * `when done`): `text` as it is written, but the standard rule in lower case. Continuations only count while they
 * follow the rule directly in `written`, the line `text` comes from before other attributes were taken out of it.
 */
// @tg: implements:: [[openspec:task-file-format#Repeat rule syntax]] {confidence: partial}
export function leadingRepeatRule(text: string, written: string = text): { text: string; interval: number; unit: RepeatUnit; continued: boolean } | null {
  const m = STANDARD_REPEAT_RE.exec(text);
  if (!m) return null;
  let end = m[0].length;
  for (;;) {
    REPEAT_CONTINUATION_RE.lastIndex = end;
    const part = REPEAT_CONTINUATION_RE.exec(text);
    if (!part || !written.includes(text.slice(0, end + part[0].length))) break;
    end += part[0].length;
  }
  return {
    text: m[0].toLowerCase() + text.slice(m[0].length, end),
    interval: Math.max(1, Number(m[1] || 1)),
    unit: m[2].toLowerCase() as RepeatUnit,
    continued: end > m[0].length,
  };
}

/** A rule that is a standard rule, with or without continuations; null for custom rules */
export function standardRepeat(rule: string) {
  const trimmed = rule.trim();
  const r = leadingRepeatRule(trimmed);
  return r && r.text.length === trimmed.length ? r : null;
}

/** Compute the next date from a repeat rule (continuations such as `on the 15th` are not evaluated): advance from the original date by the period, clamping to month end; if still not after today, advance into the future */
// @tg: implements:: [[openspec:recurrence#Next occurrence date]] {confidence: partial}
export function nextOccurrence(rule: string, from: string, now: string = today()): string | null {
  const base = parseDate(from) || parseDate(now);
  const n = parseDate(now);
  if (!base || !n) return null;
  const r = standardRepeat(rule);
  if (!r) return fmtDate(addDays(base, 1));
  const n2 = r.interval;

  const stepAt = (k: number): Date => {
    switch (r.unit) {
      case "day":
        return addDays(base, n2 * k);
      case "weekday": {
        let cur = base;
        let count = n2 * k;
        while (count > 0) {
          cur = addDays(cur, 1);
          const wd = cur.getDay();
          if (wd !== 0 && wd !== 6) count--;
        }
        return cur;
      }
      case "week":
        return addDays(base, 7 * n2 * k);
      case "month":
        return addMonthsClamped(base, n2 * k);
      case "year":
        return addMonthsClamped(base, 12 * n2 * k);
      default:
        return addDays(base, k);
    }
  };

  let k = 1;
  let next = stepAt(k);
  while (next <= n && k < 1000) {
    k++;
    next = stepAt(k);
  }
  return fmtDate(next);
}

/** The single-period rule (every day / weekday / week / month / year) a rule is or starts with (`every month on the 15th` → `every month`); others (including every 2 weeks etc.) return null */
// @tg: implements:: [[openspec:recurrence#Standard repeat rules]]
export function canonicalRepeat(rule: string | null): string | null {
  if (!rule) return null;
  const r = standardRepeat(rule);
  return r && r.interval === 1 ? `every ${r.unit}` : null;
}
