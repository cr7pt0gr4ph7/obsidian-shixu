// @vitest-environment jsdom
// Tests of the filter as a search text and back: openspec/specs/main-view/spec.md ("Filter as a search text", "Filter
// from a search text"), against the task store and the settings of a running plugin
import { describe, expect, it } from "vitest";
import type { ContextFilter, TaskContext } from "@quiet-tasks/task-views/contexts";
import type { QuadDateFilter, QuickFilter, ViewFilter } from "#obsidian-plugin/view/filters";
import { matchesQuery, matchesQuickFilter } from "#obsidian-plugin/view/filters";
import { quadDateMatches } from "#obsidian-plugin/view/boards/quadrant";
import { visibleLists } from "#obsidian-plugin/view/boards/lists";
import { applyFilterQuery, filterToQuery, readFilterQuery } from "#obsidian-plugin/view/filterQuery";
import { GOALS, setup, type Harness } from "./harness";
import { WORK } from "./helpers";

const HOME: TaskContext = { name: "Home", tags: [{ tag: "home", includeSubtags: true }], color: "green", icon: "home" };
const ERRANDS: TaskContext = { name: "Out and about", tags: [{ tag: "errand", includeSubtags: false }], color: "red", icon: "home" };

/** Tasks that tell the task itself, its subtasks and its list apart in every kind of filter; today is 2026-12-08 */
const FILES = {
  House: [
    "- [ ] Paint #x",
    "- [ ] Call bank #work",
    "  - [ ] child",
    "- [ ] Garden",
    "  - [ ] call Anna #x",
    "- [ ] Trip #x #errand",
    "  - [ ] pack #home",
    "- [/] Shelf #home/garden [goal::[[Ship v2]]]",
    "  - [ ] screws",
  ],
  Office: [
    "- [ ] Report 📅 2026-12-08",
    "- [ ] Mail 📅 2026-12-07",
    "  - [ ] call back 📅 2026-12-08",
    "- [ ] Plan 📅 2026-11-20 [important::yes]",
    "- [x] Done call 📅 2026-12-01 ✅ 2026-12-08",
    "- [x] Undated ✅ 2026-12-08",
    "- [ ] Late [postponed::2] 📅 2026-12-20",
    "- [&] Quote",
    "- [ ] Offer [waiting::Bob] #work",
    "  - [/] draft [important::yes] [urgent::yes]",
    "- [ ] Span 🛫 2026-12-01 📅 2026-12-09 #work #x",
    "- [ ] Weekly 🔁 every week 📅 2026-12-30",
    "- [ ] Due 🗓️ 2026-12-10",
  ],
  "Projects/Tasks/Release.md": ["---", 'goal: "[[Ship v2]]"', "---", "- [ ] Test #home", "- [ ] Publish [goal::[[Learn piano]]]", "  - [ ] call press [goal::[[Ship v2]]]"],
  "Side projects": ["- [ ] Blog #x #work", "- [ ] OR"],
};

const start = async () => {
  const files = Object.fromEntries(Object.entries(FILES).map(([k, v]) => [k, v.join("\n")]));
  const h = await setup({
    now: "2026-12-08T10:00",
    files: { ...files, [`${GOALS}/Ship v2.md`]: "", [`${GOALS}/Learn piano.md`]: "" },
    settings: { contexts: [WORK, HOME, ERRANDS], pinnedLists: ["Office"], autoPostpone: false },
  });
  h.ctx.setSection("all");
  return h;
};

const tag = (value: string, negated = false): ViewFilter => ({ kind: "tag", value, negated });
const list = (value: string, negated = false): ViewFilter => ({ kind: "list", value, negated });
const goal = (value: string, negated = false): ViewFilter => ({ kind: "goal", value, negated });
const context = (name: string, negated = false): ContextFilter => ({ kind: "context", name, negated });
const unassigned = (negated = false): ContextFilter => ({ kind: "unassigned", negated });

/** What the helpers below need of a harness; its `ctx` can only be read while the view is open */
type Filtered = Pick<Harness, "ctx" | "plugin">;

/** The top-level tasks the filters of the view let through */
function shown(h: Filtered): string[] {
  const { ctx } = h;
  const matrix = ctx.matrixShown();
  const out: string[] = [];
  for (const l of matrix ? ctx.store.lists : visibleLists(ctx)) {
    if (matrix && ctx.matrixList() && ctx.matrixList() !== l.name) continue;
    for (const t of l.tasks) if ((matrix ? quadDateMatches(ctx, t) : matchesQuickFilter(ctx, t)) && matchesQuery(ctx, t, l.name)) out.push(t.title);
  }
  return out.sort();
}

/** The top-level tasks a search text finds on its own */
const found = (h: Filtered, text: string) => {
  const tree = h.plugin.queries.parseQuery(text);
  expect(h.plugin.queries.problemsOf(tree), text).toEqual([]);
  return h.plugin.queries.queryTasks(text).map((r) => r.task.title).sort();
};

