// Dates and smart natural-language parsing (mixed Chinese/English, prefix date/time/repeat without spaces, #tags, end-of-month clamping, timezone-safe)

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

export const WEEKDAYS = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];

/** Today / tomorrow / day after tomorrow / yesterday / day before yesterday / weekday / M/D weekday */
export function humanDate(dateStr: string, now: string = today()): string {
  if (dateStr === now) return "今天";
  const d = parseDate(dateStr);
  const t = parseDate(now);
  if (!d || !t) return dateStr;
  const diff = diffDays(now, dateStr);
  if (diff === 1) return "明天";
  if (diff === 2) return "后天";
  if (diff === -1) return "昨天";
  if (diff === -2) return "前天";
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

const CN_NUM: Record<string, number> = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 日: 0, 天: 0 };

/**
 * Flagship Chinese natural-language smart parsing:
 * - Dates: 今天 / 明天 / 后天 / 大后天 / 周末 / 月底 / 本周五 / 周五 / 下周一 / 12/9 / 12月9日 / 2026-12-09 (no space needed after a leading keyword, e.g. "明天下午3点评审")
 * - Times: 9:30 / 09:30 / 9点 / 9点半 / 上午9点 / 下午3点半 / 晚上8点15分
 * - Repeat: 每天 / 每个工作日 / 工作日 / 每周 / 每月 / 每年 / 每2天 / 每2周 / 每3个月 / 每2年
 * - Priority: 重要 / 紧急 / 重要且紧急 / 紧急且重要 / !!
 * - Tags: #项目 #化学 #复盘
 */
