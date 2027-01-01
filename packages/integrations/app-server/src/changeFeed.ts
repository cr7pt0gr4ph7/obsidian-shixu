// The revision of what apps can see, and telling them when it changed
import type { StreamEvent } from "@quiet-tasks/app-client";

/** Changes are collected for so long, which also limits how often apps are told */
export const COLLECT_MS = 250;

export interface ChangeFeedHost {
  /** Differs whenever a view may differ */
  state(): string;
  today(): string;
  /** Whether an app listens */
  heard(): boolean;
  send(event: StreamEvent): void;
}

// @tg: implements:: [[openspec:external-apps#Change stream for apps]]
// @tg: implements:: [[decisions#Changes announced without their content]]
export class ChangeFeed {
  private count = 0;
  private told = 0;
  private last: string | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;

  /** `run`: a random text of this start of the plugin, so that no revision of an earlier one comes again */
  constructor(
    private host: ChangeFeedHost,
    private run: string
  ) {}

  /** The current revision */
  get revision(): string {
    const state = this.host.state();
    if (state !== this.last) {
      this.last = state;
      this.count++;
    }
    return `${this.run}-${this.count}`;
  }

  /** The event a new stream starts with */
  ready(): StreamEvent {
    const { revision } = this;
    if (this.timer === null) this.told = this.count;
    return { event: "ready", data: { revision, today: this.host.today() } };
  }

  /** Something may have changed */
  check() {
    if (this.timer !== null || !this.host.heard()) return;
    this.timer = setTimeout(() => {
      this.timer = null;
      const { revision } = this;
      if (this.count === this.told) return;
      this.told = this.count;
      this.host.send({ event: "change", data: { revision } });
    }, COLLECT_MS);
  }

  /** A new day has begun */
  newDay() {
    const { revision } = this;
    this.told = this.count;
    this.host.send({ event: "day", data: { revision, today: this.host.today() } });
  }

  dispose() {
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = null;
  }
}
