// Dates and smart natural-language parsing (mixed Chinese/English, prefix date/time/repeat without spaces, #tags, end-of-month clamping, timezone-safe)
import { tr } from "./i18n";

export function pad(n: number): string {
  return n < 10 ? "0" + n : String(n);
}

export function fmtDate(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function parseDate(s: string | null | undefined): Date | null {
  if (!s) return null;
  const m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s.trim());
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const da = Number(m[3]);
  if (mo < 1 || mo > 12 || da < 1 || da > 31) return null;
  const d = new Date(y, mo - 1, da);
  if (isNaN(d.getTime())) return null;
  if (d.getFullYear() !== y || d.getMonth() !== mo - 1 || d.getDate() !== da) return null;
  return d;
}

export function parseDateOrToday(s: string | null | undefined): Date {
  return parseDate(s) ?? new Date();
}

export function today(): string {
  return fmtDate(new Date());
}

export function addDays(d: Date, n: number): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
}

/** Compute b - a in calendar days (uses UTC to avoid DST errors) */
export function diffDays(aStr: string, bStr: string): number {
  const a = parseDate(aStr);
  const b = parseDate(bStr);
  if (!a || !b) return 0;
  const ua = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
  const ub = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
  return Math.round((ub - ua) / 86400000);
}

/** Add months and clamp to end of month (1/31 + 1 month → 2/28, instead of overflowing to 3/3) */
export function addMonthsClamped(d: Date, months: number): Date {
  const firstOfTarget = new Date(d.getFullYear(), d.getMonth() + months, 1);
  const lastDay = new Date(firstOfTarget.getFullYear(), firstOfTarget.getMonth() + 1, 0).getDate();
  return new Date(firstOfTarget.getFullYear(), firstOfTarget.getMonth(), Math.min(d.getDate(), lastDay));
}

export const WEEKDAYS: string[] = tr("date.weekdaysShort", { returnObjects: true });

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
  if (diff > 2 && diff < 7) return WEEKDAYS[d.getDay()];
  if (d.getFullYear() !== t.getFullYear()) {
    return `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}`;
  }
  return `${d.getMonth() + 1}/${d.getDate()} ${WEEKDAYS[d.getDay()]}`;
}

/** Incomplete and dated before the reference day → number of days postponed (positive integer); otherwise 0 */
export function overdueDays(dateStr: string | null, now: string = today()): number {
  if (!dateStr) return 0;
  const diff = diffDays(dateStr, now);
  return diff > 0 ? diff : 0;
}

export interface ParsedInput {
  title: string;
  due: string | null;
  time: string | null;
  repeat: string | null;
  important: boolean;
  urgent: boolean;
  tags: string[];
}

/** Keyword categories recognized by quick add (each category has several synonyms) */
export type KeywordKey =
  | "today" | "tomorrow" | "dayAfterTomorrow" | "inThreeDays" | "weekend" | "endOfMonth"
  | "monday" | "tuesday" | "wednesday" | "thursday" | "friday" | "saturday" | "sunday"
  | "next" | "this"
  | "daily" | "weekdays" | "weekly" | "monthly" | "yearly"
  | "every" | "unitDay" | "unitWeek" | "unitMonth" | "unitYear"
  | "important" | "urgent" | "importantAndUrgent";

export type QuickAddKeywords = Record<KeywordKey, string[]>;

/** Languages that can be enabled for quick-add parsing */
export type QuickAddLang = "zh" | "en";
export const QUICK_ADD_LANGS: QuickAddLang[] = ["zh", "en"];

