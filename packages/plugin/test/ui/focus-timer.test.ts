// @vitest-environment jsdom
// UI tests for openspec/specs/focus-timer/spec.md: the focus timer owned by the plugin, its status bar item, the
// "While you were away" dialog, recording spent time and the focus log
import { describe, expect, it, vi } from "vitest";
import { Platform } from "obsidian";
import { Harness, SetupOptions, setup, text } from "./harness";

const LOG = "Projects/Focus log.md";
const MIN = 60_000;

interface Effects {
  sounds: number;
  notifications: { title: string; body: string }[];
  focused: boolean;
}

/** Boot on "All" (undated tasks are shown there), with the timer's sound and notification recorded */
async function boot(files: Record<string, string>, opts: SetupOptions = {}): Promise<Harness & { fx: Effects }> {
  const h = (await setup({ files, ...opts, settings: { defaultSection: "list", ...(opts.settings ?? {}) } })) as Harness & { fx: Effects };
  const fx: Effects = { sounds: 0, notifications: [], focused: true };
  h.plugin.focus.effects = {
    sound: () => void fx.sounds++,
    notify: (title, body) => void fx.notifications.push({ title, body }),
    hasFocus: () => fx.focused,
    isMobile: Platform.isMobile,
  };
  h.fx = fx;
  return h;
}

const line = (h: Harness, title: string) => h.row(title).querySelector(":scope > .qx-task-line")!;

async function menuOf(h: Harness, title: string) {
  await h.contextmenu(line(h, title));
  return h.menu.titles();
}

async function startFocus(h: Harness, title: string) {
  await h.contextmenu(line(h, title));
  await h.chooseMenu("Start focus");
}

const chip = (h: Harness) => text(h.$(".qx-focus-chip"));
/** Quiet Tasks' status bar item, which shows the timer in place of today's progress while a session or break exists */
const statusItem = (h: Harness) => h.app.__statusBar!.querySelector<HTMLElement>(".qx-status-bar")!;
/** What the status bar shows of the timer: the item's text while it shows the timer, otherwise nothing */
const statusBar = (h: Harness) => {
  const el = h.app.__statusBar!.querySelector<HTMLElement>(".qx-status-bar.qx-status-focus");
  return el && el.style.display !== "none" ? (el.textContent ?? "") : "";
};
const logText = (h: Harness) => h.vault.text(LOG) ?? "";
const logLines = (h: Harness) => logText(h).split("\n").filter((l) => l.startsWith("- "));

/** Jump the clock forward without ticks in between (the device slept, the phone was locked, Obsidian was closed) */
function jump(ms: number) {
  vi.setSystemTime(Date.now() + ms);
}

