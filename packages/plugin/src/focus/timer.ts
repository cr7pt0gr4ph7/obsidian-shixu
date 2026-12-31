// The focus timer: one session or break at a time on a device, owned by the plugin (not the view). It keeps its
// state in device-local storage, ticks once a second, records the focused time on the task and in the focus log
// when a session ends, and asks before recording a session whose end it missed (see `AwayState`).
import { Events, Notice } from "obsidian";
import { today } from "@quiet-tasks/utilities/dates";
import { formatClock, formatDuration } from "@quiet-tasks/utilities/duration";
import { tr } from "@quiet-tasks/i18n";
import type { FocusMode, QxSettings } from "#obsidian-plugin/settings/index";
import type { TaskRef } from "@quiet-tasks/task-store/store";
import type { TaskStore } from "#obsidian-plugin/store";
import type { TaskNode } from "@quiet-tasks/task-parser/model";
import { isOpenStatus } from "#obsidian-plugin/statuses";

/** A running or paused focus session or break */
export interface FocusSession {
  kind: "focus" | "break";
  /** Breaks always count down */
  mode: FocusMode;
  /** The task of a focus session */
  task: TaskRef | null;
  /** Planned length in seconds (countdowns and breaks); 0 for a stopwatch */
  length: number;
  /** A long break */
  long?: boolean;
  /** When the session was started (ms since the epoch); it belongs to that day */
  startedAt: number;
  /** When the current run started; null while paused */
  runStart: number | null;
  /** Milliseconds run before the current run */
  elapsed: number;
}

/** A session whose end was missed while Obsidian was closed or suspended, waiting for the "While you were away" dialog */
export interface AwayState {
  /** How long the session ran (ms): the full length of a countdown, the running time of a stopwatch */
  ran: number;
}

/** Everything the timer keeps on the device */
export interface FocusState {
  session: FocusSession | null;
  /** A break that waits for "Start break" ("Start breaks automatically" is off) */
  pendingBreak: { long: boolean } | null;
  /** Set while the session waits for the "While you were away" dialog */
  away: AwayState | null;
  /** Countdowns completed today on this device, for the long break */
  count: { day: string; n: number };
  /** The task of the previous session, for "Start focus on last task" */
  last: TaskRef | null;
}

/** What the header chip, the status bar item and the drawer show */
export interface FocusDisplay {
  phase: "focus" | "break" | "pendingBreak" | "away";
  mode: FocusMode;
  paused: boolean;
  /** Seconds left of a countdown or break, seconds run of a stopwatch */
  seconds: number;
  clock: string;
  title: string;
  taskId: string | null;
}

/** Side effects the timer triggers, replaceable in tests */
export interface FocusEffects {
  /** Play a short sound */
  sound(): void;
  /** Show a system notification */
  notify(title: string, body: string): void;
  /** Ask the user to allow notifications if nobody did: a browser only asks after a click. Obsidian allows them */
  allowNotify?(): void;
  /** Whether Obsidian's window has the focus */
  hasFocus(): boolean;
  /** Obsidian's mobile app: no status bar, no system notification */
  isMobile: boolean;
}

/** Where the state is kept: Obsidian's per-vault local storage on this device */
export interface FocusStorage {
  load(): unknown;
  save(value: FocusState): void;
}

/** A countdown whose end passed more than this long before the timer saw it was not announced at its time */
export const MISSED_END_MS = 60_000;
/** A running stopwatch asks again after Obsidian was suspended for longer than this */
export const STOPWATCH_SUSPEND_MS = 5 * 60_000;
/** The key of the timer's state in Obsidian's device-local storage */
export const FOCUS_STORAGE_KEY = "quiet-tasks-focus";

const emptyState = (): FocusState => ({ session: null, pendingBreak: null, away: null, count: { day: "", n: 0 }, last: null });

/** Shorten a title for the status bar */
export function shortTitle(title: string, max = 30): string {
  return title.length > max ? title.slice(0, max - 1).trimEnd() + "…" : title;
}

// @tg: implements:: [[decisions#Timer owned by the plugin]]
// @tg: implements:: [[openspec:focus-timer#Timer outside the view]]
export class FocusTimer extends Events {
  state: FocusState = emptyState();
  /** When the timer last ticked (ms); a long gap means Obsidian was suspended */
  private lastTick = Date.now();

  constructor(
    private store: TaskStore,
    private getSettings: () => QxSettings,
    private storage: FocusStorage,
    public effects: FocusEffects
  ) {
    super();
  }

  // ---------- State ----------