/** Keyword groups (used to list each language's recognized keywords in the settings description) */
export const KEYWORD_GROUPS: { group: "dates" | "weekdays" | "repeat" | "priority"; keys: KeywordKey[] }[] = [
  { group: "dates", keys: ["today", "tomorrow", "dayAfterTomorrow", "inThreeDays", "weekend", "endOfMonth"] },
  { group: "weekdays", keys: ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday", "next", "this"] },
  { group: "repeat", keys: ["daily", "weekdays", "weekly", "monthly", "yearly", "every", "unitDay", "unitWeek", "unitMonth", "unitYear"] },
  { group: "priority", keys: ["important", "urgent", "importantAndUrgent"] },
];
export const KEYWORD_KEYS: KeywordKey[] = KEYWORD_GROUPS.flatMap((g) => g.keys);

/** Keywords per language (Chinese matches the previously hard-coded parsing rules exactly) */
export const QUICK_ADD_KEYWORDS: Record<QuickAddLang, QuickAddKeywords> = {
  zh: {
    today: ["今天"],
    tomorrow: ["明天"],
    dayAfterTomorrow: ["后天"],
    inThreeDays: ["大后天"],
    weekend: ["周末"],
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
    daily: ["每天", "每个天"],
    weekdays: ["每个工作日", "每工作日", "工作日"],
    weekly: ["每周", "每个周"],
    monthly: ["每月", "每个月"],
    yearly: ["每年", "每个年"],
    every: ["每"],
    unitDay: ["天"],
    unitWeek: ["周"],
    unitMonth: ["个月", "月"],
    unitYear: ["年"],
    important: ["重要"],
    urgent: ["紧急"],
    importantAndUrgent: ["重要且紧急", "紧急且重要", "!!"],
  },
  en: {
    today: ["today"],
    tomorrow: ["tomorrow", "tmr"],
    dayAfterTomorrow: ["day after tomorrow"],
    inThreeDays: ["in 3 days"],
    weekend: ["weekend", "this weekend"],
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
    daily: ["daily", "every day"],
    weekdays: ["every weekday", "weekdays"],
    weekly: ["weekly", "every week"],
    monthly: ["monthly", "every month"],
    yearly: ["yearly", "every year"],
    every: ["every"],
    unitDay: ["day", "days"],
    unitWeek: ["week", "weeks"],
    unitMonth: ["month", "months"],
    unitYear: ["year", "years"],
    important: ["important"],
    urgent: ["urgent"],
    importantAndUrgent: ["important and urgent", "urgent and important", "!!"],
  },
};

/** Example combinations shown in the settings description (weekday prefixes, every N units, time and date formats) */
export const QUICK_ADD_EXAMPLES: Record<QuickAddLang, { weekdays: string[]; repeat: string[]; times: string[] }> = {
  zh: { weekdays: ["下周五", "本周五"], repeat: ["每2天", "每3周", "每2个月", "每2年"], times: ["下午3点半", "晚上8点15分", "9点", "12月9日"] },
  en: { weekdays: ["next friday", "this friday"], repeat: ["every 2 days", "every 3 weeks", "every 2 months", "every 2 years"], times: ["3pm", "9:30am", "12 pm"] },
};

let quickAddLangs: QuickAddLang[] = ["zh"];
let keywords: QuickAddKeywords = mergeKeywords(quickAddLangs);

function mergeKeywords(langs: QuickAddLang[]): QuickAddKeywords {
  return Object.fromEntries(
    KEYWORD_KEYS.map((k) => [k, [...new Set(langs.flatMap((l) => QUICK_ADD_KEYWORDS[l][k]))]])
  ) as QuickAddKeywords;
}

/** Set the enabled quick-add parsing languages (multiple allowed; with all disabled only generic formats such as #tag, 15:30, 12/9, 2026-12-09 are recognized) */
export function setQuickAddLanguages(langs: QuickAddLang[]) {
  quickAddLangs = QUICK_ADD_LANGS.filter((l) => langs.includes(l));
  keywords = mergeKeywords(quickAddLangs);
}

export function getQuickAddLanguages(): QuickAddLang[] {
  return [...quickAddLangs];
}

const WEEKDAY_KEYS: KeywordKey[] = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
const UNIT_KEYS: [KeywordKey, string][] = [["unitDay", "day"], ["unitWeek", "week"], ["unitMonth", "month"], ["unitYear", "year"]];
const CJK_END = /[㐀-鿿豈-﫿]$/;

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** Synonym alternation: longer words first; spaces inside a word match any whitespace */
const alt = (words: string[]) =>
  [...words].sort((a, b) => b.length - a.length).map((w) => escapeRe(w).replace(/ /g, "\\s+")).join("|");

/**
 * Flagship natural-language smart parsing (Chinese and/or English keywords can be enabled in settings):
 * - Dates: 今天 / 明天 / 后天 / 大后天 / 周末 / 月底 / 本周五 / 周五 / 下周一 / 12/9 / 12月9日 / 2026-12-09
 * - Times: 9:30 / 09:30 / 3pm / 3:30 pm / 9点 / 9点半 / 上午9点 / 下午3点半 / 晚上8点15分
 * - Repeat: 每天 / 每个工作日 / 工作日 / 每周 / 每月 / 每年 / 每2天 / 每2周 / 每3个月 / 每2年
 * - Priority: 重要 / 紧急 / 重要且紧急 / 紧急且重要 / !!
 * - Tags: #项目 #化学 #复盘
 * Keywords must be separated by whitespace; a keyword ending in a Chinese character at the start may be directly followed by further text (e.g. "明天下午3点评审").
 */
export function parseSmartInput(raw: string, now: string = today()): ParsedInput {
  let title = raw.trim();
  let due: string | null = null;
  let time: string | null = null;
  let repeat: string | null = null;
  let important = false;
  let urgent = false;
  const tags: string[] = [];
  const kw = keywords;
  const zhSyntax = quickAddLangs.includes("zh");
  const enSyntax = quickAddLangs.includes("en");

  const t = parseDate(now) || new Date();
  const remove = (index: number, length: number) => {
    title = (title.slice(0, index) + " " + title.slice(index + length)).replace(/\s+/g, " ").trim();
  };
  const take = (re: RegExp, fn: (m: RegExpMatchArray) => boolean | void) => {
    const m = re.exec(title);
    if (m) {
      const ok = fn(m);
      if (ok === false) return;
      remove(m.index ?? 0, m[0].length);
    }
  };

  /** Date keywords (weekend, end of month, weekday names): used to avoid splitting "每周一", "每周末", "每月底" into "每周 + 一" etc. */
  const dateWords = [...kw.weekend, ...kw.endOfMonth, ...WEEKDAY_KEYS.flatMap((k) => kw[k])];
  const formsDateWord = (matched: string, rest: string) => {
    for (let i = 1; i < matched.length; i++) {
      const joined = (matched.slice(-i) + rest).toLowerCase();
      if (dateWords.some((w) => w.length > i && joined.startsWith(w.toLowerCase()))) return true;
    }
    return false;
  };

  /**
   * Match a keyword pattern: a standalone whitespace-separated word, or one at the start ending in a Chinese character that is directly followed by more text.
   * body is a regex fragment (may contain capture groups); fn returning false abandons this match.
   */
  type PatternOpts = { concat?: boolean; noDigitAfter?: boolean; concatBody?: string };
  const takePattern = (body: string, fn: (m: RegExpMatchArray) => boolean | void, opts: PatternOpts = {}) => {
    if (!body) return;
    const accept = (m: RegExpMatchArray) => {
      if (fn(m) === false) return false;
      remove(m.index ?? 0, m[0].length);
      return true;
    };
    if (opts.concat !== false) {
      const start = new RegExp(`^(?:${body})`, "i").exec(title);
      // At the start and followed by whitespace or the end: a standalone word
      if (start && /^(?:\s|$)/.test(title.slice(start[0].length))) {
        if (accept(start)) return;
      } else {
        // Concatenated: only forms in concatBody (body by default) that end in a Chinese character are allowed
        const concatBody = opts.concatBody ?? body;
        const cs = concatBody ? new RegExp(`^(?:${concatBody})`, "i").exec(title) : null;
        if (cs) {
          const rest = title.slice(cs[0].length);
          if (CJK_END.test(cs[0]) && !formsDateWord(cs[0], rest) && !(opts.noDigitAfter && /^\d/.test(rest)) && accept(cs)) return;
        }
      }
    }
    const m = new RegExp(`(?:^|\\s)(?:${body})(?=\\s|$)`, "i").exec(title);
    if (m) accept(m);
  };
  const takeWords = (words: string[], fn: () => void, opts?: PatternOpts) => {
    if (words.length) takePattern(alt(words), fn, opts);
  };
  /** Repeat keywords may only be concatenated in forms starting with a "每"-type prefix (e.g. "每天", "每个工作日"), so "工作日志" is not split */
  const everyWords = kw.every.map((w) => w.toLowerCase());
  const takeRepeat = (words: string[], fn: () => void, opts: PatternOpts = {}) => {
    const concatWords = words.filter((w) => everyWords.some((e) => w.toLowerCase().startsWith(e)));
    takeWords(words, fn, { ...opts, concatBody: concatWords.length ? alt(concatWords) : "" });
  };

  const weekdayOf = (word: string): number => {
    const w = word.toLowerCase().replace(/\s+/g, " ");
    return WEEKDAY_KEYS.findIndex((k) => kw[k].some((x) => x.toLowerCase() === w));
  };
  const allWeekdays = alt(WEEKDAY_KEYS.flatMap((k) => kw[k]));
  const unitOf = (word: string): string | null => {
    const w = word.toLowerCase();
    const hit = UNIT_KEYS.find(([k]) => kw[k].some((x) => x.toLowerCase() === w));
    return hit ? hit[1] : null;
  };
  const allUnits = alt(UNIT_KEYS.flatMap(([k]) => kw[k]));

  // 1. Extract #tags (Chinese and English letters, digits, underscore, slash, hyphen)
  title = title
    .replace(/(?:^|\s)#([一-龥a-zA-Z0-9_/-]{1,24})(?=\s|$)/g, (_, tag: string) => {
      if (!tags.includes(tag)) tags.push(tag);
      return " ";
    })
    .replace(/\s+/g, " ")
    .trim();

  // 2. Repeat detection (done first, to support concatenated input like "每天早上8点吃药")
  takeRepeat(kw.weekdays, () => {
    repeat = "every weekday";
  });
  if (kw.every.length && allUnits) {
    takePattern(`(?:${alt(kw.every)})\\s*(\\d+)\\s*(${allUnits})`, (m) => {
      const num = Number(m[1]);
      const unit = unitOf(m[2]);
      if (num <= 0 || !unit) return false;
      repeat = num === 1 ? `every ${unit}` : `every ${num} ${unit}s`;
    });
  }
  takeRepeat(kw.daily, () => {
    repeat = "every day";
  });
  takeRepeat(kw.weekly, () => {
    repeat = "every week";
  });
  takeRepeat(kw.monthly, () => {
    repeat = "every month";
  }, { noDigitAfter: true });
  takeRepeat(kw.yearly, () => {
    repeat = "every year";
  });

  // 3. Date detection (standalone words and Chinese prefix concatenation)
  takeWords(kw.inThreeDays, () => {
    due = fmtDate(addDays(t, 3));
  });
  takeWords(kw.dayAfterTomorrow, () => {
    due = fmtDate(addDays(t, 2));
  });
  takeWords(kw.tomorrow, () => {
    due = fmtDate(addDays(t, 1));
  });
  takeWords(kw.today, () => {
    due = now;
  });
  takeWords(kw.weekend, () => {
    const cur = t.getDay();
    const add = cur === 6 ? 0 : (6 - cur + 7) % 7;
    due = fmtDate(addDays(t, add));
  });
  takeWords(kw.endOfMonth, () => {
    due = fmtDate(new Date(t.getFullYear(), t.getMonth() + 1, 0));
  });
  if (allWeekdays) {
    if (kw.next.length) {
      takePattern(`(?:${alt(kw.next)})\\s*(${allWeekdays})`, (m) => {
        const target = weekdayOf(m[1]);
        if (target < 0) return false;
        const add = (target - t.getDay() + 7) % 7;
        due = fmtDate(addDays(t, add === 0 ? 7 : add + 7));
      });
    }
    const thisPrefix = kw.this.length ? `(?:(?:${alt(kw.this)})\\s*)?` : "";
    takePattern(`${thisPrefix}(${allWeekdays})`, (m) => {
      const target = weekdayOf(m[1]);
      if (target < 0) return false;
      due = fmtDate(addDays(t, (target - t.getDay() + 7) % 7));
    });
  }
  take(/(?:^|\s)(\d{4})-(\d{1,2})-(\d{1,2})(?=\s|$)/, (m) => {
    const candidate = `${m[1]}-${pad(Number(m[2]))}-${pad(Number(m[3]))}`;
    if (!parseDate(candidate)) return false;
    due = candidate;
  });
  take(/(?:^|\s)(\d{1,2})\/(\d{1,2})(?=\s|$)/, (m) => {
    const mo = Number(m[1]);
    const da = Number(m[2]);
    if (mo < 1 || mo > 12 || da < 1 || da > 31) return false;
    const d = new Date(t.getFullYear(), mo - 1, da);
    if (d.getMonth() !== mo - 1 || d.getDate() !== da) return false;
    if (d < addDays(t, -180)) d.setFullYear(d.getFullYear() + 1);
    due = fmtDate(d);
  });
  if (zhSyntax) take(/(?:^(\d{1,2})月(\d{1,2})[日号]|(?:\s)(\d{1,2})月(\d{1,2})[日号](?=\s|$))/, (m) => {
    const mo = Number(m[1] || m[3]);
    const da = Number(m[2] || m[4]);
    if (mo < 1 || mo > 12 || da < 1 || da > 31) return false;
    const d = new Date(t.getFullYear(), mo - 1, da);
    if (d.getMonth() !== mo - 1 || d.getDate() !== da) return false;
    if (d < addDays(t, -180)) d.setFullYear(d.getFullYear() + 1);
    due = fmtDate(d);
  });

  // 4. Time detection: 9:30 is always recognized; 3pm / 3:30 pm need English enabled; "下午3点半开会" etc. need Chinese enabled
  take(/(?:^|\s)(\d{1,2}):(\d{2})(?=\s|$)/, (m) => {
    const h = Number(m[1]);
    const mi = Number(m[2]);
    if (h < 0 || h > 23 || mi < 0 || mi > 59) return false;
    time = `${pad(h)}:${pad(mi)}`;
  });
  if (enSyntax) take(/(?:^|\s)(\d{1,2})(?::(\d{2}))?\s?([ap])\.?m\.?(?=\s|$)/i, (m) => {
    let h = Number(m[1]);
    const mi = Number(m[2] || 0);
    if (h < 1 || h > 12 || mi < 0 || mi > 59) return false;
    if (m[3].toLowerCase() === "p" && h !== 12) h += 12;
    if (m[3].toLowerCase() === "a" && h === 12) h = 0;
    time = `${pad(h)}:${pad(mi)}`;
  });
  if (zhSyntax) take(/(?:^(凌晨|早上|上午|中午|下午|傍晚|晚上)?(\d{1,2})点(半|(\d{1,2})分?)?|(?:\s)(凌晨|早上|上午|中午|下午|傍晚|晚上)?(\d{1,2})点(半|(\d{1,2})分?)?(?=\s|$))/, (m) => {
    const period = m[1] || m[5] || "";
    let h = Number(m[2] || m[6]);
    const minToken = m[3] || m[7] || "";
    const minDigits = m[4] || m[8] || "";
    const mi = minToken === "半" ? 30 : Number(minDigits || 0);
    if (h < 0 || h > 23 || mi < 0 || mi > 59) return false;
    if ((period === "下午" || period === "傍晚" || period === "晚上") && h >= 1 && h <= 11) {
      h += 12;
    } else if (period === "中午" && h >= 1 && h <= 5) {
      h += 12;
    }
    if (h > 23) return false;
    time = `${pad(h)}:${pad(mi)}`;
  });

  // 5. Important / urgent detection (must be standalone words)
  takeWords(kw.importantAndUrgent, () => {
    important = true;
    urgent = true;
  }, { concat: false });
  takeWords(kw.important, () => {
    important = true;
  }, { concat: false });
  takeWords(kw.urgent, () => {
    urgent = true;
  }, { concat: false });

  const finalTitle = title.trim() || raw.trim();
  return { title: finalTitle, due, time, repeat, important, urgent, tags };
}

