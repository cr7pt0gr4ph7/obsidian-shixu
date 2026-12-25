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
  expect(browser.runtime.sendMessage).toHaveBeenCalledWith({ type: "keep" });
});

it("only closes to discard the task", () => {
  button("Discard task").click();
  expect(close).toHaveBeenCalledOnce();
  close.mockClear();
  document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
  expect(close).toHaveBeenCalled();
  expect(browser.runtime.sendMessage).not.toHaveBeenCalled();
});
