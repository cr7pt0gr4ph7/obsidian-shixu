// The timer's status bar item on desktop: `18:42 · Write report`, `Break 04:12`. One item for all of Quiet Tasks
// (see the decision "One status bar item for Quiet Tasks"): the today panel will show its summary in it too.
import { Menu } from "obsidian";
import { tr } from "#obsidian-plugin/i18n";
import { shortTitle, type FocusDisplay, type FocusTimer } from "./timer";

/** The text of the status bar item; empty while nothing is to be shown */
// @tg: implements:: [[openspec:focus-timer#Status bar item]] {confidence: partial}
export function statusBarText(d: FocusDisplay | null): string {
  if (!d) return "";
  switch (d.phase) {
    case "break":
      return `${d.paused ? "⏸ " : ""}${tr("focus.break")} ${d.clock}`;
    case "pendingBreak":
      return "";
    case "away":
      return `${shortTitle(d.title)} · ${tr("focus.awayShort")}`;
    default:
      return `${d.paused ? "⏸ " : ""}${d.clock} · ${shortTitle(d.title)}`;
  }
}

/**
 * The timer's part of Quiet Tasks' one status bar item (see `QxPlugin.updateStatusBar`): while a session or break exists
 * and "Show timer in status bar" is on, the item shows the timer instead of today's progress, its click opens the
 * focused task (or the "While you were away" dialog) and its context menu controls the timer.
 */
// @tg: implements:: [[openspec:focus-timer#Status bar item]]
// @tg: implements:: [[decisions#One status bar item for Quiet Tasks]]
export class FocusStatusBar {
  constructor(
    private timer: FocusTimer,
    private opts: { enabled: () => boolean; open: () => void; showAway: () => void }
  ) {}

  /** The text the item shows for the timer; empty while the timer has nothing to show or the setting is off */
  text(): string {
    return this.opts.enabled() ? statusBarText(this.timer.display()) : "";
  }

  /** A click on the item while it shows the timer */
  click() {
    if (this.timer.state.away) this.opts.showAway();
    else this.opts.open();
  }

  /** The item's context menu: "Pause" or "Resume", "Stop" and, during a break, "Skip break" */
  menu(): Menu {
    const menu = new Menu();
    const d = this.timer.display();
    if (!d || d.phase === "away" || d.phase === "pendingBreak") return menu;
    menu.addItem((m) => m.setTitle(d.paused ? tr("focus.resume") : tr("focus.pause")).setIcon(d.paused ? "play" : "pause").onClick(() => this.timer.togglePause()));
    if (d.phase === "break") menu.addItem((m) => m.setTitle(tr("focus.skipBreak")).setIcon("skip-forward").onClick(() => this.timer.skipBreak()));
    else menu.addItem((m) => m.setTitle(tr("focus.stop")).setIcon("square").onClick(() => void this.timer.stop()));
    return menu;
  }
}
