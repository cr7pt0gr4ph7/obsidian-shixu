// @vitest-environment jsdom
// UI tests for openspec/specs/unscheduled-and-recurring-boards/spec.md
import { describe, expect, it } from "vitest";
import type { Harness } from "./harness";
import { setup, text } from "./harness";

const UNDATED = { defaultSection: "undated" as const };
const REPEAT = { defaultSection: "repeat" as const };
const sections = (h: Harness) => h.$$(".sx-list-section").map((s) => text(s.querySelector(".sx-col-name")));
const columns = (h: Harness) => h.$$(".sx-col").map((c) => text(c.querySelector(".sx-col-name")));
const column = (h: Harness, name: string) => h.$$(".sx-col").find((c) => text(c.querySelector(".sx-col-name")) === name)!;

describe("unscheduled and recurring boards", () => {
  describe("unscheduled", () => {
    // @tg: verifies:: [[openspec:unscheduled-and-recurring-boards#Unscheduled board#Task gets a date]]
    it("removes a task from Unscheduled after Move to today", async () => {
      const h = await setup({ files: { Home: "- [ ] triage me\n- [ ] other" }, settings: UNDATED });
      await h.contextmenu(h.row("triage me").querySelector(":scope > .sx-task-line")!);
      await h.chooseMenu("Move to today");
      expect(h.lines("Home")[0]).toBe("- [ ] triage me 📅 2026-12-05");
      expect(h.queryRow("triage me")).toBeNull();
      expect(h.titles(h.board)).toEqual(["other"]);
    });

    // @tg: verifies:: [[openspec:unscheduled-and-recurring-boards#Unscheduled board]]
    it("groups undated top-level tasks by list with icon, open count and the list menu, hides other lists and applies the search", async () => {
      const h = await setup({
        files: { Home: "- [ ] h1\n- [ ] h2\n- [ ] dated 📅 2026-12-09\n  - [ ] undated child", Work: "- [ ] w1 meeting", Empty: "- [ ] e 📅 2026-12-07" },
        settings: UNDATED,
      });
      expect(sections(h)).toEqual(["Home", "Work"]);
      const home = h.$$(".sx-list-section")[0];
      expect(home.querySelector(".sx-list-ic")).not.toBeNull();
      expect(text(home.querySelector(".sx-col-count"))).toBe("2");
      expect(h.titles(home)).toEqual(["h1", "h2"]);
      await h.contextmenu(home.querySelector(".sx-list-sec-head")!);
      expect(h.menu.titles()).toContain("Rename list");

      await h.type(h.$(".sx-search") as HTMLInputElement, "meeting");
      expect(sections(h)).toEqual(["Work"]);
      await h.type(h.$(".sx-search") as HTMLInputElement, "nothing matches");
      expect(text(h.board)).toContain("No unscheduled tasks");
    });
  });

  describe("recurring", () => {
    // @tg: verifies:: [[openspec:unscheduled-and-recurring-boards#Recurring board#Interval rule]]
    it("shows an every 2 weeks task in the Custom column", async () => {
      const h = await setup({ files: { Home: "- [ ] payroll 📅 2026-12-11 🔁 every 2 weeks" }, settings: REPEAT });
      expect(h.titles(column(h, "Custom"))).toEqual(["payroll"]);
    });

    // @tg: verifies:: [[openspec:unscheduled-and-recurring-boards#Recurring board#Add a daily task]]
    it("opens New task with today's date and Every day from + in Every day", async () => {
      const h = await setup({ files: { Home: "" }, settings: REPEAT });
      // The implementation labels the column "Daily" (spec: "Every day")
      await h.click(column(h, "Daily").querySelector(".sx-sec-add-btn")!);
      const m = h.modal.contentEl;
      expect(m.querySelectorAll<HTMLInputElement>("input[type=date]")[1].value).toBe("2026-12-05");
      const rep = m.querySelector(".sx-field-repeat") as HTMLSelectElement;
      expect(rep.value).toBe("every day");
      expect(rep.selectedOptions[0].text).toBe("Daily");
    });

    // @tg: verifies:: [[openspec:unscheduled-and-recurring-boards#Recurring board]]
    it("shows rule columns with open counts, the yearly column only with tasks, + except on Custom, and applies search and Hide completed", async () => {
      const files = {
        Home: [
          "- [ ] d 📅 2026-12-05 🔁 every day",
          "- [ ] wd 📅 2026-12-07 🔁 every weekday",
          "- [ ] w 📅 2026-12-07 🔁 every week",
          "- [ ] m 📅 2026-12-20 🔁 every month",
          "- [x] old day 📅 2026-12-04 🔁 every day ✅ 2026-12-04",
          "- [ ] plain",
        ].join("\n"),
      };
      const h = await setup({ files, settings: REPEAT });
      expect(columns(h)).toEqual(["Daily", "Every weekday", "Weekly", "Monthly", "Custom"]);
      expect(text(column(h, "Daily").querySelector(".sx-col-count"))).toBe("1");
      expect(h.titles(column(h, "Daily"))).toEqual(["d"]);
      expect(column(h, "Custom").querySelector(".sx-sec-add-btn")).toBeNull();
      expect(column(h, "Weekly").querySelector(".sx-sec-add-btn")).not.toBeNull();
      expect(h.queryRow("plain")).toBeNull();

      // a search does not show tasks hidden by "Hide completed"
      await h.type(h.$(".sx-search") as HTMLInputElement, "day");
      expect(h.titles(column(h, "Daily"))).toEqual([]);
      await h.change(h.$(".sx-header .sx-toggle input") as HTMLInputElement, false);
      expect(h.titles(column(h, "Daily"))).toEqual(["old day"]);
      expect(text(column(h, "Daily").querySelector(".sx-done-head"))).toBe("Completed (1)");

      const y = await setup({ files: { Home: "- [ ] birthday 📅 2027-03-01 🔁 every year" }, settings: REPEAT });
      expect(columns(y)).toEqual(["Daily", "Every weekday", "Weekly", "Monthly", "Yearly", "Custom"]);
    });
  });
});
