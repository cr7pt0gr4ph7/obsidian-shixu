// @vitest-environment jsdom
// UI tests for the time fields and the focus timer in the other capabilities: task-file-format "Time fields",
// task-rows, task-detail, task-operations, task-lists, main-view, mobile, planning-boards, statistics-and-reports
// and settings (see openspec/specs/focus-timer/spec.md for the timer itself)
import { describe, expect, it } from "vitest";
import { Platform } from "obsidian";
import { buildMonthlyMarkdownReport } from "../../src/features/statistics/stats";
import { css, Harness, SetupOptions, setup, text } from "./harness";

const LOG = "Projects/Focus log.md";
const MIN = 60_000;
const ALL = { defaultSection: "list" as const, autoPostpone: false, hideDoneByView: { tasks: false, plan: false, month: false } };
/** A filler task: completing it makes the plugin save its list */
const FILLER = "zz";

function boot(files: Record<string, string>, opts: SetupOptions = {}) {
  return setup({ ...opts, files, settings: { ...ALL, ...(opts.settings ?? {}) } });
}

/** Read `content` as the list Home, save it through the view and return its task lines without the filler */
async function roundTrip(content: string, opts: SetupOptions = {}): Promise<{ h: Harness; lines: string[] }> {
  const h = await boot({ Home: `${content}\n- [ ] ${FILLER}` }, opts);
  await h.click(h.$(".qx-circle", h.row(FILLER))!);
  return { h, lines: h.lines("Home").filter((l) => !l.includes(FILLER)) };
}

const line = (h: Harness, title: string) => h.row(title).querySelector(":scope > .qx-task-line")!;
const meta = (h: Harness, title: string) => h.row(title).querySelector<HTMLElement>(":scope > .qx-task-line .qx-meta-time");
const chip = (h: Harness) => text(h.$(".qx-focus-chip"));
const task = (h: Harness, title: string) => {
  for (const l of h.store.lists) {
    const stack = [...l.tasks];
    while (stack.length) {
      const t = stack.shift()!;
      if (t.title === title) return t;
      stack.push(...t.children);
    }
  }
  throw new Error(`No task ${title}`);
};

async function startFocus(h: Harness, title: string) {
  await h.contextmenu(line(h, title));
  await h.chooseMenu("Start focus");
}

async function openDrawer(h: Harness, title: string) {
  await h.click(line(h, title));
  return h.detail!;
}

function settingsTab(h: Harness, page?: string) {
  const tab = h.app.__settingTabs[0];
  document.body.appendChild(tab.containerEl);
  tab.hide();
  tab.display();
  const el = tab.containerEl;
  if (page) [...el.querySelectorAll<HTMLElement>(".qx-settings-page-link")].find((x) => text(x.querySelector(".setting-item-name")) === page)!.click();
  const setting = (name: string) => {
    const s = [...el.querySelectorAll<HTMLElement>(".setting-item")].find((x) => text(x.querySelector(".setting-item-name")) === name);
    if (!s) throw new Error(`No setting "${name}"`);
    return s;
  };
  const names = (heading: string) => {
    const out: string[] = [];
    let item = [...el.querySelectorAll(".setting-item-heading")].find((x) => text(x.querySelector(".setting-item-name")) === heading)?.nextElementSibling;
    while (item && !item.classList.contains("setting-item-heading")) {
      if (item.classList.contains("setting-item")) out.push(text(item.querySelector(".setting-item-name")));
      item = item.nextElementSibling;
    }
    return out;
  };
  return { el, setting, names, input: (name: string) => setting(name).querySelector("input:not([type=checkbox])") as HTMLInputElement };
}

describe("time fields in the task file format", () => {
  // @tg: verifies:: [[openspec:task-file-format#Time fields#Estimate and spent time]]
  it("reads an estimate and spent time and removes them from the title", async () => {
    const h = await boot({ Home: "- [ ] Write report [estimate::2h] [spent::1h30m]" });
    const t = task(h, "Write report");
    expect(t).toMatchObject({ title: "Write report", estimate: 120, spent: 90 });
  });

  // @tg: verifies:: [[openspec:task-file-format#Time fields#Other ways to write a duration]]
  it("reads other ways to write a duration and writes them canonically", async () => {
    const { h, lines } = await roundTrip("- [ ] a [spent::90m]\n- [ ] b [spent::1.5h]\n- [ ] c [spent::1h 30m]\n- [ ] d [spent::1:30]\n- [ ] e [spent::90]");
    for (const t of ["a", "b", "c", "d", "e"]) expect(task(h, t).spent).toBe(90);
    expect(lines).toEqual(["a", "b", "c", "d", "e"].map((t) => `- [ ] ${t} [spent::1h30m]`));
  });

  // @tg: verifies:: [[openspec:task-file-format#Time fields#Canonical durations]]
  it("writes 45, 120 and 150 minutes as 45m, 2h and 2h30m", async () => {
    const { lines } = await roundTrip("- [ ] a [spent::45]\n- [ ] b [spent::120]\n- [ ] c [spent::150]");
    expect(lines).toEqual(["- [ ] a [spent::45m]", "- [ ] b [spent::2h]", "- [ ] c [spent::2h30m]"]);
  });

  // @tg: verifies:: [[openspec:task-file-format#Time fields#Value that is not a duration]]
  it("keeps a field whose value is not a duration in the title", async () => {
    const h = await boot({ Home: "- [ ] a [spent::a lot]" });
    expect(task(h, "a [spent::a lot]").spent).toBe(0);
  });

  // @tg: verifies:: [[openspec:task-file-format#Time fields#Zero is not written]]
  it("doesn't write zero durations", async () => {
    const { lines } = await roundTrip("- [ ] a [spent::0m] [estimate::0]");
    expect(lines).toEqual(["- [ ] a"]);
  });

  // @tg: verifies:: [[openspec:task-file-format#Time fields#Subtasks have their own time]]
  it("gives subtasks their own time", async () => {
    const h = await boot({ Home: "- [ ] p [spent::10m]\n  - [ ] c [spent::20m]" });
    expect(task(h, "p").spent).toBe(10);
    expect(task(h, "c").spent).toBe(20);
  });

  // @tg: verifies:: [[openspec:task-file-format#Writing task lines#Time fields before the completion date]]
  it("writes the time fields after the order and before the completion date", async () => {
    const { lines } = await roundTrip("- [x] a ✅ 2026-12-05 [spent::45m] [order::2] [estimate::1h]");
    expect(lines).toEqual(["- [x] a [order::2] [estimate::1h] [spent::45m] ✅ 2026-12-05"]);
  });

  // @tg: verifies:: [[openspec:task-file-format#Configurable field names#Built-in names of the time fields]]
  it("reads the built-in names of the time fields and writes the configured ones", async () => {
    const names = { important: "important", urgent: "urgent", shelved: "shelved", postponed: "postponed", order: "order", estimate: "plan", spent: "used", yes: "yes" };
    const { h, lines } = await roundTrip("- [ ] a [预计::2h] [spent::30m]", { settings: { ...ALL, fieldNames: names } });
    expect(task(h, "a")).toMatchObject({ estimate: 120, spent: 30 });
    expect(lines).toEqual(["- [ ] a [plan::2h] [used::30m]"]);
  });
});

