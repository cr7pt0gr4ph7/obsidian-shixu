// @vitest-environment jsdom
import type { MockServer } from "@quiet-tasks/app-client/mock";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { CONNECTION_KEY } from "@quiet-tasks/webextension-client/connection";
import { QUEUE_KEY } from "#thunderbird/client";
import { TaskPopup } from "#thunderbird/popupView";
import { stubBrowser } from "./browser-stub";
import { connectTo, startMock } from "./mock-obsidian";

const root = () => document.body;
const items = () => [...document.querySelectorAll("li:not(.queued, .steps li)")];
const title = (li: Element) => li.querySelector(".title")!.textContent!;
const rows = () => items().map((li) => ({ title: title(li), done: li.querySelector("input")!.checked }));
const titles = () => items().map(title);
const box = (name: string) => items().find((li) => title(li) === name)!.querySelector("input")!;
const button = (text: string) => [...document.querySelectorAll("button")].find((b) => b.textContent === text)!;
const headings = () => [...document.querySelectorAll("h2")].map((h) => h.textContent);
const waitingTask = { key: "a", addedAt: 0, kind: "capture", body: { title: "Send the contract" } };
const TODAY = ["Pay the electricity bill", "Read the release notes", "Call Anna", "Prepare the slides for the meeting", "Outline", "Pictures", "Water the plants"];

let stop: (() => void) | undefined;
let browser: ReturnType<typeof stubBrowser>;
let mock: MockServer;

function open() {
  stop = new TaskPopup(root()).start();
}
/** The task in the mock's lists */
const task = (start: string) => mock.tasks.lists.flatMap((l) => l.tasks).find((t) => t.title.startsWith(start))!;

beforeEach(async () => {
  mock = await startMock();
  browser = stubBrowser();
  browser.data[CONNECTION_KEY] = await connectTo(mock);
  vi.spyOn(window, "close").mockImplementation(() => {});
  document.body.replaceChildren();
});
afterEach(async () => {
  stop?.();
  await mock.stop();
});

// @tg: verifies:: [[openspec:thunderbird-extension#Task popup#Today's tasks]]
// @tg: verifies:: [[openspec:thunderbird-extension#Task popup#Subtasks]]
it("shows overdue and today's tasks first, with their subtasks", async () => {
  open();
  await vi.waitFor(() => expect([...titles()].sort()).toEqual([...TODAY].sort()));
  expect(headings()).toEqual(["Overdue", "Today"]);
  expect(titles()[0]).toBe("Pay the electricity bill");
  expect(root().textContent).toContain("15:00 · Work");
  expect(box("Outline").closest("ul")!.closest("li")!.querySelector(".title")!.textContent).toBe("Prepare the slides for the meeting");
});

// @tg: verifies:: [[openspec:thunderbird-extension#Task popup#In progress, waiting and failed]]
it("marks tasks in progress and waiting ones, and leaves out failed ones", async () => {
  task("Call Anna").status = "waiting";
  task("Water").status = "failed";
  open();
  const details = (name: string) => items().find((li) => title(li) === name)!.querySelector(".details")!.textContent;
  await vi.waitFor(() => expect(details("Call Anna")).toBe("Waiting · 15:00 · Work"));
  expect(details("Prepare the slides for the meeting")).toBe("In progress · Work");
  expect(titles()).not.toContain("Water the plants");
  box("Prepare the slides for the meeting").click();
  await vi.waitFor(() => expect(task("Prepare").status).toBe("completed"));
  await vi.waitFor(() => expect(details("Prepare the slides for the meeting")).toBe("Work"));
});

// @tg: verifies:: [[openspec:thunderbird-extension#Task popup#All open tasks]]
it("shows all open tasks", async () => {
  open();
  await vi.waitFor(() => expect(titles()).toHaveLength(TODAY.length));
  button("All").click();
  await vi.waitFor(() => expect(headings()).toEqual(["Overdue", "Today", "Later", "No date"]));
  expect(titles().slice(-2)).toEqual(["Order seeds", "Sort the photos"]);
  expect(titles()).toHaveLength(TODAY.length + 2);
  expect(root().textContent).toContain("· Garden");
});

