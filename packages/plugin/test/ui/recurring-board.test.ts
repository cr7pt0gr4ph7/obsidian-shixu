// @vitest-environment jsdom
// UI tests for openspec/specs/recurring-board/spec.md
import { describe, expect, it } from "vitest";
import type { Harness } from "./harness";
import { setup, TASKS, text } from "./harness";

const REPEAT = { defaultSection: "recurring" as const };
const columns = (h: Harness) => h.$$(".qx-col").map((c) => text(c.querySelector(".qx-col-name")));
const column = (h: Harness, name: string) => h.$$(".qx-col").find((c) => text(c.querySelector(".qx-col-name")) === name)!;

describe("recurring board", () => {
  // @tg: verifies:: [[openspec:recurring-board#Recurring board#Interval rule]]
  it("shows an every 2 weeks task in the Custom column", async () => {
    const h = await setup({ files: { Home: "- [ ] payroll 📅 2026-12-11 🔁 every 2 weeks" }, settings: REPEAT });
    expect(h.titles(column(h, "Custom"))).toEqual(["payroll"]);
  });

  // @tg: verifies:: [[openspec:recurring-board#Recurring board#Add a daily task]]
  it("opens New task with today's date and Daily from + in Daily", async () => {
    const h = await setup({ files: { Home: "" }, settings: REPEAT });
    await h.click(column(h, "Daily").querySelector(".qx-sec-add-btn")!);
    const m = h.modal.contentEl;
    expect(m.querySelectorAll<HTMLInputElement>("input[type=date]")[1].value).toBe("2026-12-05");
    const rep = m.querySelector(".qx-field-repeat") as HTMLSelectElement;
    expect(rep.value).toBe("every day");
    expect(rep.selectedOptions[0].text).toBe("Daily");
  });

  // @tg: verifies:: [[openspec:recurring-board#Recurring board]]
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
    expect(text(column(h, "Daily").querySelector(".qx-col-count"))).toBe("1");
    expect(h.titles(column(h, "Daily"))).toEqual(["d"]);
    expect(column(h, "Custom").querySelector(".qx-sec-add-btn")).toBeNull();
    expect(column(h, "Weekly").querySelector(".qx-sec-add-btn")).not.toBeNull();
    expect(h.queryRow("plain")).toBeNull();

    // a search does not show tasks hidden by "Hide completed"
    await h.type(h.$(".qx-search") as HTMLInputElement, "day");
    expect(h.titles(column(h, "Daily"))).toEqual([]);
    await h.click(h.$(".qx-header .qx-hide-done-btn")!);
    expect(h.titles(column(h, "Daily"))).toEqual(["old day"]);
    expect(text(column(h, "Daily").querySelector(".qx-done-head"))).toBe("Completed (1)");

    const y = await setup({ files: { Home: "- [ ] birthday 📅 2027-03-01 🔁 every year" }, settings: REPEAT });
    expect(columns(y)).toEqual(["Daily", "Every weekday", "Weekly", "Monthly", "Yearly", "Custom"]);
  });

  // @tg: verifies:: [[openspec:recurring-board#Recurring board#Columns by rule]]
  it("puts every day, every weekday, every week, every month and 每天 tasks into their columns", async () => {
    const files = {
      Home: [
        "- [ ] d 📅 2026-12-05 🔁 every day",
        "- [ ] wd 📅 2026-12-07 🔁 every weekday",
        "- [ ] w 📅 2026-12-07 🔁 every week",
        "- [ ] m 📅 2026-12-20 🔁 every month",
        "- [ ] zh 📅 2026-12-05 🔁 每天",
      ].join("\n"),
    };
    const h = await setup({ files, settings: REPEAT });
    expect(h.titles(column(h, "Daily"))).toEqual(["d"]);
    expect(h.titles(column(h, "Every weekday"))).toEqual(["wd"]);
    expect(h.titles(column(h, "Weekly"))).toEqual(["w"]);
    expect(h.titles(column(h, "Monthly"))).toEqual(["m"]);
    expect(h.titles(column(h, "Custom"))).toEqual(["zh"]);
  });

  // @tg: verifies:: [[openspec:recurring-board#Recurring board#Yearly column only with tasks]]
  it("shows the Yearly column only once a task gets 🔁 every year", async () => {
    const h = await setup({ files: { Home: "- [ ] birthday 📅 2027-03-01" }, settings: REPEAT });
    expect(columns(h)).not.toContain("Yearly");
    await h.vault.externalModify(`${TASKS}/Home.md`, "# Home\n\n- [ ] birthday 📅 2027-03-01 🔁 every year\n");
    await h.advance(1000);
    expect(columns(h)).toEqual(["Daily", "Every weekday", "Weekly", "Monthly", "Yearly", "Custom"]);
    expect(h.titles(column(h, "Yearly"))).toEqual(["birthday"]);
  });

  // @tg: verifies:: [[openspec:recurring-board#Recurring board#Interval of one in its column]]
  it("shows an every 1 week task in the Weekly column", async () => {
    const h = await setup({ files: { Home: "- [ ] standup 📅 2026-12-07 🔁 every 1 week" }, settings: REPEAT });
    expect(h.titles(column(h, "Weekly"))).toEqual(["standup"]);
    expect(h.titles(column(h, "Custom"))).toEqual([]);
  });

  // @tg: verifies:: [[openspec:recurring-board#Recurring board#Rule with a continuation in its column]]
  it("shows an every month on the 15th task in the Monthly column", async () => {
    const h = await setup({ files: { Home: "- [ ] rent 📅 2026-12-15 🔁 every month on the 15th" }, settings: REPEAT });
    expect(h.titles(column(h, "Monthly"))).toEqual(["rent"]);
    expect(h.titles(column(h, "Custom"))).toEqual([]);
  });

  // @tg: verifies:: [[openspec:recurring-board#Recurring board#Column counts]]
  it("counts only the open tasks of a column", async () => {
    const files = {
      Home: [
        "- [ ] a 📅 2026-12-07 🔁 every week",
        "- [ ] b 📅 2026-12-08 🔁 every week",
        "- [x] c 📅 2026-12-01 🔁 every week ✅ 2026-12-01",
      ].join("\n"),
    };
    const h = await setup({ files, settings: { ...REPEAT, hideDoneByView: { tasks: false, plan: true, month: false } } });
    expect(h.$(".qx-header .qx-hide-done-btn")!.getAttribute("aria-pressed")).toBe("true");
    expect(h.titles(column(h, "Weekly"))).toEqual(["a", "b"]);
    expect(text(column(h, "Weekly").querySelector(".qx-done-head"))).toBe("Completed (1)");
    expect(text(column(h, "Weekly").querySelector(".qx-col-count"))).toBe("2");
  });

  // @tg: verifies:: [[openspec:recurring-board#Recurring board#No plus in Custom]]
  it("has a + button in every column but Custom", async () => {
    const h = await setup({ files: { Home: "- [ ] birthday 📅 2027-03-01 🔁 every year" }, settings: REPEAT });
    for (const name of ["Daily", "Every weekday", "Weekly", "Monthly", "Yearly"]) {
      expect(column(h, name).querySelector(".qx-sec-add-btn"), name).not.toBeNull();
    }
    expect(column(h, "Custom").querySelector(".qx-sec-add-btn")).toBeNull();
  });

  // @tg: verifies:: [[openspec:recurring-board#Recurring board#Add a monthly task]]
  it("opens New task with 2026-12-18 and Monthly from + in Monthly", async () => {
    const h = await setup({ files: { Home: "" }, settings: REPEAT, now: "2026-12-18T10:00" });
    await h.click(column(h, "Monthly").querySelector(".qx-sec-add-btn")!);
    const m = h.modal.contentEl;
    expect(m.querySelectorAll<HTMLInputElement>("input[type=date]")[1].value).toBe("2026-12-18");
    const rep = m.querySelector(".qx-field-repeat") as HTMLSelectElement;
    expect(rep.value).toBe("every month");
    expect(rep.selectedOptions[0].text).toBe("Monthly");
  });

  // @tg: verifies:: [[openspec:recurring-board#Recurring board#Search keeps completed tasks hidden]]
  it("does not show a completed task matching the search while Hide completed is on", async () => {
    const files = {
      Home: ["- [x] Weekly report 📅 2026-12-01 🔁 every week ✅ 2026-12-01", "- [ ] report draft 📅 2026-12-07 🔁 every week"].join("\n"),
    };
    const h = await setup({ files, settings: { ...REPEAT, hideDoneByView: { tasks: true, plan: true, month: false } } });
    await h.type(h.$(".qx-search") as HTMLInputElement, "report");
    expect(h.titles(column(h, "Weekly"))).toEqual(["report draft"]);
    expect(h.queryRow("Weekly report")).toBeNull();
  });

  // @tg: verifies:: [[openspec:recurring-board#Recurring board#Search in Recurring]]
  it("shows only the repeating tasks that match the search", async () => {
    const files = {
      Home: ["- [ ] Water plants 📅 2026-12-05 🔁 every day", "- [ ] Weekly report 📅 2026-12-07 🔁 every week"].join("\n"),
    };
    const h = await setup({ files, settings: REPEAT });
    await h.type(h.$(".qx-search") as HTMLInputElement, "plants");
    expect(h.titles()).toEqual(["Water plants"]);
  });

  // @tg: verifies:: [[openspec:recurring-board#Recurring board#Subtasks with repeat rules]]
  it("does not show a repeating subtask of a task without a repeat rule", async () => {
    const h = await setup({ files: { Home: "- [ ] a\n    - [ ] b 🔁 every day" }, settings: REPEAT });
    expect(h.store.lists[0].tasks[0].children.map((t) => t.title)).toEqual(["b"]);
    expect(h.queryRow("b")).toBeNull();
    expect(h.queryRow("a")).toBeNull();
  });

  // @tg: verifies:: [[openspec:recurring-board#Dragging in Recurring#Drop on another column]]
  // @tg: verifies:: [[openspec:recurring-board#Dragging in Recurring#Drop on a sidebar list]]
  it("refuses a task on the columns and moves it to a list of the sidebar", async () => {
    const h = await setup({ files: { Home: "- [ ] a 🔁 every day\n- [ ] b 🔁 every week", Work: "" }, settings: REPEAT });
    for (const part of [".qx-col-head", ".qx-col-body"]) {
      const drag = await h.dragAcross(h.row("a"), column(h, "Weekly").querySelector(part)!);
      expect(h.$$(".is-drag-over, .is-drop-before, .is-drop-after, .is-drop-into")).toEqual([]);
      await drag.drop();
    }
    expect(h.lines("Home")).toEqual(["- [ ] a 🔁 every day", "- [ ] b 🔁 every week"]);
    await h.drag(h.row("a"), h.railItem("Work"));
    expect(h.lines("Work")).toEqual(["- [ ] a 🔁 every day"]);
    expect(h.titles(column(h, "Daily"))).toEqual(["a"]);
  });
});