describe("time on task rows", () => {
  // @tg: verifies:: [[openspec:task-rows#Time on rows#Spent and estimate]]
  it("shows spent time and estimate", async () => {
    const h = await boot({ Home: "- [ ] Write report [estimate::2h] [spent::1h30m]" });
    expect(text(meta(h, "Write report"))).toBe("1h30m / 2h");
    expect(meta(h, "Write report")!.classList).not.toContain("is-over");
  });

  // @tg: verifies:: [[openspec:task-rows#Time on rows#Spent only]]
  it("shows the spent time alone without an estimate", async () => {
    const h = await boot({ Home: "- [ ] a [spent::45m]" });
    expect(text(meta(h, "a"))).toBe("45m");
  });

  // @tg: verifies:: [[openspec:task-rows#Time on rows#Estimate only]]
  it("shows a dash for nothing spent", async () => {
    const h = await boot({ Home: "- [ ] a [estimate::1h]" });
    expect(text(meta(h, "a"))).toBe("– / 1h");
  });

  // @tg: verifies:: [[openspec:task-rows#Time on rows#Over the estimate]]
  it("highlights spent time above the estimate", async () => {
    const h = await boot({ Home: "- [ ] a [estimate::1h] [spent::1h20m]" });
    expect(text(meta(h, "a"))).toBe("1h20m / 1h");
    expect(meta(h, "a")!.classList).toContain("is-over");
  });

  // @tg: verifies:: [[openspec:task-rows#Time on rows#Time of subtasks]]
  it("adds up the time of subtasks", async () => {
    const h = await boot({ Home: "- [ ] p [spent::10m]\n  - [ ] c [spent::20m] [estimate::30m]\n  - [ ] d [estimate::1h]" });
    expect(text(meta(h, "p"))).toBe("30m / 1h30m");
    await h.click(h.$(".qx-chevron", h.row("p"))!);
    expect(text(meta(h, "c"))).toBe("20m / 30m");
  });

  // @tg: verifies:: [[openspec:task-rows#Time on rows#No time]]
  it("shows no time for a task without time fields", async () => {
    const h = await boot({ Home: "- [ ] a" });
    expect(meta(h, "a")).toBeNull();
  });

  // @tg: verifies:: [[openspec:task-rows#Time on rows]]
  it("shows the time of completed tasks too", async () => {
    const h = await boot({ Home: "- [x] a [spent::45m] ✅ 2026-12-01" });
    await h.click(h.$(".qx-done-head")!);
    expect(text(meta(h, "a"))).toBe("45m");
  });
});

