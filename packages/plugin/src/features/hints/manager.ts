// Usage hints: the manager feeds every event to the hints' detectors, keeps their statuses and decides when a
// triggered hint becomes a card in one of the places (hosts) that can show it.

import type { Detector, HintParams } from "./detectors";
import type { HintAction, HintButton, HintConfirmation, HintDefinition, HintEnv, HintPlacement } from "./definitions";
import { HintEvents, type HintEvent } from "./events";
import type { HintSettings, SavedHintState } from "./state";

/** A hint stops being shown once a card of it was closed this often without "Don't show again" */
export const MAX_SHOWINGS = 3;
/** Pause after a card closed before the next one shows (ms) */
export const HINT_PAUSE_MS = 3 * 60_000;

/** What a host shows */
export interface HintCardData {
  id: string;
  /** The text, plain */
  text: string;
  /** `data-hint-target` of the elements "Show me" highlights; none: no "Show me" */
  target?: string;
  /** Buttons of the hint's own; none: only the usual ones */
  actions?: { action: HintAction; label: string; icon?: string }[];
  /** The card's second step, which says what a button did: no "Tip:" and no "Don't show again" */
  confirmation?: boolean;
}

/** A place that shows cards: the Quiet Tasks view, or an open "New task" dialog */
export interface HintHost {
  /** Whether a card may appear now (e.g. not while a task is dragged) */
  canShow(): boolean;
  env(): HintEnv;
  show(card: HintCardData): void;
  hide(): void;
}

/** How a card was closed */
export type HintClose = "got-it" | "never" | "host" | "known" | "off";

/** The status of a hint, as the requirement "Hint statuses" names it */
export interface HintStatus {
  enabled: boolean;
  disabledBy: "system" | "user" | null;
  shown: "never" | "past" | "current";
}

interface Showing {
  def: HintDefinition;
  host: HintHost;
  /** The card's first step, which "Revert" goes back to */
  card: HintCardData;
  /** The card's second step, once a button that has one was clicked */
  confirmation?: HintConfirmation;
}

const buttons = (actions: HintButton[]) => actions.map((a) => ({ action: a.action, label: a.label(), ...(a.icon && { icon: a.icon }) }));

// @tg: implements:: [[openspec:usage-hints#Hint statuses]]
// @tg: implements:: [[openspec:usage-hints#Hint pacing]]
// @tg: implements:: [[openspec:usage-hints#Known features retire hints]]
// @tg: implements:: [[decisions#Hint statuses from two saved facts and one session fact]]
// @tg: implements:: [[decisions#The manager decides when a match becomes a card]]
export class HintManager {
  /** Feature code reports what happened here: `events.trigger(name, data)` */
  readonly events: HintEvents;
  private detectors = new Map<string, { trigger: Detector; known?: Detector }>();
  /** Hints shown since the plugin loaded */
  private shownThisSession = new Set<string>();
  /** Hints whose pattern happened and that wait for a host and the pacing, with their text's values */
  private due = new Map<string, HintParams>();
  /** Open hosts per placement, the latest last */
  private hosts = new Map<HintPlacement, HintHost[]>();
  private current: Showing | null = null;
  private lastClosed = -Infinity;
  private timer: ReturnType<typeof setTimeout> | null = null;

  constructor(
    private defs: HintDefinition[],
    private settings: () => HintSettings,
    private save: () => void | Promise<void>,
    /** Does what a button of a hint offers */
    private runAction: (action: HintAction) => void = () => {},
    private now: () => number = () => Date.now()
  ) {
    this.events = new HintEvents((ev) => this.handle(ev), now);
    this.resetDetectors();
  }

  /** The hint currently shown, if any */
  get shown(): string | null {
    return this.current?.def.id ?? null;
  }

  status(id: string): HintStatus {
    const def = this.defs.find((d) => d.id === id);
    const saved = this.saved(id);
    const disabled = this.disabled(id);
    const disabledBy = disabled === "user" ? "user" : disabled || (def && def.available?.() === false) ? "system" : null;
    const shown = this.shownThisSession.has(id) ? "current" : saved?.shownCount ? "past" : "never";
    return { enabled: !disabledBy, disabledBy, shown };
  }

  /** Register a place that can show cards of `placement`; returns the function that unregisters it */
  registerHost(placement: HintPlacement, host: HintHost): () => void {
    const list = this.hosts.get(placement) ?? [];
    list.push(host);
    this.hosts.set(placement, list);
    this.tryShow();
    return () => {
      const i = list.indexOf(host);
      if (i >= 0) list.splice(i, 1);
      if (this.current?.host === host) this.close(this.current.def.id, "host");
    };
  }