// @tg: verifies:: [[openspec:thunderbird-extension#Task popup#Nothing to do]]
it("says that there are no tasks", async () => {
  mock.tasks.lists = [];
  open();
  await vi.waitFor(() => expect(root().textContent).toContain("No tasks"));
});

// @tg: verifies:: [[openspec:thunderbird-extension#Task popup#Context chosen in Obsidian]]
it("names the context that leaves out tasks", async () => {
  mock.tasks.context = "Work";
  open();
  await vi.waitFor(() => expect(root().textContent).toContain("Only tasks of the context “Work” are shown."));
});

// @tg: verifies:: [[openspec:thunderbird-extension#Task popup#Change in Obsidian]]
it("follows changes while it is open", async () => {
  open();
  await vi.waitFor(() => expect(titles()).toHaveLength(TODAY.length));
  mock.tasks.lists[0].tasks.shift();
  mock.changed();
  await vi.waitFor(() => expect(titles()).not.toContain("Pay the electricity bill"));
});

// @tg: verifies:: [[openspec:thunderbird-extension#Task popup#Title with markup]]
it("shows markup in a title as text", async () => {
  const markup = "<img src=x onerror=alert(1)>";
  mock.tasks.lists = [{ name: "Inbox", tasks: [mock.tasks.make({ title: markup, date: mock.today() })] }];
  open();
  await vi.waitFor(() => expect(titles()).toEqual([markup]));
  expect(document.querySelector("img")).toBeNull();
});

// @tg: verifies:: [[openspec:thunderbird-extension#Completing and reopening#Complete a task]]
// @tg: verifies:: [[openspec:thunderbird-extension#Completing and reopening#Take it back]]
it("completes a task, keeps it in place and reopens it", async () => {
  open();
  await vi.waitFor(() => expect(titles()).toHaveLength(TODAY.length));
  const before = rows();
  box("Call Anna").click();
  await vi.waitFor(() => expect(task("Call Anna").status).toBe("completed"));
  await vi.waitFor(() => expect(box("Call Anna").disabled).toBe(false));
  expect(rows()).toEqual(before.map((r) => ({ ...r, done: r.title === "Call Anna" })));

  box("Call Anna").click();
  await vi.waitFor(() => expect(task("Call Anna").status).toBe("open"));
  await vi.waitFor(() => expect(box("Call Anna").disabled).toBe(false));
  expect(rows()).toEqual(before);
});

// @tg: verifies:: [[openspec:thunderbird-extension#Completing and reopening#Repeating task]]
it("takes back a repeating task together with its next occurrence, or reopens it after another change", async () => {
  open();
  await vi.waitFor(() => expect(titles()).toHaveLength(TODAY.length));
  const plants = () => mock.tasks.lists[1].tasks.filter((t) => t.title === "Water the plants").length;
  box("Water the plants").click();
  await vi.waitFor(() => expect(box("Water the plants").disabled).toBe(false));
  expect(plants()).toBe(2);
  box("Water the plants").click();
  await vi.waitFor(() => expect(plants()).toBe(1));
  await vi.waitFor(() => expect(rows().find((r) => r.title === "Water the plants")).toEqual({ title: "Water the plants", done: false }));
  await vi.waitFor(() => expect(box("Water the plants").disabled).toBe(false));

  // Undoing works only for the latest change
  box("Call Anna").click();
  await vi.waitFor(() => expect(task("Call Anna").status).toBe("completed"));
  await vi.waitFor(() => expect(box("Call Anna").disabled).toBe(false));
  box("Outline").click();
  await vi.waitFor(() => expect(box("Outline")).toMatchObject({ checked: true, disabled: false }));
  box("Call Anna").click();
  await vi.waitFor(() => expect(task("Call Anna").status).toBe("open"));
});

