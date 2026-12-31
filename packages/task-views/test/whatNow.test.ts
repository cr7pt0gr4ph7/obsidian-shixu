// Unit tests for src/whatNow.ts: the candidates of "What now?", the order of suggestions, the why line, the length of a
// task for the time hint, the skips and the duration tag settings. Today is 2026-12-22 throughout.
import { beforeEach, describe, expect, it } from "vitest";
import { setLang } from "@quiet-tasks/i18n";
import { ENGLISH_FIELD_NAMES } from "@quiet-tasks/task-parser/fieldNames";
import { isWaiting } from "@quiet-tasks/task-store/blockers/waiting";
import { setFieldNames } from "@quiet-tasks/task-parser/format/options";
import { parseMarkdown } from "@quiet-tasks/task-parser/format/listFile";
import type { ListInfo, TaskNode } from "@quiet-tasks/task-parser/model";
import {
  DEFAULT_DURATION_TAGS,
  candidates,
  durationTagProblem,
  emptyReason,
  isSkipped,
  orderSuggestions,
  reasons,
  skipOf,
  plannedLength,
  taskLength,
  toDurationTags,
  unscheduledSuggestions,
  validDurationTags,
  validSkips,
  whyLine,
  type WhatNowOptions,
} from "#task-views/whatNow";

const TODAY = "2026-12-22";

beforeEach(() => {
  setLang("en");
  setFieldNames(ENGLISH_FIELD_NAMES);
});

/** Lists from Markdown, in the given order */
function lists(md: Record<string, string>): ListInfo[] {
  return Object.entries(md).map(([name, text]) => ({ name, path: `Projects/${name}.md`, frontmatter: "", preamble: "", tasks: parseMarkdown(text, name + ":") }));
}

/** 10:00 on 2026-12-22, nothing chosen; blocked stands in as "has a blockedBy field" */
function opts(o: Partial<WhatNowOptions> = {}): WhatNowOptions {
  return {
    today: TODAY,
    minutes: 10 * 60,
    focusTaskId: null,
    manualOrder: "tie",
    hint: null,
    durationTags: DEFAULT_DURATION_TAGS,
    dayOffTag: "",
    inContext: () => true,
    actionable: (t: TaskNode) => t.status === " " && !isWaiting(t) && !t.blockedBy.length,
    skipped: () => false,
    ...o,
  };
}

const at = (hh: number, mm = 0) => hh * 60 + mm;

/** Titles of the candidates in the order of suggestions */
function suggested(l: ListInfo[], o: WhatNowOptions = opts()): string[] {
  return orderSuggestions(candidates(l, o), o).map((r) => r.task.title);
}

/** The why line of the first suggestion */
function why(md: string, o: WhatNowOptions = opts()): string {
  const l = lists({ Home: md });
  const ordered = orderSuggestions(candidates(l, o), o);
  return whyLine(reasons(ordered[0], ordered, o));
}

