import { fireEvent, render, screen, within } from "@testing-library/svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BackendError } from "#chrome-extension/backend/backend";
import { memoryStorage, type Storage } from "@quiet-tasks/webextension-client/storage";
import { setLang } from "#chrome-extension/i18n";
import { type Request, WAITING_CHANGED } from "#chrome-extension/messages";
import Panel from "#chrome-extension/panel/Panel.svelte";
import { fakeChrome } from "./chrome";
import { FakeBackend } from "./fake";

let fake: ReturnType<typeof fakeChrome>;
let storage: Storage;
let backend: FakeBackend;

beforeEach(() => {
  fake = fakeChrome();
  storage = memoryStorage();
  backend = new FakeBackend(storage);
  // The worker's side
  fake.chrome.runtime.sendMessage.mockImplementation(async (m) => {
    const request = m as Request;
    if (request.type === "waiting") return backend.waiting();
    if (request.type === "discard") return backend.remove(request.key);
    if (request.type === "capture") return "no-access";
  });
});
afterEach(() => {
  setLang("en");
  vi.useRealTimers();
});

const open = (props = {}) => render(Panel, { backend, storage, ...props });
const button = (name: string | RegExp) => screen.findByRole("button", { name });
const titles = () => [...document.querySelectorAll(".title")].map((e) => e.textContent);

describe("tasks in the side panel", () => {
  // @tg: verifies:: [[openspec:chrome-extension#Tasks in the side panel#Today]]
  it("shows today's tasks and the progress", async () => {
    open();
    await button('Complete "Water the plants"');
    expect(titles()).toHaveLength(5);
    expect(screen.getByText("1 of 6 done")).toBeTruthy();
    expect(screen.getByText("Overdue")).toBeTruthy();
  });

  // @tg: verifies:: [[openspec:chrome-extension#Tasks in the side panel#One list]]
  it("shows a list, and the same list the next time", async () => {
    const { unmount } = open();
    await screen.findByRole("option", { name: "Home" });
    await fireEvent.change(screen.getByRole("combobox"), { target: { value: "Home" } });
    await button('Complete "Book the train tickets"');
    unmount();
    open();
    await button('Complete "Book the train tickets"');
    expect(screen.getByRole<HTMLSelectElement>("combobox").value).toBe("Home");
  });

  it("goes back to today if the list is gone", async () => {
    await storage.set("view", "Deleted");
    open();
    await button('Complete "Call the dentist"');
    expect(screen.getByRole<HTMLSelectElement>("combobox").value).toBe("");
  });

  // @tg: verifies:: [[openspec:chrome-extension#Tasks in the side panel#Changed in Obsidian]]
  it("follows changes", async () => {
    open();
    await button('Complete "Call the dentist"');
    await backend.change((s) => void (s.tasks[2].title = "Call the doctor"));
    await button('Complete "Call the doctor"');
  });

  // @tg: verifies:: [[openspec:chrome-extension#Tasks in the side panel#Context chosen in Obsidian]]
  it("names the context that hides tasks, and tells that there are more", async () => {
    const view = backend.view.bind(backend);
    vi.spyOn(backend, "view").mockImplementation(async (choice) => ({ ...(await view(choice)), context: "Office", truncated: true }));
    open();
    await screen.findByText("Context: Office");
    screen.getByText("Only the first 500 tasks are shown");
  });

  // @tg: verifies:: [[openspec:chrome-extension#Page text is only text#Markup in a title]]
  it("shows markup in a title as text", async () => {
    await backend.change((s) => void (s.tasks[0].title = "<img src=x onerror=alert(1)>"));
    open();
    await vi.waitFor(() => expect(titles()).toContain("<img src=x onerror=alert(1)>"));
    expect(document.querySelector("img")).toBeNull();
  });
});

