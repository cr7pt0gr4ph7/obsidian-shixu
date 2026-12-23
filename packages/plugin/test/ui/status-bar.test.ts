// @vitest-environment jsdom
// UI tests for openspec/specs/status-bar/spec.md
import { describe, expect, it } from "vitest";
import { Platform } from "obsidian";
import type { Harness } from "./harness";
import { settle, setup } from "./harness";
import type { TaskContext } from "../../src/features/contexts/contexts";

const NOW = "2026-12-21T10:00"; // a Monday
const T = "📅 2026-12-21";
const done = (title: string) => `- [x] ${title} ${T} ✅ 2026-12-21`;
const open = (title: string) => `- [ ] ${title} ${T}`;
const WORK: TaskContext = { name: "Work", tags: [{ tag: "work", includeSubtags: true }], color: "blue", icon: "briefcase" };

/** 8 tasks on today, 3 of them completed */
const EIGHT = [...["d1", "d2", "d3"].map(done), ...["o1", "o2", "o3", "o4", "o5"].map(open)].join("\n");

async function boot(files: Record<string, string>, opts: Parameters<typeof setup>[0] = {}) {
  const h = await setup({ now: NOW, open: false, files, ...opts });
  // The lists load once the workspace is ready
  await settle();
  return h;
}

const isPanelOpen = (h: Harness) => h.panelLeaf !== null;