describe("candidate tasks", () => {
  // @tg: verifies:: [[openspec:what-now#Candidate tasks#Only today's tasks]]
  it("are today's open tasks", () => {
    expect(suggested(lists({ Home: "- [ ] a 📅 2026-12-22\n- [ ] b 📅 2026-12-23\n- [ ] c" }))).toEqual(["a"]);
  });

  // @tg: verifies:: [[openspec:what-now#Candidate tasks#Overdue and multi-day tasks]]
  it("include overdue tasks and multi-day tasks that span today", () => {
    expect(suggested(lists({ Home: "- [ ] a 📅 2026-12-19\n- [ ] b 🛫 2026-12-21 📅 2026-12-23" })).sort()).toEqual(["a", "b"]);
  });

  // @tg: verifies:: [[openspec:what-now#Candidate tasks#Deadline today with a later date]]
  it("include a task whose deadline is today, whatever its date", () => {
    expect(suggested(lists({ Home: "- [ ] a 📅 2026-12-24 🗓️ 2026-12-22" }))).toEqual(["a"]);
  });

  // @tg: verifies:: [[openspec:what-now#Candidate tasks#Shelved, blocked and waiting tasks]]
  it("leave out shelved, waiting and blocked tasks", () => {
    const l = lists({
      Home: "- [ ] a 📅 2026-12-22 [shelved::yes]\n- [ ] b 📅 2026-12-22 [waiting::Alice] [since::2026-12-20]\n- [ ] c 📅 2026-12-22 [blockedBy::[[Work#^abc123]]]\n- [ ] d 📅 2026-12-22",
    });
    expect(suggested(l)).toEqual(["d"]);
  });

  it("leave out day-off tasks and closed tasks", () => {
    const l = lists({ Home: "- [ ] Holiday #off 📅 2026-12-22\n- [x] done 📅 2026-12-22\n- [-] failed 📅 2026-12-22\n- [ ] d 📅 2026-12-22" });
    expect(suggested(l, opts({ dayOffTag: "off" }))).toEqual(["d"]);
  });

  // @tg: verifies:: [[openspec:what-now#Candidate tasks#Chosen context]]
  it("are the tasks of the chosen context", () => {
    const l = lists({ Home: "- [ ] a #work 📅 2026-12-22\n- [ ] b #home 📅 2026-12-22" });
    expect(suggested(l, opts({ inContext: (t) => t.tags.includes("work") }))).toEqual(["a"]);
  });

  // @tg: verifies:: [[openspec:what-now#Candidate tasks#Subtasks are not suggested]]
  it("are never subtasks", () => {
    expect(suggested(lists({ Home: "- [ ] p\n  - [ ] s 📅 2026-12-22" }))).toEqual([]);
  });

  it("leave out skipped tasks", () => {
    const l = lists({ Home: "- [ ] a 📅 2026-12-22\n- [ ] b 📅 2026-12-22" });
    expect(suggested(l, opts({ skipped: (_l, t) => t.title === "a" }))).toEqual(["b"]);
  });
});

describe("order of suggestions", () => {
  // @tg: verifies:: [[openspec:what-now#Suggested task#A timed task comes before an important one]]
  it("puts a time due within 30 minutes before priority", () => {
    const l = lists({ Home: "- [ ] Call bank 📅 2026-12-22 ⏰ 14:30\n- [ ] Report 📅 2026-12-22 [important::yes]" });
    expect(suggested(l, opts({ minutes: at(14, 10) }))[0]).toBe("Call bank");
  });

  // @tg: verifies:: [[openspec:what-now#Suggested task#A time later today does not count yet]]
  it("leaves a time later today to the later rules", () => {
    const l = lists({ Home: "- [ ] Dinner 📅 2026-12-22 ⏰ 19:00\n- [ ] Report 📅 2026-12-22 [important::yes]" });
    expect(suggested(l, opts({ minutes: at(14, 10) }))[0]).toBe("Report");
  });

  // @tg: verifies:: [[openspec:what-now#Suggested task#Deadline before priority]]
  it("puts a deadline of tomorrow or earlier before priority", () => {
    const l = lists({ Home: "- [ ] Report 📅 2026-12-22 [important::yes]\n- [ ] Taxes 📅 2026-12-22 🗓️ 2026-12-23" });
    expect(suggested(l)[0]).toBe("Taxes");
  });

  // @tg: verifies:: [[openspec:what-now#Suggested task#Priority as in Priority first]]
  it("orders by priority as Priority first does", () => {
    const l = lists({ Home: "- [ ] a 📅 2026-12-22 [urgent::yes]\n- [ ] b 📅 2026-12-22 [important::yes]\n- [ ] c 📅 2026-12-22 [important::yes] [urgent::yes]" });
    expect(suggested(l)).toEqual(["c", "b", "a"]);
  });

  // @tg: verifies:: [[openspec:what-now#Suggested task#More postponed days first]]
  it("puts more postponed days first", () => {
    const l = lists({ Home: "- [ ] Slides 📅 2026-12-22 [important::yes]\n- [ ] Report 📅 2026-12-22 [important::yes] [postponed::3]" });
    expect(suggested(l)[0]).toBe("Report");
  });

  // @tg: verifies:: [[openspec:what-now#Suggested task#Last day of a multi-day task]]
  it("puts a multi-day task on its last day first and one with days left last", () => {
    const l = lists({ Home: "- [ ] Tidy desk 📅 2026-12-22\n- [ ] Taxes 🛫 2026-12-20 📅 2026-12-22\n- [ ] Trip 🛫 2026-12-21 📅 2026-12-24" });
    expect(suggested(l)).toEqual(["Taxes", "Tidy desk", "Trip"]);
  });

  const ordered = "- [ ] a 📅 2026-12-22 [order::1]\n- [ ] b 📅 2026-12-22 [order::2]\n- [ ] c 📅 2026-12-22 [important::yes] [order::3]";

  // @tg: verifies:: [[openspec:what-now#Suggested task#Manual order as a tie-breaker]]
  it("uses the manual order to break ties", () => {
    expect(suggested(lists({ Home: ordered }))).toEqual(["c", "a", "b"]);
  });

  // @tg: verifies:: [[openspec:what-now#Suggested task#Manual order always first]]
  it("puts the manual order first with Always first", () => {
    expect(suggested(lists({ Home: ordered }), opts({ manualOrder: "first" }))).toEqual(["a", "b", "c"]);
  });

  // @tg: verifies:: [[openspec:what-now#Suggested task#The focused task first]]
  it("puts the task of the focus session first", () => {
    const l = lists({ Home: "- [ ] Report 📅 2026-12-22 [important::yes] [urgent::yes]\n- [ ] Tidy desk 📅 2026-12-22" });
    const focused = l[0].tasks[1].id;
    expect(suggested(l, opts({ focusTaskId: focused }))[0]).toBe("Tidy desk");
  });

  // @tg: verifies:: [[openspec:what-now#Suggested task#Sort mode does not matter]]
  it("does not depend on the sort mode", () => {
    // The order takes no sort mode at all: a time later than 30 minutes is no reason, priority decides
    const l = lists({ Home: "- [ ] a 📅 2026-12-22 ⏰ 08:00\n- [ ] b 📅 2026-12-22 [important::yes]" });
    expect(suggested(l, opts({ minutes: at(7) }))[0]).toBe("b");
  });

  it("orders by the earlier time, then by the lists and the files", () => {
    const l = lists({ Work: "- [ ] w 📅 2026-12-22", Home: "- [ ] late 📅 2026-12-22 ⏰ 18:00\n- [ ] early 📅 2026-12-22 ⏰ 16:00\n- [ ] h 📅 2026-12-22" });
    expect(suggested(l)).toEqual(["early", "late", "w", "h"]);
  });
});