  /**
   * A click on a button of the shown card of hint `id`. The card closes once the feature it turned on is reported,
   * shows the button's confirmation in its place, or goes back from there to the hint itself
   */
  // @tg: implements:: [[decisions#The auto-postpone hint confirms in its card]]
  act(id: string, action: HintAction) {
    const cur = this.current;
    if (!cur || cur.def.id !== id) return;
    const button = (cur.confirmation ?? cur.def).actions?.find((a) => a.action === action);
    if (button?.back) {
      // Cleared first: the event of the change must not close the card
      cur.confirmation = undefined;
      this.runAction(action);
      // The feature is off again and the hint open, as before the first click: only its buttons decide what is next
      const state = this.entry(id);
      if (state.disabled === "known") delete state.disabled;
      void this.save();
      if (this.current === cur) cur.host.show(cur.card);
      return;
    }
    const confirmation = button?.confirmation;
    // Set first: the event of the change must not close the card
    if (confirmation) cur.confirmation = confirmation;
    this.runAction(action);
    if (confirmation && this.current === cur) cur.host.show({ id, text: confirmation.text(), actions: buttons(confirmation.actions), confirmation: true });
  }

  /** Close the card of hint `id`; "never" turns the hint off for good ("Don't show again") */
  close(id: string, how: HintClose) {
    const cur = this.current;
    if (!cur || cur.def.id !== id) return;
    this.current = null;
    this.lastClosed = this.now();
    if (how !== "host") cur.host.hide();
    const state = this.entry(id);
    if (how === "never") state.disabled = "user";
    else if (how !== "known" && (state.shownCount ?? 0) >= MAX_SHOWINGS) state.disabled = state.disabled ?? "exhausted";
    void this.save();
    this.tryShow();
  }

  /** "Usage hints": turning it off closes the shown card */
  setEnabled(on: boolean) {
    this.settings().enabled = on;
    if (!on && this.current) this.close(this.current.def.id, "off");
    void this.save();
    this.tryShow();
  }

  /** "Reset hints": every hint enabled and never shown, as in a new installation; the toggle keeps its value */
  reset() {
    const cur = this.current;
    this.current = null;
    cur?.host.hide();
    this.settings().state = {};
    this.shownThisSession.clear();
    this.due.clear();
    this.lastClosed = -Infinity;
    this.resetDetectors();
    void this.save();
  }

  /** Stop: close the shown card and the pending timer (the plugin unloads) */
  dispose() {
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = null;
    const cur = this.current;
    this.current = null;
    cur?.host.hide();
  }

  private handle(ev: HintEvent) {
    const enabled = this.settings().enabled;
    if (this.current?.confirmation?.endsOn(ev)) this.close(this.current.def.id, "known");
    for (const def of this.defs) {
      if (this.disabled(def.id)) continue;
      const d = this.detectors.get(def.id)!;
      // Known features are noticed while hints are off too
      if (d.known?.feed(ev)) {
        this.entry(def.id).disabled = "known";
        this.due.delete(def.id);
        if (this.current?.def.id === def.id && !this.current.confirmation) this.close(def.id, "known");
        else void this.save();
        continue;
      }
      if (!enabled || def.available?.() === false) continue;
      const match = d.trigger.feed(ev);
      if (match && !this.shownThisSession.has(def.id)) this.due.set(def.id, match.params ?? {});
    }
    this.tryShow();
  }

  /** Show the first due hint that may be shown now, in a host that can show it */
  private tryShow() {
    if (this.current || !this.due.size || !this.settings().enabled) return;
    const wait = this.lastClosed + HINT_PAUSE_MS - this.now();
    if (wait > 0) {
      this.schedule(wait);
      return;
    }
    for (const def of this.defs) {
      const params = this.due.get(def.id);
      if (!params) continue;
      if (!this.status(def.id).enabled || this.shownThisSession.has(def.id)) {
        this.due.delete(def.id);
        continue;
      }
      const host = [...(this.hosts.get(def.placement) ?? [])].reverse().find((h) => h.canShow());
      if (!host) continue;
      this.due.delete(def.id);
      this.shownThisSession.add(def.id);
      const state = this.entry(def.id);
      state.shownCount = (state.shownCount ?? 0) + 1;
      state.lastShown = new Date(this.now()).toISOString();
      void this.save();
      const card: HintCardData = { id: def.id, text: def.text(params, host.env()), target: def.target, ...(def.actions && { actions: buttons(def.actions) }) };
      this.current = { def, host, card };
      host.show(card);
      return;
    }
  }

  private schedule(ms: number) {
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      this.timer = null;
      this.tryShow();
    }, ms);
  }

  private resetDetectors() {
    this.detectors.clear();
    for (const def of this.defs) this.detectors.set(def.id, { trigger: def.trigger(), known: def.known?.() });
  }

  private saved(id: string): SavedHintState | undefined {
    return this.settings().state[id];
  }

  /** Why a hint is disabled; "known" only counts for hints that still retire when their feature is known */
  private disabled(id: string): SavedHintState["disabled"] {
    const disabled = this.saved(id)?.disabled;
    return disabled === "known" && !this.defs.find((d) => d.id === id)?.known ? undefined : disabled;
  }

  private entry(id: string): SavedHintState {
    const state = this.settings().state;
    return (state[id] ??= {});
  }
}
