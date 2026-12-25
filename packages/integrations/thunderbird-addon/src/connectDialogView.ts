// The window that asks what to do with a new task while the add-on is not connected. It only shows the title; the
// background page holds the task and drops it when this window closes, whichever way that happens.
import { button, draw, el, t } from "./dom";
import type { UnsentRequest } from "./unsent";

// @tg: implements:: [[openspec:thunderbird-extension#New task while not connected]] {confidence: partial, note: "the window"}
export function showConnectDialog(root: HTMLElement, title: string): void {
  const askAgain = el("input", { type: "checkbox", checked: true });
  const choose = (choice: UnsentRequest["choice"]) => () => browser.runtime.sendMessage({ type: "unsent", choice, askAgain: askAgain.checked } satisfies UnsentRequest);
  const discard = button("discard", t("discardTask"), choose("discard"));
  const later = button("later", t("connectLater"), choose("later"));
  const connect = button("connect", t("connect"), choose("connect"), { className: "primary" });
  const again = el("label", { className: "again", title: t("askAgainHint") }, askAgain, t("askAgain"));
  draw(root, el("h1", {}, t("askTitle")), el("p", { className: "notice task", dir: "auto" }, title), el("p", {}, t("askText")), again, el("div", { className: "buttons" }, discard, later, connect));
  connect.focus();
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") window.close();
  });
}