async function set(h: Filtered, filters: ViewFilter[], query = "", contexts: ContextFilter[] = []) {
  h.ctx.filters = filters;
  h.ctx.query = query;
  await h.ctx.setChosenContexts(contexts);
}

describe("filter as a search text", () => {
  // @tg: verifies:: [[openspec:main-view#Filter as a search text#Pills and contexts]]
  it("writes contexts, pills and the search", async () => {
    const h = await start();
    expect(filterToQuery(h.ctx)).toBe("");
    await set(h, [list("House"), tag("x"), list("Side projects"), list("Office", true)], "", [context("Work"), context("Home")]);
    expect(filterToQuery(h.ctx)).toBe('(context:Work OR context:Home) (list:House OR list:"Side projects") tag:#x -list:Office');
    await set(h, [tag("x", true), goal("Ship v2", true)], "", [context("Out and about", true)]);
    expect(filterToQuery(h.ctx)).toBe('is:(-context:"Out and about") is:(-tag:#x) is:(-goal-self:"Ship v2")');
    await set(h, [], "", [unassigned()]);
    expect(filterToQuery(h.ctx)).toBe("is:(-has:(has:context))");
    await set(h, [], "", [unassigned(true)]);
    expect(filterToQuery(h.ctx)).toBe("is:(has:(has:context))");
  });

  // @tg: verifies:: [[openspec:main-view#Filter as a search text#Filter together with text]]
  it("keeps a shown tag and the search text apart, as the pill does", async () => {
    const h = await start();
    await set(h, [tag("x")], "bank OR pack");
    expect(filterToQuery(h.ctx)).toBe("is:(has:(tag:#x)) (bank OR pack)");
    // "pack" is on the subtask, the tag on the task
    expect(shown(h)).toEqual(["Trip"]);
    expect(found(h, filterToQuery(h.ctx))).toEqual(["Trip"]);
  });

  // @tg: verifies:: [[openspec:main-view#Filter as a search text#Only a search text]]
  it("returns the search as typed when nothing else filters", async () => {
    const h = await start();
    await set(h, [], 'bank  "or" date:tomorow');
    expect(filterToQuery(h.ctx)).toBe('bank  "or" date:tomorow');
    await set(h, [list("House")], "bank date:tomorow");
    expect(filterToQuery(h.ctx)).toBe("list:House bank date:tomorow");
  });

  // @tg: verifies:: [[openspec:main-view#Filter as a search text#Filters of the board]]
  it("writes the filters of the shown board only", async () => {
    const h = await start();
    h.ctx.quickFilter = "waiting";
    h.ctx.quadDateFilter = "week";
    h.ctx.quadListFilter = "Office";
    h.ctx.quadActionable = true;
    expect(filterToQuery(h.ctx)).toBe("is:(status:waiting OR is:waiting)");
    h.ctx.setSection("matrix");
    expect(filterToQuery(h.ctx)).toBe("list:Office is:(date:this-week OR status:open date:<today) is:(is:actionable)");
    h.ctx.setSection("day");
    expect(filterToQuery(h.ctx)).toBe("");
  });

  it("leaves out a filter on a list that is gone", async () => {
    const h = await start();
    await set(h, [list("Gone"), list("Gone too", true), tag("x")]);
    expect(filterToQuery(h.ctx)).toBe("tag:#x");
  });

  it("shows the same tasks for every quick filter and matrix filter", async () => {
    const h = await start();
    for (const key of ["favorites", "important", "urgent", "today", "overdue", "postponed", "repeat", "in-progress", "waiting", "actionable"] as QuickFilter[]) {
      h.ctx.quickFilter = key;
      expect(shown(h).length, key).toBeGreaterThan(key === "urgent" ? -1 : 0);
      expect(found(h, filterToQuery(h.ctx)), key).toEqual(shown(h));
    }
    h.ctx.setSection("matrix");
    h.ctx.quadCustomDate = "2026-12-07";
    for (const key of ["today", "overdue", "week", "month", "postponed", "dated", "undated", "custom"] as QuadDateFilter[]) {
      h.ctx.quadDateFilter = key;
      expect(shown(h).length, key).toBeGreaterThan(0);
      expect(found(h, filterToQuery(h.ctx)), key).toEqual(shown(h));
    }
  });
});