describe("focus marker on rows", () => {
  // @tg: verifies:: [[openspec:task-rows#Focus marker on rows#Focused task]]
  it("marks the focused task's row on every board and no other row", async () => {
    const h = await boot({ Home: "- [ ] Write report 📅 2026-12-05\n- [ ] other 📅 2026-12-05" });
    await startFocus(h, "Write report");
    const marked = () => h.$$(".qx-circle.is-focused").map((c) => text(c.closest(".qx-task")!.querySelector(".qx-title-text")));
    expect(marked()).toEqual(["Write report"]);
    h.ctx.setSection("day");
    await h.advance(0);
    expect(marked()).toEqual(["Write report"]);
    expect(h.$(".qx-circle.is-focused", h.row("Write report"))!.textContent).toBe("");
  });

  // @tg: verifies:: [[openspec:task-rows#Focus marker on rows#Focused subtask in a collapsed row]]
  it("marks the top-level task of a focused subtask in a collapsed row", async () => {
    const h = await boot({ Home: "- [ ] Write report\n  - [ ] Outline" });
    await h.plugin.focus.start(task(h, "Outline").id);
    await h.advance(0);
    expect(h.$(".qx-circle.is-focused", h.row("Write report"))).not.toBeNull();
  });

  // @tg: verifies:: [[openspec:task-rows#Focus marker on rows#Marker removed]]
  it("removes the marker when the session is stopped", async () => {
    const h = await boot({ Home: "- [ ] Write report" });
    await startFocus(h, "Write report");
    expect(h.$(".qx-circle.is-focused")).not.toBeNull();
    await h.runCommand("Stop focus");
    expect(h.$(".qx-circle.is-focused")).toBeNull();
  });

  // @tg: verifies:: [[openspec:task-rows#Task menu#Menu of the focused task]]
  it("offers Stop focus in the menu of the focused task, which records its time", async () => {
    const h = await boot({ Home: "- [ ] Write report" });
    await startFocus(h, "Write report");
    await h.advance(3 * MIN);
    await h.contextmenu(line(h, "Write report"));
    expect(h.menu.titles()).toContain("Stop focus");
    expect(h.menu.titles()).not.toContain("Start focus");
    await h.chooseMenu("Stop focus");
    expect(h.plugin.focus.active).toBe(false);
    expect(h.lines("Home")).toEqual(["- [ ] Write report [spent::3m]"]);
  });
});

describe("time in the drawer", () => {
  // @tg: verifies:: [[openspec:task-detail#Time in the drawer#Set an estimate]]
  it("saves an estimate when the input is left", async () => {
    const h = await boot({ Home: "- [ ] Write report" });
    const d = await openDrawer(h, "Write report");
    await h.change(d.querySelector<HTMLInputElement>(".qx-field-estimate")!, "2h");
    expect(h.lines("Home")).toEqual(["- [ ] Write report [estimate::2h]"]);
  });

  // @tg: verifies:: [[openspec:task-detail#Time in the drawer#Pomodoros become time]]
  it("converts pomodoros with the focus length", async () => {
    const h = await boot({ Home: "- [ ] a" });
    const d = await openDrawer(h, "a");
    const input = d.querySelector<HTMLInputElement>(".qx-field-estimate")!;
    await h.change(input, "3 pomodoros");
    expect(h.lines("Home")).toEqual(["- [ ] a [estimate::1h15m]"]);
    expect(input.value).toBe("1h15m");
    await h.change(input, "2 个番茄");
    expect(h.lines("Home")).toEqual(["- [ ] a [estimate::50m]"]);
  });

  // @tg: verifies:: [[openspec:task-detail#Time in the drawer#Correct the spent time]]
  it("corrects the spent time", async () => {
    const h = await boot({ Home: "- [ ] a [spent::1h30m]" });
    const d = await openDrawer(h, "a");
    const input = d.querySelector<HTMLInputElement>(".qx-field-spent")!;
    expect(input.value).toBe("1h30m");
    await h.change(input, "1h");
    expect(h.lines("Home")).toEqual(["- [ ] a [spent::1h]"]);
  });

  // @tg: verifies:: [[openspec:task-detail#Time in the drawer#Clear a value]]
  it("removes the field when the input is emptied", async () => {
    const h = await boot({ Home: "- [ ] a [estimate::2h]" });
    const d = await openDrawer(h, "a");
    await h.change(d.querySelector<HTMLInputElement>(".qx-field-estimate")!, "");
    expect(h.lines("Home")).toEqual(["- [ ] a"]);
  });

  // @tg: verifies:: [[openspec:task-detail#Time in the drawer#Not a duration]]
  it("rejects a value that is not a duration", async () => {
    const h = await boot({ Home: "- [ ] a [estimate::2h]" });
    const d = await openDrawer(h, "a");
    const input = d.querySelector<HTMLInputElement>(".qx-field-estimate")!;
    await h.change(input, "soon");
    expect(h.notices).toContain("Enter a time such as 45m, 1h30m or 3 pomodoros");
    expect(input.value).toBe("2h");
    expect(h.lines("Home")).toEqual(["- [ ] a [estimate::2h]"]);
  });

  // @tg: verifies:: [[openspec:task-detail#Time in the drawer#Total with subtasks]]
  it("shows the total with subtasks beside the task's own value", async () => {
    const h = await boot({ Home: "- [ ] p [spent::10m]\n  - [ ] c [spent::20m]" });
    const d = await openDrawer(h, "p");
    expect(d.querySelector<HTMLInputElement>(".qx-field-spent")!.value).toBe("10m");
    expect(text(d.querySelector(".qx-detail-time-total"))).toBe("30m with subtasks");
  });
});

