import { App, Modal, Notice } from "obsidian";
import { tr } from "../i18n";
import { formatDuration, parseDurationInput } from "../duration";
import type { FocusTimer } from "./timer";

/**
 * "While you were away": asks what to do with a session whose end was missed (a countdown that ended while Obsidian
 * was closed or suspended, a stopwatch found running). Closing it without a choice leaves the session waiting; the
 * header chip and the status bar item offer it again.
 *
 * Like ConfirmModal it is built once with Obsidian's DOM helpers: a message, a time input and a few buttons.
 */
// @tg: implements:: [[openspec:focus-timer#Return after a missed end]] {confidence: partial}
export class AwayModal extends Modal {
  constructor(
    app: App,
    private timer: FocusTimer,
    private focusLength: () => number
  ) {
    super(app);
  }

  onOpen() {
    const s = this.timer.session;
    const away = this.timer.state.away;
    this.contentEl.empty();
    if (!s || !away) {
      this.close();
      return;
    }
    this.contentEl.addClass("sx-modal");
    this.modalEl.addClass("sx-away-modal");
    this.titleEl.setText(tr("focus.awayTitle"));
    const ran = formatDuration(Math.floor(away.ran / 60000));
    const msg = s.mode === "stopwatch" ? tr("focus.awayStopwatch", { title: s.task?.title ?? "", time: ran }) : tr("focus.awayCountdown", { title: s.task?.title ?? "", time: ran });
    this.contentEl.createDiv("sx-modal-msg").setText(msg);

    // A time of one's own, then the choices: "Discard" on the left, keeping the session on the right
    const set = this.contentEl.createDiv("sx-away-set");
    const input = set.createEl("input", { cls: "sx-away-input", type: "text", attr: { placeholder: "10m", "aria-label": tr("focus.setTime") } });
    const setBtn = set.createEl("button", { cls: "sx-btn sx-away-set-btn", text: tr("focus.setTime") });
    const commit = () => {
      const minutes = parseDurationInput(input.value, this.focusLength());
      if (minutes === null || minutes <= 0) {
        new Notice(tr("view.invalidDuration"));
        return;
      }
      this.close();
      void this.timer.setAwayTime(minutes);
    };
    setBtn.addEventListener("click", commit);
    input.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter" && !ev.isComposing) {
        ev.preventDefault();
        commit();
      }
    });

    const btns = this.contentEl.createDiv("sx-modal-btns sx-away-btns");
    const button = (text: string, cls: string, run: () => unknown) => {
      const b = btns.createEl("button", { cls, text });
      b.addEventListener("click", () => {
        this.close();
        void run();
      });
      return b;
    };
    button(tr("focus.discard"), "sx-btn sx-away-discard", () => this.timer.discardAway());
    if (s.mode === "stopwatch") button(tr("focus.keepRunning"), "sx-btn sx-away-running", () => this.timer.keepRunning());
    const keep = button(tr("focus.keep", { time: ran }), "sx-btn-primary sx-away-keep", () => this.timer.keepAway());
    window.setTimeout(() => keep.focus(), 30);
  }

  onClose() {
    this.contentEl.empty();
  }
}
