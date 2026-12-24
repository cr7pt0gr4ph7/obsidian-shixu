// Quick add: natural-language parsing of task input (mixed Chinese/English/German keywords, prefix date/time/repeat without spaces, #tags) and the enabled parsing languages
import { tr } from "@quiet-tasks/i18n";
import { maskLinks } from "./links";
import { extractTags } from "./tags";
import { fmtDate, pad, parseDate, today } from "@quiet-tasks/utilities/dates";
import { DATE_WORDS, monthDayDate, resolveDayWord, resolveWeekday, WEEKDAY_KEYS } from "./dateWords";
import { maskFields } from "./fields";
import { maskPlaceholders } from "./placeholders";
import { QUICK_ADD_LANGS, type QuickAddLang } from "./quickAddLangs";
import { noFields, quickFieldExamples, takeEstimate, takeLinkedFields, type QuickFields } from "./quickFields";
import { takeWrittenFields } from "#obsidian-plugin/tasks/format/taskLine";
import { escapeRe } from "@quiet-tasks/utilities/text";

export { QUICK_ADD_LANGS, type QuickAddLang };

/** What is read from the text around the fields of `QuickFields` */
interface ParsedText {
  title: string;
  due: string | null;
  /** A date given with a deadline keyword (`due friday`, `周五前`, `bis freitag`) */
  deadline: string | null;
  time: string | null;
  repeat: string | null;
  important: boolean;
  urgent: boolean;
  tags: string[];
}

/** What quick add recognized in a text */
export type ParsedInput = ParsedText & QuickFields;

/** A title taken as it is, in the shape of `parseSmartInput`'s result */
export function literalInput(title: string): ParsedInput {
  return { title: title.trim(), due: null, deadline: null, time: null, repeat: null, important: false, urgent: false, tags: [], ...noFields() };
}

/** Keyword categories recognized by quick add (each category has several synonyms) */
type KeywordKey =
  | "today" | "tomorrow" | "dayAfterTomorrow" | "inThreeDays" | "weekend" | "thisWeekend" | "comingWeekend" | "nextWeekend" | "endOfMonth"
  | "monday" | "tuesday" | "wednesday" | "thursday" | "friday" | "saturday" | "sunday"
  | "next" | "this" | "coming"
  | "daily" | "weekdays" | "weekly" | "monthly" | "yearly"
  | "every" | "unitDay" | "unitWeek" | "unitMonth" | "unitYear"
  | "important" | "urgent" | "importantAndUrgent";

type QuickAddKeywords = Record<KeywordKey, string[]>;

