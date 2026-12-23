// Durations of the time fields (`[estimate::2h]`, `[spent::1h30m]`) and of the focus timer: reading the ways a
// duration can be written, writing it in one canonical form, and the clock shown while a timer runs

/**
 * Minutes of a duration as written in a task line or the focus log: `1h30m`, `1h 30m`, `45m`, `2h`, `90m`, `1.5h`,
 * `1:30` (hours and minutes) or a plain number of minutes (`90`). Null for anything else. Fractions of a minute are
 * rounded to whole minutes.
 */
// @tg: implements:: [[openspec:task-file-format#Time fields]] {confidence: partial}
// @tg: implements:: [[decisions#Durations stored as time]]
export function parseDuration(text: string): number | null {
  const s = text.trim().toLowerCase();
  if (!s) return null;
  const clock = /^(\d+):([0-5]\d)$/.exec(s);
  if (clock) return Number(clock[1]) * 60 + Number(clock[2]);
  if (/^\d+$/.test(s)) return Number(s);
  const hm = /^(?:(\d+(?:\.\d+)?)\s*h)?\s*(?:(\d+(?:\.\d+)?)\s*m)?$/.exec(s);
  if (!hm || (hm[1] === undefined && hm[2] === undefined)) return null;
  const minutes = Number(hm[1] ?? 0) * 60 + Number(hm[2] ?? 0);
  return Number.isFinite(minutes) ? Math.round(minutes) : null;
}

/** A number of pomodoros as typed in the drawer: `3 pomodoros`, `3 pomodoro`, `3p`, `3 个番茄`, `3番茄` */
const POMODORO_RE = /^(\d+(?:\.\d+)?)\s*(?:pomodoros?|p|个?\s*番茄(?:钟)?)$/i;

/**
 * Minutes of a duration typed into the drawer's "Estimate" and "Spent" inputs: any form `parseDuration` reads, or a
 * number of pomodoros converted with the focus length of this moment. Zero for an empty input (the field is removed),
 * null for a value that is not a duration.
 */
// @tg: implements:: [[openspec:task-detail#Time in the drawer]] {confidence: partial}
export function parseDurationInput(text: string, focusLength: number): number | null {
  const s = text.trim();
  if (!s) return 0;
  const p = POMODORO_RE.exec(s);
  if (p) return Math.round(Number(p[1]) * focusLength);
  return parseDuration(s);
}

/** A duration in whole minutes as written: `45m`, `2h`, `1h30m` (`0m` for zero) */
// @tg: implements:: [[openspec:task-file-format#Time fields]] {confidence: partial}
export function formatDuration(minutes: number): string {
  const m = Math.max(0, Math.floor(minutes));
  const h = Math.floor(m / 60);
  const rest = m % 60;
  if (!h) return `${rest}m`;
  return rest ? `${h}h${rest}m` : `${h}h`;
}

/** A running time on the clock: `18:42`, or `1:05:09` from one hour on */
export function formatClock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const two = (n: number) => String(n).padStart(2, "0");
  return h ? `${h}:${two(m)}:${two(sec)}` : `${two(m)}:${two(sec)}`;
}

/** What the time fields of a task add up to, with its subtasks */
export interface TaskTime {
  /** Its own spent minutes plus those of its subtasks, at any depth */
  spent: number;
  /** Its own estimate, or if it has none, the sum of its subtasks' estimates (each counted the same way) */
  estimate: number;
}

interface Timed {
  spent: number;
  estimate: number;
  children: Timed[];
}

// @tg: implements:: [[decisions#Time of subtasks rolls up]]
export function taskTime(t: Timed): TaskTime {
  let spent = t.spent || 0;
  let childEstimate = 0;
  for (const c of t.children) {
    const ct = taskTime(c);
    spent += ct.spent;
    childEstimate += ct.estimate;
  }
  return { spent, estimate: t.estimate || childEstimate };
}

/** The time of a task row: `1h30m / 2h`, `45m`, `– / 1h`, or null with neither; `over` when more is spent than estimated */
// @tg: implements:: [[openspec:task-rows#Time on rows]] {confidence: partial}
export function timeLabel(time: TaskTime): { text: string; over: boolean } | null {
  if (!time.spent && !time.estimate) return null;
  if (!time.estimate) return { text: formatDuration(time.spent), over: false };
  return {
    text: `${time.spent ? formatDuration(time.spent) : "–"} / ${formatDuration(time.estimate)}`,
    over: time.spent > time.estimate,
  };
}
