// The window that asks what to do with a new task while the add-on is not connected. It only shows the title; the
// background page holds the task and drops it when this window closes, whichever way that happens.
import { button, draw, el, t } from "./dom";
import type { UnsentRequest } from "./unsent";

// @tg: implements:: [[openspec:thunderbird-extension#New task while not connected]] {confidence: partial, note: "the window"}
export function showConnectDialog(root: HTMLElement, title: string): void {
  const connect = button("connect", t("connect"), () => browser.runtime.sendMessage({ type: "keep" } satisfies UnsentRequest), { className: "primary" });
  const discard = button("discard", t("discardTask"), () => window.close());
  draw(root, el("h1", {}, t("askTitle")), el("p", { className: "notice task", dir: "auto" }, title), el("p", {}, t("askText")), el("div", { className: "buttons" }, discard, connect));
  connect.focus();
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") window.close();
  });
}