describe("complete and reopen", () => {
  // @tg: verifies:: [[openspec:chrome-extension#Tasks in the side panel#In progress, waiting and failed]]
  it("marks tasks in progress, waiting and failed ones, and completes one in progress", async () => {
    await backend.change((s) => {
      s.tasks[1].progress = "in-progress";
      s.tasks[2].progress = "waiting";
      s.tasks[3].status = "failed";
    });
    open();
    const row = async (title: string) => (await screen.findByText(title)).closest("li")!;
    within(await row("Prepare the slides for Monday")).getByText("In progress");
    within(await row("Call the dentist")).getByText("Waiting");
    await fireEvent.click(await button("Completed (2)"));
    within(await row("Water the plants")).getByText("Failed");
    await fireEvent.click(await button('Complete "Prepare the slides for Monday"'));
    await button('Reopen "Prepare the slides for Monday"');
    expect(within(await row("Prepare the slides for Monday")).queryByText("In progress")).toBeNull();
  });

  // @tg: verifies:: [[openspec:chrome-extension#Complete and reopen#Complete a task]]
  it("completes a task and keeps the focus in the list", async () => {
    open();
    const done = await button('Complete "Call the dentist"');
    done.focus();
    await fireEvent.click(done);
    await button("Completed (2)");
    await vi.waitFor(() => expect(document.activeElement?.getAttribute("aria-label")).toBe('Complete "Water the plants"'));
  });

  it("keeps the focus also when the change is announced before the answer", async () => {
    open();
    const done = await button('Complete "Call the dentist"');
    // The load after the announcement is slower than the one after the answer
    const view = backend.view.bind(backend);
    let calls = 0;
    vi.spyOn(backend, "view").mockImplementation(async (choice) => {
      if (++calls === 2) await new Promise((r) => setTimeout(r, 50));
      return view(choice);
    });
    vi.spyOn(backend, "complete").mockImplementation(async (id) => {
      await backend.change((s) => s.tasks.forEach((t) => t.id === id && (t.status = "done")));
      setTimeout(() => void backend.change(() => {}), 0);
      return id;
    });
    done.focus();
    await fireEvent.click(done);
    await new Promise((r) => setTimeout(r, 150));
    expect(document.activeElement?.getAttribute("aria-label")).toBe('Complete "Water the plants"');
  });

  // @tg: verifies:: [[openspec:chrome-extension#Complete and reopen#Reopen a task]]
  it("reopens a completed task", async () => {
    open();
    await fireEvent.click(await button("Completed (1)"));
    await fireEvent.click(await button('Reopen "Take out the recycling"'));
    await button('Complete "Take out the recycling"');
  });

  // @tg: verifies:: [[openspec:chrome-extension#Complete and reopen#Undo for an overdue task]]
  it("takes back completed tasks that are not shown any more, the last one first", async () => {
    // A view need not hold a completed task, e.g. when it is cut at the limit
    const view = backend.view.bind(backend);
    vi.spyOn(backend, "view").mockImplementation(async (choice) => {
      const v = await view(choice);
      return { ...v, closed: v.closed.filter((t) => !t.overdue) };
    });
    open();
    await fireEvent.click(await button('Complete "Send the invoice to Example Ltd."'));
    await screen.findByText('Completed "Send the invoice to Example Ltd."');
    expect(titles()).not.toContain("Send the invoice to Example Ltd.");
    await fireEvent.click(await button('Complete "Call the dentist"'));
    await screen.findByText('Completed "Call the dentist"');

    await fireEvent.click(await button("Undo"));
    await button('Complete "Call the dentist"');
    await screen.findByText('Completed "Send the invoice to Example Ltd."');
    const undo = await button("Undo");
    undo.focus();
    await fireEvent.click(undo);
    await button('Complete "Send the invoice to Example Ltd."');
    await vi.waitFor(() => expect(document.activeElement?.getAttribute("aria-label")).toMatch(/^Complete/));
    expect(screen.queryByRole("button", { name: "Undo" })).toBeNull();
  });

  it("offers no undo for a task that was reopened with its own button", async () => {
    open();
    await fireEvent.click(await button('Complete "Call the dentist"'));
    await button("Undo");
    await fireEvent.click(await button("Completed (2)"));
    await fireEvent.click(await button('Reopen "Call the dentist"'));
    await vi.waitFor(() => expect(screen.queryByRole("button", { name: "Undo" })).toBeNull());
  });

  it("keeps the undo if Obsidian cannot be reached, not if it refuses", async () => {
    open();
    await fireEvent.click(await button('Complete "Call the dentist"'));
    const reopen = vi.spyOn(backend, "reopen").mockRejectedValue(new BackendError("unreachable"));
    await fireEvent.click(await button("Undo"));
    await vi.waitFor(() => expect(reopen).toHaveBeenCalledTimes(1));
    await new Promise((r) => setTimeout(r, 20));
    await button("Undo");
    reopen.mockRejectedValue(new BackendError("refused"));
    await fireEvent.click(await button("Undo"));
    await screen.findByText(/could not be changed/);
    await vi.waitFor(() => expect(screen.queryByRole("button", { name: "Undo" })).toBeNull());
  });

  // @tg: verifies:: [[openspec:chrome-extension#Complete and reopen#Obsidian refuses]]
  it("tells that a task could not be changed", async () => {
    vi.spyOn(backend, "complete").mockRejectedValue(new BackendError("refused"));
    open();
    await fireEvent.click(await button('Complete "Call the dentist"'));
    await screen.findByText(/could not be changed/);
    await button('Complete "Call the dentist"');
  });
});