export function parseSmartInput(raw: string, now: string = today()): ParsedInput {
  let title = raw.trim();
  let due: string | null = null;
  let time: string | null = null;
  let repeat: string | null = null;
  let important = false;
  let urgent = false;
  const tags: string[] = [];

  const t = parseDate(now) || new Date();
  const take = (re: RegExp, fn: (m: RegExpMatchArray) => boolean | void) => {
    const m = re.exec(title);
    if (m) {
      const ok = fn(m);
      if (ok === false) return;
      title = (title.slice(0, m.index) + " " + title.slice(m.index + m[0].length)).replace(/\s+/g, " ").trim();
    }
  };

  // 1. Extract #tags (Chinese and English letters, digits, underscore, slash, hyphen)
  title = title
    .replace(/(?:^|\s)#([\u4e00-\u9fa5a-zA-Z0-9_/-]{1,24})(?=\s|$)/g, (_, tag: string) => {
      if (!tags.includes(tag)) tags.push(tag);
      return " ";
    })
    .replace(/\s+/g, " ")
    .trim();

  // 2. Repeat detection (done first, to support concatenated input like "每天早上8点吃药")
  take(/(?:^每个?工作日|(?:\s)每个?工作日(?=\s|$)|(?:^|\s)工作日(?=\s|$))/, () => {
    repeat = "every weekday";
  });
  take(/(?:^每(\d+)(天|周|个月|月|年)|(?:\s)每(\d+)(天|周|个月|月|年)(?=\s|$))/, (m) => {
    const num = Number(m[1] || m[3]);
    const u = m[2] || m[4];
    if (num <= 0) return false;
    const unitMap: Record<string, string> = { 天: "day", 周: "week", 个月: "month", 月: "month", 年: "year" };
    const unit = unitMap[u];
    repeat = num === 1 ? `every ${unit}` : `every ${num} ${unit}s`;
  });
  take(/(?:^每个?天|(?:\s)每个?天(?=\s|$))/, () => {
    repeat = "every day";
  });
  take(/(?:^每个?周(?!末|[一二三四五六日天])|(?:\s)每个?周(?=\s|$))/, () => {
    repeat = "every week";
  });
  take(/(?:^每个?月(?!底|\d)|(?:\s)每个?月(?=\s|$))/, () => {
    repeat = "every month";
  });
  take(/(?:^每个?年|(?:\s)每个?年(?=\s|$))/, () => {
    repeat = "every year";
  });

  // 3. Date detection (standalone words and Chinese prefix concatenation)
  take(/(?:^大后天|(?:^|\s)大后天(?=\s|$))/, () => {
    due = fmtDate(addDays(t, 3));
  });
  take(/(?:^后天|(?:^|\s)后天(?=\s|$))/, () => {
    due = fmtDate(addDays(t, 2));
  });
  take(/(?:^明天|(?:^|\s)明天(?=\s|$))/, () => {
    due = fmtDate(addDays(t, 1));
  });
  take(/(?:^今天|(?:^|\s)今天(?=\s|$))/, () => {
    due = now;
  });
  take(/(?:^周末|(?:^|\s)周末(?=\s|$))/, () => {
    const cur = t.getDay();
    const add = cur === 6 ? 0 : (6 - cur + 7) % 7;
    due = fmtDate(addDays(t, add));
  });
  take(/(?:^月底|(?:^|\s)月底(?=\s|$))/, () => {
    due = fmtDate(new Date(t.getFullYear(), t.getMonth() + 1, 0));
  });
  take(/(?:^下(?:周|星期)([一二三四五六日天])|(?:\s)下(?:周|星期)([一二三四五六日天])(?=\s|$))/, (m) => {
    const ch = m[1] || m[2];
    const target = CN_NUM[ch];
    const cur = t.getDay();
    const add = (target - cur + 7) % 7;
    due = fmtDate(addDays(t, add === 0 ? 7 : add + 7));
  });
  take(/(?:^(?:本)?(?:周|星期)([一二三四五六日天])|(?:\s)(?:本)?(?:周|星期)([一二三四五六日天])(?=\s|$))/, (m) => {
    const ch = m[1] || m[2];
    const target = CN_NUM[ch];
    const cur = t.getDay();
    const add = (target - cur + 7) % 7;
    due = fmtDate(addDays(t, add));
  });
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
  take(/(?:^(\d{1,2})月(\d{1,2})[日号]|(?:\s)(\d{1,2})月(\d{1,2})[日号](?=\s|$))/, (m) => {
    const mo = Number(m[1] || m[3]);
    const da = Number(m[2] || m[4]);
    if (mo < 1 || mo > 12 || da < 1 || da > 31) return false;
    const d = new Date(t.getFullYear(), mo - 1, da);
    if (d.getMonth() !== mo - 1 || d.getDate() !== da) return false;
    if (d < addDays(t, -180)) d.setFullYear(d.getFullYear() + 1);
    due = fmtDate(d);
  });

  // 4. Time detection (supports concatenated input without spaces like "下午3点半开会" and standalone times like "9:30")
  take(/(?:^|\s)(\d{1,2}):(\d{2})(?=\s|$)/, (m) => {
    const h = Number(m[1]);
    const mi = Number(m[2]);
    if (h < 0 || h > 23 || mi < 0 || mi > 59) return false;
    time = `${pad(h)}:${pad(mi)}`;
  });
  take(/(?:^(凌晨|早上|上午|中午|下午|傍晚|晚上)?(\d{1,2})点(半|(\d{1,2})分?)?|(?:\s)(凌晨|早上|上午|中午|下午|傍晚|晚上)?(\d{1,2})点(半|(\d{1,2})分?)?(?=\s|$))/, (m) => {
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

  // 5. Important / urgent detection
  take(/(?:^|\s)(重要且紧急|紧急且重要|!!)(?=\s|$)/, () => {
    important = true;
    urgent = true;
  });
  take(/(?:^|\s)重要(?=\s|$)/, () => {
    important = true;
  });
  take(/(?:^|\s)紧急(?=\s|$)/, () => {
    urgent = true;
  });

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
  const n = m[1] && m[1] !== "1" ? m[1] : "";
  const unit: Record<string, string> = { day: "天", weekday: "个工作日", week: "周", month: "个月", year: "年" };
  if (!n && m[2] === "month") return "每月";
  if (!n && m[2] === "weekday") return "每个工作日";
  return `每${n}${unit[m[2]]}`;
}
