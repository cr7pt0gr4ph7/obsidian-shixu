// @vitest-environment jsdom
// UI tests for the change "task-statuses": openspec/specs/task-statuses/spec.md, and the scenarios it added to
// task-file-format, task-operations, list-boards, waiting-for, statistics-and-reports and task-rows
import { afterEach, describe, expect, it, vi } from "vitest";
import { apiVersion, Menu } from "obsidian";
import type { Harness, SetupOptions } from "./harness";
import { setup, settle, text } from "./harness";
import { openNativePage, openSettings, settingRow } from "./settings-page";
import { defaultTaskStatuses, type TaskStatusDef } from "#obsidian-plugin/statuses";

const ALL = { defaultSection: "list" as const, sortMode: "manual" as const, autoPostpone: false, hideDone: false, hideDoneByView: { tasks: false, plan: false, month: false } };
const REVIEW: TaskStatusDef = { id: "review", boxes: ["r"], symbol: "eye", label: "Review", type: "in-progress" };
const IDEA: TaskStatusDef = { id: "idea", boxes: ["I"], symbol: "lightbulb", label: "Idea", type: "other" };
const QUOTE: TaskStatusDef = { id: "quote", boxes: ['"'], symbol: "quote", label: "Quote", type: "non-task" };

/** Boot with the first list shown, the group "Completed" opened */
async function boot(files: Record<string, string>, opts: SetupOptions = {}) {
  const h = await setup({ ...opts, files, settings: { ...ALL, ...(opts.settings ?? {}) } });
  const done = h.$(".qx-done-head");
  if (done) await h.click(done);
  return h;
}
const withStatuses = (...extra: TaskStatusDef[]) => ({ taskStatuses: [...defaultTaskStatuses(), ...extra] });

const line = (row: HTMLElement) => row.querySelector<HTMLElement>(":scope > .qx-task-line")!;
const circle = (h: Harness, title: string) => line(h.row(title)).querySelector<HTMLElement>(".qx-circle")!;

async function openDrawer(h: Harness, title: string) {
  await h.click(line(h.row(title)));
  return h.detail!;
}
const drawerStatus = (d: HTMLElement) => text(d.querySelector(".qx-detail-status-label"));

/** The status menu of `title`, opened by right-clicking its circle */
async function statusMenu(h: Harness, title: string): Promise<Menu> {
  await h.contextmenu(circle(h, title));
  return h.menu;
}
const checked = (m: Menu) => m.items.filter((i) => i.checked).map((i) => i.title);