/** Keyword groups (used to list each language's recognized keywords in the settings description) */
const KEYWORD_GROUPS: { group: "dates" | "weekdays" | "repeat" | "priority"; keys: KeywordKey[] }[] = [
  { group: "dates", keys: ["today", "tomorrow", "dayAfterTomorrow", "inThreeDays", "weekend", "thisWeekend", "comingWeekend", "nextWeekend", "endOfMonth"] },
  { group: "weekdays", keys: ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday", "next", "this", "coming"] },
  { group: "repeat", keys: ["daily", "weekdays", "weekly", "monthly", "yearly", "every", "unitDay", "unitWeek", "unitMonth", "unitYear"] },
  { group: "priority", keys: ["important", "urgent", "importantAndUrgent"] },
];
const KEYWORD_KEYS: KeywordKey[] = KEYWORD_GROUPS.flatMap((g) => g.keys);

/** Keywords per language (Chinese matches the previously hard-coded parsing rules exactly); the date words are shared with the search (`dateWords.ts`) */
const QUICK_ADD_KEYWORDS: Record<QuickAddLang, QuickAddKeywords> = {
  zh: {
    ...DATE_WORDS.zh,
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
    ...DATE_WORDS.en,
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
  // Umlauts may also be typed as ae/oe/ue
  de: {
    ...DATE_WORDS.de,
    daily: ["täglich", "taeglich", "jeden tag"],
    weekdays: ["werktags", "jeden werktag", "an werktagen"],
    weekly: ["wöchentlich", "woechentlich", "jede woche"],
    monthly: ["monatlich", "jeden monat"],
    yearly: ["jährlich", "jaehrlich", "jedes jahr"],
    every: ["jeden", "jede", "jedes", "alle"],
    unitDay: ["tag", "tage", "tagen"],
    unitWeek: ["woche", "wochen"],
    unitMonth: ["monat", "monate", "monaten"],
    unitYear: ["jahr", "jahre", "jahren"],
    important: ["wichtig"],
    urgent: ["dringend"],
    importantAndUrgent: ["wichtig und dringend", "dringend und wichtig", "!!"],
  },
};

/** Example combinations shown in the settings description (weekday prefixes, every N units, time and date formats) */
const QUICK_ADD_EXAMPLES: Record<QuickAddLang, { weekdays: string[]; repeat: string[]; times: string[] }> = {
  zh: { weekdays: ["下周五", "本周五"], repeat: ["每周一", "每2天", "每3周", "每2个月", "每2年"], times: ["下午3点半", "晚上8点15分", "9点", "12月9日"] },
  en: { weekdays: ["next friday", "this friday", "coming friday"], repeat: ["every monday", "every 2 days", "every 3 weeks", "every 2 months", "every 2 years"], times: ["3pm", "9:30am", "12 pm"] },
  de: { weekdays: ["nächsten freitag", "diesen freitag", "kommenden freitag", "am freitag"], repeat: ["jeden montag", "alle 2 tage", "alle 3 wochen", "alle 2 monate", "alle 2 jahre"], times: ["15 uhr", "um 9:30 uhr", "9.12.", "9.12.2026"] },
};

/**
 * Deadline keywords per language: `before` the date (`due friday`, `截止周五`) or `after` it (`周五前`). They count only
 * directly next to a date; elsewhere they stay in the title.
 */
const DEADLINE_KEYWORDS: Record<QuickAddLang, { before: string[]; after: string[]; examples: string[] }> = {
  zh: { before: ["截止"], after: ["截止", "之前", "前"], examples: ["截止周五", "周五截止", "周五前", "周五之前"] },
  en: { before: ["deadline", "due", "by"], after: [], examples: ["due friday", "by friday", "deadline 12/11"] },
  de: { before: ["fällig am", "faellig am", "fällig", "faellig", "frist", "bis"], after: [], examples: ["bis freitag", "fällig am freitag", "frist 11.12."] },
};

let quickAddLangs: QuickAddLang[] = ["zh"];
let keywords: QuickAddKeywords = mergeKeywords(quickAddLangs);

function mergeKeywords(langs: QuickAddLang[]): QuickAddKeywords {
  return Object.fromEntries(
    KEYWORD_KEYS.map((k) => [k, [...new Set(langs.flatMap((l) => QUICK_ADD_KEYWORDS[l][k]))]])
  ) as QuickAddKeywords;
}

/** Set the enabled quick-add parsing languages (multiple allowed; with all disabled only generic formats such as #tag, 15:30, 12/9, 2026-12-09 are recognized) */
// @tg: implements:: [[openspec:quick-add-parsing#Recognized languages]]
export function setQuickAddLanguages(langs: QuickAddLang[]) {
  quickAddLangs = QUICK_ADD_LANGS.filter((l) => langs.includes(l));
  keywords = mergeKeywords(quickAddLangs);
}

export function getQuickAddLanguages(): QuickAddLang[] {
  return [...quickAddLangs];
}

/** Settings description for a quick-add language, generated from the built-in keyword table so it matches the keywords actually recognized */
// @tg: implements:: [[openspec:quick-add-parsing#Keyword help in the settings]]
export function quickAddLanguageDesc(l: QuickAddLang): DocumentFragment {
  const kw = QUICK_ADD_KEYWORDS[l];
  const sep = tr("common.listSeparator");
  // "下/本/每" and unit words are only part of combined forms, shown as examples
  const structural = new Set<KeywordKey>(["next", "this", "coming", "every", "unitDay", "unitWeek", "unitMonth", "unitYear"]);
  const lines = KEYWORD_GROUPS.map(({ group, keys }) => {
    const words = keys.filter((k) => !structural.has(k)).flatMap((k) => kw[k]);
    const examples = group === "weekdays" || group === "repeat" ? QUICK_ADD_EXAMPLES[l][group] : [];
    return tr("settings.quickAddLine", {
      label: tr(`settings.quickAddGroup.${group}`),
      items: words.join(sep) + (examples.length ? tr("settings.quickAddExampleSuffix", { examples: examples.join(sep) }) : ""),
    });
  });
  lines.push(tr("settings.quickAddLine", { label: tr("settings.quickAddGroup.times"), items: QUICK_ADD_EXAMPLES[l].times.join(sep) }));
  lines.push(tr("settings.quickAddLine", { label: tr("settings.quickAddGroup.deadlines"), items: DEADLINE_KEYWORDS[l].examples.join(sep) }));
  const fields = quickFieldExamples(l);
  for (const group of ["estimate", "waiting", "blockedBy", "links"] as const)
    lines.push(tr("settings.quickAddLine", { label: tr(`settings.quickAddGroup.${group}`), items: fields[group].join(sep) }));
  return createFragment((frag) => {
    for (const line of lines) frag.createDiv({ text: line });
  });
}

const UNIT_KEYS: [KeywordKey, string][] = [["unitDay", "day"], ["unitWeek", "week"], ["unitMonth", "month"], ["unitYear", "year"]];
const CJK_END = /[㐀-鿿豈-﫿]$/;

/** Synonym alternation: longer words first; spaces inside a word match any whitespace */
const alt = (words: string[]) =>
  [...words].sort((a, b) => b.length - a.length).map((w) => escapeRe(w).replace(/ /g, "\\s+")).join("|");

/**
 * Flagship natural-language smart parsing (Chinese, English and/or German keywords can be enabled in settings):
 * - Dates: 今天 / 明天 / 后天 / 大后天 / 周末 / 月底 / 本周五 / 周五 / 下周一 / coming friday / 12/9 / 12月9日 / 2026-12-09
 * - Times: 9:30 / 09:30 / 3pm / 3:30 pm / 9点 / 9点半 / 上午9点 / 下午3点半 / 晚上8点15分
 * - Repeat: 每天 / 每个工作日 / 工作日 / 每周 / 每月 / 每年 / 每2天 / 每2周 / 每3个月 / 每2年
 * - Weekly repeat on a weekday: 每周一 / 每星期天 / every monday (repeat every week, date on the next such weekday)
 * - Priority: 重要 / 紧急 / 重要且紧急 / 紧急且重要 / !!
 * - Tags: #项目 #化学 #复盘
 * - Estimate, people, blockers, links: est 2h / waiting for Alice / blocked by [[…]] / link: [[…]] (see `quickFields.ts`)
 * Other links (`[[Note]]`, `[text](target)`, `https://…`), other inline fields (`[name::value]`) and template placeholders (`{{…}}`) stay in the title as they are; only the text around them is parsed.
 * Keywords must be separated by whitespace; a keyword ending in a Chinese character at the start may be directly followed by further text (e.g. "明天下午3点评审").
 */
// @tg: implements:: [[openspec:quick-add-parsing#Whole-word keywords]] {reviewed: "fp:07884dbab813"}
// @tg: implements:: [[openspec:quick-add-parsing#Dates]] {reviewed: "fp:07884dbab813"}
// @tg: implements:: [[openspec:quick-add-parsing#Weekday dates]] {reviewed: "fp:07884dbab813"}
// @tg: implements:: [[openspec:quick-add-parsing#Numeric dates]] {reviewed: "fp:07884dbab813"}
// @tg: implements:: [[openspec:quick-add-parsing#Times]] {reviewed: "fp:07884dbab813"}
// @tg: implements:: [[openspec:quick-add-parsing#Repeat rules]] {reviewed: "fp:07884dbab813"}
// @tg: implements:: [[openspec:quick-add-parsing#Weekly repeat on a weekday]] {reviewed: "fp:07884dbab813"}
// @tg: implements:: [[openspec:quick-add-parsing#Priority]] {reviewed: "fp:07884dbab813"}
// @tg: implements:: [[openspec:quick-add-parsing#Title fallback]] {reviewed: "fp:07884dbab813"}
// @tg: implements:: [[openspec:quick-add-parsing#German keywords and formats]] {reviewed: "fp:07884dbab813"}
// @tg: implements:: [[openspec:quick-add-parsing#Deadlines]]
// @tg: implements:: [[openspec:quick-add-parsing#Links in the text]]
// @tg: implements:: [[openspec:quick-add-parsing#Inline fields in the text]]
// @tg: implements:: [[openspec:quick-add-parsing#Template placeholders in the text]]
export function parseSmartInput(raw: string, now: string = today()): ParsedInput {
  // Placeholders first, as they may hold anything
  const templates = maskPlaceholders(raw.trim());
  // Fields written as in a task line; a text of nothing else keeps them, so that it has a title
  const written = takeWrittenFields(templates.masked);
  const some = !!written.rest.trim();
  const text = (some ? written.rest : templates.masked).trim();
  const fields = some ? written.fields : noFields();

  // Links before the other fields: a field may hold links, and `[[a::b]]` is a link
  const { masked: linkless, links, unmask: unmaskLinks } = maskLinks(text);
  const { masked, unmask: unmaskFields } = maskFields(linkless);
  const unmask = (s: string) => templates.unmask(unmaskLinks(unmaskFields(s)));
  const est = takeEstimate(masked, quickAddLangs);
  fields.estimate ||= est.minutes;
  const found = takeDeadline(est.rest, now);
  const p = parseInput(found ? found.title : est.rest, now);
  // Last, so that a name can be followed by a date or a tag: `Report waiting for Alice tomorrow`
  const rest = takeLinkedFields(p.rest, links, quickAddLangs, fields, unmaskFields);
  const own = est.rest !== masked || rest !== p.rest;
  const title = own ? (rest ? unmask(rest) : templates.unmask(text)) : unmask(found && !p.rest ? found.title || masked : p.parsed.title);
  fields.waiting = fields.waiting.map(templates.unmask);
  fields.blockedBy = fields.blockedBy.map(templates.unmask);
  fields.links = fields.links.map((l) => ({ ...l, target: templates.unmask(l.target) }));
  return { ...p.parsed, ...fields, title, deadline: found?.deadline ?? null };
}

/**
 * The first deadline keyword in `title` with a date directly next to it (the longest text that is a date and nothing
 * else), and the title without both; null when there is none
 */
// @tg: implements:: [[openspec:quick-add-parsing#Deadlines]]
// @tg: implements:: [[decisions#Quick-add deadline keywords only next to a date]]
function takeDeadline(title: string, now: string): { deadline: string; title: string } | null {
  const before = [...new Set(quickAddLangs.flatMap((l) => DEADLINE_KEYWORDS[l].before))];
  const after = [...new Set(quickAddLangs.flatMap((l) => DEADLINE_KEYWORDS[l].after))];
  const dateOnly = (text: string): string | null => {
    if (!text.trim()) return null;
    const { parsed: p, rest } = parseInput(text, now);
    return !rest && p.due && !p.time && !p.repeat && !p.important && !p.urgent && !p.tags.length ? p.due : null;
  };
  const join = (a: string, b: string) => (a + " " + b).replace(/\s+/g, " ").trim();
  if (before.length) {
    for (const m of title.matchAll(new RegExp(`(^|\\s)(${alt(before)})`, "gi"))) {
      const end = m.index! + m[0].length;
      const tail = title.slice(end);
      // A keyword ending in a Chinese character may be followed by the date directly, others need a space
      if (!CJK_END.test(m[2]) && !/^\s/.test(tail)) continue;
      const rest = tail.trimStart();
      const offset = end + tail.length - rest.length;
      const ends = [...rest.matchAll(/\s|$/g)].map((x) => x.index!).reverse();
      for (const e of ends) {
        const d = dateOnly(rest.slice(0, e));
        if (d) return { deadline: d, title: join(title.slice(0, m.index), title.slice(offset + e)) };
      }
    }
  }
  if (after.length) {
    for (const m of title.matchAll(new RegExp(`(${alt(after)})(?=\\s|$)`, "gi"))) {
      const head = title.slice(0, m.index).trimEnd();
      const starts = [0, ...[...head.matchAll(/\s/g)].map((x) => x.index! + 1)];
      for (const st of starts) {
        const d = dateOnly(head.slice(st));
        if (d) return { deadline: d, title: join(head.slice(0, st), title.slice(m.index! + m[0].length)) };
      }
    }
  }
  return null;
}

/** Quick-add parsing without deadlines; `rest` is what is left of the text (empty when everything was recognized) */
function parseInput(raw: string, now: string): { parsed: Omit<ParsedText, "deadline">; rest: string } {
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
  const deSyntax = quickAddLangs.includes("de");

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
  const dateWords = [...kw.weekend, ...kw.thisWeekend, ...kw.comingWeekend, ...kw.nextWeekend, ...kw.endOfMonth, ...WEEKDAY_KEYS.flatMap((k) => kw[k])];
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

  // 1. Extract #tags (same rules as Obsidian, letters of any language are supported, e.g. Chinese, ä ö ü)
  title = extractTags(title, tags)
    .replace(/\s+/g, " ")
    .trim();

  // 2. Repeat detection (done first, to support concatenated input like "每天早上8点吃药")
  // "每" / "every" + a weekday ("每周一", "每星期天", "every monday"): repeat every week, starting on the next such weekday (today included).
  // Runs before the plain repeat and weekday patterns, which would otherwise leave "每周一" untouched or take only "monday" from "every monday".
  if (kw.every.length && allWeekdays) {
    takePattern(`(?:${alt(kw.every)})\\s*(${allWeekdays})`, (m) => {
      const target = weekdayOf(m[1]);
      if (target < 0) return false;
      repeat = "every week";
      due = fmtDate(resolveWeekday(target, t));
    });
  }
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
    due = fmtDate(resolveDayWord("inThreeDays", t));
  });
  takeWords(kw.dayAfterTomorrow, () => {
    due = fmtDate(resolveDayWord("dayAfterTomorrow", t));
  });
  takeWords(kw.tomorrow, () => {
    due = fmtDate(resolveDayWord("tomorrow", t));
  });
  takeWords(kw.today, () => {
    due = now;
  });
  // "this weekend", "next weekend" and "coming weekend" contain "weekend", so they are matched first
  takeWords(kw.thisWeekend, () => {
    due = fmtDate(resolveDayWord("thisWeekend", t));
  });
  takeWords(kw.nextWeekend, () => {
    due = fmtDate(resolveDayWord("nextWeekend", t));
  });
  takeWords(kw.comingWeekend, () => {
    due = fmtDate(resolveDayWord("comingWeekend", t));
  });
  takeWords(kw.weekend, () => {
    due = fmtDate(resolveDayWord("weekend", t));
  });
  takeWords(kw.endOfMonth, () => {
    due = fmtDate(resolveDayWord("endOfMonth", t));
  });
  if (allWeekdays) {
    if (kw.next.length) {
      takePattern(`(?:${alt(kw.next)})\\s*(${allWeekdays})`, (m) => {
        const target = weekdayOf(m[1]);
        if (target < 0) return false;
        due = fmtDate(resolveWeekday(target, t, "next"));
      });
    }
    // "coming friday": the next such weekday after today, 1–7 days ahead (like "coming weekend")
    if (kw.coming.length) {
      takePattern(`(?:${alt(kw.coming)})\\s*(${allWeekdays})`, (m) => {
        const target = weekdayOf(m[1]);
        if (target < 0) return false;
        due = fmtDate(resolveWeekday(target, t, "coming"));
      });
    }
    const thisPrefix = kw.this.length ? `(?:(?:${alt(kw.this)})\\s*)?` : "";
    takePattern(`${thisPrefix}(${allWeekdays})`, (m) => {
      const target = weekdayOf(m[1]);
      if (target < 0) return false;
      due = fmtDate(resolveWeekday(target, t));
    });
  }
  take(/(?:^|\s)(\d{4})-(\d{1,2})-(\d{1,2})(?=\s|$)/, (m) => {
    const candidate = `${m[1]}-${pad(Number(m[2]))}-${pad(Number(m[3]))}`;
    if (!parseDate(candidate)) return false;
    due = candidate;
  });
  take(/(?:^|\s)(\d{1,2})\/(\d{1,2})(?=\s|$)/, (m) => {
    const d = monthDayDate(Number(m[1]), Number(m[2]), t, true);
    if (!d) return false;
    due = fmtDate(d);
  });
  if (zhSyntax) take(/(?:^(\d{1,2})月(\d{1,2})[日号]|(?:\s)(\d{1,2})月(\d{1,2})[日号](?=\s|$))/, (m) => {
    const d = monthDayDate(Number(m[1] || m[3]), Number(m[2] || m[4]), t, true);
    if (!d) return false;
    due = fmtDate(d);
  });
  // German D.M. and D.M.YYYY (the trailing dot of D.M. keeps version numbers like 1.2.3 and decimals out)
  if (deSyntax) take(/(?:^|\s)(\d{1,2})\.(\d{1,2})\.(\d{4})?(?=\s|$)/, (m) => {
    const mo = Number(m[2]);
    const da = Number(m[1]);
    if (m[3]) {
      const candidate = `${m[3]}-${pad(mo)}-${pad(da)}`;
      if (!parseDate(candidate)) return false;
      due = candidate;
      return;
    }
    const d = monthDayDate(mo, da, t, true);
    if (!d) return false;
    due = fmtDate(d);
  });

  // 4. Time detection: 9:30 is always recognized; 3pm / 3:30 pm need English enabled; "下午3点半开会" etc. need Chinese enabled; "um 15 Uhr" needs German enabled
  // German and English first, so that "9:30 Uhr" and "3:30 pm" are not taken as 24-hour times with "Uhr" or "pm" left in the title
  if (deSyntax) take(/(?:^|\s)(?:um\s+)?(\d{1,2})(?:[:.](\d{2}))?\s?uhr(?=\s|$)/i, (m) => {
    const h = Number(m[1]);
    const mi = Number(m[2] || 0);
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
  take(/(?:^|\s)(\d{1,2}):(\d{2})(?=\s|$)/, (m) => {
    const h = Number(m[1]);
    const mi = Number(m[2]);
    if (h < 0 || h > 23 || mi < 0 || mi > 59) return false;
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
  return { parsed: { title: finalTitle, due, time, repeat, important, urgent, tags }, rest: title.trim() };
}