// @tg: verifies:: [[openspec:thunderbird-extension#Completing and reopening#Change fails]]
it("says so when a task can't be completed", async () => {
  open();
  await vi.waitFor(() => expect(titles()).toHaveLength(TODAY.length));
  const { tasks } = mock.tasks.lists[1];
  tasks.splice(tasks.indexOf(task("Call Anna")), 1); // no change was announced
  box("Call Anna").click();
  await vi.waitFor(() => expect(document.querySelector("[role=alert]")?.textContent).toBe("The task couldn't be changed. Please try again."));
  await vi.waitFor(() => expect(titles()).not.toContain("Call Anna"));
});

// @tg: verifies:: [[openspec:thunderbird-extension#Obsidian is not running#Popup while Obsidian is closed]]
it("offers to start Obsidian and names the waiting tasks", async () => {
  await mock.stop();
  browser.data[QUEUE_KEY] = [waitingTask];
  open();
  await vi.waitFor(() => expect(document.querySelector("a")?.getAttribute("href")).toBe(mock.openUrl));
  expect(root().textContent).toContain("1 new task is waiting for Obsidian.");
  expect(document.querySelector(".queued .title")!.textContent).toBe("Send the contract");
  button("Delete").click();
  expect(browser.runtime.sendMessage).toHaveBeenCalledWith({ type: "remove", key: "a" });
  expect(root().textContent).toContain("Open the vault “Mock vault” in Obsidian.");
  expect(rows()).toEqual([]);
});

// @tg: verifies:: [[openspec:thunderbird-extension#Obsidian is not running#Obsidian is closed and started again]]
it("notices that Obsidian is closed and started again while it is open", async () => {
  open();
  await vi.waitFor(() => expect(titles()).toHaveLength(TODAY.length));
  await mock.stop();
  await vi.waitFor(() => expect(root().textContent).toContain("Quiet Tasks can't be reached."));
  browser.runtime.sendMessage.mockClear();
  await mock.start();
  await vi.waitFor(() => expect(titles()).toHaveLength(TODAY.length), 5000);
  expect(browser.runtime.sendMessage).toHaveBeenCalledWith({ type: "flush" });
});

// @tg: verifies:: [[openspec:thunderbird-extension#Connecting to Quiet Tasks#Not connected yet]]
it("offers to connect", async () => {
  delete browser.data[CONNECTION_KEY];
  open();
  await vi.waitFor(() => expect(root().textContent).toContain("Thunderbird isn't connected to Quiet Tasks."));
  expect(document.querySelectorAll(".steps li")).toHaveLength(3);
  button("Connect").click();
  expect(browser.tabs.create).toHaveBeenCalledWith({ url: "moz-extension://test/settings.html#connect" });
  await browser.storage.local.set({ [CONNECTION_KEY]: await connectTo(mock) });
  await vi.waitFor(() => expect(titles()).toHaveLength(TODAY.length));
});

it("offers to connect again after Obsidian has disconnected the add-on", async () => {
  open();
  await vi.waitFor(() => expect(titles()).toHaveLength(TODAY.length));
  mock.revoke();
  await vi.waitFor(() => expect(button("Connect")).toBeDefined(), 5000);
  expect(browser.data[CONNECTION_KEY]).toBeUndefined();
});

// @tg: verifies:: [[openspec:thunderbird-extension#New tasks that Obsidian refuses#Refused task in the popup]]
it("lists refused tasks", async () => {
  browser.data[QUEUE_KEY] = [{ ...waitingTask, error: { code: "invalid", message: "Too long" } }];
  open();
  await vi.waitFor(() => expect(document.querySelector(".refused")?.textContent).toContain("Send the contractToo long"));
  expect(root().textContent).not.toContain("waiting for Obsidian");
  button("Try again").click();
  expect(browser.runtime.sendMessage).toHaveBeenCalledWith({ type: "retry", key: "a" });
  button("Delete").click();
  expect(browser.runtime.sendMessage).toHaveBeenCalledWith({ type: "remove", key: "a" });
});