/** Compute the next date from a repeat rule: advance from the original date by the period, clamping to month end; if still not after today, advance into the future */
export function nextOccurrence(rule: string, from: string, now: string = today()): string | null {
  const base = parseDate(from) || parseDate(now);
  const n = parseDate(now);
  if (!base || !n) return null;
  const m = /^every\s+(?:(\d+)\s+)?(day|weekday|week|month|year)s?$/.exec(rule.trim().toLowerCase());
  if (!m) return fmtDate(addDays(base, 1));
  const n2 = Math.max(1, Number(m[1] || 1));

  const stepAt = (k: number): Date => {
    switch (m[2]) {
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

export function humanRepeat(rule: string | null): string {
  if (!rule) return "";
  const m = /^every\s+(?:(\d+)\s+)?(day|weekday|week|month|year)s?$/.exec(rule.trim().toLowerCase());
  if (!m) return rule;
  const unit = m[2] as "day" | "weekday" | "week" | "month" | "year";
  const n = Number(m[1] || 1);
  return n > 1 ? tr(`repeat.everyN.${unit}`, { n }) : tr(`repeat.every.${unit}`);
}

/** Standard single-period repeat rules (every day / weekday / week / month / year); others (including every 2 weeks etc.) return null */
export function canonicalRepeat(rule: string | null): string | null {
  if (!rule) return null;
  const m = /^every\s+(?:(\d+)\s+)?(day|weekday|week|month|year)s?$/.exec(rule.trim().toLowerCase());
  if (!m || (m[1] && m[1] !== "1")) return null;
  return `every ${m[2]}`;
}