  /** Read the state kept on the device; a session whose end passed meanwhile waits for the dialog */
  // @tg: implements:: [[openspec:focus-timer#Timer kept per device]]
  // @tg: implements:: [[decisions#Running timer kept on the device]]
  restore() {
    const raw = this.storage.load();
    const st = emptyState();
    if (raw && typeof raw === "object") Object.assign(st, raw);
    // In-memory task ids do not survive a restart: find the task by content
    if (st.session?.task) st.session.task.id = null;
    if (st.last) st.last.id = null;
    this.state = st;
    this.lastTick = Date.now();
    const s = st.session;
    if (s && s.runStart !== null && !st.away) {
      const now = Date.now();
      if (s.mode === "stopwatch" && s.kind === "focus") this.goAway(now);
      else if (this.remainingMs(now) <= 0) {
        if (s.kind === "break") this.endBreak(false);
        else this.goAway(now);
      }
    }
    this.followStore();
    this.changed();
  }

  private save() {
    this.storage.save(this.state);
  }

  /** Save the state and tell the views */
  private changed() {
    this.save();
    this.trigger("change");
  }

  get session(): FocusSession | null {
    return this.state.session;
  }

  /** The id of the focused task while a focus session exists */
  get taskId(): string | null {
    const s = this.state.session;
    return s?.kind === "focus" ? (s.task?.id ?? null) : null;
  }

  /** Whether anything is shown: a session, a break, a break waiting to be started */
  get active(): boolean {
    return !!this.state.session || !!this.state.pendingBreak;
  }

  private elapsedMs(now = Date.now()): number {
    const s = this.state.session;
    if (!s) return 0;
    return s.elapsed + (s.runStart !== null ? Math.max(0, now - s.runStart) : 0);
  }

  private remainingMs(now = Date.now()): number {
    const s = this.state.session;
    if (!s || s.mode === "stopwatch") return Infinity;
    return s.length * 1000 - this.elapsedMs(now);
  }

  /** What to show now; null with nothing to show */
  display(now = Date.now()): FocusDisplay | null {
    const st = this.state;
    const s = st.session;
    if (!s) {
      if (!st.pendingBreak) return null;
      const len = (st.pendingBreak.long ? this.getSettings().longBreak : this.getSettings().shortBreak) * 60;
      return { phase: "pendingBreak", mode: "countdown", paused: true, seconds: len, clock: formatClock(len), title: tr("focus.break"), taskId: null };
    }
    const seconds = st.away
      ? Math.floor(st.away.ran / 1000)
      : s.mode === "stopwatch"
        ? Math.floor(this.elapsedMs(now) / 1000)
        : Math.ceil(Math.max(0, this.remainingMs(now)) / 1000);
    return {
      phase: st.away ? "away" : s.kind,
      mode: s.mode,
      paused: s.runStart === null,
      seconds,
      clock: formatClock(seconds),
      title: s.kind === "break" ? tr("focus.break") : (s.task?.title ?? ""),
      taskId: s.task?.id ?? null,
    };
  }

  // ---------- Following the task ----------

  /** Keep the task reference current: the task follows renames and moves made in the plugin, and is found by content after a restart */
  // @tg: implements:: [[openspec:focus-timer#Finding the focused task]]
  followStore() {
    let changed = false;
    for (const holder of [this.state.session, this.state] as const) {
      const ref = holder && ("task" in holder ? holder.task : holder.last);
      if (!ref) continue;
      const hit = this.store.findByRef(ref);
      if (!hit) continue;
      const next = this.store.refOf(hit.list, hit.task);
      if (JSON.stringify(next) !== JSON.stringify(ref)) {
        Object.assign(ref, next);
        changed = true;
      }
    }
    if (changed) this.changed();
  }

  // ---------- Commands ----------

  /** Start a focus session on an open task, ending a running session (recorded) or break first */
  // @tg: implements:: [[openspec:focus-timer#Starting focus]]
  // @tg: implements:: [[openspec:focus-timer#One timer at a time]]
  // @tg: implements:: [[openspec:focus-timer#Timer modes]]
  async start(taskId: string): Promise<boolean> {
    const hit = this.store.find(taskId);
    if (!hit || !isOpenStatus(hit.task.status)) return false;
    const cur = this.state.session;
    if (cur?.kind === "focus" && cur.task?.id === taskId && !this.state.away) return true;
    if (cur?.kind === "focus" && !this.state.away) await this.stop();
    const st = this.getSettings();
    if (st.focusNotification && st.focusMode !== "stopwatch" && !this.effects.isMobile) this.effects.allowNotify?.();
    const now = Date.now();
    const ref = this.store.refOf(hit.list, hit.task);
    this.state.session = {
      kind: "focus",
      mode: st.focusMode === "stopwatch" ? "stopwatch" : "countdown",
      task: ref,
      length: st.focusMode === "stopwatch" ? 0 : st.focusLength * 60,
      startedAt: now,
      runStart: now,
      elapsed: 0,
    };
    this.state.pendingBreak = null;
    this.state.away = null;
    this.state.last = { ...ref };
    this.lastTick = now;
    this.changed();
    return true;
  }