describe("focus controls in the drawer", () => {
  // @tg: verifies:: [[openspec:task-detail#Focus controls in the drawer#Start from the drawer]]
  it("starts a session with Start focus and then shows its time with Pause and Stop", async () => {
    const h = await boot({ Home: "- [ ] Write report" });
    const d = await openDrawer(h, "Write report");
    const start = d.querySelector<HTMLElement>(".qx-focus-start")!;
    expect(start.getAttribute("aria-label")).toBe("Start focus (F)");
    await h.click(start);
    expect(h.plugin.focus.taskId).toBe(task(h, "Write report").id);
    expect(text(d.querySelector(".qx-detail-focus-clock"))).toBe("25:00");
    expect(d.querySelector(".qx-focus-pause")!.getAttribute("aria-label")).toBe("Pause (F)");
    expect(d.querySelector(".qx-focus-stop")).not.toBeNull();
    expect(d.querySelector(".qx-focus-start")).toBeNull();
    await h.advance(MIN);
    expect(text(d.querySelector(".qx-detail-focus-clock"))).toBe("24:00");
  });

  // @tg: verifies:: [[openspec:task-detail#Focus controls in the drawer#Another task is focused]]
  it("offers Start focus for a task other than the focused one", async () => {
    const h = await boot({ Home: "- [ ] Write report\n- [ ] Call bank" });
    await startFocus(h, "Write report");
    const d = await openDrawer(h, "Call bank");
    expect(d.querySelector(".qx-focus-start")).not.toBeNull();
    expect(d.querySelector(".qx-focus-pause")).toBeNull();
  });

  // @tg: verifies:: [[openspec:task-detail#Focus controls in the drawer#Completed task]]
  it("shows the times of a completed task and no Start focus", async () => {
    const h = await boot({ Home: "- [x] a [estimate::1h] [spent::50m] ✅ 2026-12-01" });
    await h.click(h.$(".qx-done-head")!);
    const d = await openDrawer(h, "a");
    expect(d.querySelector<HTMLInputElement>(".qx-field-estimate")!.value).toBe("1h");
    expect(d.querySelector<HTMLInputElement>(".qx-field-spent")!.value).toBe("50m");
    expect(d.querySelector(".qx-focus-start")).toBeNull();
  });

  // @tg: verifies:: [[openspec:task-detail#Focus controls in the drawer#Spent time after a session]]
  it("shows the new spent time after a session ends", async () => {
    const h = await boot({ Home: "- [ ] Write report [spent::1h10m]" });
    const d = await openDrawer(h, "Write report");
    await h.click(d.querySelector<HTMLElement>(".qx-focus-start")!);
    await h.advance(25 * MIN);
    expect(h.detail!.querySelector<HTMLInputElement>(".qx-field-spent")!.value).toBe("1h35m");
  });
});

describe("time fields when tasks are copied or moved", () => {
  // @tg: verifies:: [[openspec:task-operations#Time fields when tasks are copied or moved#Next occurrence]]
  it("keeps the estimate and drops the spent time in the next occurrence", async () => {
    const h = await boot({ Work: "- [ ] Review 📅 2026-12-19 🔁 every week [estimate::1h] [spent::50m]" }, { now: "2026-12-19T10:00" });
    await h.click(h.$(".qx-circle", h.row("Review"))!);
    expect(h.lines("Work")).toContain("- [x] Review 📅 2026-12-19 🔁 every week [estimate::1h] [spent::50m] ✅ 2026-12-19");
    expect(h.lines("Work")).toContain("- [ ] Review 📅 2026-12-26 🔁 every week [estimate::1h]");
  });

  // @tg: verifies:: [[openspec:task-operations#Time fields when tasks are copied or moved]]
  it("keeps the estimates of subtasks in the next occurrence", async () => {
    const h = await boot({ Work: "- [ ] Review 📅 2026-12-19 🔁 every week\n  - [ ] Read [estimate::30m] [spent::20m]" }, { now: "2026-12-19T10:00" });
    await h.click(h.$(".qx-circle", h.row("Review"))!);
    expect(h.lines("Work").filter((l) => l.includes("Read"))).toEqual(["  - [ ] Read [estimate::30m] [spent::20m]", "  - [ ] Read [estimate::30m]"]);
  });

  // @tg: verifies:: [[openspec:task-operations#Time fields when tasks are copied or moved#Move to another list]]
  it("keeps the time fields when a task moves to another list", async () => {
    const h = await boot({ Inbox: "- [ ] a [estimate::1h] [spent::20m]", Work: "" });
    await h.contextmenu(line(h, "a"));
    await h.chooseMenu("Move to list", "Work");
    expect(h.lines("Work")).toEqual(["- [ ] a [estimate::1h] [spent::20m]"]);
  });
});

describe("focus log file and lists", () => {
  // @tg: verifies:: [[openspec:task-lists#Focus log file is not a list#Focus log inside the task folder]]
  it("doesn't read the focus log as a list when it lies in the task folder", async () => {
    const h = await setup({
      files: { "Home.md": "# Home\n\n- [ ] a\n", [LOG]: "# Focus log\n\n- 2026-12-05 09:00 25m [[Home]] a\n" },
      settings: { folder: "/", defaultSection: "list" },
    });
    expect(h.store.lists.map((l) => l.name)).toEqual(["Home"]);
    expect(h.titles()).toEqual(["a"]);
  });

  // @tg: verifies:: [[openspec:task-lists#Focus log file is not a list#Another file of that name]]
  it("reads another file of that name as a list", async () => {
    const h = await setup({ files: { "Focus log": "- [ ] x" }, settings: { defaultSection: "list" } });
    expect(h.store.lists.map((l) => l.name)).toEqual(["Focus log"]);
  });
});

