// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createFakeClient, FAKE_KEY, sampleState, type FakeState } from "#thunderbird/fakeClient";
import { START_OBSIDIAN_URL, TaskPopup, type PopupEnv } from "#thunderbird/popupView";
import type { TaskClient } from "#thunderbird/taskClient";
import en from "../static/_locales/en/messages.json";
import { stubBrowser } from "./browser-stub";

const t: PopupEnv["t"] = (key, substitution) => en[key].message.replace(/\$\w+\$/, substitution ?? "");
const root = () => document.body;
const rows = () => [...document.querySelectorAll("li")].map((li) => ({ title: li.querySelector(".title")!.textContent, done: li.querySelector("input")!.checked }));
const titles = () => rows().map((r) => r.title);
const box = (title: string) => [...document.querySelectorAll("li")].find((li) => li.querySelector(".title")!.textContent === title)!.querySelector("input")!;
const button = (text: string) => [...document.querySelectorAll("button")].find((b) => b.textContent === text)!;

let stop: (() => void) | undefined;
let browser: ReturnType<typeof stubBrowser>;
const showQueued = vi.fn(async () => {});
const state = () => browser.data[FAKE_KEY] as FakeState;

function open(change: Partial<FakeState> = {}, more: Partial<TaskClient> = {}) {
  browser.data[FAKE_KEY] = { ...sampleState(new Date()), ...change };
  const client = { ...createFakeClient(browser.storage), ...more };
  stop = new TaskPopup(root(), client, { t, lang: "en", showQueued }).start();
}

beforeEach(() => {
  browser = stubBrowser();
  document.body.replaceChildren();
});
afterEach(() => stop?.());

// @tg: verifies:: [[openspec:thunderbird-extension#Task popup#Today's tasks]]
it("shows overdue and today's tasks first", async () => {
  open();
  await vi.waitFor(() => expect(titles()).toEqual(["Send the travel receipts", "Review the office contract", "Call Anna"]));
  expect([...document.querySelectorAll("h2")].map((h) => h.textContent)).toEqual(["Overdue", "Today"]);
  expect(root().textContent).toContain("15:00 · Inbox");
});

// @tg: verifies:: [[openspec:thunderbird-extension#Task popup#All open tasks]]
it("shows all open tasks", async () => {
  open();
  await vi.waitFor(() => expect(titles()).toHaveLength(3));
  button("All").click();
  expect([...document.querySelectorAll("h2")].map((h) => h.textContent)).toEqual(["Overdue", "Today", "Later", "No date"]);
  expect(titles()).toHaveLength(5);
});

// @tg: verifies:: [[openspec:thunderbird-extension#Task popup#Nothing to do]]
it("says that there are no tasks", async () => {
  open({ tasks: [] });
  await vi.waitFor(() => expect(root().textContent).toContain("No tasks"));
});

// @tg: verifies:: [[openspec:thunderbird-extension#Task popup#Change in Obsidian]]
it("follows changes while it is open", async () => {
  open();
  await vi.waitFor(() => expect(titles()).toHaveLength(3));
  await browser.storage.local.set({ [FAKE_KEY]: { ...state(), tasks: state().tasks.slice(1) } });
  await vi.waitFor(() => expect(titles()).toEqual(["Review the office contract", "Call Anna"]));
});

// @tg: verifies:: [[openspec:thunderbird-extension#Task popup#Title with markup]]
it("shows markup in a title as text", async () => {
  const title = "<img src=x onerror=alert(1)>";
  open({ tasks: [{ ...sampleState(new Date()).tasks[1], title }] });
  await vi.waitFor(() => expect(titles()).toEqual([title]));
  expect(document.querySelector("img")).toBeNull();
});

// @tg: verifies:: [[openspec:thunderbird-extension#Completing and reopening#Complete a task]]
// @tg: verifies:: [[openspec:thunderbird-extension#Completing and reopening#Take it back]]
it("completes a task, keeps it in place and reopens it", async () => {
  open();
  await vi.waitFor(() => expect(titles()).toHaveLength(3));
  box("Review the office contract").click();
  await vi.waitFor(() => expect(state().tasks[1].status).toBe("done"));
  await vi.waitFor(() => expect(box("Review the office contract").disabled).toBe(false));
  expect(rows()).toEqual([
    { title: "Send the travel receipts", done: false },
    { title: "Review the office contract", done: true },
    { title: "Call Anna", done: false },
  ]);

  box("Review the office contract").click();
  await vi.waitFor(() => expect(state().tasks[1].status).toBe("open"));
  await vi.waitFor(() => expect(box("Review the office contract").disabled).toBe(false));
  expect(rows()[1]).toEqual({ title: "Review the office contract", done: false });
});

// @tg: verifies:: [[openspec:thunderbird-extension#Completing and reopening#Change fails]]
it("says so when a task can't be completed", async () => {
  open({}, { complete: () => Promise.reject(new Error("gone")) });
  await vi.waitFor(() => expect(titles()).toHaveLength(3));
  box("Call Anna").click();
  await vi.waitFor(() => expect(document.querySelector("[role=alert]")?.textContent).toBe("The task couldn't be changed. Please try again."));
  await vi.waitFor(() => expect(box("Call Anna")).toMatchObject({ checked: false, disabled: false }));
});

// @tg: verifies:: [[openspec:thunderbird-extension#Obsidian is not running#Popup while Obsidian is closed]]
it("offers to start Obsidian and names the waiting tasks", async () => {
  open({ connection: "unreachable", queue: [{ title: "a", note: "", link: null }] });
  await vi.waitFor(() => expect(document.querySelector("a")?.getAttribute("href")).toBe(START_OBSIDIAN_URL));
  expect(root().textContent).toContain("1 new task is waiting for Obsidian.");
  expect(rows()).toEqual([]);
  expect(showQueued).toHaveBeenLastCalledWith(1);
});

// @tg: verifies:: [[openspec:thunderbird-extension#Connecting to Quiet Tasks#Not connected yet]]
it("offers to connect", async () => {
  open({ connection: "unpaired" });
  await vi.waitFor(() => expect(root().textContent).toContain("Thunderbird isn't connected to Quiet Tasks yet."));
  button("Connect").click();
  await vi.waitFor(() => expect(titles()).toHaveLength(3));
});