  /** Whether the task of the previous session is still open and nothing runs on it */
  canStartLast(): boolean {
    const last = this.state.last;
    if (!last || this.state.away) return false;
    const hit = this.store.findByRef(last);
    return !!hit && isOpenStatus(hit.task.status) && this.taskId !== hit.task.id;
  }

  /** Start focus on the task of the previous session, if it is still open */
  // @tg: implements:: [[openspec:focus-timer#Breaks]] {confidence: partial}
  async startLast(): Promise<boolean> {
    const last = this.state.last;
    if (!last) return false;
    const hit = this.store.findByRef(last);
    if (!hit || !isOpenStatus(hit.task.status)) return false;
    return this.start(hit.task.id);
  }

  /** Pause a running session or break, resume a paused one; nothing while idle */
  // @tg: implements:: [[openspec:focus-timer#Pausing and stopping]]
  togglePause() {
    const s = this.state.session;
    if (!s || this.state.away) return;
    const now = Date.now();
    if (s.runStart !== null) {
      s.elapsed += now - s.runStart;
      s.runStart = null;
    } else {
      s.runStart = now;
      this.lastTick = now;
    }
    this.changed();
  }

  /** Stop the session and record the time focused so far (a break is skipped); nothing while idle */
  // @tg: implements:: [[openspec:focus-timer#Pausing and stopping]]
  async stop() {
    const s = this.state.session;
    if (!s) {
      if (this.state.pendingBreak) this.skipBreak();
      return;
    }
    if (this.state.away) return;
    if (s.kind === "break") {
      this.skipBreak();
      return;
    }
    const minutes = this.ranMinutes();
    this.clearSession();
    await this.record(s, minutes);
  }

  /** Start the break that waits for "Start break" */
  startBreak() {
    const p = this.state.pendingBreak;
    if (!p) return;
    this.runBreak(p.long);
  }

  /** End a break without a notice */
  skipBreak() {
    if (this.state.session?.kind === "break") this.state.session = null;
    this.state.pendingBreak = null;
    this.changed();
  }

  private runBreak(long: boolean) {
    const st = this.getSettings();
    const now = Date.now();
    this.state.pendingBreak = null;
    this.state.session = {
      kind: "break",
      mode: "countdown",
      task: null,
      length: (long ? st.longBreak : st.shortBreak) * 60,
      long,
      startedAt: now,
      runStart: now,
      elapsed: 0,
    };
    this.lastTick = now;
    this.changed();
  }

  // ---------- Ticking ----------

  /** Called once a second: end a countdown or break that reached zero, notice a missed end or a long suspension */
  // @tg: implements:: [[openspec:focus-timer#End of a countdown]] {confidence: partial}
  // @tg: implements:: [[openspec:focus-timer#Return after a missed end]] {confidence: partial}
  async tick() {
    const now = Date.now();
    const gap = now - this.lastTick;
    this.lastTick = now;
    const s = this.state.session;
    if (!s || this.state.away || s.runStart === null) {
      if (s) this.trigger("tick");
      return;
    }
    if (s.mode === "stopwatch") {
      if (gap > STOPWATCH_SUSPEND_MS) this.goAway(now);
      else this.trigger("tick");
      return;
    }
    const remaining = this.remainingMs(now);
    if (remaining > 0) {
      this.trigger("tick");
      return;
    }
    // The end passed `-remaining` ms ago: announced at its time only if the timer saw it then
    const missed = -remaining > MISSED_END_MS;
    if (s.kind === "break") {
      this.endBreak(!missed);
      return;
    }
    if (missed) {
      this.goAway(now);
      return;
    }
    await this.completeCountdown();
  }

  /** A countdown reached zero while Obsidian ran: record it, announce it and run the break */
  // @tg: implements:: [[openspec:focus-timer#End of a countdown]]
  // @tg: implements:: [[openspec:focus-timer#Breaks]] {confidence: partial}
  private async completeCountdown() {
    const s = this.state.session!;
    const minutes = Math.floor(s.length / 60);
    this.state.session = null;
    const n = this.countCompleted();
    const long = n % Math.max(1, this.getSettings().longBreakAfter) === 0;
    const st = this.getSettings();
    if (st.autoStartBreaks) this.runBreak(long);
    else {
      this.state.pendingBreak = { long };
      this.changed();
    }
    const title = s.task?.title ?? "";
    new Notice(tr("focus.finished", { time: formatDuration(minutes), title }));
    if (st.focusSound) this.effects.sound();
    if (st.focusNotification && !this.effects.isMobile && !this.effects.hasFocus()) {
      this.effects.notify(tr("focus.finishedTitle"), tr("focus.finished", { time: formatDuration(minutes), title }));
    }
    await this.record(s, minutes);
  }