describe("focus timer", () => {
  describe("starting focus", () => {
    // @tg: verifies:: [[openspec:focus-timer#Starting focus#Start from the task menu]]
    it("runs a countdown of the focus length after choosing Start focus in the task menu", async () => {
      const h = await boot({ Work: "- [ ] Write report" });
      await startFocus(h, "Write report");
      expect(chip(h)).toContain("25:00 · Write report");
      expect(h.plugin.focus.taskId).toBe(h.store.lists[0].tasks[0].id);
    });

    // @tg: verifies:: [[openspec:focus-timer#Starting focus#Start on a subtask]]
    it("starts a session that belongs to a subtask", async () => {
      const h = await boot({ Work: "- [ ] Write report\n  - [ ] Outline" });
      await h.click(h.$(".qx-chevron", h.row("Write report"))!);
      await startFocus(h, "Outline");
      expect(chip(h)).toContain("Outline");
      expect(h.store.find(h.plugin.focus.taskId!)!.task.title).toBe("Outline");
    });

    // @tg: verifies:: [[openspec:focus-timer#Starting focus#Not offered for closed tasks]]
    it("offers no Start focus in the menu of completed and failed tasks", async () => {
      const h = await boot({ Work: "- [x] done ✅ 2026-12-01\n- [-] failed ❌ 2026-12-01" }, { settings: { hideDoneByView: { tasks: false, plan: false, month: false } } });
      await h.click(h.$(".qx-done-head")!);
      expect(await menuOf(h, "done")).not.toContain("Start focus");
      expect(await menuOf(h, "failed")).not.toContain("Start focus");
    });

    // @tg: verifies:: [[openspec:focus-timer#Starting focus#Command without a selected task]]
    it("doesn't offer the command without a selected task or with the view closed, and its hotkey does nothing", async () => {
      const h = await boot({ Work: "- [ ] Write report" });
      expect(h.available("Start focus on selected task")).toBe(false);
      expect(await h.pressHotkey("Start focus on selected task")).toBe(false);
      await h.click(line(h, "Write report"));
      expect(h.available("Start focus on selected task")).toBe(true);
      await h.closeView();
      expect(await h.pressHotkey("Start focus on selected task")).toBe(false);
      expect(h.plugin.focus.session).toBeNull();
    });

    // @tg: verifies:: [[openspec:focus-timer#Starting focus]]
    it("starts focus on the selected task with the command", async () => {
      const h = await boot({ Work: "- [ ] Write report" });
      await h.click(line(h, "Write report"));
      await h.runCommand("Start focus on selected task");
      expect(chip(h)).toContain("25:00 · Write report");
    });
  });

  describe("timer modes", () => {
    // @tg: verifies:: [[openspec:focus-timer#Timer modes#Stopwatch counts up]]
    it("counts a stopwatch up and keeps it running", async () => {
      const h = await boot({ Work: "- [ ] Write report" }, { settings: { focusMode: "stopwatch" } });
      await startFocus(h, "Write report");
      await h.advance(10 * MIN);
      expect(chip(h)).toContain("10:00 · Write report");
      await h.advance(60 * MIN);
      expect(chip(h)).toContain("1:10:00 · Write report");
    });

    // @tg: verifies:: [[openspec:focus-timer#Timer modes#Countdown ends by itself]]
    it("ends a countdown after the focus length and records it", async () => {
      const h = await boot({ Work: "- [ ] Write report" });
      await startFocus(h, "Write report");
      await h.advance(25 * MIN);
      expect(h.lines("Work")).toEqual(["- [ ] Write report [spent::25m]"]);
      expect(h.plugin.focus.session?.kind).toBe("break");
    });
  });

  describe("one timer at a time", () => {
    // @tg: verifies:: [[openspec:focus-timer#One timer at a time#Switch to another task]]
    it("records the running session and starts the new one when focus starts on another task", async () => {
      const h = await boot({ Work: "- [ ] Write report\n- [ ] Call bank" });
      await startFocus(h, "Write report");
      await h.advance(12 * MIN);
      await startFocus(h, "Call bank");
      expect(h.lines("Work")).toEqual(["- [ ] Write report [spent::12m]", "- [ ] Call bank"]);
      expect(chip(h)).toContain("25:00 · Call bank");
      expect(h.modals).toHaveLength(0);
    });

    // @tg: verifies:: [[openspec:focus-timer#One timer at a time#Start during a break]]
    it("ends a break when focus starts", async () => {
      const h = await boot({ Work: "- [ ] Write report" });
      await startFocus(h, "Write report");
      await h.advance(25 * MIN);
      expect(h.plugin.focus.session?.kind).toBe("break");
      await startFocus(h, "Write report");
      expect(h.plugin.focus.session?.kind).toBe("focus");
      expect(chip(h)).toContain("25:00 · Write report");
    });
  });

  describe("pausing and stopping", () => {
    // @tg: verifies:: [[openspec:focus-timer#Pausing and stopping#Paused time does not count]]
    it("continues at 15:00 after a pause of 20 minutes at 10 minutes", async () => {
      const h = await boot({ Work: "- [ ] Write report" });
      await startFocus(h, "Write report");
      await h.advance(10 * MIN);
      await h.click(h.$(".qx-focus-chip .qx-focus-pause")!);
      await h.advance(20 * MIN);
      expect(chip(h)).toContain("15:00 · Write report");
      await h.click(h.$(".qx-focus-chip .qx-focus-pause")!);
      expect(chip(h)).toContain("15:00 · Write report");
      await h.advance(MIN);
      expect(chip(h)).toContain("14:00");
    });

    // @tg: verifies:: [[openspec:focus-timer#Pausing and stopping#Stop early]]
    it("records the whole minutes when a countdown is stopped early, without a break", async () => {
      const h = await boot({ Work: "- [ ] Write report" });
      await startFocus(h, "Write report");
      await h.advance(12 * MIN + 40_000);
      await h.click(h.$(".qx-focus-chip .qx-focus-stop")!);
      expect(h.lines("Work")).toEqual(["- [ ] Write report [spent::12m]"]);
      expect(h.plugin.focus.active).toBe(false);
      expect(h.$(".qx-focus-chip")).toBeNull();
    });

    // @tg: verifies:: [[openspec:focus-timer#Pausing and stopping#Very short session]]
    it("records nothing for a session of 40 seconds", async () => {
      const h = await boot({ Work: "- [ ] Write report" });
      await startFocus(h, "Write report");
      await h.advance(40_000);
      await h.runCommand("Stop focus");
      expect(h.lines("Work")).toEqual(["- [ ] Write report"]);
      expect(h.vault.has(LOG)).toBe(false);
    });

    // @tg: verifies:: [[openspec:focus-timer#Pausing and stopping#Commands while idle]]
    it("doesn't offer Stop focus and Pause or resume focus while idle, and their hotkeys do nothing", async () => {
      const h = await boot({ Work: "- [ ] Write report" });
      const writes = h.vault.writes.length;
      expect(h.palette).not.toContain("Stop focus");
      expect(h.palette).not.toContain("Pause or resume focus");
      expect(await h.pressHotkey("Stop focus")).toBe(false);
      expect(await h.pressHotkey("Pause or resume focus")).toBe(false);
      expect(h.plugin.focus.active).toBe(false);
      expect(h.vault.writes.length).toBe(writes);
      expect(h.notices).toEqual([]);
    });

    // @tg: verifies:: [[openspec:focus-timer#Pausing and stopping]]
    it("works with the view closed", async () => {
      const h = await boot({ Work: "- [ ] Write report" });
      await startFocus(h, "Write report");
      await h.closeView();
      await h.runCommand("Pause or resume focus");
      expect(h.plugin.focus.display()!.paused).toBe(true);
      await h.runCommand("Stop focus");
      expect(h.plugin.focus.active).toBe(false);
    });

    // @tg: verifies:: [[openspec:focus-timer#Pausing and stopping]]
    it("pauses and resumes with the command", async () => {
      const h = await boot({ Work: "- [ ] Write report" });
      await startFocus(h, "Write report");
      await h.runCommand("Pause or resume focus");
      expect(h.plugin.focus.display()!.paused).toBe(true);
      await h.runCommand("Pause or resume focus");
      expect(h.plugin.focus.display()!.paused).toBe(false);
    });
  });

  describe("end of a countdown", () => {
    // @tg: verifies:: [[openspec:focus-timer#End of a countdown#Notice at the end]]
    it("shows a notice naming the time and the task, and leaves the task open", async () => {
      const h = await boot({ Work: "- [ ] Write report" });
      await startFocus(h, "Write report");
      await h.advance(25 * MIN);
      expect(h.notices).toContain('Focus finished: 25m on "Write report"');
      expect(h.store.lists[0].tasks[0].status).toBe(" ");
      expect(h.fx.sounds).toBe(1);
    });

    // @tg: verifies:: [[openspec:focus-timer#End of a countdown#Sound turned off]]
    it("plays no sound with Sound off and still shows the notice", async () => {
      const h = await boot({ Work: "- [ ] Write report" }, { settings: { focusSound: false } });
      await startFocus(h, "Write report");
      await h.advance(25 * MIN);
      expect(h.fx.sounds).toBe(0);
      expect(h.notices).toContain('Focus finished: 25m on "Write report"');
    });

    // @tg: verifies:: [[openspec:focus-timer#End of a countdown#System notification in the background]]
    it("shows a system notification naming the task and the time while another application has the focus", async () => {
      const h = await boot({ Work: "- [ ] Write report" });
      await startFocus(h, "Write report");
      h.fx.focused = false;
      await h.advance(25 * MIN);
      expect(h.fx.notifications).toHaveLength(1);
      expect(h.fx.notifications[0].body).toContain("Write report");
      expect(h.fx.notifications[0].body).toContain("25m");
    });

    // @tg: verifies:: [[openspec:focus-timer#End of a countdown]]
    it("shows no system notification while Obsidian has the focus or with the setting off", async () => {
      const h = await boot({ Work: "- [ ] Write report" }, { settings: { focusNotification: false } });
      await startFocus(h, "Write report");
      h.fx.focused = false;
      await h.advance(25 * MIN);
      expect(h.fx.notifications).toHaveLength(0);
    });
  });

  describe("breaks", () => {
    // @tg: verifies:: [[openspec:focus-timer#Breaks#Short break]]
    it("runs a short break of 05:00 after the first countdown of the day", async () => {
      const h = await boot({ Work: "- [ ] Write report" });
      await startFocus(h, "Write report");
      await h.advance(25 * MIN);
      expect(chip(h)).toContain("Break 05:00");
      expect(statusBar(h)).toBe("Break 05:00");
    });

    // @tg: verifies:: [[openspec:focus-timer#Breaks#Long break after four sessions]]
    it("runs a long break of 15:00 after the fourth countdown of the day", async () => {
      const h = await boot({ Work: "- [ ] Write report" });
      h.plugin.focus.state.count = { day: "2026-12-05", n: 3 };
      await startFocus(h, "Write report");
      await h.advance(25 * MIN);
      expect(chip(h)).toContain("Break 15:00");
    });

    // @tg: verifies:: [[openspec:focus-timer#Breaks#Count starts again each day]]
    it("starts counting again on a new day", async () => {
      const h = await boot({ Work: "- [ ] Write report" }, { now: "2026-12-19T09:00" });
      h.plugin.focus.state.count = { day: "2026-12-18", n: 3 };
      await startFocus(h, "Write report");
      await h.advance(25 * MIN);
      expect(chip(h)).toContain("Break 05:00");
      expect(h.plugin.focus.state.count).toEqual({ day: "2026-12-19", n: 1 });
    });

    // @tg: verifies:: [[openspec:focus-timer#Breaks#Break over]]
    it("says Break over when a break reaches zero, and starts no session", async () => {
      const h = await boot({ Work: "- [ ] Write report" });
      await startFocus(h, "Write report");
      await h.advance(25 * MIN);
      await h.advance(5 * MIN);
      expect(h.notices).toContain("Break over");
      expect(h.plugin.focus.active).toBe(false);
      expect(h.fx.sounds).toBe(2);
      expect(h.$(".qx-focus-chip")).toBeNull();
    });

    // @tg: verifies:: [[openspec:focus-timer#Breaks#Skip the break]]
    it("ends the break without a notice on Skip break", async () => {
      const h = await boot({ Work: "- [ ] Write report" });
      await startFocus(h, "Write report");
      await h.advance(25 * MIN);
      await h.click(h.byText(".qx-focus-chip button", "Skip break"));
      expect(h.plugin.focus.active).toBe(false);
      expect(h.notices).not.toContain("Break over");
    });

    // @tg: verifies:: [[openspec:focus-timer#Breaks#Breaks not started automatically]]
    it("offers Start break in the chip when breaks don't start automatically", async () => {
      const h = await boot({ Work: "- [ ] Write report" }, { settings: { autoStartBreaks: false } });
      await startFocus(h, "Write report");
      await h.advance(25 * MIN);
      expect(h.plugin.focus.session).toBeNull();
      expect(statusBar(h)).toBe("");
      await h.click(h.byText(".qx-focus-chip button", "Start break"));
      expect(chip(h)).toContain("Break 05:00");
    });

    // @tg: verifies:: [[openspec:focus-timer#Breaks#Continue with the last task]]
    it("starts a session on the previous session's task with Start focus on last task", async () => {
      const h = await boot({ Work: "- [ ] Write report" });
      await startFocus(h, "Write report");
      await h.advance(3 * MIN);
      await h.runCommand("Stop focus");
      await h.runCommand("Start focus on last task");
      expect(chip(h)).toContain("25:00 · Write report");
    });

    // @tg: verifies:: [[openspec:focus-timer#Breaks]]
    it("follows no early-stopped or stopwatch session with a break", async () => {
      const h = await boot({ Work: "- [ ] Write report" }, { settings: { focusMode: "stopwatch" } });
      await startFocus(h, "Write report");
      await h.advance(30 * MIN);
      await h.runCommand("Stop focus");
      expect(h.plugin.focus.active).toBe(false);
      expect(h.plugin.focus.state.count.n).toBe(0);
    });
  });

  describe("status bar item", () => {
    // @tg: verifies:: [[openspec:focus-timer#Status bar item#Running countdown]]
    it("shows the remaining time and the title", async () => {
      const h = await boot({ Work: "- [ ] Write report" });
      await startFocus(h, "Write report");
      await h.advance(6 * MIN + 18_000);
      expect(statusBar(h)).toBe("18:42 · Write report");
    });

    // @tg: verifies:: [[openspec:focus-timer#Status bar item#Click the item]]
    it("opens the view with the focused task in the drawer when clicked", async () => {
      const h = await boot({ Work: "- [ ] Write report\n- [ ] other" });
      await startFocus(h, "Write report");
      await h.closeView();
      await h.click(statusItem(h));
      expect(h.leaf).not.toBeNull();
      expect((h.$(".qx-detail-title") as HTMLTextAreaElement).value).toBe("Write report");
    });

    // @tg: verifies:: [[openspec:focus-timer#Status bar item#Idle]]
    it("shows no timer while idle", async () => {
      const h = await boot({ Work: "- [ ] Write report" });
      expect(statusBar(h)).toBe("");
    });

    // @tg: verifies:: [[openspec:focus-timer#Status bar item#Turned off]]
    it("shows no timer with the setting off, while the header chip does", async () => {
      const h = await boot({ Work: "- [ ] Write report" }, { settings: { focusStatusBar: false } });
      await startFocus(h, "Write report");
      expect(statusBar(h)).toBe("");
      expect(chip(h)).toContain("25:00 · Write report");
    });

    // @tg: verifies:: [[openspec:focus-timer#Status bar item#Times over an hour]]
    it("shows hours, minutes and seconds from one hour on", async () => {
      const h = await boot({ Work: "- [ ] Write report" }, { settings: { focusMode: "stopwatch" } });
      await startFocus(h, "Write report");
      await h.advance(65 * MIN + 9_000);
      expect(statusBar(h)).toBe("1:05:09 · Write report");
    });

    // @tg: verifies:: [[openspec:focus-timer#Status bar item]]
    it("shortens long titles, marks a paused session and offers Pause, Stop and Skip break in its menu", async () => {
      const h = await boot({ Work: "- [ ] An unusually long task title that goes on and on" });
      await startFocus(h, "An unusually long task title that goes on and on");
      expect(statusBar(h)).toBe("25:00 · An unusually long task title…");
      await h.contextmenu(statusItem(h));
      expect(h.menu.titles()).toEqual(["Pause", "Stop"]);
      await h.chooseMenu("Pause");
      expect(statusBar(h)).toMatch(/^⏸ 25:00 · /);
      await h.contextmenu(statusItem(h));
      expect(h.menu.titles()).toEqual(["Resume", "Stop"]);
      await h.chooseMenu("Stop");
      expect(statusBar(h)).toBe("");
    });

    // @tg: verifies:: [[openspec:focus-timer#Status bar item#Today's progress comes back]]
    it("shows today's progress again once the session is stopped", async () => {
      const h = await boot({ Work: "- [ ] Write report 📅 2026-12-05\n- [x] done 📅 2026-12-05 ✅ 2026-12-05" }, { settings: { statusBarProgress: true } });
      expect(h.statusText).toBe("1/2 today");
      await startFocus(h, "Write report");
      expect(h.statusText).toBe("25:00 · Write report");
      await h.contextmenu(statusItem(h));
      await h.chooseMenu("Stop");
      expect(statusBar(h)).toBe("");
      expect(h.statusText).toBe("1/2 today");
    });
  });

  describe("timer outside the view", () => {
    // @tg: verifies:: [[openspec:focus-timer#Timer outside the view#View closed during a countdown]]
    it("ends and records a countdown while the view is closed", async () => {
      const h = await boot({ Work: "- [ ] Write report" });
      await startFocus(h, "Write report");
      await h.closeView();
      await h.advance(25 * MIN);
      expect(h.lines("Work")).toEqual(["- [ ] Write report [spent::25m]"]);
      expect(h.notices).toContain('Focus finished: 25m on "Write report"');
    });
  });

  describe("timer kept per device", () => {
    // @tg: verifies:: [[openspec:focus-timer#Timer kept per device#Restart during a pause]]
    it("keeps a paused countdown at 15:00 for the same task after a restart", async () => {
      const h = await boot({ Work: "- [ ] Write report\n- [ ] other" });
      await startFocus(h, "Write report");
      await h.advance(10 * MIN);
      await h.runCommand("Pause or resume focus");
      await h.advance(MIN);
      await h.restart();
      await h.advance(2 * MIN);
      expect(chip(h)).toContain("15:00 · Write report");
      expect(h.plugin.focus.display()!.paused).toBe(true);
      expect(h.store.find(h.plugin.focus.taskId!)!.task.title).toBe("Write report");
      expect(h.modals).toHaveLength(0);
    });

    // @tg: verifies:: [[openspec:focus-timer#Timer kept per device#No writes while running]]
    it("writes no vault file and no settings while a session runs", async () => {
      const h = await boot({ Work: "- [ ] Write report" });
      await startFocus(h, "Write report");
      const writes = h.vault.writes.length;
      const saves = h.data.saves;
      await h.advance(20 * MIN);
      expect(h.vault.writes.length).toBe(writes);
      expect(h.data.saves).toBe(saves);
      expect(h.app.__localStorage.has("quiet-tasks-focus")).toBe(true);
    });

    // @tg: verifies:: [[openspec:focus-timer#Timer kept per device#Another device]]
    it("shows nothing of a session on another device", async () => {
      const h = await boot({ Work: "- [ ] Write report" });
      await startFocus(h, "Write report");
      // The same vault and settings on a device whose local storage is its own
      h.app.__localStorage.clear();
      await h.restart();
      expect(h.$(".qx-focus-chip")).toBeNull();
      expect(h.plugin.focus.active).toBe(false);
    });
  });

  describe("return after a missed end", () => {
    // @tg: verifies:: [[openspec:focus-timer#Return after a missed end#Countdown ended while Obsidian was closed]]
    it("asks after a countdown ended while Obsidian was closed, and records nothing yet", async () => {
      const h = await boot({ Work: "- [ ] Write report" }, { now: "2026-12-19T09:00" });
      await startFocus(h, "Write report");
      await h.advance(10 * MIN);
      vi.setSystemTime(new Date("2026-12-19T11:00:00"));
      await h.restart();
      expect(h.modal.titleEl.textContent).toBe("While you were away");
      expect(h.modal.contentEl.textContent).toContain("Write report");
      const buttons = [...h.modal.contentEl.querySelectorAll("button")].map((b) => b.textContent);
      expect(buttons).toEqual(["Set time", "Discard", "Keep 25m"]);
      expect(h.lines("Work")).toEqual(["- [ ] Write report"]);
    });

    // @tg: verifies:: [[openspec:focus-timer#Return after a missed end#Keep the full session]]
    it("records the full length, dated at the session's start, without a break", async () => {
      const h = await boot({ Work: "- [ ] Write report" }, { now: "2026-12-19T09:00" });
      await startFocus(h, "Write report");
      await h.advance(10 * MIN);
      vi.setSystemTime(new Date("2026-12-19T11:00:00"));
      await h.restart();
      await h.click(h.byText("button", "Keep 25m", h.modal.contentEl));
      expect(h.lines("Work")).toEqual(["- [ ] Write report [spent::25m]"]);
      expect(logLines(h)).toEqual(["- 2026-12-19 09:00 25m [[Work]] Write report"]);
      expect(h.plugin.focus.active).toBe(false);
      expect(h.plugin.focus.state.count.n).toBe(1);
    });

    // @tg: verifies:: [[openspec:focus-timer#Return after a missed end#Set the time]]
    it("records the time entered with Set time", async () => {
      const h = await boot({ Work: "- [ ] Write report" });
      await startFocus(h, "Write report");
      jump(60 * MIN);
      await h.advance(1000);
      const input = h.modal.contentEl.querySelector<HTMLInputElement>(".qx-away-input")!;
      await h.type(input, "10m");
      await h.click(h.byText("button", "Set time", h.modal.contentEl));
      expect(h.lines("Work")).toEqual(["- [ ] Write report [spent::10m]"]);
      expect(h.modals).toHaveLength(0);
    });

    // @tg: verifies:: [[openspec:focus-timer#Return after a missed end#Discard]]
    it("records nothing on Discard", async () => {
      const h = await boot({ Work: "- [ ] Write report" });
      await startFocus(h, "Write report");
      jump(60 * MIN);
      await h.advance(1000);
      await h.click(h.byText("button", "Discard", h.modal.contentEl));
      expect(h.lines("Work")).toEqual(["- [ ] Write report"]);
      expect(h.plugin.focus.active).toBe(false);
      expect(h.vault.has(LOG)).toBe(false);
    });

    // @tg: verifies:: [[openspec:focus-timer#Return after a missed end#Phone was locked]]
    it("asks after the phone was locked past the end, and played no sound meanwhile", async () => {
      const was = Platform.isMobile;
      Platform.isMobile = true;
      try {
        const h = await boot({ Work: "- [ ] Write report" }, { coarse: true, width: 400 });
        await startFocus(h, "Write report");
        await h.advance(5 * MIN);
        jump(40 * MIN);
        await h.advance(1000);
        expect(h.modal.titleEl.textContent).toBe("While you were away");
        expect(h.fx.sounds).toBe(0);
        expect(h.app.__statusBar!.children).toHaveLength(0);
      } finally {
        Platform.isMobile = was;
      }
    });

    // @tg: verifies:: [[openspec:focus-timer#Return after a missed end#Stopwatch after a restart]]
    it("shows a stopwatch's running time with Keep running after a restart", async () => {
      const h = await boot({ Work: "- [ ] Write report" }, { now: "2026-12-19T09:00", settings: { focusMode: "stopwatch" } });
      await startFocus(h, "Write report");
      vi.setSystemTime(new Date("2026-12-19T12:12:00"));
      await h.restart();
      expect(h.modal.contentEl.textContent).toContain("3h12m");
      const buttons = [...h.modal.contentEl.querySelectorAll("button")].map((b) => b.textContent);
      expect(buttons).toEqual(["Set time", "Discard", "Keep running", "Keep 3h12m"]);
      await h.click(h.byText("button", "Keep running", h.modal.contentEl));
      await h.advance(MIN);
      expect(chip(h)).toContain("3:13:00 · Write report");
    });

    // @tg: verifies:: [[openspec:focus-timer#Return after a missed end#Countdown still running on return]]
    it("goes on with a countdown whose end has not passed, without asking", async () => {
      const h = await boot({ Work: "- [ ] Write report" }, { now: "2026-12-19T09:00" });
      await startFocus(h, "Write report");
      await h.advance(5 * MIN);
      vi.setSystemTime(new Date("2026-12-19T09:15:00"));
      await h.restart();
      expect(h.modals).toHaveLength(0);
      expect(chip(h)).toContain("10:00 · Write report");
    });

    // @tg: verifies:: [[openspec:focus-timer#Return after a missed end#Dialog closed without a choice]]
    it("leaves the session waiting when the dialog is closed, and offers it again from the chip", async () => {
      const h = await boot({ Work: "- [ ] Write report" });
      await startFocus(h, "Write report");
      jump(60 * MIN);
      await h.advance(1000);
      h.modal.close();
      await h.advance(MIN);
      expect(h.lines("Work")).toEqual(["- [ ] Write report"]);
      expect(h.modals).toHaveLength(0);
      const again = h.byText(".qx-focus-chip button", "While you were away…");
      await h.click(again);
      expect(h.modal.titleEl.textContent).toBe("While you were away");
      h.modal.close();
      expect(statusBar(h)).toContain("While you were away…");
      await h.click(statusItem(h));
      expect(h.modal.titleEl.textContent).toBe("While you were away");
    });

    // @tg: verifies:: [[openspec:focus-timer#Return after a missed end]]
    it("asks for a running stopwatch after a suspension of more than five minutes, not for a paused session", async () => {
      const h = await boot({ Work: "- [ ] Write report\n- [ ] other" }, { settings: { focusMode: "stopwatch" } });
      await startFocus(h, "Write report");
      jump(4 * MIN);
      await h.advance(1000);
      expect(h.modals).toHaveLength(0);
      jump(6 * MIN);
      await h.advance(1000);
      expect(h.modal.titleEl.textContent).toBe("While you were away");
      await h.click(h.byText("button", "Discard", h.modal.contentEl));
      await startFocus(h, "other");
      await h.runCommand("Pause or resume focus");
      jump(60 * MIN);
      await h.advance(1000);
      expect(h.modals).toHaveLength(0);
    });
  });

  describe("recording spent time", () => {
    // @tg: verifies:: [[openspec:focus-timer#Recording spent time#First session of a task]]
    it("adds the spent time to a line without one", async () => {
      const h = await boot({ Work: "- [ ] Write report 📅 2026-12-19" });
      await startFocus(h, "Write report");
      await h.advance(25 * MIN);
      expect(h.lines("Work")).toEqual(["- [ ] Write report 📅 2026-12-19 [spent::25m]"]);
    });

    // @tg: verifies:: [[openspec:focus-timer#Recording spent time#Added to earlier time]]
    it("adds to the time spent before", async () => {
      const h = await boot({ Work: "- [ ] Write report [spent::1h10m]" });
      await startFocus(h, "Write report");
      await h.advance(25 * MIN);
      expect(h.lines("Work")).toEqual(["- [ ] Write report [spent::1h35m]"]);
    });

    // @tg: verifies:: [[openspec:focus-timer#Recording spent time#File changed while the timer ran]]
    it("reads the file again before adding, keeping changes made on another device", async () => {
      const h = await boot({ Work: "- [ ] Write report" });
      await startFocus(h, "Write report");
      await h.advance(MIN);
      // Synced from another device, not yet seen by the plugin
      h.vault.setSilently("Projects/Tasks/Work.md", "# Work\n\n- [ ] Write report [spent::1h]\n- [ ] New\n");
      await h.advance(24 * MIN);
      expect(h.lines("Work")).toEqual(["- [ ] Write report [spent::1h25m]", "- [ ] New"]);
    });

    // @tg: verifies:: [[openspec:focus-timer#Recording spent time#Undo]]
    it("undoes the recording on the task line and keeps the focus log", async () => {
      const h = await boot({ Work: "- [ ] Write report" });
      await startFocus(h, "Write report");
      await h.advance(25 * MIN);
      expect(logLines(h)).toHaveLength(1);
      await h.press("z", { ctrl: true }, h.root);
      expect(h.lines("Work")).toEqual(["- [ ] Write report"]);
      expect(logLines(h)).toHaveLength(1);
    });
  });

  describe("finding the focused task", () => {
    // @tg: verifies:: [[openspec:focus-timer#Finding the focused task#Renamed in the drawer]]
    it("follows a rename in the drawer and records the time for the renamed task", async () => {
      const h = await boot({ Work: "- [ ] Write report" });
      await startFocus(h, "Write report");
      await h.click(line(h, "Write report"));
      await h.change(h.$(".qx-detail-title") as HTMLTextAreaElement, "Write annual report");
      expect(statusBar(h)).toBe("25:00 · Write annual report");
      await h.advance(5 * MIN);
      await h.runCommand("Stop focus");
      expect(h.lines("Work")).toEqual(["- [ ] Write annual report [spent::5m]"]);
    });

    // @tg: verifies:: [[openspec:focus-timer#Finding the focused task#Moved to another list]]
    it("records the time in the list a task was moved to", async () => {
      const h = await boot({ Inbox: "- [ ] a", Work: "" });
      await startFocus(h, "a");
      await h.contextmenu(line(h, "a"));
      await h.chooseMenu("Move to list", "Work");
      await h.advance(5 * MIN);
      await h.runCommand("Stop focus");
      expect(h.lines("Work")).toEqual(["- [ ] a [spent::5m]"]);
      expect(h.lines("Inbox")).toEqual([]);
    });

    // @tg: verifies:: [[openspec:focus-timer#Finding the focused task#Task renamed outside the plugin]]
    it("keeps the session in the focus log only when the task was renamed outside the plugin", async () => {
      const h = await boot({ Work: "- [ ] Write report" });
      await startFocus(h, "Write report");
      await h.advance(MIN);
      await h.vault.externalModify("Projects/Tasks/Work.md", "# Work\n\n- [ ] Draft the report\n");
      await h.advance(24 * MIN);
      expect(h.file("Work")).toBe("# Work\n\n- [ ] Draft the report\n");
      expect(logLines(h)).toEqual(["- 2026-12-05 10:00 25m [[Work]] Write report"]);
      expect(h.notices).toContain(`Couldn't find "Write report": 25m was added to the focus log only`);
    });

    // @tg: verifies:: [[openspec:focus-timer#Finding the focused task#Found by block id]]
    it("finds a task renamed outside the plugin by its block id", async () => {
      const h = await boot({ Work: "- [ ] Write report ^rep1" });
      await startFocus(h, "Write report");
      await h.advance(MIN);
      await h.vault.externalModify("Projects/Tasks/Work.md", "# Work\n\n- [ ] Draft the report ^rep1\n");
      await h.advance(24 * MIN);
      expect(h.lines("Work")).toEqual(["- [ ] Draft the report [spent::25m] ^rep1"]);
    });

    // @tg: verifies:: [[openspec:focus-timer#Finding the focused task]]
    it("finds the task by its list, title, date and created date after a restart", async () => {
      const h = await boot({ Work: "- [ ] other\n- [ ] Write report ➕ 2026-12-01 📅 2026-12-05" });
      await startFocus(h, "Write report");
      await h.restart();
      await h.advance(5 * MIN);
      await h.runCommand("Stop focus");
      expect(h.lines("Work")).toEqual(["- [ ] other", "- [ ] Write report ➕ 2026-12-01 📅 2026-12-05 [spent::5m]"]);
    });
  });

  describe("closing or deleting the focused task", () => {
    // @tg: verifies:: [[openspec:focus-timer#Closing or deleting the focused task#Complete the focused task]]
    it("stops the session and records its time with the completion, as one undo step", async () => {
      const h = await boot({ Work: "- [ ] Write report" }, { now: "2026-12-19T09:00" });
      await startFocus(h, "Write report");
      await h.advance(18 * MIN);
      await h.click(h.$(".qx-circle", h.row("Write report"))!);
      expect(h.lines("Work")).toEqual(["- [x] Write report [spent::18m] ✅ 2026-12-19"]);
      expect(h.plugin.focus.active).toBe(false);
      expect(logLines(h)).toEqual(["- 2026-12-19 09:00 18m [[Work]] Write report"]);
      await h.press("z", { ctrl: true }, h.root);
      expect(h.lines("Work")).toEqual(["- [ ] Write report"]);
    });

    // @tg: verifies:: [[openspec:focus-timer#Closing or deleting the focused task#Delete the focused task]]
    it("stops the session and keeps its time in the focus log only when the task is deleted", async () => {
      const h = await boot({ Work: "- [ ] Write report\n- [ ] other" });
      await startFocus(h, "Write report");
      await h.advance(18 * MIN);
      await h.contextmenu(line(h, "Write report"));
      await h.chooseMenu("Delete");
      expect(h.plugin.focus.active).toBe(false);
      expect(logLines(h)).toEqual(["- 2026-12-05 10:00 18m [[Work]] Write report"]);
      expect(h.lines("Work")).toEqual(["- [ ] other"]);
    });

    // @tg: verifies:: [[openspec:focus-timer#Closing or deleting the focused task]]
    it("records the time when the focused task is failed", async () => {
      const h = await boot({ Work: "- [ ] Write report" });
      await startFocus(h, "Write report");
      await h.advance(7 * MIN);
      await h.contextmenu(line(h, "Write report"));
      await h.chooseMenu("Mark failed");
      expect(h.lines("Work")).toEqual(["- [-] Write report [spent::7m] ❌ 2026-12-05"]);
      expect(h.plugin.focus.active).toBe(false);
    });
  });

  describe("focus log", () => {
    // @tg: verifies:: [[openspec:focus-timer#Focus log#Line of a session]]
    it("appends a line with date, start, length, list, title and tags", async () => {
      const h = await boot({ Work: "- [ ] Write report #client" }, { now: "2026-12-19T09:30" });
      await startFocus(h, "Write report");
      await h.advance(25 * MIN);
      expect(logLines(h).at(-1)).toBe("- 2026-12-19 09:30 25m [[Work]] Write report [tags::client]");
    });

    // @tg: verifies:: [[openspec:focus-timer#Focus log#Task without tags]]
    it("writes no tags field for a task without tags", async () => {
      const h = await boot({ Home: "- [ ] Pay rent" }, { now: "2026-12-19T14:05" });
      await startFocus(h, "Pay rent");
      await h.advance(10 * MIN);
      await h.runCommand("Stop focus");
      expect(logLines(h).at(-1)).toBe("- 2026-12-19 14:05 10m [[Home]] Pay rent");
    });

    // @tg: verifies:: [[openspec:focus-timer#Focus log#Subtask]]
    it("writes a subtask with its top-level task's title and tags", async () => {
      const h = await boot({ Work: "- [ ] Write report #client\n  - [ ] Outline" }, { now: "2026-12-19T10:00" });
      await h.click(h.$(".qx-chevron", h.row("Write report"))!);
      await startFocus(h, "Outline");
      await h.advance(25 * MIN);
      expect(logLines(h).at(-1)).toBe("- 2026-12-19 10:00 25m [[Work]] Write report › Outline [tags::client]");
      expect(h.lines("Work")).toEqual(["- [ ] Write report #client", "  - [ ] Outline [spent::25m]"]);
    });

    // @tg: verifies:: [[openspec:focus-timer#Focus log#Log file created]]
    it("creates the file with its heading when the first session is recorded", async () => {
      const h = await boot({ Work: "- [ ] Write report" });
      expect(h.vault.has(LOG)).toBe(false);
      await startFocus(h, "Write report");
      await h.advance(25 * MIN);
      expect(logText(h).startsWith("# Focus log\n")).toBe(true);
    });

    // @tg: verifies:: [[openspec:focus-timer#Focus log#Text added by the user]]
    it("only appends, keeps text added by the user and counts lines written by hand", async () => {
      const before = "# Focus log\n\nSome notes about my week.\n\n- 2026-12-18 16:00 45m [[Work]] Offline work\n";
      const h = await boot({ Work: "- [ ] Write report", [LOG]: before });
      await startFocus(h, "Write report");
      await h.advance(25 * MIN);
      expect(logText(h).startsWith(before)).toBe(true);
      expect(logLines(h)).toHaveLength(2);
      expect(h.store.focusEntries.filter((e) => e.date === "2026-12-18").map((e) => e.minutes)).toEqual([45]);
      expect(h.titles()).toEqual(["Write report"]);
    });

    // @tg: verifies:: [[openspec:focus-timer#Focus log#Session across midnight]]
    it("counts a session for the day it started on", async () => {
      const h = await boot({ Work: "- [ ] Write report" }, { now: "2026-12-19T23:40", settings: { focusMode: "stopwatch" } });
      await startFocus(h, "Write report");
      await h.advance(50 * MIN);
      await h.runCommand("Stop focus");
      expect(logLines(h).at(-1)).toBe("- 2026-12-19 23:40 50m [[Work]] Write report");
      expect(h.store.focusEntries.filter((e) => e.date === "2026-12-19").map((e) => e.minutes)).toEqual([50]);
    });

    // @tg: verifies:: [[openspec:focus-timer#Focus log]]
    it("reads the focus log again when it changes outside the plugin", async () => {
      const h = await boot({ Work: "- [ ] a", [LOG]: "# Focus log\n" });
      expect(h.store.focusEntries).toEqual([]);
      await h.vault.externalModify(LOG, "# Focus log\n\n- 2026-12-05 08:00 1h [[Work]] a\n");
      await h.advance(300);
      expect(h.store.focusEntries.map((e) => e.minutes)).toEqual([60]);
    });
  });
});