describe("status bar", () => {
  describe("today's progress", () => {
    // @tg: verifies:: [[openspec:status-bar#Today's progress in the status bar#Count]]
    // @tg: verifies:: [[openspec:status-bar#Today's progress in the status bar#Without any Quiet Tasks view]]
    it("reads done/total today once the lists are loaded, without any view open", async () => {
      const h = await boot({ Home: EIGHT });
      expect(h.app.workspace.leaves).toHaveLength(0);
      expect(h.statusText).toBe("3/8 today");
    });

    // @tg: verifies:: [[openspec:status-bar#Today's progress in the status bar#Failed tasks are left out of the total]]
    it("leaves failed tasks out of the total", async () => {
      const h = await boot({ Home: [done("a"), `- [-] b ${T} ❌ 2026-12-21`, open("c"), open("d")].join("\n") });
      expect(h.statusText).toBe("1/3 today");
    });

    // @tg: verifies:: [[openspec:status-bar#Today's progress in the status bar#All done]]
    it("reads done/total ✓ when every task is completed", async () => {
      const h = await boot({ Home: Array.from({ length: 8 }, (_, i) => done(`d${i}`)).join("\n") });
      expect(h.statusText).toBe("8/8 ✓");
    });

    // @tg: verifies:: [[openspec:status-bar#Today's progress in the status bar#No tasks today]]
    it("shows no item on a day without tasks", async () => {
      const h = await boot({ Home: "- [ ] later 📅 2026-12-24" });
      expect(h.statusBar).toBeNull();
    });

    // @tg: verifies:: [[openspec:status-bar#Today's progress in the status bar#No count without anything to count]]
    it("hides the 0/0 count but keeps the next timed task and the overdue count", async () => {
      const wait = "[waiting::Bob]";
      const h = await boot({ Home: [`- [ ] Call Anna ${T} ⏰ 14:30 ${wait}`, `- [ ] b 📅 2026-12-18 ${wait}`].join("\n") }, { settings: { autoPostpone: false } });
      expect(h.statusText).toBe("14:30 Call Anna · 1 overdue");
      const next = await boot({ Home: `- [ ] Call Anna ${T} ⏰ 14:30 ${wait}` });
      expect(next.statusText).toBe("14:30 Call Anna");
      const overdue = await boot({ Home: `- [ ] b 📅 2026-12-18 ${wait}` }, { settings: { autoPostpone: false } });
      expect(overdue.statusText).toBe("1 overdue");
      const nothing = await boot({ Home: `- [ ] b ${T} ${wait}` });
      expect(nothing.statusBar).toBeNull();
    });

    it("leaves out shelved tasks and counts overdue open tasks, as My day does", async () => {
      const h = await boot({ Home: [open("a"), `- [ ] b ${T} [shelved::yes]`, "- [ ] c 📅 2026-12-18"].join("\n") }, { settings: { autoPostpone: false } });
      expect(h.statusText).toBe("0/2 today · 1 overdue");
    });

    // @tg: verifies:: [[openspec:status-bar#Today's progress in the status bar#Chosen context]]
    it("counts only the tasks of the chosen context", async () => {
      const work = [done("w1 #work"), done("w2 #work"), open("w3 #work"), open("w4 #work"), open("w5 #work")];
      const h = await boot({ Home: [...work, open("x"), open("y"), open("z")].join("\n") }, { settings: { contexts: [WORK], activeContext: { kind: "context", name: "Work" } } });
      expect(h.statusText).toBe("2/5 today");
    });

    // @tg: verifies:: [[openspec:status-bar#Today's progress in the status bar#Turned off]]
    // @tg: verifies:: [[openspec:settings#Today panel and status bar settings#Group in the settings tab]]
    it("disappears at once when the setting is turned off, and comes back when it is turned on", async () => {
      const h = await boot({ Home: EIGHT });
      const tab = h.app.__settingTabs[0] as unknown as { setControlValue(k: string, v: unknown): Promise<void>; getControlValue(k: string): unknown };
      expect(tab.getControlValue("statusBarProgress")).toBe(true);
      expect(tab.getControlValue("statusBarClick")).toBe("panel");
      await tab.setControlValue("statusBarProgress", false);
      expect(h.statusBar).toBeNull();
      expect(h.saved.statusBarProgress).toBe(false);
      await tab.setControlValue("statusBarProgress", true);
      expect(h.statusText).toBe("3/8 today");
    });

    it("has the tooltip of the progress bar of My day", async () => {
      const h = await boot({ Home: EIGHT });
      const tip = h.statusBar!.getAttribute("aria-label");
      await h.openView();
      expect(tip).toBe(h.$(".qx-day-progress")!.getAttribute("aria-label"));
    });

    it("adds no item on phones", async () => {
      Platform.isMobile = true;
      try {
        const h = await boot({ Home: EIGHT });
        expect(h.app.__statusBar!.querySelector(".qx-status-bar")).toBeNull();
      } finally {
        Platform.isMobile = false;
      }
    });
  });

  describe("next timed task", () => {
    const TIMED = [`- [ ] Standup ${T} ⏰ 09:30`, `- [ ] Call Anna ${T} ⏰ 14:30`, `- [ ] Gym ${T} ⏰ 18:00`].join("\n");

    // @tg: verifies:: [[openspec:status-bar#Next timed task in the status bar#Next timed task]]
    it("names the open task with the earliest time not passed yet", async () => {
      const h = await boot({ Home: TIMED });
      expect(h.statusText).toBe("0/3 today · 14:30 Call Anna");
    });

    // @tg: verifies:: [[openspec:status-bar#Next timed task in the status bar#Time passes]]
    it("names the next one within a minute once the time has passed", async () => {
      const h = await boot({ Home: TIMED }, { now: "2026-12-21T14:30" });
      expect(h.statusText).toBe("0/3 today · 14:30 Call Anna");
      await h.advance(60000);
      expect(h.statusText).toBe("0/3 today · 18:00 Gym");
    });

    // @tg: verifies:: [[openspec:status-bar#Next timed task in the status bar#Timed task completed]]
    it("names the next open timed task once the named one is completed", async () => {
      const h = await boot({ Home: TIMED });
      await h.store.toggle(h.store.lists[0].tasks[1].id);
      await settle();
      expect(h.statusText).toBe("1/3 today · 18:00 Gym");
      await h.store.toggle(h.store.lists[0].tasks[2].id);
      await settle();
      expect(h.statusText).toBe("2/3 today");
    });

    // @tg: verifies:: [[openspec:status-bar#Next timed task in the status bar#No timed task left]]
    it("shows only the count when no open task of today has a later time", async () => {
      const h = await boot({ Home: TIMED }, { now: "2026-12-21T19:00" });
      expect(h.statusText).toBe("0/3 today");
    });

    // @tg: verifies:: [[openspec:status-bar#Next timed task in the status bar#Long title]]
    it("cuts a long title to 24 characters", async () => {
      const h = await boot({ Home: `- [ ] Prepare the quarterly report for the board ${T} ⏰ 15:00` });
      expect(h.statusText).toBe("0/1 today · 15:00 Prepare the quarterly re…");
    });

    it("names the first of several tasks at that time in the order of My day, links as their text", async () => {
      const h = await boot({ Home: [`- [ ] [[Notes/Alpha|Alpha call]] ${T} ⏰ 15:00`, `- [ ] Beta [important::yes] ${T} ⏰ 15:00`].join("\n") });
      expect(h.statusText).toBe("0/2 today · 15:00 Beta");
      const h2 = await boot({ Home: `- [ ] Meet [[Anna]] ${T} ⏰ 15:00` });
      expect(h2.statusText).toBe("0/1 today · 15:00 Meet Anna");
    });
  });

  describe("overdue tasks", () => {
    // @tg: verifies:: [[openspec:status-bar#Overdue tasks in the status bar#Overdue tasks]]
    it("ends with the number of open tasks dated before today", async () => {
      const h = await boot({ Home: ["- [ ] a 📅 2026-12-18", "- [ ] b 📅 2026-12-18"].join("\n") }, { settings: { autoPostpone: false } });
      expect(h.statusText).toMatch(/· 2 overdue$/);
    });

    // @tg: verifies:: [[openspec:status-bar#Overdue tasks in the status bar#Nothing overdue]]
    it("has no overdue part without overdue tasks", async () => {
      const h = await boot({ Home: EIGHT });
      expect(h.statusText).not.toContain("overdue");
    });
  });

  describe("staying up to date", () => {
    // @tg: verifies:: [[openspec:status-bar#Status bar item stays up to date#Task completed in the panel]]
    it("counts a task completed in the Today panel", async () => {
      const h = await boot({ Home: EIGHT });
      await h.openPanel();
      await h.click(h.row("o1", h.panelRoot).querySelector(".qx-circle")!);
      await h.advance(1000);
      expect(h.statusText).toBe("4/8 today");
    });

    it("follows a change of the list file outside the plugin", async () => {
      const h = await boot({ Home: open("a") });
      await h.vault.modify(h.vault.getAbstractFileByPath("Projects/Tasks/Home.md") as never, `# Home\n\n${open("a")}\n${done("b")}\n`);
      await h.advance(500);
      expect(h.statusText).toBe("1/2 today");
    });

    // @tg: verifies:: [[openspec:status-bar#Status bar item stays up to date#New day]]
    it("shows the new day within a minute", async () => {
      const h = await boot({ Home: [...Array.from({ length: 8 }, (_, i) => done(`d${i}`)), "- [ ] n1 📅 2026-12-22", "- [ ] n2 📅 2026-12-22"].join("\n") }, { now: "2026-12-21T23:59" });
      expect(h.statusText).toBe("8/8 ✓");
      await h.advance(61000);
      expect(h.statusText).toBe("0/2 today");
    });

    it("follows the context chosen in the Quiet Tasks view and the interface language", async () => {
      const h = await boot({ Home: [open("a #work"), open("b")].join("\n") }, { settings: { contexts: [WORK] } });
      await h.openView();
      expect(h.statusText).toBe("0/2 today");
      await h.ctx.setActiveContext({ kind: "context", name: "Work" });
      expect(h.statusText).toBe("0/1 today");
      await h.plugin.setLanguage("zh");
      expect(h.statusText).toBe("今日 0/1");
    });
  });

  describe("clicking", () => {
    // @tg: verifies:: [[openspec:status-bar#Clicking the status bar item#Click opens the panel]]
    it("opens the Today panel in the right sidebar by default", async () => {
      const h = await boot({ Home: EIGHT }, { rawData: { folder: "Projects/Tasks", memoFolder: "Projects/Memos" } });
      expect(h.settings.statusBarClick).toBe("panel");
      await h.click(h.statusBar!);
      expect(h.panelLeaf!.side).toBe("right");
    });

    // @tg: verifies:: [[openspec:status-bar#Clicking the status bar item#Click opens My day]]
    // @tg: verifies:: [[openspec:settings#Today panel and status bar settings#Click action saved]]
    it("opens My day when the setting says so, also after a restart", async () => {
      const h = await boot({ Home: EIGHT }, { settings: { defaultSection: "all" } });
      const tab = h.app.__settingTabs[0] as unknown as { setControlValue(k: string, v: unknown): Promise<void> };
      await tab.setControlValue("statusBarClick", "day");
      await h.restart(false);
      await settle();
      await h.click(h.statusBar!);
      expect(h.ctx.section).toBe("day");
      expect(isPanelOpen(h)).toBe(false);
    });

    it("acts on Enter and Space", async () => {
      const h = await boot({ Home: EIGHT });
      expect(h.statusBar!.tabIndex).toBe(0);
      await h.press(" ", {}, h.statusBar!);
      expect(isPanelOpen(h)).toBe(true);
      await h.panelLeaf!.detach();
      await h.press("Enter", {}, h.statusBar!);
      expect(isPanelOpen(h)).toBe(true);
    });
  });
});