  /** Count a completed countdown for today; returns today's count */
  private countCompleted(): number {
    const day = today();
    if (this.state.count.day !== day) this.state.count = { day, n: 0 };
    this.state.count.n++;
    return this.state.count.n;
  }

  private endBreak(announce: boolean) {
    this.state.session = null;
    this.changed();
    if (!announce) return;
    new Notice(tr("focus.breakOver"));
    if (this.getSettings().focusSound) this.effects.sound();
  }

  /** A session whose end was missed: stop counting and wait for the dialog */
  private goAway(now: number) {
    const s = this.state.session;
    if (!s) return;
    const ran = s.mode === "stopwatch" ? this.elapsedMs(now) : s.length * 1000;
    if (s.runStart !== null) {
      s.elapsed = this.elapsedMs(now);
      s.runStart = null;
    }
    this.state.away = { ran };
    this.changed();
    this.trigger("away");
  }

  // ---------- The "While you were away" dialog ----------

  /** Keep the session as it ran (a countdown in full, a stopwatch's running time), dated at its start; no break */
  // @tg: implements:: [[openspec:focus-timer#Return after a missed end]]
  // @tg: implements:: [[decisions#Always ask after a missed end]]
  async keepAway() {
    const s = this.state.session;
    const away = this.state.away;
    if (!s || !away) return;
    const minutes = Math.floor(away.ran / 60000);
    if (s.mode === "countdown") this.countCompleted();
    this.clearSession();
    await this.record(s, minutes);
  }

  /** Record the given minutes for the waiting session instead; no break */
  async setAwayTime(minutes: number) {
    const s = this.state.session;
    if (!s || !this.state.away) return;
    this.clearSession();
    await this.record(s, minutes);
  }

  /** Drop the waiting session without recording anything */
  discardAway() {
    if (!this.state.away) return;
    this.clearSession();
  }

  /** A stopwatch found running after a restart or a suspension keeps running */
  keepRunning() {
    const s = this.state.session;
    if (!s || !this.state.away || s.mode !== "stopwatch") return;
    this.state.away = null;
    const now = Date.now();
    s.runStart = now;
    this.lastTick = now;
    this.changed();
  }

  // ---------- Closing and deleting the focused task ----------

  /** The store completes or fails a task: if it is the focused one, end the session and return its minutes */
  // @tg: implements:: [[openspec:focus-timer#Closing or deleting the focused task]]
  onTaskClosed(task: TaskNode): number {
    const s = this.state.session;
    if (s?.kind !== "focus" || s.task?.id !== task.id || this.state.away) return 0;
    return this.endToLog(s);
  }

  /** The store deletes tasks: if the focused one is among them, end the session and keep its time in the focus log only */
  onTasksRemoved(ids: Set<string>) {
    const s = this.state.session;
    if (s?.kind !== "focus" || !s.task?.id || !ids.has(s.task.id) || this.state.away) return;
    this.followStore();
    this.endToLog(s);
  }

  // ---------- Recording ----------

  /** Whole minutes the session has run */
  private ranMinutes(): number {
    return Math.floor(this.elapsedMs() / 60000);
  }

  /** Forget the session, also one that waits for the "While you were away" dialog */
  private clearSession() {
    this.state.session = null;
    this.state.away = null;
    this.changed();
  }

  /** End the session and record it in the focus log only, not on its task; returns its minutes */
  private endToLog(s: FocusSession): number {
    const minutes = this.ranMinutes();
    this.clearSession();
    if (minutes >= 1) void this.store.appendFocusLog(this.logRecord(s, minutes));
    return minutes;
  }

  private logRecord(s: FocusSession, minutes: number) {
    const t = s.task!;
    return { startedAt: s.startedAt, minutes, list: t.list, title: t.title, parentTitle: t.parentTitle, tags: t.tags };
  }

  /** Add the minutes to the task's spent time and append the session to the focus log; less than a minute is recorded nowhere */
  // @tg: implements:: [[openspec:focus-timer#Recording spent time]]
  private async record(s: FocusSession, minutes: number) {
    if (s.kind !== "focus" || !s.task || minutes < 1) return;
    const hit = await this.store.addSpent(s.task, minutes);
    if (hit) Object.assign(s.task, this.store.refOf(hit.list, hit.task));
    await this.store.appendFocusLog(this.logRecord(s, minutes));
    if (!hit) new Notice(tr("focus.notFound", { title: s.task.title, time: formatDuration(minutes) }));
  }
}