describe("filter from a search text", () => {
  // @tg: verifies:: [[openspec:main-view#Filter from a search text#Terms that are controls]]
  it("reads terms that mean a control, in other spellings too", async () => {
    const h = await start();
    const read = (text: string) => readFilterQuery(h.ctx, text);
    expect(read('list:(house OR "side projects") tag:X')).toEqual({ contexts: [], filters: [list("House"), list("Side projects"), tag("x")], query: "" });
    expect(read("-is:(tag:#x) context:home")).toEqual({ contexts: [context("Home")], filters: [tag("x", true)], query: "" });
    expect(read("is:(-tag:#x -context:Work is:important)")).toEqual({ contexts: [context("Work", true)], filters: [tag("x", true)], query: "is:(is:important)" });
    expect(read("is:(has:(context:Work) OR -has:(has:context))").contexts).toEqual([context("Work"), unassigned()]);
  });

  // @tg: verifies:: [[openspec:main-view#Filter from a search text#Terms that stay in the search]]
  it("leaves terms with another meaning in the search, as typed if that is all of them", async () => {
    const h = await start();
    for (const text of [
      "-tag:#x",
      "-context:Work",
      "-goal:x",
      "tag:#x  call",
      "tag:#x/",
      "tag:#x OR tag:#y",
      "list:Gone",
      "list:/Ho/",
      "context:Gone",
      "title:(list:House)",
      "",
      "status:open",
    ]) {
      expect(readFilterQuery(h.ctx, text), text).toEqual({ contexts: [], filters: [], query: text });
    }
    // One control cannot hold both
    expect(readFilterQuery(h.ctx, "list:House list:Office")).toEqual({ contexts: [], filters: [list("House")], query: "list:Office" });
    expect(readFilterQuery(h.ctx, "tag:#x is:(-tag:#x)")).toEqual({ contexts: [], filters: [tag("x")], query: "is:(-tag:#x)" });
  });

  // @tg: verifies:: [[openspec:main-view#Filter from a search text#Applying replaces the whole filter]]
  it("replaces the whole filter, the saved contexts included", async () => {
    const h = await start();
    await set(h, [tag("x")], "bank", [context("Home")]);
    h.ctx.quickFilter = "today";
    await applyFilterQuery(h.ctx, "context:Work list:Office is:(is:overdue)");
    expect(h.ctx.filters).toEqual([list("Office")]);
    expect(h.ctx.query).toBe("is:(is:overdue)");
    expect(h.ctx.quickFilter).toBe("all");
    expect(h.settings.activeContext).toEqual({ kind: "context", name: "Work" });
    await applyFilterQuery(h.ctx, "bank");
    expect(h.ctx.filters).toEqual([]);
    expect(h.settings.activeContext).toBeNull();
    expect(h.ctx.section).toBe("all");
  });

  // @tg: verifies:: [[openspec:main-view#Filter from a search text#Round trip]]
  it("shows the same tasks for a filter, its text, and the filter read from it", async () => {
    const opened = await start();
    const h: Filtered = { ctx: opened.ctx, plugin: opened.plugin };
    // Only the filter's state is compared: an open view would render again after each of the 300 changes, which takes
    // most of the time and ran into the timeout in CI
    await opened.closeView();
    let seed = 7;
    const rand = () => ((seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff) >>> 8) / 0x800000;
    const some = <T>(all: T[], p: number) => all.filter(() => rand() < p);
    const neg = () => rand() < 0.4;
    const queries = ["", "", "call", "-call", "call OR paint", "title:call -tag:#x", "is:important", "tag:#x call", "list:House", "is:(tag:#home) list:House", "-is:subtask", "bad date:tomorow"];
    const results = new Set<string>();
    for (let i = 0; i < 100; i++) {
      const filters = [
        ...some(["x", "work", "home"], 0.2).map((t) => tag(t, neg())),
        ...some(["House", "Office", "Side projects", "Release"], 0.2).map((l) => list(l, neg())),
        ...some(["Ship v2", "Learn piano"], 0.12).map((g) => goal(g, neg())),
      ].sort(() => rand() - 0.5);
      const contexts = [...some(["Work", "Home", "Out and about"], 0.2).map((c) => context(c, neg())), ...some([0], 0.15).map(() => unassigned(neg()))];
      await set(h, filters, queries[Math.floor(rand() * queries.length)], contexts);
      h.ctx.quickFilter = rand() < 0.8 ? "all" : (["today", "waiting", "favorites", "postponed"] as const)[Math.floor(rand() * 4)];
      const before = shown(h);
      const text = filterToQuery(h.ctx);
      results.add(before.join());
      if (!text.includes("tomorow")) expect(found(h, text), text).toEqual(before);
      await applyFilterQuery(h.ctx, text);
      expect(shown(h), text).toEqual(before);
      // Written and read once, the text stays the same
      const again = filterToQuery(h.ctx);
      await applyFilterQuery(h.ctx, again);
      expect(filterToQuery(h.ctx), text).toBe(again);
    }
    // The samples are not all empty or alike
    expect(results.size).toBeGreaterThan(20);
  });

  it("tells lists apart that differ only in upper and lower case", async () => {
    const h = await start();
    h.ctx.store.lists.push({ ...h.ctx.store.list("House")!, name: "HOUSE", path: "x/HOUSE.md", tasks: [] });
    await set(h, [list("House")]);
    expect(filterToQuery(h.ctx)).toBe("match-case:(list:House)");
    expect(readFilterQuery(h.ctx, "match-case:(list:House)").filters).toEqual([list("House")]);
    expect(readFilterQuery(h.ctx, "list:House")).toEqual({ contexts: [], filters: [], query: "list:House" });
  });
});
