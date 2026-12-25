// @vitest-environment jsdom
import { beforeEach, expect, it, vi } from "vitest";
import { showConnectDialog } from "#thunderbird/connectDialogView";
import { stubBrowser } from "./browser-stub";

const button = (text: string) => [...document.querySelectorAll("button")].find((b) => b.textContent === text)!;
let browser: ReturnType<typeof stubBrowser>;
let close: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  browser = stubBrowser();
  close = vi.spyOn(window, "close").mockImplementation(() => {});
  close.mockClear();
  document.body.replaceChildren();
  showConnectDialog(document.body, "<b>Send</b> the contract");
});

it("names the task and offers to connect", () => {
  expect(document.querySelector(".task")!.textContent).toBe("<b>Send</b> the contract");
  expect(document.activeElement).toBe(button("Connect"));
  button("Connect").click();
  expect(browser.runtime.sendMessage).toHaveBeenCalledWith({ type: "unsent", choice: "connect", askAgain: true });
});

it("offers to discard, to connect later and to connect, in this order", () => {
  expect([...document.querySelectorAll("button")].map((b) => b.textContent)).toEqual(["Discard task", "Connect later", "Connect"]);
  button("Connect later").click();
  expect(browser.runtime.sendMessage).toHaveBeenLastCalledWith({ type: "unsent", choice: "later", askAgain: true });
  const again = document.querySelector("input")!;
  expect(again.closest("label")!.textContent).toBe("Ask again on next task");
  again.click();
  button("Discard task").click();
  expect(browser.runtime.sendMessage).toHaveBeenLastCalledWith({ type: "unsent", choice: "discard", askAgain: false });
});

it("only closes with Escape", () => {
  document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
  expect(close).toHaveBeenCalled();
  expect(browser.runtime.sendMessage).not.toHaveBeenCalled();
});
