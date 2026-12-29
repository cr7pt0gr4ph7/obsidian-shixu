// Quick add in an edited title: openspec/specs/quick-add-parsing/spec.md, "Editing a title"
import { beforeEach, describe, expect, it } from "vitest";
import { setQuickAddLanguages } from "#task-parser/quickAdd/quickAdd";
import { parseTitleEdit } from "#task-parser/quickAdd/titleEdit";

const TODAY = "2026-12-05";
const TOMORROW = "2026-12-06";
/** What was read, without the values that are empty */
const edit = (from: string, to: string) =>
  Object.fromEntries(Object.entries(parseTitleEdit(from, to, TODAY)).filter(([, v]) => v && (!Array.isArray(v) || v.length)));

describe("parseTitleEdit", () => {
  beforeEach(() => setQuickAddLanguages(["zh", "en"]));

  // @tg: verifies:: [[openspec:quick-add-parsing#Editing a title#Typo next to a keyword]]
  it.each([
    ["Pln today panel", "Plan today panel"],
    ["Plan today", "plan Today"],
    ["Report tomorrow draft", "Report tomorrow"],
    ["Pay rent important stuff", "Pay the rent important stuff"],
    ["今天开会", "今天开会议"],
    ["Call Bob at 3pm", "Call Bob at 3pm."],
    ["Really today", "Really today!!"],
  ])("keeps the old words of %s changed to %s", (from, to) => {
    expect(edit(from, to)).toEqual({ title: to });
  });

  // @tg: verifies:: [[openspec:quick-add-parsing#Editing a title#Keyword added at the end]]
  it("reads the text after the last kept word", () => {
    expect(edit("Pln today panel", "Plan today panel tomorrow !!")).toEqual({ title: "Plan today panel", due: TOMORROW, important: true, urgent: true });
    expect(edit("Buy milc", "Buy milk tomorrow 3pm")).toEqual({ title: "Buy milk", due: TOMORROW, time: "15:00" });
    expect(edit("Call today", "Call today today")).toEqual({ title: "Call today", due: TODAY });
    expect(edit("Report", "Report due tomorrow est 2h for Bob")).toEqual({ title: "Report for Bob", deadline: TOMORROW, estimate: 120 });
    expect(edit("买牛奶", "买牛奶 明天")).toEqual({ title: "买牛奶", due: TOMORROW });
  });

  // @tg: verifies:: [[openspec:quick-add-parsing#Editing a title#Keyword added elsewhere]]
  it("reads no keyword before a kept word", () => {
    expect(edit("Call Anna", "Call tomorrow Anna")).toEqual({ title: "Call tomorrow Anna" });
  });

  // @tg: verifies:: [[openspec:quick-add-parsing#Editing a title#Tag anywhere]]
  it("reads tags anywhere", () => {
    expect(edit("Call Anna", "#phone Call Anna")).toEqual({ title: "Call Anna", tags: ["phone"] });
    expect(edit("Call Anna", "Call #phone Anna tomorrow #work #phone")).toEqual({ title: "Call Anna", due: TOMORROW, tags: ["phone", "work"] });
    expect(edit("Issue #12", "Issue #12 fix")).toEqual({ title: "Issue #12 fix" });
  });

  // @tg: verifies:: [[openspec:quick-add-parsing#Editing a title#Title replaced]]
  it("reads a new title as a whole", () => {
    expect(edit("Call Anna", "Tomorrow buy milk")).toEqual({ title: "buy milk", due: TOMORROW });
    expect(edit("", "Hotel tomorrow #travel")).toEqual({ title: "Hotel", due: TOMORROW, tags: ["travel"] });
    expect(edit("Call Anna", "tomorrow")).toEqual({ title: "tomorrow", due: TOMORROW });
  });

  // @tg: verifies:: [[openspec:quick-add-parsing#Editing a title]]
  it("takes links, fields and placeholders as one word", () => {
    expect(edit("Read [[Plan today x]]", "Read [[Plan today x 12/9 #z]]")).toEqual({ title: "Read [[Plan today x 12/9 #z]]" });
    expect(edit("Read [[A]] [slot:: 9:00 b]", "Read [[A]] [slot:: 9:00 b] link: [[B]] tomorrow")).toEqual({
      title: "Read [[A]] [slot:: 9:00 b]", due: TOMORROW, links: [{ type: "link", target: "[[B]]" }],
    });
    expect(edit("Week {{date #x}}", "Week {{date #x}} [estimate::30m] waiting for Bob")).toEqual({ title: "Week {{date #x}}", estimate: 30, waiting: ["Bob"] });
  });
});
