// @vitest-environment jsdom
// UI tests for openspec/specs/recurrence/spec.md
import { describe, expect, it } from "vitest";
import type { Harness } from "./harness";
import { setup, text } from "./harness";

const ALL = { defaultSection: "all" as const };
const line = (row: HTMLElement) => row.querySelector<HTMLElement>(":scope > .sx-task-line")!;
const REPEAT_VALUES = ["", "every day", "every weekday", "every week", "every month", "every year"];
const REPEAT_LABELS = ["No repeat", "Daily", "Every weekday", "Weekly", "Monthly", "Yearly"];

/** The repeat rule shown in the meta line of a task row, without the ↻ icon */
const shownRule = (h: Harness, title: string) => text(h.$(".sx-meta-rep", h.row(title))).replace(/^↻\s*/, "");

/** The repeat selector of the detail drawer, after opening the task */
async function drawerRepeat(h: Harness, title: string) {
  await h.click(line(h.row(title)));
  expect(h.detail).not.toBeNull();
  return h.$('[data-focus-key="repeat"]', h.detail!) as HTMLSelectElement;
}

/**
 * Complete the only task in Home and return the line of its next occurrence. Auto-postpone is off, so overdue
 * tasks keep their dates when the view opens; with it on, the next date is counted from today (see bugs-to-fix.md,
 * "Overdue repeating tasks get their next date counted from today").
 */
async function completeAndGetNext(task: string, now?: string) {
  const h = await setup({ files: { Home: `- [ ] ${task}` }, settings: { ...ALL, autoPostpone: false }, now });
  await h.click(h.$(".sx-circle", h.row(task.split(" ")[0]))!);
  const open = h.lines("Home").filter((l) => l.startsWith("- [ ] "));
  expect(open).toHaveLength(1);
  return open[0];
}