describe("focus chip in the header", () => {
  // @tg: verifies:: [[openspec:main-view#Focus chip in the header#Chip of a running session]]
  it("shows the chip in every section", async () => {
    const h = await boot({ Home: "- [ ] Write report 📅 2026-12-05" }, { settings: { ...ALL, defaultSection: "day" } });
    await startFocus(h, "Write report");
    await h.advance(6 * MIN + 18_000);
    expect(chip(h)).toBe("18:42 · Write report Pause Stop");
    h.ctx.setSection("quadrant");
    await h.advance(0);
    expect(chip(h)).toBe("18:42 · Write report Pause Stop");
    expect(h.$(".qx-focus-chip")!.previousElementSibling!.classList).toContain("qx-header");
  });

  // @tg: verifies:: [[openspec:main-view#Focus chip in the header#Open the focused task]]
  it("opens the focused task in the drawer from the chip's title", async () => {
    const h = await boot({ Home: "- [ ] Write report\n- [ ] other" });
    await startFocus(h, "Write report");
    await h.click(h.$(".qx-focus-chip .qx-focus-text")!);
    expect((h.$(".qx-detail-title") as HTMLTextAreaElement).value).toBe("Write report");
  });

  // @tg: verifies:: [[openspec:main-view#Focus chip in the header#Pause from the chip]]
  it("pauses from the chip, whose button then reads Resume", async () => {
    const h = await boot({ Home: "- [ ] Write report" });
    await startFocus(h, "Write report");
    await h.click(h.$(".qx-focus-chip .qx-focus-pause")!);
    expect(h.plugin.focus.display()!.paused).toBe(true);
    expect(text(h.$(".qx-focus-chip .qx-focus-pause"))).toBe("Resume");
  });

  // @tg: verifies:: [[openspec:main-view#Focus chip in the header#No chip while idle]]
  it("shows no chip while idle", async () => {
    const h = await boot({ Home: "- [ ] Write report" });
    expect(h.$(".qx-focus-chip")).toBeNull();
  });

  // @tg: verifies:: [[openspec:main-view#Focus chip in the header]]
  it("names F in the pause button's tooltip while the focused task is selected", async () => {
    const h = await boot({ Home: "- [ ] Write report" });
    await startFocus(h, "Write report");
    expect(h.$(".qx-focus-chip .qx-focus-pause")!.getAttribute("aria-label")).toBe("Pause");
    await h.click(line(h, "Write report"));
    expect(h.$(".qx-focus-chip .qx-focus-pause")!.getAttribute("aria-label")).toBe("Pause (F)");
  });
});

describe("the F key", () => {
  // @tg: verifies:: [[openspec:main-view#Keyboard shortcuts#Start focus with F]]
  it("starts focus on the selected open task", async () => {
    const h = await boot({ Home: "- [ ] Write report" });
    await h.click(line(h, "Write report"));
    await h.press("f", {}, h.root);
    expect(h.plugin.focus.taskId).toBe(task(h, "Write report").id);
  });

  // @tg: verifies:: [[openspec:main-view#Keyboard shortcuts#Pause with F]]
  it("pauses and resumes the session of the selected task", async () => {
    const h = await boot({ Home: "- [ ] Write report" });
    await h.click(line(h, "Write report"));
    await h.press("f", {}, h.root);
    await h.press("f", {}, h.root);
    expect(h.plugin.focus.display()!.paused).toBe(true);
    await h.press("f", {}, h.root);
    expect(h.plugin.focus.display()!.paused).toBe(false);
  });

  // @tg: verifies:: [[openspec:main-view#Keyboard shortcuts#F on a completed task]]
  it("does nothing on a completed task", async () => {
    const h = await boot({ Home: "- [x] a ✅ 2026-12-01" });
    await h.click(h.$(".qx-done-head")!);
    await h.click(line(h, "a"));
    await h.press("f", {}, h.root);
    expect(h.plugin.focus.active).toBe(false);
  });

  // @tg: verifies:: [[openspec:main-view#Keyboard shortcuts#Keys in a text field]]
  it("types f into a text field", async () => {
    const h = await boot({ Home: "- [ ] a" });
    await h.click(line(h, "a"));
    await h.press("f", {}, h.$(".qx-detail-title")!);
    expect(h.plugin.focus.active).toBe(false);
  });
});

describe("focus timer on phones", () => {
  async function phone(files: Record<string, string>, run: (h: Harness) => Promise<void>) {
    const was = Platform.isMobile;
    Platform.isMobile = true;
    try {
      const h = await boot(files, { coarse: true, width: 400 });
      await run(h);
    } finally {
      Platform.isMobile = was;
    }
  }

  // @tg: verifies:: [[openspec:mobile#Focus timer on phones#Bar below the header]]
  it("shows a bar below the header with the time, the title, Pause and Stop", async () => {
    await phone({ Home: "- [ ] Write report" }, async (h) => {
      const headerBefore = h.header.innerHTML;
      await h.plugin.focus.start(task(h, "Write report").id);
      await h.advance(0);
      const bar = h.$(".qx-focus-chip")!;
      expect(text(bar)).toBe("25:00 · Write report Pause Stop");
      expect(h.header.contains(bar)).toBe(false);
      expect(bar.previousElementSibling).toBe(h.header);
      expect(css(bar).alignSelf).toBe("stretch");
      expect(h.header.innerHTML).toBe(headerBefore);
      expect(h.app.__statusBar!.children).toHaveLength(0);
    });
  });

  // @tg: verifies:: [[openspec:mobile#Focus timer on phones#Stop from the menu]]
  it("stops the session from the ⋯ menu", async () => {
    await phone({ Home: "- [ ] Write report" }, async (h) => {
      await h.plugin.focus.start(task(h, "Write report").id);
      await h.advance(4 * MIN);
      await h.click(h.$(".qx-mobile-more-btn")!);
      expect(h.menu.titles().filter(Boolean).slice(0, 3)).toEqual(["What now?", "Pause focus", "Stop focus"]);
      await h.chooseMenu("Stop focus");
      expect(h.plugin.focus.active).toBe(false);
      expect(h.lines("Home")).toEqual(["- [ ] Write report [spent::4m]"]);
    });
  });

  // @tg: verifies:: [[openspec:mobile#Focus timer on phones#Start by long-press]]
  it("starts focus from the long-press menu", async () => {
    await phone({ Home: "- [ ] Write report" }, async (h) => {
      await h.touch(line(h, "Write report"), { x: 10, y: 10 }, { x: 10, y: 10 }, 500);
      await h.chooseMenu("Start focus");
      expect(h.plugin.focus.taskId).toBe(task(h, "Write report").id);
    });
  });

  // @tg: verifies:: [[openspec:mobile#Focus timer on phones#Menu while idle]]
  it("has no focus entries in the ⋯ menu while idle", async () => {
    await phone({ Home: "- [ ] Write report" }, async (h) => {
      await h.click(h.$(".qx-mobile-more-btn")!);
      expect(h.menu.titles().filter((t) => /focus/i.test(t))).toEqual([]);
    });
  });
});