describe("why line", () => {
  // @tg: verifies:: [[openspec:what-now#Why line#Several reasons]]
  it("joins the reasons", () => {
    expect(why("- [ ] Report 📅 2026-12-22 [important::yes] [postponed::3]")).toBe("Important · Postponed 3 days");
  });

  // @tg: verifies:: [[openspec:what-now#Why line#Timed task]]
  it("names a coming time and a passed one", () => {
    const md = "- [ ] Call bank 📅 2026-12-22 ⏰ 14:30";
    expect(why(md, opts({ minutes: at(14, 10) }))).toBe("Starts at 14:30");
    expect(why(md, opts({ minutes: at(15) }))).toBe("Planned for 14:30");
  });

  // @tg: verifies:: [[openspec:what-now#Why line#Multi-day task]]
  it("names the last day of a multi-day task", () => {
    expect(why("- [ ] Taxes 🛫 2026-12-20 📅 2026-12-22")).toBe("Last day of 12/20~12/22");
    expect(why("- [ ] Trip 🛫 2026-12-21 📅 2026-12-24")).toBe("Day 2 of 4");
  });

  // @tg: verifies:: [[openspec:what-now#Why line#At most three reasons]]
  it("shows at most three reasons", () => {
    const md = "- [ ] Review 📅 2026-12-22 ⏰ 09:00 🗓️ 2026-12-22 🔁 every week [important::yes] [postponed::2]";
    expect(why(md, opts({ minutes: at(9, 20) }))).toBe("Planned for 09:00 · Due today · Important");
  });

  // @tg: verifies:: [[openspec:what-now#Why line#No special reason]]
  it("reads Planned for today without a reason", () => {
    expect(why("- [ ] Tidy desk 📅 2026-12-22")).toBe("Planned for today");
  });

  it("names the focus session, the manual order, overdue days, the fit and the repeat rule", () => {
    const l = lists({ Home: "- [ ] a 📅 2026-12-22 [order::1]\n- [ ] b 📅 2026-12-22 [order::2]" });
    const o = opts({ manualOrder: "first" });
    const ordered = orderSuggestions(candidates(l, o), o);
    expect(whyLine(reasons(ordered[0], ordered, o))).toBe("First in your order");
    // The focus session decided, not the order
    const f = opts({ manualOrder: "first", focusTaskId: l[0].tasks[0].id });
    const focused = orderSuggestions(candidates(l, f), f);
    expect(whyLine(reasons(focused[0], focused, f))).toBe("You are focusing on this");
    expect(why("- [ ] Old 📅 2026-12-20")).toBe("2 days overdue");
    expect(why("- [ ] Late 📅 2026-12-22 🗓️ 2026-12-21")).toBe("1 day past its deadline");
    expect(why("- [ ] Water #5min 📅 2026-12-22", opts({ hint: 15 }))).toBe("Fits 15 min");
    expect(why("- [ ] Review 📅 2026-12-22 🔁 every week")).toMatch(/^Repeats /);
  });

  it("starts with Unscheduled for a task from Unscheduled", () => {
    const l = lists({ Home: "- [ ] Read book\n- [ ] Renew passport [important::yes]" });
    const o = opts();
    const rows = unscheduledSuggestions(l, o);
    expect(rows.map((r) => r.task.title)).toEqual(["Renew passport", "Read book"]);
    expect(whyLine(reasons(rows[0], rows, o, true))).toBe("Unscheduled · Important");
  });
});

