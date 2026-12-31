// @vitest-environment jsdom
// UI tests for openspec/specs/what-now/spec.md (the "What now?" screen), and the parts of main-view, mobile, commands
// and settings it changes. Today is Tuesday 2026-12-22, 10:00, unless a test says otherwise.
import { describe, expect, it } from "vitest";
import { css, Harness, SetupOptions, setup, text } from "./harness";

const NOW = "2026-12-22T10:00";
const PHONE = { coarse: true, width: 400 };

async function boot(files: Record<string, string>, opts: SetupOptions = {}): Promise<Harness> {
  return setup({ files, now: NOW, ...opts, settings: { defaultSection: "day", ...(opts.settings ?? {}) } });
}

/** Open the screen with the header button */
async function openScreen(h: Harness) {
  await h.click(h.$(".qx-header .qx-whatnow-btn")!);
}

const screen = (h: Harness) => h.$(".qx-whatnow");
const title = (h: Harness) => text(h.$(".qx-wn-title"));
const why = (h: Harness) => text(h.$(".qx-wn-why"));
const message = (h: Harness) => text(h.$(".qx-wn-message"));
const btn = (h: Harness, cls: string) => h.$(`.qx-whatnow .${cls}`) as HTMLButtonElement;
const labels = (h: Harness, sel: string) => h.$$(sel).map((b) => text(b.querySelector(".qx-btn-label") ?? b));
const key = (h: Harness, k: string, mods = {}) => h.press(k, mods, h.root);