describe("planned time of a day", () => {
  const DAY = { ...ALL, defaultSection: "day" as const };
  const planned = (h: Harness) => text(h.$(".qx-day-card.is-today .qx-day-planned"));

  // @tg: verifies:: [[openspec:planning-boards#Planned time of a day#Sum of the estimates]]
  it("adds up the estimates of the day's open tasks", async () => {
    const h = await boot({ Home: "- [ ] a 📅 2026-12-19 [estimate::2h]\n- [ ] b 📅 2026-12-19 [estimate::1h30m]\n- [ ] c 📅 2026-12-19" }, { now: "2026-12-19T09:00", settings: DAY });
    expect(planned(h)).toBe("3h30m planned");
  });

  // @tg: verifies:: [[openspec:planning-boards#Planned time of a day#Planned time follows the filters]]
  it.each(["day", "week"] as const)("adds up only the tasks %s shows", async (section) => {
    const h = await boot({ Home: "- [ ] a #x 📅 2026-12-19 [estimate::2h]\n- [ ] b 📅 2026-12-19 [estimate::1h]" }, { now: "2026-12-19T09:00", settings: { defaultSection: section } });
    expect(planned(h)).toBe("3h planned");
    await h.click(h.$(".qx-task-tag", h.row("a"))!);
    expect(planned(h)).toBe("2h planned");
    await h.click(h.$(".qx-task-tag", h.row("a"))!);
    await h.type(h.$(".qx-search") as HTMLInputElement, "b");
    expect(planned(h)).toBe("1h planned");
  });

  // @tg: verifies:: [[openspec:planning-boards#Planned time of a day#No estimates]]
  it("shows nothing without estimates", async () => {
    const h = await boot({ Home: "- [ ] a 📅 2026-12-19" }, { now: "2026-12-19T09:00", settings: DAY });
    expect(h.$(".qx-day-card.is-today .qx-day-planned")).toBeNull();
  });

  // @tg: verifies:: [[openspec:planning-boards#Planned time of a day#Completed tasks do not count]]
  it("doesn't count completed tasks", async () => {
    const h = await boot({ Home: "- [x] a 📅 2026-12-19 [estimate::2h] ✅ 2026-12-19\n- [ ] b 📅 2026-12-19 [estimate::1h]" }, { now: "2026-12-19T09:00", settings: DAY });
    expect(planned(h)).toBe("1h planned");
  });

  // @tg: verifies:: [[openspec:planning-boards#Planned time of a day#Estimates of subtasks]]
  it("counts the estimates of subtasks of a task without one", async () => {
    const h = await boot({ Home: "- [ ] p 📅 2026-12-19\n  - [ ] c [estimate::30m]\n  - [ ] d [estimate::45m]" }, { now: "2026-12-19T09:00", settings: DAY });
    expect(planned(h)).toBe("1h15m planned");
  });

  // @tg: verifies:: [[openspec:planning-boards#Planned time of a day]]
  it("shows the planned time in My week and leaves shelved tasks out", async () => {
    const h = await boot({ Home: "- [ ] a 📅 2026-12-19 [estimate::1h]\n- [ ] s 📅 2026-12-19 [estimate::3h] [shelved::yes]" }, { now: "2026-12-19T09:00", settings: { ...ALL, defaultSection: "week" } });
    expect(planned(h)).toBe("1h planned");
  });
});

