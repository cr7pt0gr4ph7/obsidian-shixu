import { Modal, type App } from "obsidian";
import { tr } from "@quiet-tasks/i18n";

/**
 * Asks whether a program outside Obsidian may use the tasks. It can appear while the user is typing, so no button has the
 * focus and Enter answers nothing; every way of closing it but "Allow" refuses.
 */
// @tg: implements:: [[openspec:external-apps#Connecting an app]]
export class ConnectAppModal extends Modal {
  private answered = false;

  constructor(
    app: App,
    private opts: { name: string; code: string; vault: string; answer: (allow: boolean) => void }
  ) {
    super(app);
    // Obsidian would focus the first button
    (this as unknown as { hasInitialInputFocus: boolean }).hasInitialInputFocus = false;
  }

  onOpen() {
    const { name, code, vault } = this.opts;
    this.contentEl.addClass("qx-modal", "qx-connect-app");
    this.titleEl.setText(tr("externalApps.connectTitle", { app: name }));
    // One line of the code: a normal space could break it
    const shown = `${code.slice(0, 3)}\u00a0${code.slice(3)}`;
    this.contentEl.createDiv("qx-modal-msg").setText(tr("externalApps.connectMessage", { app: name, vault, code: shown }));
    const btns = this.contentEl.createDiv("qx-modal-btns");
    btns.createEl("button", { cls: "qx-btn", text: tr("externalApps.dontAllow") }).addEventListener("click", () => this.close());
    btns.createEl("button", { cls: "qx-btn-primary", text: tr("externalApps.allow") }).addEventListener("click", () => {
      this.answer(true);
      this.close();
    });
    // Takes the keys from the editor below, without giving them to a button
    this.contentEl.tabIndex = -1;
    this.contentEl.focus();
  }

  onClose() {
    this.answer(false);
    this.contentEl.empty();
  }

  /** Close without an answer: the request expired or was withdrawn */
  dismiss() {
    this.answered = true;
    this.close();
  }

  private answer(allow: boolean) {
    if (this.answered) return;
    this.answered = true;
    this.opts.answer(allow);
  }
}