describe("recurrence", () => {
  describe("standard repeat rules", () => {
    // @tg: verifies:: [[openspec:recurrence#Standard repeat rules#Custom rule in the drawer]]
    it("shows an every 2 weeks rule as the selected extra option in the drawer", async () => {
      const h = await setup({ files: { Home: "- [ ] payroll 📅 2026-12-11 🔁 every 2 weeks" }, settings: ALL });
      const sel = await drawerRepeat(h, "payroll");
      expect(sel.value).toBe("every 2 weeks");
      expect(sel.selectedOptions[0].text).toBe("Every 2 weeks");
      expect([...sel.options].map((o) => o.text)).toEqual([...REPEAT_LABELS, "Every 2 weeks"]);
    });

    // @tg: verifies:: [[openspec:recurrence#Standard repeat rules#Options in the dialog]]
    it("offers No repeat and the five single-period rules in New task and in the drawer of a task without a rule", async () => {
      const h = await setup({ files: { Home: "- [ ] plain" }, settings: ALL });
      await h.click(h.$(".sx-header-add")!);
      await h.advance(30);
      const dialog = [...(h.modal.contentEl.querySelector(".sx-field-repeat") as HTMLSelectElement).options];
      expect(dialog.map((o) => o.value)).toEqual(REPEAT_VALUES);
      expect(dialog.map((o) => o.text)).toEqual(REPEAT_LABELS);
      h.modal.close();

      const sel = await drawerRepeat(h, "plain");
      expect([...sel.options].map((o) => o.value)).toEqual(REPEAT_VALUES);
      expect([...sel.options].map((o) => o.text)).toEqual(REPEAT_LABELS);
      expect(sel.value).toBe("");
    });

    // @tg: verifies:: [[openspec:recurrence#Standard repeat rules#Interval rules]]
    it("names every 3 weekdays and every 2 months and advances them by 3 weekdays and 2 months", async () => {
      const h = await setup({
        files: { Home: "- [ ] wd 📅 2026-12-04 🔁 every 3 weekdays\n- [ ] mo 📅 2026-12-10 🔁 every 2 months" },
        settings: ALL,
      });
      expect(shownRule(h, "wd")).toBe("Every 3 weekdays");
      expect(shownRule(h, "mo")).toBe("Every 2 months");

      await h.click(h.$(".sx-circle", h.row("wd"))!);
      await h.click(h.$(".sx-circle", h.row("mo"))!);
      const open = h.lines("Home").filter((l) => l.startsWith("- [ ] "));
      expect(open).toEqual(["- [ ] wd 📅 2026-12-09 🔁 every 3 weekdays", "- [ ] mo 📅 2027-02-10 🔁 every 2 months"]);
    });

    // @tg: verifies:: [[openspec:recurrence#Standard repeat rules#Non-standard rule in the drawer]]
    it("shows a non-standard rule as the selected extra option in the drawer", async () => {
      const h = await setup({ files: { Home: "- [ ] water 🔁 每天" }, settings: ALL });
      const sel = await drawerRepeat(h, "water");
      expect(sel.value).toBe("每天");
      expect(sel.selectedOptions[0].text).toBe("每天");
      expect([...sel.options].map((o) => o.value)).toEqual([...REPEAT_VALUES, "每天"]);
    });
  });

  describe("next occurrence date", () => {
    // @tg: verifies:: [[openspec:recurrence#Next occurrence date#Overdue monthly task rolls into the future]]
    it("advances an overdue monthly task by whole months until it lies after today", async () => {
      expect(await completeAndGetNext("x 📅 2026-11-01 🔁 every month")).toBe("- [ ] x 📅 2027-01-01 🔁 every month");
    });

    // @tg: verifies:: [[openspec:recurrence#Next occurrence date#Month end]]
    it("clamps January 31 plus one month to February 28", async () => {
      expect(await completeAndGetNext("x 📅 2026-01-31 🔁 every month", "2026-01-01T10:00")).toBe("- [ ] x 📅 2026-02-28 🔁 every month");
    });

    // @tg: verifies:: [[openspec:recurrence#Next occurrence date#Weekday after Friday]]
    it("moves an every weekday task from Friday to Monday", async () => {
      expect(await completeAndGetNext("x 📅 2026-12-04 🔁 every weekday")).toBe("- [ ] x 📅 2026-12-07 🔁 every weekday");
    });

    // @tg: verifies:: [[openspec:recurrence#Next occurrence date#Task without a date]]
    it("computes the next date of an undated task from today", async () => {
      expect(await completeAndGetNext("x 🔁 every day")).toBe("- [ ] x 📅 2026-12-06 🔁 every day");
    });

    // @tg: verifies:: [[openspec:recurrence#Next occurrence date#Future task]]
    it("advances a future task by one period from its own date", async () => {
      expect(await completeAndGetNext("x 📅 2026-12-10 🔁 every day")).toBe("- [ ] x 📅 2026-12-11 🔁 every day");
    });

    // @tg: verifies:: [[openspec:recurrence#Next occurrence date#Interval]]
    it("advances an every 2 weeks task by two weeks", async () => {
      expect(await completeAndGetNext("x 📅 2026-12-03 🔁 every 2 weeks")).toBe("- [ ] x 📅 2026-12-17 🔁 every 2 weeks");
    });

    // @tg: verifies:: [[openspec:recurrence#Next occurrence date#Leap day]]
    it("clamps a yearly February 29 task to February 28 and rolls it past today", async () => {
      expect(await completeAndGetNext("x 📅 2024-02-29 🔁 every year")).toBe("- [ ] x 📅 2027-02-28 🔁 every year");
    });

    // @tg: verifies:: [[openspec:recurrence#Next occurrence date#Weekday interval]]
    it("skips the weekend when advancing by 3 weekdays", async () => {
      expect(await completeAndGetNext("x 📅 2026-12-04 🔁 every 3 weekdays")).toBe("- [ ] x 📅 2026-12-09 🔁 every 3 weekdays");
    });

    // @tg: verifies:: [[openspec:recurrence#Next occurrence date#Custom rule]]
    it("dates the next occurrence of a custom rule the day after the task's date", async () => {
      expect(await completeAndGetNext("x 📅 2026-12-01 🔁 每天")).toBe("- [ ] x 📅 2026-12-02 🔁 每天");
    });

    // @tg: verifies:: [[openspec:recurrence#Next occurrence date#Standard rule with a continuation]]
    it("advances every month on the 15th by a month and keeps the rule", async () => {
      expect(await completeAndGetNext("x 📅 2026-12-15 🔁 every month on the 15th")).toBe("- [ ] x 📅 2027-01-15 🔁 every month on the 15th");
    });

    // @tg: verifies:: [[openspec:task-operations#Next occurrence of repeating tasks#No duplicate on repeated completion]]
    it("creates no second copy when the next occurrence of a rule with a continuation is already there", async () => {
      const next = "- [ ] x 📅 2027-01-15 🔁 every month on the 15th";
      const h = await setup({ files: { Home: `- [ ] x 📅 2026-12-15 🔁 every month on the 15th\n${next}` }, settings: ALL });
      await h.click(h.$(".sx-circle", h.row("x"))!);
      expect(h.lines("Home")).toEqual(["- [x] x 📅 2026-12-15 🔁 every month on the 15th ✅ 2026-12-05", next]);
    });
  });

  describe("human-readable rule names", () => {
    // @tg: verifies:: [[openspec:recurrence#Human-readable rule names#Interval of one]]
    it("shows every 1 week like the single-period rule", async () => {
      const h = await setup({ files: { Home: "- [ ] x 🔁 every 1 week" }, settings: ALL });
      expect(shownRule(h, "x")).toBe("Weekly");
    });

    // @tg: verifies:: [[openspec:recurrence#Human-readable rule names#English names]]
    it("shows standard rules with their English names", async () => {
      const h = await setup({
        files: { Home: "- [ ] a 🔁 every day\n- [ ] b 🔁 every weekday\n- [ ] c 🔁 every 2 weeks\n- [ ] d 🔁 every 3 months" },
        settings: ALL,
      });
      expect(["a", "b", "c", "d"].map((t) => shownRule(h, t))).toEqual(["Daily", "Every weekday", "Every 2 weeks", "Every 3 months"]);
    });

    // @tg: verifies:: [[openspec:recurrence#Human-readable rule names#Chinese names]]
    it("shows standard rules with their Chinese names", async () => {
      const h = await setup({
        files: { Home: "- [ ] a 🔁 every day\n- [ ] b 🔁 every weekday\n- [ ] c 🔁 every 2 weeks" },
        settings: ALL,
        lang: "zh",
      });
      expect(["a", "b", "c"].map((t) => shownRule(h, t))).toEqual(["每天", "每个工作日", "每2周"]);
    });

    // @tg: verifies:: [[openspec:recurrence#Human-readable rule names#Custom rule verbatim]]
    it("shows a custom rule verbatim", async () => {
      const h = await setup({ files: { Home: "- [ ] rent 🔁 每月15号" }, settings: ALL });
      expect(shownRule(h, "rent")).toBe("每月15号");
    });

    // @tg: verifies:: [[openspec:recurrence#Human-readable rule names#Continuation in the name]]
    it("shows a rule with a continuation verbatim in the row and as the selected option in the drawer", async () => {
      const h = await setup({ files: { Home: "- [ ] rent 🔁 every month on the 15th" }, settings: ALL });
      expect(shownRule(h, "rent")).toBe("every month on the 15th");
      const sel = await drawerRepeat(h, "rent");
      expect(sel.value).toBe("every month on the 15th");
      expect([...sel.options].map((o) => o.value)).toEqual([...REPEAT_VALUES, "every month on the 15th"]);
      expect(sel.selectedOptions[0].text).toBe("every month on the 15th");
    });
  });
});