describe("task length", () => {
  const task = (line: string) => parseMarkdown(line)[0];

  // @tg: verifies:: [[openspec:what-now#Time hint#Too long for the hint]]
  it("leaves out tasks longer than the hint", () => {
    const l = lists({ Home: "- [ ] Report 📅 2026-12-22 [important::yes] [estimate::2h]\n- [ ] Call bank 📅 2026-12-22 [estimate::10m]" });
    expect(suggested(l, opts({ hint: 15 }))).toEqual(["Call bank"]);
    expect(why("- [ ] Call bank 📅 2026-12-22 [estimate::10m]", opts({ hint: 15 }))).toBe("Fits 15 min");
    expect(suggested(l)).toEqual(["Report", "Call bank"]);
  });

  // @tg: verifies:: [[openspec:what-now#Time hint#Unknown length after known]]
  it("puts tasks of unknown length after those known to fit", () => {
    const l = lists({ Home: "- [ ] Slides 📅 2026-12-22 [important::yes]\n- [ ] Call bank 📅 2026-12-22 [estimate::10m]" });
    expect(suggested(l, opts({ hint: 15 }))).toEqual(["Call bank", "Slides"]);
  });

  // @tg: verifies:: [[openspec:what-now#Time hint#Duration tag]]
  it("takes the length of a duration tag without an estimate", () => {
    expect(taskLength(task("- [ ] Water plants #5min 📅 2026-12-22"), DEFAULT_DURATION_TAGS)).toBe(5);
    expect(taskLength(task("- [ ] Both #1h #15MIN"), DEFAULT_DURATION_TAGS)).toBe(15);
    expect(taskLength(task("- [ ] None #home"), DEFAULT_DURATION_TAGS)).toBeNull();
  });

  // @tg: verifies:: [[openspec:what-now#Time hint#Remaining time]]
  it("is the estimate less the time spent, at least 5 minutes", () => {
    expect(taskLength(task("- [ ] Report [estimate::2h] [spent::1h15m]"), DEFAULT_DURATION_TAGS)).toBe(45);
    expect(taskLength(task("- [ ] Over [estimate::1h] [spent::2h]"), DEFAULT_DURATION_TAGS)).toBe(5);
    // The estimate wins over a duration tag
    expect(taskLength(task("- [ ] Tagged #5min [estimate::1h]"), DEFAULT_DURATION_TAGS)).toBe(60);
  });

  // @tg: verifies:: [[openspec:planning-boards#Timetable placement rule]]
  it("is the whole estimate, whatever was spent, as the planned length", () => {
    expect(plannedLength(task("- [ ] Report [estimate::2h] [spent::1h15m]"), DEFAULT_DURATION_TAGS)).toBe(120);
    expect(plannedLength(task("- [ ] Water plants #5min [spent::1h]"), DEFAULT_DURATION_TAGS)).toBe(5);
    expect(plannedLength(task("- [ ] None [spent::1h]"), DEFAULT_DURATION_TAGS)).toBeNull();
  });
});

