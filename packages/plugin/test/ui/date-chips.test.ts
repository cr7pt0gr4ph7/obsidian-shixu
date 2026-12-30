// @vitest-environment jsdom
// UI tests for the date chips of "New task" and the task details: openspec/specs/settings/spec.md "Date chip settings"
import { describe, expect, it } from "vitest";
import type { Harness } from "./harness";
import { BASE_SETTINGS, setup, text } from "./harness";
import { openSettings, settingRow } from "./settings-page";
import { dateChipDate, type DateChip } from "#obsidian-plugin/dateChips";

const NEW_TASK = 'Date chips in "New task"';
const DETAILS = "Date chips in the task details";
const ALL = { defaultSection: "all" };

/** The toggles on the settings page `page` of one of the two dialogs, by the chip's name */
function toggles(h: Harness, page: string) {
  return [...openSettings(h, "Adding & editing tasks", page).querySelectorAll<HTMLElement>(".setting-item")]
    .filter((row) => row.querySelector("input"))
    .map((row) => ({ name: text(row.querySelector(".setting-item-name")), box: row.querySelector<HTMLInputElement>("input")! }));
}
/** The names of the chosen chips on the link to `page` */
const shown = (h: Harness, page: string) => text(settingRow(openSettings(h, "Adding & editing tasks"), page).querySelector(".qx-settings-page-value"));
const flip = (h: Harness, page: string, name: string) => h.toggle(toggles(h, page).find((x) => x.name === name)!.box);
const on = (h: Harness, page: string) => toggles(h, page).filter((x) => x.box.checked).map((x) => x.name);

const modal = (h: Harness) => h.modal.contentEl as HTMLElement;
const pills = (h: Harness) => [...modal(h).querySelectorAll<HTMLElement>(".qx-prop-date .qx-add-pill")];
const labels = (els: HTMLElement[]) => els.map((p) => text(p.querySelector(".qx-pill-label")));
const quick = (h: Harness) => h.$$(".qx-detail-quick button").map(text);
async function openDialog(h: Harness) {
  await h.click(h.$(".qx-header-add")!);
  await h.advance(30);
}

describe("date chips", () => {
  // @tg: verifies:: [[openspec:settings#Date chip settings#Defaults of the date chips]]
  it("lists every chip for both dialogs, with today's chips of each on", async () => {
    const h = await setup({ files: { Home: "" }, rawData: { ...BASE_SETTINGS } });
    const names = ["Today", "Tomorrow", "In 2 days", "Weekend", "Next Monday", "Next week", "Next month", "No date"];
    expect(toggles(h, NEW_TASK).map((x) => x.name)).toEqual(names);
    expect(toggles(h, DETAILS).map((x) => x.name)).toEqual(names);
    expect(on(h, NEW_TASK)).toEqual(["Today", "Tomorrow", "In 2 days", "Next Monday", "No date"]);
    expect(on(h, DETAILS)).toEqual(["Today", "Tomorrow", "Weekend", "Next week", "Next month", "No date"]);
  });

  // @tg: verifies:: [[openspec:settings#Date chip settings#Chips on the links]]
  it("names the chosen chips on the links to both pages", async () => {
    const h = await setup({ files: { Home: "" }, rawData: { ...BASE_SETTINGS } });
    expect(shown(h, NEW_TASK)).toBe("Today, Tomorrow, In 2 days, Next Monday, No date");
    expect(shown(h, DETAILS)).toBe("Today, Tomorrow, Weekend, Next week, Next month, No date");
    for (const name of on(h, NEW_TASK)) await flip(h, NEW_TASK, name);
    expect(shown(h, NEW_TASK)).toBe("None");
  });

  // @tg: verifies:: [[openspec:settings#Date chip settings#Chips chosen for each dialog]]
  it("shows the chips chosen for each dialog, also after a restart", async () => {
    const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-09" }, settings: ALL });
    await flip(h, NEW_TASK, "Weekend");
    await flip(h, NEW_TASK, "In 2 days");
    await flip(h, DETAILS, "Next month");
    const check = async () => {
      await openDialog(h);
      expect(labels(pills(h))).toEqual(["Today", "Tomorrow", "Weekend", "Next Monday", "No date"]);
      h.modal.close();
      await h.click(h.row("a"));
      expect(quick(h)).toEqual(["Today", "Tomorrow", "Weekend", "Next week", "Clear"]);
    };
    await check();
    expect(h.saved.newTaskDateChips).toEqual(["today", "tomorrow", "weekend", "nextMonday", "none"]);
    await h.restart();
    await check();
  });

  // @tg: verifies:: [[openspec:settings#Date chip settings#Open details follow]]
  // @tg: verifies:: [[openspec:task-detail#Quick date buttons]]
  it("adds a chip to open details at once", async () => {
    const h = await setup({ files: { Home: "- [ ] a" }, settings: ALL });
    await h.click(h.row("a"));
    expect(quick(h)).toEqual(["Today", "Tomorrow", "Weekend", "Next week", "Next month"]);
    await flip(h, DETAILS, "In 2 days");
    expect(quick(h)).toEqual(["Today", "Tomorrow", "In 2 days", "Weekend", "Next week", "Next month"]);
    await h.click(h.byText(".qx-detail-quick button", "In 2 days"));
    expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-07"]);
  });

  // @tg: verifies:: [[openspec:settings#Date chip settings#No chips]]
  it("shows no chips when none is chosen", async () => {
    const h = await setup({ files: { Home: "" }, settings: { ...ALL, newTaskDateChips: ["today", "someday"] } });
    await flip(h, NEW_TASK, "Today");
    expect(h.saved.newTaskDateChips).toEqual([]);
    await h.restart();
    await openDialog(h);
    expect(pills(h)).toHaveLength(0);
    await h.type(modal(h).querySelector(".qx-add-title-inp") as HTMLInputElement, "a");
    await h.change(modal(h).querySelectorAll<HTMLInputElement>(".qx-prop-date input[type=date]")[1], "2026-12-10");
    await h.click(h.byText("button", "Create task", modal(h)));
    expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-10"]);
  });

  // @tg: verifies:: [[openspec:new-task-dialog#Date presets and inputs#Two presets with the same date]]
  it("shows only the picked one of two presets with the same date as selected", async () => {
    const h = await setup({ files: { Home: "" }, settings: { ...ALL, newTaskDateChips: ["today", "in2Days", "weekend", "none"] }, now: "2026-12-10T10:00" });
    await openDialog(h);
    await h.click(pills(h)[2]);
    expect(labels(pills(h).filter((p) => p.classList.contains("is-on")))).toEqual(["Weekend"]);
    expect(modal(h).querySelectorAll<HTMLInputElement>(".qx-prop-date input[type=date]")[1].value).toBe("2026-12-12");
  });

  it.each<[DateChip, string, string | null]>([
    ["in2Days", "2026-12-09", "2026-12-11"],
    ["weekend", "2026-12-06", "2026-12-12"],
    ["nextMonday", "2026-12-07", "2026-12-14"],
    ["nextMonday", "2026-12-06", "2026-12-07"],
    ["nextWeek", "2026-12-28", "2027-01-04"],
    ["nextMonth", "2027-01-31", "2027-02-28"],
    ["none", "2026-12-09", null],
  ])("counts %s from %s as %s", (chip, day, date) => {
    expect(dateChipDate(chip, new Date(`${day}T00:00`))).toBe(date);
  });
});
