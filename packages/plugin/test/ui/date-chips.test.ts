// @vitest-environment jsdom
// UI tests for the date chips of "New task" and the task details: openspec/specs/settings/spec.md "Date chip settings"
import { describe, expect, it } from "vitest";
import type { Harness } from "./harness";
import { BASE_SETTINGS, setup, text } from "./harness";
import { dateChipDate, type DateChip } from "#obsidian-plugin/dateChips";

const NEW_TASK = 'Date chips in "New task"';
const DETAILS = "Date chips in the task details";
const ALL = { defaultSection: "all" };

/** The toggles of a chip row in the settings tab, by the chip's name */
function toggles(h: Harness, row: string) {
  const tab = h.app.__settingTabs[0];
  document.body.appendChild(tab.containerEl);
  tab.hide();
  tab.display();
  const setting = [...tab.containerEl.querySelectorAll<HTMLElement>(".setting-item")].find((x) => text(x.querySelector(".setting-item-name")) === row)!;
  return [...setting.querySelectorAll<HTMLElement>(".qx-toggle-pair")].map((p) => ({ name: text(p.querySelector(".qx-toggle-pair-label")), box: p.querySelector<HTMLInputElement>("input")! }));
}
const flip = (h: Harness, row: string, name: string) => h.toggle(toggles(h, row).find((x) => x.name === name)!.box);
const on = (h: Harness, row: string) => toggles(h, row).filter((x) => x.box.checked).map((x) => x.name);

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