describe("empty states", () => {
  it("name the first reason that applies", () => {
    const md = (s: string) => lists({ Home: s });
    expect(emptyReason(md("- [ ] a 📅 2026-12-22 [estimate::2h]"), opts({ hint: 15 }), false)).toBe("hint");
    expect(emptyReason(md("- [ ] b #home 📅 2026-12-22"), opts({ inContext: (t) => t.tags.includes("work") }), true)).toBe("context");
    expect(emptyReason(md("- [ ] a 📅 2026-12-22"), opts({ skipped: () => true }), false)).toBe("skipped");
    expect(emptyReason(md("- [ ] a 📅 2026-12-22 [waiting::Alice]"), opts(), false)).toBe("blocked");
    expect(emptyReason(md("- [x] a 📅 2026-12-22\n- [ ] Read book"), opts(), false)).toBe("nothing");
  });
});

describe("skips", () => {
  const [home] = lists({ Home: "- [ ] Report 📅 2026-12-22\n- [ ] Linked 📅 2026-12-22 ^abc" });
  const [report, linked] = home.tasks;
  const NOON = new Date(2026, 11, 22, 12).getTime();

  it("find a task by its content, and by its block id if it has one", () => {
    expect(isSkipped([skipOf(home, report, null)], home, report, NOON)).toBe(true);
    expect(isSkipped([skipOf(home, linked, null)], home, linked, NOON)).toBe(true);
    // The block id identifies the task even after it was renamed
    expect(isSkipped([{ ...skipOf(home, linked, null), title: "Old title" }], home, linked, NOON)).toBe(true);
  });

  // @tg: verifies:: [[openspec:what-now#Skips are remembered#Renamed task]]
  it("do not match a renamed task without a block id", () => {
    const skip = skipOf(home, report, null);
    const renamed = parseMarkdown("- [ ] Annual report 📅 2026-12-22")[0];
    expect(isSkipped([skip], home, renamed, NOON)).toBe(false);
  });

  // @tg: verifies:: [[openspec:what-now#Later today#Back after two hours]]
  it("of Later today end after their time", () => {
    const ten = new Date(2026, 11, 22, 10).getTime();
    const skip = skipOf(home, report, ten + 2 * 3600_000);
    expect(isSkipped([skip], home, report, new Date(2026, 11, 22, 11, 30).getTime())).toBe(true);
    expect(isSkipped([skip], home, report, new Date(2026, 11, 22, 12, 5).getTime())).toBe(false);
  });

  // @tg: verifies:: [[openspec:what-now#Skips are remembered#Forgotten on a new day]]
  it("of another day are forgotten", () => {
    const saved = { day: "2026-12-22", skips: [skipOf(home, report, null)] };
    expect(validSkips(saved, "2026-12-22").skips).toHaveLength(1);
    expect(validSkips(saved, "2026-12-23")).toEqual({ day: "2026-12-23", skips: [] });
    expect(validSkips("junk", "2026-12-22")).toEqual({ day: "2026-12-22", skips: [] });
    expect(validSkips({ day: "2026-12-22", skips: [{ list: 1 }, null] }, "2026-12-22").skips).toEqual([]);
  });
});

describe("duration tag settings", () => {
  // @tg: verifies:: [[openspec:settings#What now settings#Invalid row]]
  it("mark invalid tags, repeated tags and minutes outside the range", () => {
    const rows = [
      { tag: "#5min", minutes: 5 },
      { tag: "#123", minutes: 10 },
      { tag: "5MIN", minutes: 7 },
      { tag: "quick", minutes: 0 },
      { tag: "long", minutes: 481 },
      { tag: "ok", minutes: 480 },
    ];
    expect(rows.map((_, i) => durationTagProblem(rows, i))).toEqual([null, "tag", "repeated", "minutes", "minutes", null]);
    expect(validDurationTags(rows)).toEqual([
      { tag: "5min", minutes: 5 },
      { tag: "ok", minutes: 480 },
    ]);
  });

  it("start with the initial tags and keep saved rows", () => {
    expect(toDurationTags(undefined)).toEqual([
      { tag: "5min", minutes: 5 },
      { tag: "15min", minutes: 15 },
      { tag: "30min", minutes: 30 },
      { tag: "1h", minutes: 60 },
    ]);
    expect(toDurationTags([{ tag: "#123", minutes: 3 }, "x", { tag: "a" }])).toEqual([{ tag: "#123", minutes: 3 }]);
  });
});