describe("connection", () => {
  // @tg: verifies:: [[openspec:chrome-extension#Starting Obsidian#Obsidian is closed]]
  it("offers to start Obsidian and comes back by itself", async () => {
    await backend.change((s) => void (s.running = false));
    open();
    const link = await screen.findByRole("link", { name: "Start Obsidian" });
    expect(link.getAttribute("href")).toBe("obsidian://open?vault=Demo");
    // A new tab would stay behind empty
    expect(link.hasAttribute("target")).toBe(false);
    await backend.change((s) => void (s.running = true));
    await button('Complete "Call the dentist"');
    expect(fake.chrome.runtime.sendMessage).toHaveBeenCalledWith({ type: "flush" });
  });

  // @tg: verifies:: [[openspec:chrome-extension#Connecting to Obsidian#Pair]]
  it("tries often to connect after Obsidian was started, until it is there", async () => {
    const retry = vi.fn();
    const subscribe = backend.subscribe.bind(backend);
    vi.spyOn(backend, "subscribe").mockImplementation((on) => ({ ...subscribe(on), retry }));
    await backend.change((s) => void (s.running = false));
    open();
    const link = await screen.findByRole("link", { name: "Start Obsidian" });
    vi.useFakeTimers({ toFake: ["setInterval", "clearInterval"] });
    await fireEvent.click(link);
    vi.advanceTimersByTime(3000);
    expect(retry).toHaveBeenCalledTimes(3);
    await backend.change((s) => void (s.running = true));
    await button('Complete "Call the dentist"');
    vi.advanceTimersByTime(3000);
    expect(retry).toHaveBeenCalledTimes(3);
  });

  it("shows the code while pairing, then the tasks", async () => {
    await backend.disconnect();
    vi.useFakeTimers({ shouldAdvanceTime: true });
    open();
    await fireEvent.click(await button("Connect"));
    expect(screen.getByText(/^\d{3} \d{3}$/)).toBeTruthy();
    await vi.advanceTimersByTimeAsync(3000);
    await button('Complete "Call the dentist"');
  });

  // @tg: verifies:: [[openspec:chrome-extension#Connecting to Obsidian#Refused in Obsidian]]
  it("tells why pairing failed, and nothing if the user cancelled it", async () => {
    await backend.disconnect();
    open();
    await fireEvent.click(await button("Connect"));
    await fireEvent.click(await button("Cancel"));
    await button("Connect");
    expect(screen.queryByRole("alert")).toBeNull();
    vi.spyOn(backend, "pair").mockReturnValue({ code: "123456", result: Promise.resolve("denied"), cancel() {} });
    await fireEvent.click(await button("Connect"));
    expect((await screen.findByRole("alert")).textContent).toBe("The connection was refused in Obsidian.");
  });

  // @tg: verifies:: [[openspec:chrome-extension#Connecting to Obsidian#Disconnect]]
  it("shows the vault and the real shortcut in the settings, and disconnects", async () => {
    open({ showSettings: true });
    await screen.findByText('Connected to the vault "Demo"');
    await screen.findByText("Alt+Shift+Q");
    await fireEvent.click(await button("Disconnect"));
    await button("Connect");
  });
});

describe("toolbar icon", () => {
  const chosen = () => screen.getAllByRole<HTMLInputElement>("radio").find((r) => r.checked)?.labels![0].textContent!.trim();

  // @tg: verifies:: [[openspec:chrome-extension#Choice of the toolbar icon#Default icon]]
  // @tg: verifies:: [[openspec:chrome-extension#Choice of the toolbar icon#Choose an icon]]
  it("is chosen in the settings, applies at once and is kept", async () => {
    const { unmount } = open({ showSettings: true });
    const icons = await screen.findByRole("radiogroup", { name: "Icon" });
    await vi.waitFor(() => expect(chosen()).toBe("Square"));
    await fireEvent.click(within(icons).getByRole("radio", { name: "Calendar" }));
    await vi.waitFor(() => expect(fake.chrome.action.setIcon.mock.lastCall?.[0].path[16]).toBe("/icons/calendar-16.png"));
    unmount();
    open({ showSettings: true });
    await vi.waitFor(() => expect(chosen()).toBe("Calendar"));
  });

  it("can be chosen while the extension is not connected", async () => {
    await backend.disconnect();
    open({ showSettings: true });
    await button("Connect");
    expect(screen.getAllByRole("radio")).toHaveLength(3);
  });
});

describe("new tasks", () => {
  it("lists waiting tasks and discards them", async () => {
    await backend.change((s) => void (s.running = false));
    open();
    await screen.findByRole("link", { name: "Start Obsidian" });
    await backend.add({ text: "Later" });
    fake.chrome.runtime.onMessage.fire(WAITING_CHANGED);
    const section = (await screen.findByText("1 new task waits for Obsidian")).parentElement!;
    await fireEvent.click(within(section).getByRole("button", { name: 'Discard "Later"' }));
    await vi.waitFor(() => expect(screen.queryByText("Later")).toBeNull());
  });

  it("tells how to give access to the page", async () => {
    open();
    await fireEvent.click(await button("New task from this page"));
    await screen.findByText(/Click the Quiet Tasks icon/);
  });
});