describe("focused time in statistics and reports", () => {
  const STATS = { ...ALL, defaultSection: "stats" as const };
  const SAT = { now: "2026-12-19T18:00" };
  const card = (h: Harness) => h.$(".qx-focus-stats");
  const rows = (el: Element | null) => [...(el?.querySelectorAll(".qx-focus-stat-row") ?? [])].map((r) => [...r.children].map((c) => text(c)).join(" "));

  // @tg: verifies:: [[openspec:statistics-and-reports#Focused time in statistics#Today and this week]]
  it("shows the time focused today, this week and last week", async () => {
    const log = [
      "# Focus log",
      "",
      "- 2026-12-19 09:00 25m [[Work]] a",
      "- 2026-12-19 10:00 50m [[Work]] a",
      "- 2026-12-15 10:00 2h [[Work]] b",
      "- 2026-12-10 10:00 1h [[Work]] c",
    ].join("\n");
    const h = await boot({ Work: "- [ ] a", [LOG]: log }, { ...SAT, settings: STATS });
    expect(text(card(h)!.querySelector(".qx-focus-stat-today .qx-focus-stat-val"))).toBe("1h15m");
    expect(text(card(h)!.querySelector(".qx-focus-stat-week .qx-focus-stat-val"))).toBe("3h15m");
    expect(text(card(h)!.querySelector(".qx-focus-stat-week .qx-focus-stat-sub"))).toBe("Last week: 1h");
  });

  // @tg: verifies:: [[openspec:statistics-and-reports#Focused time in statistics#Per list and tag]]
  it("lists the last 30 days per list and per tag, longest first", async () => {
    const log = "# Focus log\n\n- 2026-12-19 09:00 25m [[Work]] Write report [tags::client, deep]\n- 2026-12-18 10:00 1h [[Home]] Taxes\n";
    const h = await boot({ Work: "- [ ] a", [LOG]: log }, { ...SAT, settings: STATS });
    expect(rows(card(h)!.querySelector(".qx-focus-by-list"))).toEqual(["Home 1h", "Work 25m"]);
    expect(rows(card(h)!.querySelector(".qx-focus-by-tag"))).toEqual(["No tag 1h", "#client 25m", "#deep 25m"]);
  });

  // @tg: verifies:: [[openspec:statistics-and-reports#Focused time in statistics#No sessions yet]]
  it("shows no card without a focus log", async () => {
    const h = await boot({ Work: "- [ ] a" }, { ...SAT, settings: STATS });
    expect(card(h)).toBeNull();
  });

  // @tg: verifies:: [[openspec:statistics-and-reports#Focused time in statistics#Subtask sessions count for the list]]
  it("counts subtask sessions for their list without changing the completed count", async () => {
    const log = "# Focus log\n\n- 2026-12-19 09:00 25m [[Work]] Write report › Outline\n";
    const h = await boot({ Work: "- [ ] Write report\n  - [ ] Outline", [LOG]: log }, { ...SAT, settings: STATS });
    expect(rows(card(h)!.querySelector(".qx-focus-by-list"))).toEqual(["Work 25m"]);
    expect(text(h.$$(".qx-kpi-card")[0].querySelector(".qx-kpi-val"))).toBe("0");
  });

  // @tg: verifies:: [[openspec:statistics-and-reports#Focused time in reports#Daily report with focused time]]
  it("adds the focused time and the spent time of completed tasks to the daily report", async () => {
    const log = "# Focus log\n\n- 2026-12-19 08:00 40m [[Home]] Pay rent\n- 2026-12-19 09:00 30m [[Home]] other\n";
    const h = await boot({ Home: "- [x] Pay rent [spent::45m] ✅ 2026-12-19", [LOG]: log }, { ...SAT, settings: STATS });
    await h.click(h.button("Copy daily report"));
    const report = h.clipboard.text!.split("\n");
    expect(report).toContain("- **Done today**: 1 | **To follow up**: 0 | **Focused**: 1h10m");
    expect(report).toContain("- [x] [Home] Pay rent (45m)");
  });

  // @tg: verifies:: [[openspec:statistics-and-reports#Focused time in reports#Weekly report with focused time]]
  it("ends the weekly report's summary with the week's focused time", async () => {
    const log = "# Focus log\n\n- 2026-12-14 09:00 2h [[Work]] a\n- 2026-12-20 09:00 3h20m [[Work]] b\n- 2026-12-13 09:00 1h [[Work]] c\n";
    const h = await boot({ Work: "- [ ] a", [LOG]: log }, { ...SAT, settings: STATS });
    await h.click(h.button("Copy weekly report"));
    const summary = h.clipboard.text!.split("\n").find((l) => l.startsWith("- **Done this week**"))!;
    expect(summary.endsWith(" | **Focused**: 5h20m")).toBe(true);
  });

  // @tg: verifies:: [[openspec:statistics-and-reports#Focused time in reports#Monthly report with spent time]]
  it("lists the spent time of completed tasks in the monthly report", async () => {
    const h = await boot({ Work: "- [x] A [spent::2h] ✅ 2026-11-03" }, SAT);
    expect(buildMonthlyMarkdownReport(h.store, 2026, 10).split("\n")).toContain("  - [x] A (2026-11-03) (2h)");
  });

  // @tg: verifies:: [[openspec:statistics-and-reports#Focused time in reports#Report without focus]]
  it("leaves the daily report unchanged without focus sessions and spent time", async () => {
    const h = await boot({ Home: "- [x] Pay rent ✅ 2026-12-19" }, { ...SAT, settings: STATS });
    await h.click(h.button("Copy daily report"));
    expect(h.clipboard.text).not.toContain("**Focused**");
    expect(h.clipboard.text).toContain("- [x] [Home] Pay rent\n");
  });
});