/** The settings tab on the page "Task statuses", attached to the document */
function statusesPage(h: Harness) {
  const el = openSettings(h, "Markdown settings");
  const link = settingRow(el, "Task statuses");
  link.click();
  const rows = () => [...el.querySelectorAll<HTMLElement>(".qx-status-row")];
  const row = (id: string) => el.querySelector<HTMLElement>(`.qx-status-row[data-status-id="${id}"]`)!;
  return {
    el,
    link,
    rows,
    row,
    names: () => rows().map((r) => text(r.querySelector(".setting-item-name")).replace(text(r.querySelector(".qx-status-symbol")), "")),
    button: (id: string, label: string) => row(id).querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`),
  };
}

describe("task statuses", () => {
  describe("status definitions", () => {
    // @tg: verifies:: [[openspec:task-statuses#Status definitions#Read by any of its boxes]]
    // @tg: verifies:: [[openspec:task-statuses#Status definitions#Written as the first box]]
    it("reads [X] as completed and writes it as [x]", async () => {
      const h = await boot({ Home: "- [X] a ✅ 2026-12-01\n- [ ] b" });
      expect(drawerStatus(await openDrawer(h, "a"))).toBe("Completed");
      await h.click(circle(h, "b"));
      expect(h.lines("Home")).toEqual(["- [x] a ✅ 2026-12-01", "- [x] b ✅ 2026-12-05"]);
    });

    // @tg: verifies:: [[openspec:task-statuses#Status definitions#A status of the user]]
    // @tg: verifies:: [[openspec:task-statuses#Status symbols#Icon name]]
    it("reads a status the user added, shows its icon and keeps its box", async () => {
      const h = await boot({ Home: "- [r] Check draft\n- [ ] b" }, { settings: withStatuses(REVIEW) });
      expect(drawerStatus(await openDrawer(h, "Check draft"))).toBe("Review");
      expect(circle(h, "Check draft").getAttribute("data-icon")).toBe("eye");
      expect(circle(h, "Check draft").classList).toContain("has-symbol");
      await h.click(circle(h, "b"));
      expect(h.lines("Home")[0]).toBe("- [r] Check draft");
    });
  });

  describe("status types", () => {
    // @tg: verifies:: [[openspec:task-statuses#Status types#In progress counts as open]]
    it("counts a task in progress as open, and shows it with Hide completed on", async () => {
      const h = await boot({ Work: "- [ ] a\n- [/] b\n- [x] c ✅ 2026-12-05" }, { settings: { hideDone: true, hideDoneByView: { tasks: true, plan: true, month: true } } });
      expect(h.railItem("Work").querySelector(".qx-rail-badge")?.textContent).toBe("2");
      await h.click(h.railItem("Work"));
      expect(h.titles()).toEqual(["a", "b"]);
    });

    // @tg: verifies:: [[openspec:task-statuses#Status types#Subtask in progress is not done]]
    it("does not count a subtask in progress as done", async () => {
      const h = await boot({ Home: "- [ ] p\n  - [/] a\n  - [x] b ✅ 2026-12-05\n  - [ ] c" });
      expect(text(h.$(".qx-task-prog", h.row("p")))).toBe("1/3");
    });

    // @tg: verifies:: [[openspec:task-statuses#Status types#Waiting task is auto-postponed]]
    it("auto-postpones a waiting task", async () => {
      const h = await boot({ Work: "- [&] Ask Bob 📅 2026-12-08" }, { now: "2026-12-10T09:00", settings: { autoPostpone: true } });
      await settle();
      expect(h.lines("Work")).toEqual(["- [&] Ask Bob 📅 2026-12-10 [postponed::2]"]);
    });

    // @tg: verifies:: [[openspec:task-statuses#Status types#Blocker in progress still blocks]]
    it("keeps a task blocked by a blocker in progress", async () => {
      const h = await boot({ Work: "- [/] a ^a1\n- [ ] b [blockedBy::[[Work#^a1]]]" });
      expect(line(h.row("b")).querySelector(".qx-meta-lock")).not.toBeNull();
    });
  });

  describe("default statuses", () => {
    // @tg: verifies:: [[openspec:task-statuses#Default statuses#Default boxes]]
    it("reads the seven default boxes as their statuses", async () => {
      const h = await boot({ Home: "- [ ] a\n- [/] b\n- [&] c\n- [<] d\n- [?] e\n- [x] f ✅ 2026-12-01\n- [-] g ❌ 2026-12-01" });
      const labels: string[] = [];
      for (const t of ["a", "b", "c", "d", "e", "f", "g"]) labels.push(drawerStatus(await openDrawer(h, t)));
      expect(labels).toEqual(["To do", "In progress", "Waiting", "Scheduled", "Unclear", "Completed", "Failed"]);
    });

    // @tg: verifies:: [[openspec:task-statuses#Default statuses#Scheduled and unclear are open]]
    it("counts scheduled and unclear tasks as open", async () => {
      const h = await boot({ Work: "- [<] d\n- [?] e" });
      expect(h.railItem("Work").querySelector(".qx-rail-badge")?.textContent).toBe("2");
      expect(h.store.lists[0].tasks.map((t) => t.status)).toEqual(["<", "?"]);
    });

    // @tg: verifies:: [[openspec:task-statuses#Default statuses#Labels follow the language]]
    it("labels the default statuses in the interface language", async () => {
      const h = await boot({ Home: "- [/] a" }, { lang: "zh" });
      expect(drawerStatus(await openDrawer(h, "a"))).toBe("进行中");
    });
  });

  describe("unknown boxes", () => {
    // @tg: verifies:: [[openspec:task-statuses#Unknown boxes#Kept on save]]
    // @tg: verifies:: [[openspec:task-statuses#Unknown boxes#Shown with its character]]
    it("keeps an unknown box, shows its character and counts the task as open", async () => {
      const h = await boot({ Home: "- [!] Call the bank\n- [*] Idea for the talk\n- [ ] z" });
      await h.click(circle(h, "z"));
      expect(h.lines("Home").slice(0, 2)).toEqual(["- [!] Call the bank", "- [*] Idea for the talk"]);
      expect(text(circle(h, "Idea for the talk"))).toBe("*");
      expect(circle(h, "Idea for the talk").classList).toContain("is-unknown-status");
      expect(h.railItem("Home").querySelector(".qx-rail-badge")?.textContent).toBe("2");
      expect(drawerStatus(await openDrawer(h, "Idea for the talk"))).toBe("Unknown");
    });

    // @tg: verifies:: [[openspec:task-statuses#Unknown boxes#Deleted status]]
    it("changes no file when a status is deleted, and shows its box in the circle", async () => {
      const h = await boot({ Work: "- [<] d" });
      const page = statusesPage(h);
      await h.click(page.button("scheduled", "Delete status")!);
      await settle();
      expect(h.file("Work")).toContain("- [<] d");
      expect(text(circle(h, "d"))).toBe("<");
      expect(h.saved.taskStatuses.map((s: TaskStatusDef) => s.id)).not.toContain("scheduled");
    });
  });

  describe("status symbols", () => {
    // @tg: verifies:: [[openspec:task-statuses#Status symbols#SVG from a file]]
    it("shows an SVG loaded from a file in the circle", async () => {
      const h = await boot({ Home: "- [r] Check draft" }, { settings: withStatuses(REVIEW) });
      const page = statusesPage(h);
      let picker: HTMLInputElement | null = null;
      const click = vi.spyOn(HTMLInputElement.prototype, "click").mockImplementation(function (this: HTMLInputElement) {
        if (this.type === "file") picker = this;
      });
      await h.click(page.button("review", "Load SVG file")!);
      click.mockRestore();
      const file = new File(['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><circle cx="5" cy="5" r="4"/></svg>'], "review.svg", { type: "image/svg+xml" });
      Object.defineProperty(picker!, "files", { value: [file] });
      picker!.dispatchEvent(new Event("change"));
      await vi.advanceTimersByTimeAsync(0);
      await settle();
      expect(h.saved.taskStatuses.find((s: TaskStatusDef) => s.id === "review").symbol).toContain("<circle");
      expect(circle(h, "Check draft").querySelector("svg circle")).not.toBeNull();
    });

    // @tg: verifies:: [[openspec:task-statuses#Status symbols#Unsafe SVG]]
    it("shows pasted SVG without scripts and event handlers", async () => {
      const h = await boot({ Home: "- [r] Check draft" }, { settings: withStatuses(REVIEW) });
      const page = statusesPage(h);
      const input = page.row("review").querySelector<HTMLInputElement>(".qx-status-symbol-input")!;
      await h.change(input, '<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"><script>alert(2)</script><rect width="4" height="4"/></svg>');
      await settle();
      const svg = circle(h, "Check draft").querySelector("svg")!;
      expect(svg.querySelector("rect")).not.toBeNull();
      expect(svg.querySelector("script")).toBeNull();
      expect(svg.hasAttribute("onload")).toBe(false);
    });
  });

  describe("Task statuses page", () => {
    afterEach(() => {
      apiVersion.current = "1.12.0";
    });

    // @tg: verifies:: [[openspec:task-statuses#Task statuses page#Open the page]]
    it("is linked below Field names and lists the default statuses", async () => {
      const h = await boot({ Home: "" });
      const links = [...openSettings(h, "Markdown settings").querySelectorAll<HTMLElement>(".qx-settings-page-link")].map((x) => text(x.querySelector(".setting-item-name")));
      expect(links[links.indexOf("Field names") + 1]).toBe("Task statuses");
      const page = statusesPage(h);
      expect(page.names()).toEqual(["To do", "In progress", "Waiting", "Scheduled", "Unclear", "Completed", "Failed"]);
    });

    // @tg: verifies:: [[openspec:task-statuses#Task statuses page#Add a status]]
    it("adds a status that the rows and the status menu use", async () => {
      const h = await boot({ Home: "- [r] Check draft" });
      expect(text(circle(h, "Check draft"))).toBe("r");
      const page = statusesPage(h);
      await h.click([...page.el.querySelectorAll<HTMLButtonElement>("button")].find((b) => text(b) === "Add status")!);
      await settle();
      const row = page.rows().at(-1)!;
      await h.change(row.querySelector<HTMLInputElement>(".qx-status-id")!, "review");
      await h.change(page.row("review").querySelector<HTMLInputElement>(".qx-status-boxes")!, "r");
      await h.change(page.row("review").querySelector<HTMLInputElement>(".qx-status-label")!, "Review");
      await h.change(page.row("review").querySelector<HTMLSelectElement>(".qx-status-type")!, "in-progress");
      await settle();
      expect(h.saved.taskStatuses.at(-1)).toMatchObject({ id: "review", boxes: ["r"], label: "Review", type: "in-progress" });
      expect(drawerStatus(await openDrawer(h, "Check draft"))).toBe("Review");
      expect((await statusMenu(h, "Check draft")).titles()).toContain("Review");
      expect(h.file("Home")).toContain("- [r] Check draft");
    });

    // @tg: verifies:: [[openspec:settings#Settings pages#Page stays open]]
    it("focuses the label of an added status on a page outside the tab's element, as in Obsidian 1.13", async () => {
      const h = await boot({ Home: "" });
      apiVersion.current = "1.13.0";
      const el = openNativePage(h, "markdown", "task-statuses");
      await h.click([...el.querySelectorAll<HTMLButtonElement>("button")].find((b) => text(b) === "Add status")!);
      await settle();
      const labels = [...el.querySelectorAll<HTMLInputElement>(".qx-status-label")];
      expect(labels).toHaveLength(8);
      expect(document.activeElement).toBe(labels.at(-1));
    });

    // @tg: verifies:: [[openspec:task-statuses#Task statuses page#Box already used]]
    it("rejects a box that another status has, with a notice", async () => {
      const h = await boot({ Home: "" }, { settings: withStatuses(REVIEW) });
      const page = statusesPage(h);
      const input = page.row("review").querySelector<HTMLInputElement>(".qx-status-boxes")!;
      await h.change(input, "/");
      await settle();
      expect(h.notices.at(-1)).toBe("This box belongs to another status");
      expect(input.value).toBe("r");
      expect(h.settings.taskStatuses.find((s) => s.id === "review")!.boxes).toEqual(["r"]);
    });

    // @tg: verifies:: [[openspec:task-statuses#Task statuses page#Built-in statuses cannot be deleted]]
    it("offers no delete button and no type choice for To do, Completed and Failed", async () => {
      const h = await boot({ Home: "" });
      const page = statusesPage(h);
      for (const id of ["open", "completed", "failed"]) {
        expect(page.button(id, "Delete status")).toBeNull();
        expect(page.row(id).querySelector<HTMLSelectElement>(".qx-status-type")!.disabled).toBe(true);
      }
      expect(page.button("waiting", "Delete status")).not.toBeNull();
    });

    // @tg: verifies:: [[openspec:task-statuses#Task statuses page#Symbols like in the task lists]]
    it("fills the symbols of Completed and Failed only", async () => {
      const h = await boot({ Home: "" });
      const page = statusesPage(h);
      const withClass = (cls: string) =>
        page
          .rows()
          .filter((r) => r.querySelector(".qx-status-symbol")!.classList.contains(cls))
          .map((r) => r.dataset.statusId);
      expect(withClass("is-done")).toEqual(["completed", "failed"]);
      expect(withClass("is-fail")).toEqual(["failed"]);
    });

    // @tg: verifies:: [[openspec:task-statuses#Task statuses page#Reorder]]
    it("moves Waiting above In progress in the page and the status menu", async () => {
      const h = await boot({ Home: "- [ ] a" });
      const page = statusesPage(h);
      await h.click(page.button("waiting", "Move up")!);
      await settle();
      expect(page.names().slice(0, 3)).toEqual(["To do", "Waiting", "In progress"]);
      const titles = (await statusMenu(h, "a")).titles();
      expect(titles.indexOf("Waiting")).toBeLessThan(titles.indexOf("In progress"));
    });
  });

  describe("status menu", () => {
    // @tg: verifies:: [[openspec:task-statuses#Status menu#Hold the circle]]
    it("opens on holding the mouse button on the circle, without completing the task", async () => {
      const h = await boot({ Home: "- [ ] a" });
      const c = circle(h, "a");
      c.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, button: 0 }));
      await vi.advanceTimersByTimeAsync(500);
      expect(h.menu.titles().slice(0, 2)).toEqual(["Task status", "To do"]);
      expect(checked(h.menu)).toEqual(["To do"]);
      // The button is let go: mouseup and the click that ends the hold
      c.dispatchEvent(new MouseEvent("mouseup", { bubbles: true, button: 0 }));
      c.dispatchEvent(new MouseEvent("click", { bubbles: true, button: 0 }));
      await settle();
      expect(h.lines("Home")).toEqual(["- [ ] a"]);
    });

    it("lists the statuses in order, with Other after a separator and without Non-task", async () => {
      const h = await boot({ Home: "- [ ] a" }, { settings: withStatuses(IDEA, QUOTE) });
      const m = await statusMenu(h, "a");
      expect(m.titles()).toEqual(["Task status", "To do", "In progress", "Waiting", "Scheduled", "Unclear", "Completed", "Failed", "Idea"]);
      expect(m.items.at(-2)!.isSeparator).toBe(true);
    });

    // @tg: verifies:: [[openspec:task-statuses#Status menu#Heading]]
    it("starts with the heading Task status, a label that cannot be picked", async () => {
      const h = await boot({ Home: "- [ ] a" });
      const m = await statusMenu(h, "a");
      const head = m.items[0];
      expect(head.title).toBe("Task status");
      expect(head.isLabel).toBe(true);
      expect(head.callback).toBeNull();
      expect(head.dom!.classList).toContain("qx-menu-heading");
    });

    // @tg: verifies:: [[openspec:task-statuses#Status menu#Pick a status]]
    it("sets the picked status", async () => {
      const h = await boot({ Home: "- [ ] a" });
      await statusMenu(h, "a");
      await h.chooseMenu("In progress");
      expect(h.lines("Home")).toEqual(["- [/] a"]);
    });

    // @tg: verifies:: [[openspec:task-statuses#Status menu#Long press on a phone]]
    it("opens the status menu on a long press on the circle, and the task menu on the title", async () => {
      const h = await boot({ Home: "- [ ] a" }, { coarse: true });
      await h.touch(circle(h, "a"), { x: 10, y: 10 }, { x: 10, y: 10 }, 500);
      expect(h.menu.titles().slice(0, 2)).toEqual(["Task status", "To do"]);
      h.menu.hide();
      await h.touch(line(h.row("a")).querySelector(".qx-task-title")!, { x: 80, y: 10 }, { x: 80, y: 10 }, 500);
      expect(h.menu.titles()[0]).toBe("Mark complete");
      expect(h.menu.titles()).toContain("Status");
    });

    // @tg: verifies:: [[openspec:task-statuses#Status menu#Several tasks]]
    it("sets the status of a batch selection in one undo step", async () => {
      const h = await boot({ Home: "- [ ] a\n- [ ] b" });
      await h.click(h.button("Batch"));
      await h.click(line(h.row("a")));
      await h.click(line(h.row("b")));
      await h.click(h.$(".qx-batch-status")!);
      await h.chooseMenu("Waiting");
      expect(h.lines("Home")).toEqual(["- [&] a", "- [&] b"]);
      await h.click(h.$(".qx-undo-btn")!);
      expect(h.lines("Home")).toEqual(["- [ ] a", "- [ ] b"]);
    });

    // @tg: verifies:: [[openspec:task-statuses#Status menu#Status in the drawer]]
    it("shows the status in the drawer, and opens the status menu from it", async () => {
      const h = await boot({ Home: "- [/] a" });
      const d = await openDrawer(h, "a");
      expect(drawerStatus(d)).toBe("In progress");
      expect(d.querySelector(".qx-detail-status-ic")!.getAttribute("data-icon")).toBe("play");
      await h.click(d.querySelector(".qx-detail-status")!);
      expect(checked(h.menu)).toEqual(["In progress"]);
      await h.chooseMenu("Unclear");
      expect(h.lines("Home")).toEqual(["- [?] a"]);
    });
  });

  describe("setting a status", () => {
    // @tg: verifies:: [[openspec:task-statuses#Setting a status#Start a task]]
    it("starts a repeating task without creating its next occurrence", async () => {
      const h = await boot({ Home: "- [ ] Review 📅 2026-12-05 🔁 every week" });
      await statusMenu(h, "Review");
      await h.chooseMenu("In progress");
      expect(h.lines("Home")).toEqual(["- [/] Review 📅 2026-12-05 🔁 every week"]);
    });

    // @tg: verifies:: [[openspec:task-statuses#Setting a status#Complete from the menu]]
    it("completes a repeating task from the menu, with its next occurrence open", async () => {
      const h = await boot({ Home: "- [/] Review 📅 2026-12-05 🔁 every week" });
      await statusMenu(h, "Review");
      await h.chooseMenu("Completed");
      expect(h.lines("Home")).toEqual(["- [x] Review 📅 2026-12-05 🔁 every week ✅ 2026-12-05", "- [ ] Review 📅 2026-12-12 🔁 every week"]);
    });

    // @tg: verifies:: [[openspec:task-statuses#Setting a status#Back from completed]]
    it("removes the completion date when a completed task is set to waiting", async () => {
      const h = await boot({ Home: "- [x] a ✅ 2026-12-05" });
      await statusMenu(h, "a");
      await h.chooseMenu("Waiting");
      expect(h.lines("Home")).toEqual(["- [&] a"]);
    });

    // @tg: verifies:: [[openspec:task-statuses#Setting a status#Fail from the menu]]
    it("writes the failure date when a task is set to failed", async () => {
      const h = await boot({ Home: "- [/] a" });
      await statusMenu(h, "a");
      await h.chooseMenu("Failed");
      expect(h.lines("Home")).toEqual(["- [-] a ❌ 2026-12-05"]);
    });

    it("changes nothing when the task already has the status", async () => {
      const h = await boot({ Home: "- [/] a" });
      const undo = () => (h.store as unknown as { undoStack: unknown[] }).undoStack.length;
      const before = undo();
      await statusMenu(h, "a");
      await h.chooseMenu("In progress");
      expect(h.lines("Home")).toEqual(["- [/] a"]);
      expect(undo()).toBe(before);
    });
  });

  describe("tasks of the type Other", () => {
    // @tg: verifies:: [[openspec:task-statuses#Tasks of the type Other#Not overdue]]
    it("never treats a task of the type Other as overdue", async () => {
      const h = await boot({ Home: "- [I] Podcast 📅 2026-12-08\n- [ ] Late 📅 2026-12-08" }, { now: "2026-12-10T09:00", settings: { ...withStatuses(IDEA), autoPostpone: true } });
      await settle();
      expect(h.lines("Home")).toEqual(["- [I] Podcast 📅 2026-12-08", "- [ ] Late 📅 2026-12-10 [postponed::2]"]);
      const r = await boot({ Home: "- [I] Podcast 📅 2026-12-08\n- [ ] Late 📅 2026-12-08" }, { now: "2026-12-10T09:00", settings: withStatuses(IDEA) });
      await r.click(r.byText(".qx-filter-pill", "Overdue"));
      expect(r.titles()).toEqual(["Late"]);
    });
  });

  describe("Non-task lines", () => {
    // @tg: verifies:: [[openspec:task-statuses#Non-task lines#Left out]]
    it("keeps a Non-task line in its place without showing or counting it", async () => {
      const h = await boot({ Home: '- [ ] a\n- ["] Said by Anna\n- [ ] b' }, { settings: withStatuses(QUOTE) });
      expect(h.titles()).toEqual(["a", "b"]);
      expect(h.railItem("Home").querySelector(".qx-rail-badge")?.textContent).toBe("2");
      await h.click(circle(h, "a"));
      expect(h.lines("Home")).toEqual(["- [x] a ✅ 2026-12-05", '- ["] Said by Anna', "- [ ] b"]);
    });

    it("keeps a nested Non-task line with its task", async () => {
      const h = await boot({ Home: '- [ ] a\n  - ["] Said by Anna\n    more\n- [ ] b' }, { settings: withStatuses(QUOTE) });
      expect(h.titles()).toEqual(["a", "b"]);
      await h.click(circle(h, "b"));
      expect(h.lines("Home")).toEqual(["- [ ] a", '  - ["] Said by Anna', "    more", "- [x] b ✅ 2026-12-05"]);
    });
  });

  describe("Priority first", () => {
    // @tg: verifies:: [[openspec:task-statuses#Status types in Priority first#In progress first, waiting last]]
    it("puts tasks in progress first and waiting tasks last", async () => {
      const h = await boot({ Home: "- [&] a\n- [ ] b\n- [/] c" }, { settings: { sortMode: "smart" } });
      expect(h.titles()).toEqual(["c", "b", "a"]);
    });
  });
});

describe("task lines (task-file-format)", () => {
  // @tg: verifies:: [[openspec:task-file-format#Task lines#Status boxes]]
  it("reads the boxes of the default statuses and keeps them on save", async () => {
    const lines = ["- [ ] a", "- [/] b", "- [&] c", "- [<] d", "- [?] e", "- [x] f ✅ 2026-12-01", "- [-] g ❌ 2026-12-01", "- [!] h"];
    const h = await boot({ Home: `${lines.join("\n")}\n- [ ] z` });
    await h.click(circle(h, "z"));
    expect(h.lines("Home").slice(0, lines.length)).toEqual(lines);
  });
});

describe("completing (task-operations)", () => {
  // @tg: verifies:: [[openspec:task-operations#Completing, failing and reopening#Complete a task in progress]]
  // @tg: verifies:: [[openspec:task-operations#Completing, failing and reopening#Complete a task with an unknown box]]
  it("completes a task in progress and one with an unknown box by clicking the circle", async () => {
    const h = await boot({ Home: "- [/] a\n- [!] b" });
    await h.click(circle(h, "a"));
    await h.click(circle(h, "b"));
    expect(h.lines("Home")).toEqual(["- [x] a ✅ 2026-12-05", "- [x] b ✅ 2026-12-05"]);
  });
});

describe("quick filters (list-boards)", () => {
  // @tg: verifies:: [[openspec:list-boards#Quick filters#In progress filter]]
  it("shows only the tasks in progress under In progress", async () => {
    const h = await boot({ Home: "- [ ] a\n- [/] b\n- [x] c ✅ 2026-12-05" });
    await h.click(h.byText(".qx-filter-pill", "In progress"));
    expect(h.titles()).toEqual(["b"]);
  });

  // @tg: verifies:: [[openspec:list-boards#Quick filters#Waiting filter]]
  it("shows waiting tasks, by status or by a waiting field, under Waiting", async () => {
    const h = await boot({ Home: "- [ ] a\n- [&] b\n- [ ] c [waiting::[[Alice]]]" });
    await h.click(h.byText(".qx-filter-pill", "Waiting"));
    expect(h.titles()).toEqual(["b", "c"]);
  });
});

describe("waiting status (waiting-for)", () => {
  const suggestions = () => [...document.querySelectorAll<HTMLElement>(".suggestion-container .suggestion-item")];

  // @tg: verifies:: [[openspec:waiting-for#Waiting status from the waiting actions#Marked as waiting]]
  it("sets the waiting status when a person is added", async () => {
    const h = await boot({ "People/Alice.md": "", Work: "- [ ] Offer" }, { now: "2026-12-10T10:00" });
    const d = await openDrawer(h, "Offer");
    await h.type(d.querySelector<HTMLInputElement>(".qx-person-input")!, "Ali");
    const item = suggestions().find((e) => text(e.querySelector(".qx-person-suggestion-name")) === "Alice")!;
    item.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true }));
    await h.advance(0);
    expect(h.lines("Work")).toEqual(["- [&] Offer [waiting::[[Alice]]] [since::2026-12-10]"]);
    await h.click(h.$(".qx-undo-btn")!);
    expect(h.lines("Work")).toEqual(["- [ ] Offer"]);
  });

  // @tg: verifies:: [[openspec:waiting-for#Waiting status from the waiting actions#Answer received]]
  it("sets the status open again on Answer received", async () => {
    const h = await boot({ Work: "- [&] Offer [waiting::[[Alice]]] [since::2026-12-10]" });
    await h.contextmenu(line(h.row("Offer")));
    await h.chooseMenu("Answer received");
    expect(h.lines("Work")).toEqual(["- [ ] Offer"]);
  });

  // @tg: verifies:: [[openspec:waiting-for#Waiting status from the waiting actions#Field typed in the file]]
  it("does not set the status for a waiting field written in the file", async () => {
    const h = await boot({ Work: "- [ ] Offer [waiting::Bob]\n- [ ] z" });
    await h.click(circle(h, "z"));
    expect(h.lines("Work")[0]).toBe("- [ ] Offer [waiting::Bob]");
  });

  // @tg: verifies:: [[openspec:waiting-for#Waiting status from the waiting actions#Status set by hand]]
  it("writes no waiting fields when the status is set by hand", async () => {
    const h = await boot({ Work: "- [ ] Offer" });
    await statusMenu(h, "Offer");
    await h.chooseMenu("Waiting");
    expect(h.lines("Work")).toEqual(["- [&] Offer"]);
  });
});

describe("reports (statistics-and-reports)", () => {
  // @tg: verifies:: [[openspec:statistics-and-reports#Working on and waiting in reports#Daily report]]
  it("lists tasks in progress and waiting tasks before the other open tasks", async () => {
    const h = await boot({ Work: "- [/] Draft 📅 2026-12-10\n- [&] Offer 📅 2026-12-10\n- [ ] Call 📅 2026-12-10" }, { now: "2026-12-10T09:00" });
    await h.runCommand("Copy daily report");
    const report = h.clipboard.text;
    const at = (s: string) => report.indexOf(s);
    expect(at("### ▶️ Working on")).toBeGreaterThan(0);
    expect(at("- [/] [Work] Draft")).toBeGreaterThan(at("### ▶️ Working on"));
    expect(at("### ⏳ Waiting")).toBeGreaterThan(at("- [/] [Work] Draft"));
    expect(at("- [&] [Work] Offer")).toBeGreaterThan(at("### ⏳ Waiting"));
    expect(at("- [ ] [Work] Call")).toBeGreaterThan(at("- [&] [Work] Offer"));
    expect(report.match(/\[Work\] Draft/g)).toHaveLength(1);
  });

  // @tg: verifies:: [[openspec:statistics-and-reports#Working on and waiting in reports#No group without tasks]]
  it("leaves out both groups when no task is in progress or waiting", async () => {
    const h = await boot({ Work: "- [ ] Call 📅 2026-12-05" });
    await h.runCommand("Copy daily report");
    expect(h.clipboard.text).not.toContain("Working on");
    expect(h.clipboard.text).not.toContain("### ⏳ Waiting");
  });
});
