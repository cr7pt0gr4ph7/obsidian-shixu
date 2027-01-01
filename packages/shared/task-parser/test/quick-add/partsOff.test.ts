// Parts of quick add switched off: openspec/specs/quick-add-parsing/spec.md, "Parts switched off"
import { beforeEach, describe, expect, it } from "vitest";
import type { QuickAddPart } from "#task-parser/quickAdd/parts";
import { parseSmartInput, setQuickAddLanguages, type ParsedInput } from "#task-parser/quickAdd/quickAdd";
import { parseTitleEdit } from "#task-parser/quickAdd/titleEdit";

const TODAY = "2026-12-05";
const TOMORROW = "2026-12-06";
const filled = (p: ParsedInput) => Object.fromEntries(Object.entries(p).filter(([, v]) => v && (!Array.isArray(v) || v.length)));
const parse = (text: string, ...off: QuickAddPart[]) => filled(parseSmartInput(text, TODAY, new Set(off)));

describe("parts switched off", () => {
  beforeEach(() => setQuickAddLanguages(["zh", "en", "de"]));

  // @tg: verifies:: [[openspec:quick-add-parsing#Parts switched off#Date switched off]]
  it.each<[string, QuickAddPart, object]>([
    ["Call Anna tomorrow 3pm", "due", { title: "Call Anna tomorrow", time: "15:00" }],
    ["Call tomorrow Anna 3pm", "time", { title: "Call Anna 3pm", due: TOMORROW }],
    ["tomorrow call  Anna 12/9", "due", { title: "tomorrow call Anna 12/9" }],
    ["Report due tomorrow for Bob", "deadline", { title: "Report due tomorrow for Bob" }],
    ["报告 明天前 给他", "deadline", { title: "报告 明天前 给他" }],
    ["明天下午3点评审", "due", { title: "明天 评审", time: "15:00" }],
    ["Standup daily !!", "priority", { title: "Standup !!", repeat: "every day" }],
    ["Very important urgent thing", "priority", { title: "Very important urgent thing" }],
    ["Report est 2h today", "estimate", { title: "Report est 2h", due: TODAY }],
    ["Report waiting for Alice tomorrow", "due", { title: "Report tomorrow", waiting: ["Alice"], since: expect.anything() }],
    ["Report waiting for Alice tomorrow", "waiting", { title: "Report waiting for Alice", due: TOMORROW }],
    ["tomorrow", "due", { title: "tomorrow" }],
  ])("keeps the words of %s without %s", (text, off, expected) => {
    const { since: _, ...rest } = expected as { since?: unknown };
    expect(parse(text, off)).toEqual(rest);
  });

  // @tg: verifies:: [[openspec:quick-add-parsing#Parts switched off#One of several tags]]
  it("switches tags off one by one and keeps their word", () => {
    expect(parse("Fix #Sharp bug #work", "tag:sharp")).toEqual({ title: "Fix Sharp bug", tags: ["work"] });
    expect(parse("#work tomorrow", "tag:work")).toEqual({ title: "work", due: TOMORROW });
    expect(parse("a #1 #x, b", "tag:x")).toEqual({ title: "a #1 x, b" });
  });

  // @tg: verifies:: [[openspec:quick-add-parsing#Parts switched off#Words read as two parts]]
  it("keeps words that another part is read from too", () => {
    expect(parse("Water plants every monday", "repeat")).toEqual({ title: "Water plants every monday", due: "2026-12-07" });
    expect(parse("Water plants every monday", "due")).toEqual({ title: "Water plants every monday", repeat: "every week" });
  });

  it("puts links, fields and placeholders back in their places", () => {
    expect(parse("See [[A]] link: [[B]] and [x::[[C]]] then [[D]] {{day}} tomorrow", "link:[[B]]")).toEqual({
      title: "See [[A]] link: [[B]] and [x::[[C]]] then [[D]] {{day}}",
      due: TOMORROW,
    });
    expect(parse("See [[A]] link: [[B]] and [[D]] tomorrow", "due")).toEqual({
      title: "See [[A]] and [[D]] tomorrow",
      links: [{ type: "link", target: "[[B]]" }],
    });
    expect(parse("Go blocked by [[A]], [[B]] now", "blockedBy:A")).toEqual({ title: "Go blocked by [[A]], [[B]] now", blockedBy: ["B"] });
  });

  // @tg: verifies:: [[openspec:quick-add-parsing#Parts switched off#Written form switched off]]
  it("leaves out what would make the word a field again", () => {
    expect(parse("Report [estimate::2h] ⛔[[Slides]] tomorrow", "estimate", "blockedBy:Slides")).toEqual({ title: "Report 2h [[Slides]]", due: TOMORROW });
    expect(parse("Report 📅 2026-12-09", "due")).toEqual({ title: "Report 2026-12-09" });
  });

  // @tg: verifies:: [[openspec:quick-add-parsing#Parts switched off]]
  it("works in an edited title", () => {
    const edit = (from: string, to: string, ...off: QuickAddPart[]) => filled(parseTitleEdit(from, to, TODAY, new Set(off)));
    expect(edit("Call Anna", "Call #phone Anna tomorrow !!", "tag:phone")).toEqual({ title: "Call phone Anna", due: TOMORROW, important: true, urgent: true });
    expect(edit("Call Anna", "Call Anna tomorrow #phone", "due")).toEqual({ title: "Call Anna tomorrow", tags: ["phone"] });
  });

  it("reads the same as before with nothing that applies switched off", () => {
    for (const text of ["#work", "tomorrow", "Report  a tomorrow [[X]] #b", "买牛奶"]) expect(parse(text, "tag:none")).toEqual(filled(parseSmartInput(text, TODAY)));
  });
});