describe("focus settings", () => {
  // @tg: verifies:: [[openspec:settings#Focus settings]]
  it("has a Focus group with the mode, lengths, breaks, sound, notification, status bar and log file", async () => {
    const h = await boot({ Home: "- [ ] a" });
    const t = settingsTab(h);
    expect(t.names("Focus")).toEqual([
      "Default mode",
      "Focus length",
      "Short break",
      "Long break",
      "Long break after",
      "Start breaks automatically",
      "Sound",
      "System notification",
      "Show timer in status bar",
      "Focus log file",
    ]);
    expect(t.input("Focus length").value).toBe("25");
    expect(t.input("Short break").value).toBe("5");
    expect(t.input("Long break").value).toBe("15");
    expect(t.input("Long break after").value).toBe("4");
  });

  // @tg: verifies:: [[openspec:settings#Focus settings#Change the focus length]]
  it("applies a new focus length to the next countdown, not the running one", async () => {
    const h = await boot({ Home: "- [ ] a" });
    await startFocus(h, "a");
    const t = settingsTab(h);
    await h.change(t.input("Focus length"), "50");
    expect(h.saved.focusLength).toBe(50);
    expect(chip(h)).toContain("25:00 · a");
    await h.runCommand("Stop focus");
    await startFocus(h, "a");
    expect(chip(h)).toContain("50:00 · a");
  });

  // @tg: verifies:: [[openspec:settings#Focus settings#Value out of range]]
  it("rejects a value out of range with a notice naming the range", async () => {
    const h = await boot({ Home: "- [ ] a" });
    const t = settingsTab(h);
    await h.change(t.input("Focus length"), "0");
    expect(h.notices.at(-1)).toBe("Enter a whole number from 1 to 180");
    expect(t.input("Focus length").value).toBe("25");
    expect(h.settings.focusLength).toBe(25);
  });

  // @tg: verifies:: [[openspec:settings#Focus settings#Estimates keep their meaning]]
  it("rewrites no file when the focus length changes", async () => {
    const h = await boot({ Home: "- [ ] a [estimate::1h15m]" });
    const before = h.file("Home");
    const t = settingsTab(h);
    await h.change(t.input("Focus length"), "50");
    expect(h.file("Home")).toBe(before);
    expect(task(h, "a").estimate).toBe(75);
  });

  // @tg: verifies:: [[openspec:settings#Focus settings#Desktop-only settings]]
  it("has no System notification and no status bar setting on a phone", async () => {
    const was = Platform.isMobile;
    Platform.isMobile = true;
    try {
      const h = await boot({ Home: "- [ ] a" });
      const names = settingsTab(h).names("Focus");
      expect(names).not.toContain("System notification");
      expect(names).not.toContain("Show timer in status bar");
      expect(names).toContain("Sound");
    } finally {
      Platform.isMobile = was;
    }
  });

  // @tg: verifies:: [[openspec:settings#Focus log file setting#New vault]]
  it("saves Projects/Focus log.md in a new English vault without creating the file", async () => {
    const h = await setup({ files: {}, rawData: undefined, open: false });
    expect(h.saved.focusLogFile).toBe("Projects/Focus log.md");
    expect(h.vault.has(LOG)).toBe(false);
  });

  // @tg: verifies:: [[openspec:settings#Focus log file setting#Older installation]]
  it("saves 时序/专注记录.md where the task folder is 时序/事项", async () => {
    const h = await setup({ files: {}, folders: ["时序/事项"], rawData: undefined, open: false });
    expect(h.saved.folder).toBe("时序/事项");
    expect(h.saved.focusLogFile).toBe("时序/专注记录.md");
  });

  // @tg: verifies:: [[openspec:settings#Focus log file setting#Change the path]]
  it("adds .md to a new path, leaves the old file alone and counts only the new one", async () => {
    const log = "# Focus log\n\n- 2026-12-05 08:00 25m [[Home]] a\n- 2026-12-05 09:00 25m [[Home]] a\n- 2026-12-05 09:30 25m [[Home]] a\n";
    const h = await boot({ Home: "- [ ] a", [LOG]: log }, { settings: { ...ALL, defaultSection: "stats" } });
    expect(h.$(".qx-focus-stats")).not.toBeNull();
    const t = settingsTab(h);
    await h.change(t.input("Focus log file"), "Journal/Focus");
    expect(h.settings.focusLogFile).toBe("Journal/Focus.md");
    expect(t.input("Focus log file").value).toBe("Journal/Focus.md");
    expect(h.vault.text(LOG)).toBe(log);
    expect(h.$(".qx-focus-stats")).toBeNull();
    await h.change(t.input("Focus log file"), "");
    expect(h.settings.focusLogFile).toBe(LOG);
  });

  // @tg: verifies:: [[openspec:settings#Markdown field settings#Rename the spent field]]
  it("writes spent time with a renamed spent field", async () => {
    const h = await boot({ Home: "- [ ] a" });
    const t = settingsTab(h, "Field names");
    await h.change(t.input("Spent time field"), "used");
    const d = await openDrawer(h, "a");
    await h.change(d.querySelector<HTMLInputElement>(".qx-field-spent")!, "25m");
    expect(h.lines("Home")).toEqual(["- [ ] a [used::25m]"]);
  });

  // @tg: verifies:: [[openspec:settings#Markdown field settings#Field inputs]]
  it("describes the English and Chinese defaults of the time fields", async () => {
    const h = await boot({ Home: "- [ ] a" });
    const t = settingsTab(h, "Field names");
    expect(text(t.setting("Estimate field").querySelector(".setting-item-description"))).toContain("Default: estimate (English), 预计 (Chinese).");
    expect(text(t.setting("Spent time field").querySelector(".setting-item-description"))).toContain("Default: spent (English), 耗时 (Chinese).");
  });

  // @tg: verifies:: [[openspec:settings#Initial field names#Settings saved before field names existed]]
  it("saves the Chinese names of the time fields for settings saved before they existed", async () => {
    const h = await setup({ files: {}, rawData: { sortMode: "time" }, open: false });
    expect(h.saved.fieldNames).toMatchObject({ estimate: "预计", spent: "耗时" });
  });
});