describe("what now", () => {
  describe("opening the screen", () => {
    // @tg: verifies:: [[openspec:what-now#Opening What now#Header button]]
    // @tg: verifies:: [[openspec:main-view#Header#What now button]]
    it("opens from the header button, right before + or last in the header", async () => {
      const h = await boot({ Home: "- [ ] Report 📅 2026-12-22" }, { settings: { defaultSection: "week" } });
      const right = h.$$(".qx-header .qx-header-right > *").map((el) => el.className);
      expect(right.indexOf("qx-btn qx-whatnow-btn")).toBe(right.findIndex((c) => c.startsWith("qx-header-add")) - 1);
      await openScreen(h);
      expect(screen(h)).not.toBeNull();
      expect(title(h)).toBe("Report");
      await h.click(h.byText(".qx-whatnow button", "Close"));
      for (const section of ["My day", "Matrix"]) {
        await h.click(h.railItem(section));
        expect(h.$(".qx-header .qx-whatnow-btn + .qx-header-add")).not.toBeNull();
      }
      await h.click(h.railItem("Statistics"));
      expect(h.$(".qx-header .qx-header-right > :last-child")?.className).toBe("qx-btn qx-whatnow-btn");
    });

    // @tg: verifies:: [[openspec:what-now#Opening What now#Command from a note]]
    // @tg: verifies:: [[openspec:commands#Commands and their ids#What now command]]
    it("opens the view from a note with the command", async () => {
      const h = await boot({ Home: "- [ ] Report 📅 2026-12-22" }, { open: false });
      expect(h.leaf).toBeNull();
      await h.runCommand("What now?");
      expect(h.app.workspace.activeLeaf).toBe(h.leaf);
      expect(title(h)).toBe("Report");
    });

    // @tg: verifies:: [[openspec:what-now#Opening What now#Pending edits are saved]]
    it("saves the drawer's pending edits and closes it", async () => {
      const h = await boot({ Home: "- [ ] Report 📅 2026-12-22" });
      await h.click(h.row("Report").querySelector(":scope > .qx-task-line")!);
      await h.type(h.$('[data-focus-key="note"]', h.detail!) as HTMLTextAreaElement, "call back");
      await h.pressHotkey("What now?");
      expect(h.lines("Home")).toEqual(["- [ ] Report 📅 2026-12-22", "  > call back"]);
      expect(h.ctx.selectedId).toBeNull();
      expect(screen(h)).not.toBeNull();
    });

    // @tg: verifies:: [[openspec:what-now#Opening What now#Board state is kept]]
    // @tg: verifies:: [[openspec:what-now#Candidate tasks#Board filters do not count]]
    it("keeps the section, the search and the batch selection, and ignores the board's filters", async () => {
      const h = await boot({ Home: "- [ ] a 📅 2026-12-22\n- [ ] invoice one\n- [ ] invoice two" }, { settings: { defaultSection: "all" } });
      h.ctx.query = "invoice";
      h.ctx.render();
      await h.click(h.button("Batch"));
      await h.click(h.row("invoice one").querySelector(":scope > .qx-task-line")!);
      await h.click(h.row("invoice two").querySelector(":scope > .qx-task-line")!);
      expect(h.ctx.batchIds.size).toBe(2);
      await openScreen(h);
      expect(title(h)).toBe("a");
      await h.click(h.byText(".qx-whatnow button", "Close"));
      expect(screen(h)).toBeNull();
      expect(h.ctx.section).toBe("all");
      expect(h.ctx.query).toBe("invoice");
      expect(h.ctx.batchMode).toBe(true);
      expect(h.ctx.batchIds.size).toBe(2);
    });

    // @tg: verifies:: [[openspec:main-view#Keyboard shortcuts#What now with W]]
    it("opens with W", async () => {
      const h = await boot({ Home: "- [ ] a 📅 2026-12-22" }, { settings: { defaultSection: "matrix" } });
      h.root.focus();
      await key(h, "w");
      expect(screen(h)).not.toBeNull();
    });
  });

  describe("the screen", () => {
    // @tg: verifies:: [[openspec:what-now#What now screen#One task and nothing else]]
    it("shows one task with its reason and buttons, and nothing of the board", async () => {
      const h = await boot({ Home: "- [ ] Report 📅 2026-12-22 [important::yes]\n- [ ] Tidy desk 📅 2026-12-22" }, { width: 1200 });
      await openScreen(h);
      expect(title(h)).toBe("Report");
      expect(why(h)).toBe("Important");
      expect(labels(h, ".qx-wn-actions .qx-btn")).toEqual(["Done", "Not now", "Later today", "Open", ""]);
      expect(h.$(".qx-wn-menu")).not.toBeNull();
      expect(h.$(".qx-wn-start-focus")).not.toBeNull();
      expect(h.byText(".qx-whatnow button", "Close")).toBeTruthy();
      // The screen covers the sidebar, the header and the board: none of them is part of it, and it names no count
      expect(screen(h)!.querySelector(".qx-rail, .qx-header, .qx-task")).toBeNull();
      expect(Number(css(screen(h)!).zIndex)).toBeGreaterThan(Number(css(h.$(".qx-header")!).zIndex));
      expect(text(screen(h))).not.toContain("Tidy desk");
      expect(text(screen(h))).not.toMatch(/\d+ tasks?/);
    });

    // @tg: verifies:: [[openspec:what-now#What now screen#Note and time]]
    it("shows the time and the note with its links", async () => {
      const h = await boot({ Home: "- [ ] Report 📅 2026-12-22 [estimate::2h] [spent::30m]\n  > see [[Q4 figures]]" });
      await openScreen(h);
      expect(text(h.$(".qx-wn-time"))).toBe("30m / 2h");
      expect(text(h.$(".qx-wn-note .qx-wikilink"))).toBe("Q4 figures");
    });

    // @tg: verifies:: [[openspec:what-now#What now screen#Task menu]]
    it("opens the task menu of My day from ⋯", async () => {
      const h = await boot({ Home: "- [ ] Report 📅 2026-12-22" }, { settings: { defaultSection: "all" } });
      await openScreen(h);
      await h.click(h.$(".qx-wn-menu")!);
      expect(h.menu.titles()).toEqual(expect.arrayContaining(["Move to tomorrow", "Move to shelf"]));
    });

    // @tg: verifies:: [[openspec:what-now#What now screen#Long note]]
    it("scrolls a long note inside the card, apart from the buttons", async () => {
      const note = Array.from({ length: 80 }, (_, i) => `  > line ${i}`).join("\n");
      const h = await boot({ Home: `- [ ] Report 📅 2026-12-22\n${note}` });
      await openScreen(h);
      // The note is in the scrolling part; the buttons are outside it
      expect(h.$(".qx-wn-scroll .qx-wn-note")).not.toBeNull();
      expect(h.$(".qx-wn-scroll .qx-wn-actions")).toBeNull();
      expect(h.$(".qx-wn-bottom .qx-wn-done")).not.toBeNull();
    });
  });

  describe("candidates", () => {
    // @tg: verifies:: [[openspec:what-now#Candidate tasks]]
    it("leave out blocked tasks whose blocker is open", async () => {
      const h = await boot({
        Home: "- [ ] a 📅 2026-12-22 [shelved::yes]\n- [ ] b 📅 2026-12-22 [waiting::Alice] [since::2026-12-20]\n- [ ] c 📅 2026-12-22 [blockedBy::[[Home#^abc123]]]\n- [ ] d 📅 2026-12-22\n- [ ] blocker ^abc123",
      });
      await openScreen(h);
      expect(title(h)).toBe("d");
      await h.click(btn(h, "qx-wn-not-now"));
      expect(message(h)).toBe("You skipped everything that is left today.");
    });

    // @tg: verifies:: [[openspec:what-now#Context chips#Choose a context on the screen]]
    it("follow a context chosen on the screen, which the sidebar keeps", async () => {
      const contexts = [
        { name: "Work", tags: [{ tag: "work", subtags: false }], color: "blue", icon: "layers" },
        { name: "Home", tags: [{ tag: "home", subtags: false }], color: "green", icon: "layers" },
      ];
      const h = await boot({ Home: "- [ ] a #work 📅 2026-12-22 [important::yes]\n- [ ] b #home 📅 2026-12-22" }, { settings: { contexts } });
      await openScreen(h);
      expect(title(h)).toBe("a");
      expect(h.$$(".qx-wn-context").map(text)).toEqual(["Work", "Home"]);
      await h.click(h.byText(".qx-wn-context", "Home"));
      expect(title(h)).toBe("b");
      await h.click(h.byText(".qx-whatnow button", "Close"));
      expect(h.settings.activeContext).toEqual({ kind: "context", name: "Home" });
    });

    // @tg: verifies:: [[openspec:what-now#Context chips#Chosen context is shown]]
    it("show the chosen context as the active chip", async () => {
      const contexts = [{ name: "Work", tags: [{ tag: "work", subtags: false }], color: "blue", icon: "layers" }];
      const h = await boot({ Home: "- [ ] a #work 📅 2026-12-22" }, { settings: { contexts, activeContext: { kind: "context", name: "Work" } } });
      await openScreen(h);
      expect(h.byText(".qx-wn-context", "Work").classList.contains("is-on")).toBe(true);
    });

    // @tg: verifies:: [[openspec:what-now#Context chips#Hidden context is shown]]
    it("mark a hidden context, which a click shows again", async () => {
      const contexts = [{ name: "Work", tags: [{ tag: "work", subtags: false }], color: "blue", icon: "layers" }];
      const settings = { contexts, activeContext: [{ kind: "context" as const, name: "Work", negated: true }] };
      const h = await boot({ Home: "- [ ] a #work 📅 2026-12-22 [important::yes]\n- [ ] b 📅 2026-12-22" }, { settings });
      await openScreen(h);
      expect(title(h)).toBe("b");
      const chip = h.byText(".qx-wn-context", "-Work");
      expect(chip.classList).toContain("is-negated");
      await h.click(chip);
      expect(h.settings.activeContext).toBeNull();
    });

    it("show no context chips without contexts", async () => {
      const h = await boot({ Home: "- [ ] a 📅 2026-12-22" });
      await openScreen(h);
      expect(h.$$(".qx-wn-context")).toHaveLength(0);
    });
  });

  describe("order and its reasons", () => {
    // @tg: verifies:: [[openspec:what-now#Suggested task#The shown task stays]]
    it("keeps the shown task when another one becomes due", async () => {
      const h = await boot({ Home: "- [ ] Tidy desk 📅 2026-12-22 [important::yes]\n- [ ] Call bank 📅 2026-12-22 ⏰ 15:00" }, { now: "2026-12-22T14:25" });
      await openScreen(h);
      expect(title(h)).toBe("Tidy desk");
      await h.advance(5 * 60_000);
      expect(title(h)).toBe("Tidy desk");
      await h.click(btn(h, "qx-wn-not-now"));
      expect(title(h)).toBe("Call bank");
    });

    // @tg: verifies:: [[openspec:settings#What now settings#Change the manual order setting]]
    it("follows a change of Day's manual order at once", async () => {
      const h = await boot({ Home: "- [ ] a 📅 2026-12-22 [order::1]\n- [ ] b 📅 2026-12-22 [order::2]\n- [ ] c 📅 2026-12-22 [important::yes] [order::3]" });
      await openScreen(h);
      expect(title(h)).toBe("c");
      // As the settings tab does: change the setting, save, then tell the views
      h.settings.whatNowManualOrder = "first";
      await h.plugin.saveSettings();
      h.store.trigger("update");
      await h.advance(0);
      expect(title(h)).toBe("a");
      expect(why(h)).toBe("First in your order");
    });
  });

  describe("Done", () => {
    // @tg: verifies:: [[openspec:what-now#Done#Complete and pause]]
    it("completes the task and pauses before the next one", async () => {
      const h = await boot({ Home: "- [ ] Report 📅 2026-12-22 [important::yes]\n- [ ] Tidy desk 📅 2026-12-22" });
      await openScreen(h);
      await h.click(btn(h, "qx-wn-done"));
      expect(h.lines("Home")[0]).toBe("- [x] Report 📅 2026-12-22 [important::yes] ✅ 2026-12-22");
      expect(message(h)).toBe("Done. Another?");
      expect(labels(h, ".qx-wn-actions .qx-btn")).toEqual(["Next", "That's enough", "Undo"]);
      await h.click(btn(h, "qx-wn-next-btn"));
      expect(title(h)).toBe("Tidy desk");
    });

    // @tg: verifies:: [[openspec:what-now#Done#Undo]]
    it("shows the task again after Undo or Ctrl+Z", async () => {
      const h = await boot({ Home: "- [ ] Report 📅 2026-12-22 [important::yes]\n- [ ] Tidy desk 📅 2026-12-22" });
      await openScreen(h);
      await h.click(btn(h, "qx-wn-done"));
      await h.click(btn(h, "qx-wn-undo"));
      expect(h.lines("Home")[0]).toBe("- [ ] Report 📅 2026-12-22 [important::yes]");
      expect(title(h)).toBe("Report");
      await h.click(btn(h, "qx-wn-done"));
      h.root.focus();
      await key(h, "z", { ctrl: true });
      expect(h.lines("Home")[0]).toBe("- [ ] Report 📅 2026-12-22 [important::yes]");
      expect(title(h)).toBe("Report");
    });

    // @tg: verifies:: [[openspec:what-now#Done#Repeating task]]
    it("creates the next occurrence of a repeating task, which is not suggested today", async () => {
      const h = await boot({ Home: "- [ ] Review 📅 2026-12-22 🔁 every week" });
      await openScreen(h);
      await h.click(btn(h, "qx-wn-done"));
      expect(h.lines("Home")).toEqual(["- [x] Review 📅 2026-12-22 🔁 every week ✅ 2026-12-22", "- [ ] Review 📅 2026-12-29 🔁 every week"]);
      await h.click(btn(h, "qx-wn-next-btn"));
      expect(message(h)).toBe("Nothing left for today.");
    });

    // @tg: verifies:: [[openspec:what-now#Done#That's enough]]
    it("closes with That's enough", async () => {
      const h = await boot({ Home: "- [ ] Report 📅 2026-12-22" }, { settings: { defaultSection: "matrix" } });
      await openScreen(h);
      await h.click(btn(h, "qx-wn-done"));
      await h.click(btn(h, "qx-wn-enough"));
      expect(screen(h)).toBeNull();
      expect(h.ctx.section).toBe("matrix");
    });
  });

  describe("skipping", () => {
    // @tg: verifies:: [[openspec:what-now#Not now#Skip a task]]
    // @tg: verifies:: [[openspec:what-now#Skips are remembered#No block id is written]]
    it("shows the next task and changes no file", async () => {
      const md = "- [ ] Report 📅 2026-12-22 [important::yes]\n- [ ] Tidy desk 📅 2026-12-22";
      const h = await boot({ Home: md });
      await openScreen(h);
      await h.click(btn(h, "qx-wn-not-now"));
      expect(title(h)).toBe("Tidy desk");
      expect(h.lines("Home")).toEqual(md.split("\n"));
      expect(h.store.canUndo).toBe(false);
      await h.click(h.byText(".qx-whatnow button", "Close"));
      expect(h.queryRow("Report")).not.toBeNull();
    });

    // @tg: verifies:: [[openspec:what-now#Not now#Skipped for the day]]
    it("keeps a task skipped with Not now out for the rest of the day", async () => {
      const h = await boot({ Home: "- [ ] Report 📅 2026-12-22 [important::yes]\n- [ ] Tidy desk 📅 2026-12-22" });
      await openScreen(h);
      await h.click(btn(h, "qx-wn-not-now"));
      await h.click(h.byText(".qx-whatnow button", "Close"));
      await h.advance(6 * 3600_000);
      await openScreen(h);
      expect(title(h)).toBe("Tidy desk");
    });

    // @tg: verifies:: [[openspec:what-now#Not now#Back the next day]]
    // @tg: verifies:: [[openspec:what-now#Skips are remembered#Forgotten on a new day]]
    it("forgets the skips on the next day", async () => {
      const h = await boot({ Home: "- [ ] Report 📅 2026-12-22 [important::yes]\n- [ ] Tidy desk 📅 2026-12-22" }, { now: "2026-12-22T22:00" });
      await openScreen(h);
      await h.click(btn(h, "qx-wn-not-now"));
      expect(h.saved.whatNowSkips.skips).toHaveLength(1);
      await h.click(h.byText(".qx-whatnow button", "Close"));
      await h.advance(3 * 3600_000);
      expect(h.saved.whatNowSkips).toEqual({ day: "2026-12-23", skips: [] });
      await openScreen(h);
      expect(title(h)).toBe("Report");
    });

    // @tg: verifies:: [[openspec:what-now#Later today#Back after two hours]]
    it("keeps a task out for two hours with Later today", async () => {
      const md = "- [ ] Report 📅 2026-12-22 [important::yes]\n- [ ] Tidy desk 📅 2026-12-22";
      const h = await boot({ Home: md });
      await openScreen(h);
      await h.click(btn(h, "qx-wn-later"));
      expect(title(h)).toBe("Tidy desk");
      expect(h.lines("Home")).toEqual(md.split("\n"));
      await h.click(h.byText(".qx-whatnow button", "Close"));
      await h.advance(90 * 60_000);
      await openScreen(h);
      expect(title(h)).toBe("Tidy desk");
      await h.click(h.byText(".qx-whatnow button", "Close"));
      await h.advance(35 * 60_000);
      await openScreen(h);
      expect(title(h)).toBe("Report");
    });

    // @tg: verifies:: [[openspec:what-now#Skips are remembered#Kept after a restart]]
    it("keeps skips after a restart on the same day", async () => {
      const h = await boot({ Home: "- [ ] Report 📅 2026-12-22 [important::yes]\n- [ ] Tidy desk 📅 2026-12-22" });
      await openScreen(h);
      await h.click(btn(h, "qx-wn-not-now"));
      await h.restart();
      expect(screen(h)).toBeNull();
      await openScreen(h);
      expect(title(h)).toBe("Tidy desk");
    });

    // @tg: verifies:: [[openspec:what-now#Skips are remembered#Renamed task]]
    it("offers a renamed task again", async () => {
      const h = await boot({ Home: "- [ ] Report 📅 2026-12-22 [important::yes]\n- [ ] Tidy desk 📅 2026-12-22" });
      await openScreen(h);
      await h.click(btn(h, "qx-wn-not-now"));
      await h.store.update(h.store.lists[0].tasks[0].id, { title: "Annual report" });
      await h.advance(0);
      await h.click(h.byText(".qx-whatnow button", "Close"));
      await openScreen(h);
      expect(title(h)).toBe("Annual report");
    });

    // @tg: verifies:: [[openspec:settings#What now settings]]
    it("are saved in the settings file, but not shown in the settings tab", async () => {
      const h = await boot({ Home: "- [ ] Report 📅 2026-12-22" });
      await openScreen(h);
      await h.click(btn(h, "qx-wn-not-now"));
      expect(h.saved.whatNowSkips).toEqual({ day: "2026-12-22", skips: [{ list: "Home", title: "Report", due: "2026-12-22", createdAt: null, until: null }] });
    });
  });

  describe("subtasks", () => {
    // @tg: verifies:: [[openspec:what-now#Subtasks on the screen#Next step]]
    it("marks the first open subtask as the next step and ticks subtasks", async () => {
      const h = await boot({ Home: "- [ ] Paint the hall 📅 2026-12-22\n  - [x] Buy paint\n  - [ ] Tape edges\n  - [ ] Paint wall" });
      await openScreen(h);
      expect(h.$$(".qx-wn-subtasks:not(.is-completed) .qx-wn-subtask-title").map(text)).toEqual(["Tape edges", "Paint wall"]);
      expect(text(h.$(".qx-wn-subtask.is-next .qx-wn-subtask-title"))).toBe("Tape edges");
      expect(text(h.$(".qx-wn-next"))).toBe("Next step");
      expect(text(h.$(".qx-wn-completed-toggle"))).toBe("Completed subtasks (1)");
      await h.click(h.$(".qx-wn-subtask.is-next input")!);
      expect(h.lines("Home")[2]).toMatch(/^ {2}- \[x\] Tape edges/);
      expect(text(h.$(".qx-wn-subtask.is-next .qx-wn-subtask-title"))).toBe("Paint wall");
      expect(title(h)).toBe("Paint the hall");
    });
  });

  describe("focus", () => {
    // @tg: verifies:: [[openspec:what-now#Focus from the screen#Start focus]]
    it("starts a session on the task and shows its time on the screen", async () => {
      const h = await boot({ Home: "- [ ] Report 📅 2026-12-22" });
      await openScreen(h);
      await h.click(btn(h, "qx-wn-start-focus"));
      expect(h.plugin.focus.taskId).toBe(h.store.lists[0].tasks[0].id);
      expect(screen(h)).not.toBeNull();
      expect(h.$(".qx-wn-focus .qx-focus-clock")).not.toBeNull();
      expect(h.$(".qx-wn-focus .qx-focus-title")).toBeNull();
      expect(labels(h, ".qx-wn-focus .qx-btn")).toEqual(["Pause", "Stop"]);
    });

    // @tg: verifies:: [[openspec:what-now#Focus from the screen#Done ends the session]]
    it("records the session's time when Done completes the task", async () => {
      const h = await boot({ Home: "- [ ] Report 📅 2026-12-22" });
      await openScreen(h);
      await h.click(btn(h, "qx-wn-start-focus"));
      await h.advance(10 * 60_000);
      await h.click(btn(h, "qx-wn-done"));
      expect(h.lines("Home")[0]).toMatch(/^- \[x\] Report 📅 2026-12-22 .*\[spent::10m\]/);
      expect(h.plugin.focus.taskId).toBeNull();
    });
  });

  describe("time hint", () => {
    // @tg: verifies:: [[openspec:what-now#Time hint#Too long for the hint]]
    it("leaves out tasks that are too long until the hint is cleared", async () => {
      const h = await boot({ Home: "- [ ] Report 📅 2026-12-22 [important::yes] [estimate::2h]\n- [ ] Call bank 📅 2026-12-22 [estimate::10m]" });
      await openScreen(h);
      expect(h.$$(".qx-wn-hint").map(text)).toEqual(["15 min", "1 hour", "An afternoon"]);
      expect(title(h)).toBe("Report");
      await h.click(h.byText(".qx-wn-hint", "15 min"));
      expect(title(h)).toBe("Call bank");
      expect(why(h)).toBe("Fits 15 min");
      await h.click(h.byText(".qx-wn-hint", "15 min"));
      expect(title(h)).toBe("Report");
    });

    // @tg: verifies:: [[openspec:what-now#Time hint#Not kept]]
    it("is not kept when the screen closes", async () => {
      const h = await boot({ Home: "- [ ] a 📅 2026-12-22" });
      await openScreen(h);
      await h.click(h.byText(".qx-wn-hint", "15 min"));
      await h.click(h.byText(".qx-whatnow button", "Close"));
      await openScreen(h);
      expect(h.$$(".qx-wn-hint.is-on")).toHaveLength(0);
    });

    // @tg: verifies:: [[openspec:settings#What now settings#Add a duration tag]]
    it("uses the duration tags of the settings", async () => {
      const md = "- [ ] Report 📅 2026-12-22 [important::yes] [estimate::2h]\n- [ ] Quick one #quick 📅 2026-12-22";
      const h = await boot({ Home: md }, { settings: { durationTags: [{ tag: "#quick", minutes: 10 }] } });
      await openScreen(h);
      await h.click(h.byText(".qx-wn-hint", "15 min"));
      expect(title(h)).toBe("Quick one");
      expect(why(h)).toBe("Fits 15 min");
      expect(h.lines("Home")).toEqual(md.split("\n"));
    });
  });

  describe("nothing to suggest", () => {
    // @tg: verifies:: [[openspec:what-now#Nothing to suggest#Nothing left]]
    it("says nothing is left and offers Unscheduled", async () => {
      const h = await boot({ Home: "- [x] a 📅 2026-12-22\n- [ ] Read book" });
      await openScreen(h);
      expect(message(h)).toBe("Nothing left for today.");
      expect(labels(h, ".qx-wn-actions .qx-btn")).toEqual(["Pull something from Unscheduled", "Close"]);
    });

    // @tg: verifies:: [[openspec:what-now#Nothing to suggest#Everything skipped]]
    it("says everything was skipped and starts over", async () => {
      const h = await boot({ Home: "- [ ] a 📅 2026-12-22\n- [ ] b 📅 2026-12-22" });
      await openScreen(h);
      await h.click(btn(h, "qx-wn-not-now"));
      await h.click(btn(h, "qx-wn-not-now"));
      expect(message(h)).toBe("You skipped everything that is left today.");
      await h.click(h.button("Start over"));
      expect(title(h)).toBe("a");
    });

    // @tg: verifies:: [[openspec:what-now#Nothing to suggest#Only blocked tasks left]]
    it("says everything left is blocked or waiting", async () => {
      const h = await boot({ Home: "- [ ] a 📅 2026-12-22 [waiting::Alice]" });
      await openScreen(h);
      expect(message(h)).toBe("Everything left today is blocked or waiting.");
    });

    // @tg: verifies:: [[openspec:what-now#Nothing to suggest#Nothing fits]]
    it("says nothing fits the hint and offers Any length", async () => {
      const h = await boot({ Home: "- [ ] a 📅 2026-12-22 [estimate::2h]" });
      await openScreen(h);
      await h.click(h.byText(".qx-wn-hint", "15 min"));
      expect(message(h)).toBe("Nothing fits 15 min.");
      await h.click(h.button("Any length"));
      expect(title(h)).toBe("a");
    });

    // @tg: verifies:: [[openspec:what-now#Nothing to suggest#Empty context]]
    it("says the chosen context is empty and offers All contexts", async () => {
      const contexts = [{ name: "Work", tags: [{ tag: "work", subtags: false }], color: "blue", icon: "layers" }];
      const h = await boot({ Home: "- [ ] b #home 📅 2026-12-22" }, { settings: { contexts, activeContext: { kind: "context", name: "Work" } } });
      await openScreen(h);
      expect(message(h)).toBe("Nothing left in Work today.");
      await h.click(h.button("All contexts"));
      expect(title(h)).toBe("b");
      expect(h.settings.activeContext).toBeNull();
    });
  });

  describe("suggestions from Unscheduled", () => {
    // @tg: verifies:: [[openspec:what-now#Suggestions from Unscheduled#Pull a task]]
    it("suggests an unscheduled task and gives it today's date", async () => {
      const h = await boot({ Home: "- [ ] Read book\n- [ ] Renew passport [important::yes]" });
      await openScreen(h);
      await h.click(h.button("Pull something from Unscheduled"));
      expect(title(h)).toBe("Renew passport");
      expect(why(h)).toBe("Unscheduled · Important");
      expect(labels(h, ".qx-wn-actions .qx-btn")).toEqual(["Do today", "Not now", "Open", ""]);
      await h.click(btn(h, "qx-wn-do-today"));
      expect(h.lines("Home")[1]).toBe("- [ ] Renew passport 📅 2026-12-22 [important::yes]");
      expect(title(h)).toBe("Renew passport");
      expect(labels(h, ".qx-wn-actions .qx-btn")).toEqual(["Done", "Not now", "Later today", "Open", ""]);
    });

    it("shows Nothing left for today again without a further unscheduled task", async () => {
      const h = await boot({ Home: "- [ ] Read book" });
      await openScreen(h);
      await h.click(h.button("Pull something from Unscheduled"));
      await h.click(btn(h, "qx-wn-not-now"));
      expect(message(h)).toBe("Nothing left for today.");
      expect(h.queryByText(".qx-whatnow button", "Pull something from Unscheduled")).toBeNull();
    });
  });

  describe("opening the task", () => {
    // @tg: verifies:: [[openspec:what-now#Opening the task from the screen#Open and return]]
    it("opens the drawer above the screen and returns to the task with its changes", async () => {
      const h = await boot({ Home: "- [ ] Report 📅 2026-12-22\n- [ ] Tidy desk 📅 2026-12-22" });
      await openScreen(h);
      await h.click(btn(h, "qx-wn-open"));
      expect(h.$(".qx-whatnow > .qx-detail")).not.toBeNull();
      const t = h.$('[data-focus-key="title"]', h.detail!) as HTMLTextAreaElement;
      await h.type(t, "Annual report");
      await h.click(h.$(".qx-whatnow > .qx-drawer-backdrop")!);
      expect(h.detail).toBeNull();
      expect(title(h)).toBe("Annual report");
    });

    // @tg: verifies:: [[openspec:what-now#Opening the task from the screen#Moved away]]
    it("shows the next task after the task was moved to tomorrow", async () => {
      const h = await boot({ Home: "- [ ] Report 📅 2026-12-22 [important::yes]\n- [ ] Tidy desk 📅 2026-12-22" });
      await openScreen(h);
      await h.click(h.$(".qx-wn-menu")!);
      await h.chooseMenu("Move to tomorrow");
      expect(h.lines("Home")[0]).toBe("- [ ] Report 📅 2026-12-23 [important::yes] [postponed::1]");
      expect(title(h)).toBe("Tidy desk");
    });
  });

  describe("keys", () => {
    // @tg: verifies:: [[openspec:what-now#Keys on the screen#Keyboard only]]
    it("answers with →, Space and Enter", async () => {
      const h = await boot({ Home: "- [ ] Report 📅 2026-12-22 [important::yes]\n- [ ] Tidy desk 📅 2026-12-22" });
      await openScreen(h);
      h.root.focus();
      await key(h, "ArrowRight");
      expect(title(h)).toBe("Tidy desk");
      await key(h, " ");
      expect(h.lines("Home")[1]).toMatch(/^- \[x\] Tidy desk/);
      await key(h, "Enter");
      expect(message(h)).toBe("You skipped everything that is left today.");
    });

    it("answers with L, F and Enter", async () => {
      const h = await boot({ Home: "- [ ] Report 📅 2026-12-22 [important::yes]\n- [ ] Tidy desk 📅 2026-12-22" });
      await openScreen(h);
      h.root.focus();
      await key(h, "l");
      expect(title(h)).toBe("Tidy desk");
      await key(h, "f");
      expect(h.plugin.focus.taskId).toBe(h.store.lists[0].tasks[1].id);
      await key(h, "Enter");
      expect(h.$(".qx-whatnow > .qx-detail")).not.toBeNull();
    });

    // @tg: verifies:: [[openspec:what-now#Keys on the screen#Board keys are off]]
    it("leaves the board's keys off", async () => {
      const h = await boot({ Home: "- [ ] Report 📅 2026-12-22" });
      await openScreen(h);
      h.root.focus();
      await key(h, "n");
      expect(h.modals).toHaveLength(0);
      await key(h, "ArrowDown");
      expect(h.ctx.selectedId).toBeNull();
      const before = h.clipboard.text;
      await h.clipboardEvent("copy", h.root);
      expect(h.clipboard.text).toBe(before);
    });

    it("ignores keys typed with an input method editor", async () => {
      const h = await boot({ Home: "- [ ] Report 📅 2026-12-22\n- [ ] Tidy desk 📅 2026-12-22" });
      await openScreen(h);
      h.root.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true, isComposing: true }));
      await h.advance(0);
      expect(title(h)).toBe("Report");
    });

    // @tg: verifies:: [[openspec:what-now#Keys on the screen#Tooltips]]
    it("names the keys in the tooltips", async () => {
      const h = await boot({ Home: "- [ ] Report 📅 2026-12-22" });
      await openScreen(h);
      const tip = (cls: string) => btn(h, cls).getAttribute("aria-label");
      expect(["qx-wn-done", "qx-wn-not-now", "qx-wn-later", "qx-wn-open", "qx-wn-start-focus", "qx-wn-close"].map(tip)).toEqual([
        "Done (Space)",
        "Not now (→)",
        "Later today (L)",
        "Open (Enter)",
        "Start focus (F)",
        "Close (Esc)",
      ]);
    });

    // @tg: verifies:: [[openspec:main-view#Shortcuts in tooltips#What now button names its key and hotkey]]
    it("names W and the user's hotkey on the header button", async () => {
      const h = await boot({ Home: "" }, { hotkeys: { "open-what-now": ["Alt+W"] } });
      expect(h.$(".qx-header .qx-whatnow-btn")!.getAttribute("aria-label")).toBe("What now? (W, Alt+W)");
    });
  });

  describe("leaving the screen", () => {
    // @tg: verifies:: [[openspec:what-now#Leaving the screen#Escape]]
    // @tg: verifies:: [[openspec:main-view#Escape key#Escape closes What now before anything on the board]]
    it("closes with Escape before batch mode and the search", async () => {
      const h = await boot({ Home: "- [ ] a\n- [ ] b" }, { settings: { defaultSection: "matrix" } });
      await h.click(h.button("Batch"));
      h.ctx.batchSelectionForEdit().add(h.store.lists[0].tasks[0].id);
      h.ctx.query = "a";
      h.ctx.render();
      await openScreen(h);
      h.root.focus();
      await key(h, "Escape");
      expect(screen(h)).toBeNull();
      expect(h.ctx.section).toBe("matrix");
      expect(h.ctx.batchMode).toBe(true);
      expect(h.ctx.query).toBe("a");
    });

    // @tg: verifies:: [[openspec:what-now#Leaving the screen#Escape with the drawer open]]
    it("closes the drawer first, then the screen", async () => {
      const h = await boot({ Home: "- [ ] Report 📅 2026-12-22" });
      await openScreen(h);
      await h.click(btn(h, "qx-wn-open"));
      h.root.focus();
      await key(h, "Escape");
      expect(h.detail).toBeNull();
      expect(screen(h)).not.toBeNull();
      await key(h, "Escape");
      expect(screen(h)).toBeNull();
    });

    // @tg: verifies:: [[openspec:what-now#Leaving the screen#Section command]]
    it("closes when a section is opened by a command", async () => {
      const h = await boot({ Home: "- [ ] Report 📅 2026-12-22" });
      await openScreen(h);
      await h.runCommand("Open My week");
      expect(screen(h)).toBeNull();
      expect(h.ctx.section).toBe("week");
    });

    it("is not shown again when the view is opened again", async () => {
      const h = await boot({ Home: "- [ ] Report 📅 2026-12-22" });
      await openScreen(h);
      await h.closeView();
      await h.openView();
      expect(screen(h)).toBeNull();
    });
  });

  describe("phones", () => {
    // @tg: verifies:: [[openspec:what-now#What now on phones#Screen on a phone]]
    // @tg: verifies:: [[openspec:mobile#Mobile overflow menu#What now from the menu]]
    it("opens from the first entry of ⋯ with Back at the top", async () => {
      const h = await boot({ Home: "- [ ] Report 📅 2026-12-22" }, { ...PHONE, settings: { defaultSection: "matrix" } });
      await h.click(h.$(".qx-mobile-more-btn")!);
      expect(h.menu.titles()[0]).toBe("What now?");
      await h.chooseMenu("What now?");
      expect(screen(h)!.classList.contains("is-phone")).toBe(true);
      expect(text(h.$(".qx-wn-back"))).toBe("‹ Back");
      expect(h.queryByText(".qx-whatnow button", "Close")).toBeNull();
      expect(labels(h, ".qx-wn-actions .qx-btn").slice(0, 4)).toEqual(["Done", "Not now", "Later today", "Open"]);
      await h.click(h.$(".qx-wn-back")!);
      expect(screen(h)).toBeNull();
    });

    // @tg: verifies:: [[openspec:what-now#What now on phones#Back from the drawer]]
    it("returns from the drawer to the screen with Back", async () => {
      const h = await boot({ Home: "- [ ] Report 📅 2026-12-22" }, PHONE);
      await h.click(h.$(".qx-mobile-more-btn")!);
      await h.chooseMenu("What now?");
      await h.click(btn(h, "qx-wn-open"));
      await h.click(h.byText(".qx-detail button", "‹ Back"));
      expect(h.detail).toBeNull();
      expect(title(h)).toBe("Report");
    });
  });
});
