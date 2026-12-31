/**
 * How long a write to the vault may take before the view shows that it is still saving.
 * One second is the limit at which users stop feeling that the program reacts to them directly and begin
 * to wonder whether it received their input (Nielsen, "Response Times: The 3 Important Limits").
 */
export const SLOW_WRITE_MS = 1000;

/** Once shown, the indicator stays at least this long, so it does not flash up and vanish */
export const MIN_VISIBLE_MS = 500;

/**
 * Counts the writes to Markdown files in progress and reports when they have been running for longer than
 * `delay`, and when they are all done. Consecutive writes of one operation (e.g. one file per affected list)
 * count as one stretch of activity: the count has to stay at zero until the next macrotask to end it.
 */
// @tg: implements:: [[openspec:main-view#Progress indicator for slow saves]] {reviewed: "fp:ea2488d194f6"}
export class WriteActivity {
  private pending = 0;
  private shown = false;
  private shownAt = 0;
  private showTimer: ReturnType<typeof setTimeout> | null = null;
  private idleTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(
    private onChange: (busy: boolean) => void,
    private delay = SLOW_WRITE_MS,
    private minVisible = MIN_VISIBLE_MS,
  ) {}

  /** Whether the indicator is to be shown right now */
  get busy(): boolean {
    return this.shown;
  }

  /** Whether any write is in progress, also a quick one */
  get isWriting(): boolean {
    return this.pending > 0;
  }

  /** Runs `work` and counts it as a write in progress until it settles */
  async track<T>(work: () => Promise<T>): Promise<T> {
    this.begin();
    try {
      return await work();
    } finally {
      this.end();
    }
  }

  private begin() {
    this.pending++;
    this.clearIdle();
    if (!this.shown && !this.showTimer) {
      this.showTimer = setTimeout(() => {
        this.showTimer = null;
        if (this.pending > 0) this.set(true);
      }, this.delay);
    }
  }

  private end() {
    this.pending = Math.max(0, this.pending - 1);
    if (this.pending > 0 || this.idleTimer) return;
    // Wait a macrotask: the next write of the same operation starts right after this one settles
    this.idleTimer = setTimeout(() => {
      this.idleTimer = null;
      if (this.pending > 0) return;
      if (this.showTimer) {
        clearTimeout(this.showTimer);
        this.showTimer = null;
      }
      if (!this.shown) return;
      const left = this.minVisible - (Date.now() - this.shownAt);
      if (left <= 0) this.set(false);
      else
        this.idleTimer = setTimeout(() => {
          this.idleTimer = null;
          if (this.pending === 0) this.set(false);
        }, left);
    }, 0);
  }

  private clearIdle() {
    if (!this.idleTimer) return;
    clearTimeout(this.idleTimer);
    this.idleTimer = null;
  }

  private set(busy: boolean) {
    if (this.shown === busy) return;
    this.shown = busy;
    if (busy) this.shownAt = Date.now();
    this.onChange(busy);
  }

  /** Stops the timers, e.g. when the plugin unloads */
  dispose() {
    if (this.showTimer) clearTimeout(this.showTimer);
    this.clearIdle();
    this.showTimer = null;
  }
}
