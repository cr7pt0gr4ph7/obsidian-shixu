// @vitest-environment jsdom
// UI tests for the search query language in the view: openspec/specs/main-view/spec.md ("Search", "Hide completed tasks",
// "Matches in other views", "Escape key", "Search problems", "Search operator list"), openspec/specs/memos/spec.md
// ("Memo list") and the query functions the plugin offers (openspec/specs/search-query/spec.md)
import { describe, expect, it, vi } from "vitest";
import { GOALS, MEMOS, setup, text, type Harness } from "./harness";

const search = (h: Harness) => h.$(".qx-header .qx-search") as HTMLInputElement;
const problemLine = (h: Harness) => h.$(".qx-header .qx-search-below.is-problem");
const operatorList = (h: Harness) => h.$(".qx-header .qx-search-ops");
const operatorNames = (h: Harness) => [...h.$$(".qx-header .qx-search-op-name")].map((e) => e.textContent);
const otherMatches = (h: Harness) => [...h.$$(".qx-other-match-title")].map((e) => e.textContent);

/** Boot with these lists and goal notes; `find` gives the titles of the tasks a query shows, as other plugins get them */
async function finder(files: Record<string, string>) {
  const h = await setup({ files: { ...files, [`${GOALS}/Ship v2.md`]: "", [`${GOALS}/Learn piano.md`]: "" } });
  return { h, find: (q: string) => h.plugin.queries.queryTasks(q).map((r) => r.task.title) };
}

describe("search query", () => {
  describe("list expressions", () => {
    // @tg: verifies:: [[openspec:search-query#List expressions#Lists by the tags of their file]]
    it("matches list:(tag:…) by the tags in the frontmatter of the list's file", async () => {
      const { h, find } = await finder({
        "Projects/Tasks/Alpha.md": "---\ntags: [project, area/work]\n---\n- [ ] a",
        Beta: "- [ ] b #project",
        "Projects/Tasks/Gamma.md": "---\nTag: Project\n---\n- [ ] g",
      });
      expect(find("list:(tag:#project)").sort()).toEqual(["a", "g"]);
      expect(find("list:(tag:#area/)")).toEqual(["a"]);
      expect(find("list:(tag:#area)")).toEqual([]);
      h.ctx.setSection("all");
      await h.type(search(h), "list:(tag:#area/)");
      expect(h.titles()).toEqual(["a"]);
      expect(problemLine(h)).toBeNull();
    });

    // @tg: verifies:: [[openspec:search-query#List expressions#Change to a list]]
    it("follows changes to the tasks of a list", async () => {
      const h = await setup({ files: { Home: "- [ ] Clean\n- [ ] Write", Work: "- [ ] w" } });
      h.ctx.setSection("all");
      await h.type(search(h), "list:(task:call)");
      expect(h.titles()).toEqual([]);
      const task = h.store.list("Home")!.tasks[1];
      await h.store.update(task.id, { title: "Call Anna" });
      await h.advance(0);
      expect(h.titles().sort()).toEqual(["Call Anna", "Clean"]);
      // Changes to the file from outside, too
      await h.vault.externalModify("Projects/Tasks/Work.md", "- [ ] w\n- [ ] Call Ben\n");
      await h.advance(1000);
      expect(h.titles().sort()).toEqual(["Call Anna", "Call Ben", "Clean", "w"]);
    });
  });

  describe("goals, people and blockers", () => {
    // @tg: verifies:: [[openspec:search-query#Goal, waiting and link operators#Goal]]
    it("matches goal: as the goal filter does", async () => {
      const { h, find } = await finder({
        Website: "- [ ] a",
        Work: "- [ ] b [goal::[[Ship v2]]]\n- [ ] c\n  - [ ] c1 [goal::[[Ship v2]]]\n- [ ] d [goal::[[Learn piano]]]",
      });
      await h.store.setListGoals("Website", [h.store.goalByName("Ship v2")!]);
      expect(find('goal:"ship v2"').sort()).toEqual(["a", "b", "c"]);
      expect(find('-goal:"ship v2"').sort()).toEqual(["a", "c", "d"]);
      expect(find("goal:ship")).toEqual([]);
      expect(find('is:(goal:"Ship v2")').sort()).toEqual(["a", "b"]);
      // The search box asks the same facts
      h.ctx.setSection("all");
      await h.type(search(h), 'goal:"Learn piano"');
      expect(h.titles()).toEqual(["d"]);
    });

    // @tg: verifies:: [[openspec:search-query#Goal, waiting and link operators#Goal of the task itself]]
    it("matches goal-self: by the task's own line only", async () => {
      const { h, find } = await finder({
        Website: "- [ ] a",
        Work: "- [ ] b [goal::[[Ship v2]]]\n- [ ] c\n  - [ ] c1 [goal::[[Ship v2]]]\n- [ ] d [goal::[[Learn piano]]]",
      });
      await h.store.setListGoals("Website", [h.store.goalByName("Ship v2")!]);
      expect(find('is:(goal-self:"Ship v2")')).toEqual(["b"]);
      expect(find('is:(-goal-self:"Ship v2")').sort()).toEqual(["a", "c", "d"]);
    });

    // @tg: verifies:: [[openspec:search-query#Status and flag operators#Favorite lists]]
    it("matches is:favorite by the pinned lists", async () => {
      const { h, find } = await finder({ Work: "- [ ] a", Home: "- [ ] b" });
      expect(find("is:favorite")).toEqual([]);
      await h.store.setListPinned("Work", true);
      expect(find("is:favorite")).toEqual(["a"]);
    });

    // @tg: verifies:: [[openspec:search-query#Top-level and whole-tree groups#In Waiting for]]
    it("tests is:(…) on the top-level task in Waiting for", async () => {
      const { h } = await finder({ Work: "- [ ] a\n  - [ ] b #x [waiting::Bob]" });
      h.ctx.setSection("waiting");
      await h.type(search(h), "is:(tag:#x)");
      expect(h.titles()).toEqual([]);
      await h.type(search(h), "is:(title:a)");
      expect(h.titles()).toEqual(["b"]);
      await h.type(search(h), "is:subtask");
      expect(h.titles()).toEqual(["b"]);
    });

    // @tg: verifies:: [[openspec:search-query#Goal, waiting and link operators#Person]]
    it("matches waiting: by a part of the person's name, on open tasks", async () => {
      const { find } = await finder({ Work: "- [ ] a [waiting::[[Alice Smith]]]\n- [ ] b [waiting::Bob]\n- [x] c [waiting::Bob]" });
      expect(find("waiting:alice")).toEqual(["a"]);
      expect(find("waiting:bob")).toEqual(["b"]);
    });

    // @tg: verifies:: [[openspec:search-query#Status and flag operators#Waiting, blocked and actionable]]
    it("matches is:waiting, is:blocked and is:actionable by the rules of the view", async () => {
      const { find } = await finder({ Work: "- [ ] a ^a1\n- [ ] b [blockedBy::[[Work#^a1]]]\n- [ ] c [waiting::Bob]\n- [x] d [waiting::Bob]\n- [ ] e" });
      expect(find("is:blocked")).toEqual(["b"]);
      expect(find("is:waiting")).toEqual(["c"]);
      expect(find("is:actionable")).toEqual(["a", "e"]);
    });
  });

  describe("search", () => {
    // @tg: verifies:: [[openspec:main-view#Search#Several words]]
    it("needs every word of the search, in any place", async () => {
      const h = await setup({ files: { Home: "- [ ] Invoice for March\n  > pay by Friday\n- [ ] Pay rent" }, settings: { defaultSection: "list" } });
      await h.type(search(h), "pay invoice");
      expect(h.titles()).toEqual(["Invoice for March"]);
    });

    // @tg: verifies:: [[openspec:main-view#Search#Query with operators]]
    it("filters by a query with operators", async () => {
      const h = await setup({
        files: { Home: "- [ ] Send invoice #billing\n- [ ] Check invoice\n- [x] Pay invoice ✅ 2026-12-04" },
        settings: { defaultSection: "list" },
      });
      await h.type(search(h), "invoice -tag:#billing status:open");
      expect(h.titles()).toEqual(["Check invoice"]);
    });

    // @tg: verifies:: [[openspec:main-view#Search#Query and tag filter together]]
    it("combines the query with the tag filter, neither changing the other", async () => {
      const h = await setup({ files: { Home: "- [ ] a #x 📅 2026-12-05\n- [ ] b #x 📅 2026-12-05\n- [ ] a2 📅 2026-12-05" } });
      await h.click(h.railItem("x"));
      expect(h.titles(h.$(".qx-day-card-body")!)).toEqual(["a", "b"]);
      await h.type(search(h), "title:a");
      expect(h.titles(h.$(".qx-day-card-body")!)).toEqual(["a"]);
      expect(h.byText(".qx-filterbar .qx-filter-pill", "x ×")).not.toBeNull();
      expect(search(h).value).toBe("title:a");
      expect(h.ctx.filters).toEqual([{ kind: "tag", value: "x", negated: false }]);
    });

    // @tg: verifies:: [[openspec:main-view#Search#Pill shows the typed text]]
    it("shows the query as typed in its pill", async () => {
      const h = await setup({ files: { Home: "- [x] Paid invoice 📅 2026-12-05 ✅ 2026-12-05\n- [ ] Other 📅 2026-12-05" } });
      await h.type(search(h), "is:done  invoice");
      const pill = h.byText(".qx-filterbar .qx-filter-pill", '"is:done  invoice" ×');
      await h.click(pill);
      expect(h.ctx.query).toBe("");
    });

    // @tg: verifies:: [[openspec:search-query#Date values#Day change]]
    it("resolves relative dates again when the day changes", async () => {
      const h = await setup({ files: { Home: "- [ ] tomorrow's 📅 2026-12-20" }, now: "2026-12-19T23:59", settings: { defaultSection: "list", autoPostpone: false } });
      await h.type(search(h), "date:today");
      expect(h.titles()).toEqual([]);
      await vi.advanceTimersByTimeAsync(60_000);
      await h.advance(0);
      expect(h.titles()).toEqual(["tomorrow's"]);
    });
  });

  describe("context operator", () => {
    // @tg: verifies:: [[openspec:search-query#Context operator#Tasks of a context]]
    // @tg: verifies:: [[openspec:search-query#Context operator#Not in a context]]
    it("filters by the tasks (not) in a context, by name and ignoring case", async () => {
      const h = await setup({
        files: { Home: "- [ ] a #work\n- [ ] b\n  - [ ] c #work\n- [ ] d #home" },
        settings: { defaultSection: "list", contexts: [{ name: "Work", tags: [{ tag: "work", includeSubtags: false }], color: "blue", icon: "layers" }] },
      });
      await h.type(search(h), "context:work");
      expect(h.titles().filter((t) => t !== "c")).toEqual(["a", "b"]);
      await h.type(search(h), "-context:WORK");
      expect(h.titles().filter((t) => t !== "c")).toEqual(["b", "d"]);
      expect(problemLine(h)).toBeNull();
    });

    // @tg: verifies:: [[openspec:search-query#Reach of tag and context operators#Always with subtasks]]
    // @tg: verifies:: [[openspec:search-query#Reach of tag and context operators#Only the task itself]]
    // @tg: verifies:: [[openspec:search-query#Reach of tag and context operators#Tag on a subtask]]
    it("offers -any and -self variants of tag: and context:", async () => {
      const h = await setup({
        files: { Home: "- [ ] a #work\n- [ ] b\n  - [ ] c #work\n- [ ] d #home" },
        settings: { defaultSection: "list", contexts: [{ name: "Work", tags: [{ tag: "work", includeSubtags: false }], color: "blue", icon: "layers" }] },
      });
      const shownTop = () => h.titles().filter((t) => t !== "c");
      await h.type(search(h), "-context-any:Work");
      expect(shownTop()).toEqual(["d"]);
      await h.type(search(h), "title:b context-self:Work");
      expect(shownTop()).toEqual([]);
      await h.type(search(h), "title:b tag:#work");
      expect(shownTop()).toEqual(["b"]);
      await h.type(search(h), "-tag:#work");
      expect(shownTop()).toEqual(["b", "d"]);
      await h.type(search(h), "-tag-any:#work");
      expect(shownTop()).toEqual(["d"]);
      expect(problemLine(h)).toBeNull();
    });

    it("follows a context's tags when they change", async () => {
      const h = await setup({
        files: { Home: "- [ ] a #work\n- [ ] d #home" },
        settings: { defaultSection: "list", contexts: [{ name: "Work", tags: [{ tag: "work", includeSubtags: false }], color: "blue", icon: "layers" }] },
      });
      await h.type(search(h), "context:Work");
      expect(h.titles()).toEqual(["a"]);
      h.settings.contexts![0].tags = [{ tag: "home", includeSubtags: false }];
      h.ctx.refresh();
      await h.advance(0);
      expect(h.titles()).toEqual(["d"]);
    });
  });

  describe("top-level and whole-tree groups", () => {
    // @tg: verifies:: [[openspec:search-query#Top-level and whole-tree groups#Only the top-level task]]
    // @tg: verifies:: [[openspec:search-query#Top-level and whole-tree groups#Subtasks in a context]]
    it("filters by is:(…) on the top-level task and has:(…) on its subtasks", async () => {
      const h = await setup({
        files: { Home: "- [ ] a #work\n- [ ] b\n  - [ ] c #work\n- [ ] d #home" },
        settings: {
          defaultSection: "list",
          contexts: [
            { name: "Work", tags: [{ tag: "work", includeSubtags: false }], color: "blue", icon: "layers" },
            { name: "Home", tags: [{ tag: "home", includeSubtags: false }], color: "green", icon: "layers" },
          ],
        },
      });
      const top = () => h.titles().filter((t) => t !== "c");
      await h.type(search(h), "is:(context:Work OR context:Home)");
      expect(top()).toEqual(["a", "d"]);
      await h.type(search(h), "has:(is:subtask context:Work)");
      expect(top()).toEqual(["b"]);
      expect(problemLine(h)).toBeNull();
    });
  });

  describe("hide completed tasks", () => {
    // @tg: verifies:: [[openspec:main-view#Hide completed tasks#Operators alone follow the toggle]]
    it("follows the toggle for a query of operators only", async () => {
      const h = await setup({ files: { Home: "- [ ] a [important::yes]\n- [x] b [important::yes] ✅ 2026-12-04" }, settings: { defaultSection: "list" } });
      await h.type(search(h), "is:important");
      expect(h.titles()).toEqual(["a"]);
    });

    // @tg: verifies:: [[openspec:main-view#Hide completed tasks#Asking for closed tasks]]
    it("shows closed tasks for a query that asks for them", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [x] b ✅ 2026-12-04\n- [-] c ❌ 2026-12-04" }, settings: { defaultSection: "list" } });
      await h.type(search(h), "is:done");
      expect(h.titles()).toEqual(["b"]);
      await h.type(search(h), "completed:<today");
      expect(h.titles().sort()).toEqual(["b", "c"]);
      await h.type(search(h), "task-done:c");
      expect(h.titles()).toEqual(["c"]);
    });

    // @tg: verifies:: [[openspec:main-view#Hide completed tasks#Asking for open tasks does not show closed ones]]
    it("keeps closed tasks hidden for a query that asks for open tasks", async () => {
      const h = await setup({ files: { Work: "- [x] b ✅ 2026-12-04\n  - [ ] c\n- [ ] d" }, settings: { defaultSection: "list" } });
      await h.type(search(h), "status:open list:Work");
      expect(h.titles()).toEqual(["d"]);
    });
  });

  describe("matches in other views", () => {
    // @tg: verifies:: [[openspec:main-view#Matches in other views#Query with operators]]
    it("lists the other matches of a query with operators", async () => {
      const h = await setup({ files: { Work: "- [ ] Plan [important::yes] 📅 2026-12-20\n- [ ] Call" }, now: "2026-12-16T10:00", settings: { autoPostpone: false } });
      await h.type(search(h), "is:important date:this-week");
      expect(text(h.$(".qx-other-matches-head"))).toContain("1");
      expect(otherMatches(h)).toEqual(["Plan"]);
    });

    // @tg: verifies:: [[openspec:main-view#Matches in other views#Query with a problem]]
    it("keeps the other matches while a term has a problem", async () => {
      const h = await setup({ files: { Work: "- [ ] Send invoice\n- [x] Pay invoice ✅ 2026-12-01\n- [ ] Call bank" } });
      await h.type(search(h), "invoice");
      expect(otherMatches(h)).toEqual(["Send invoice", "Pay invoice"]);
      await h.type(search(h), "invoice date:tomorow");
      expect(otherMatches(h)).toEqual(["Send invoice", "Pay invoice"]);
    });
  });

  describe("escape key", () => {
    // @tg: verifies:: [[openspec:main-view#Escape key#Escape closes the operator list first]]
    it("closes the operator list before it leaves the search box", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: { defaultSection: "list" } });
      h.root.focus();
      await h.press("/");
      expect(operatorList(h)).not.toBeNull();
      await h.press("Escape");
      expect(operatorList(h)).toBeNull();
      expect(document.activeElement).toBe(search(h));
      await h.press("Escape");
      expect(document.activeElement).not.toBe(search(h));
    });
  });

  describe("search problems", () => {
    // @tg: verifies:: [[openspec:search-query#Estimate operator#Not a duration]]
    it("names a duration and a deadline that cannot be read", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: { defaultSection: "list" } });
      await h.type(search(h), "estimate:long");
      expect(text(problemLine(h))).toBe("Not a duration such as 30m or 1h30m: estimate:long");
      await h.type(search(h), "due:tomorow");
      expect(text(problemLine(h))).toBe("Unknown date: due:tomorow");
    });

    // @tg: verifies:: [[openspec:main-view#Search problems#Unknown date]]
    it("marks the box, names the problem and keeps the results of the rest", async () => {
      const h = await setup({ files: { Home: "- [ ] Send invoice\n- [ ] Call bank" }, settings: { defaultSection: "list" } });
      await h.type(search(h), "invoice");
      expect(h.titles()).toEqual(["Send invoice"]);
      await h.type(search(h), "invoice date:tomorow");
      expect(h.$(".qx-header .qx-search-wrap")!.classList).toContain("is-invalid");
      expect(search(h).getAttribute("aria-invalid")).toBe("true");
      expect(text(problemLine(h))).toBe("Unknown date: date:tomorow");
      expect(h.titles()).toEqual(["Send invoice"]);
    });

    // @tg: verifies:: [[openspec:main-view#Search problems#Problem in the middle]]
    it("filters by the terms around a problem", async () => {
      const h = await setup({ files: { Home: "- [ ] Send invoice\n- [x] Pay invoice ✅ 2026-12-04" }, settings: { defaultSection: "list", hideDoneByView: { tasks: false, plan: true } } });
      await h.type(search(h), "invoice status:maybe is:done");
      expect(h.titles()).toEqual(["Pay invoice"]);
      expect(text(problemLine(h))).toContain("status:maybe");
    });

    // @tg: verifies:: [[openspec:main-view#Search problems#Problem fixed]]
    it("removes the mark and the line once the query is fixed", async () => {
      const h = await setup({ files: { Home: "- [ ] Send invoice 📅 2026-12-06\n- [ ] Other invoice" }, settings: { defaultSection: "list" } });
      await h.type(search(h), "invoice date:tomorow");
      expect(problemLine(h)).not.toBeNull();
      await h.type(search(h), "invoice date:tomorrow");
      expect(problemLine(h)).toBeNull();
      expect(h.$(".qx-header .qx-search-wrap")!.classList).not.toContain("is-invalid");
      expect(h.titles()).toEqual(["Send invoice"]);
    });

    // @tg: verifies:: [[openspec:main-view#Search problems#Only a problem]]
    it("shows every task and no other matches for a query of problems only", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05\n- [ ] b" } });
      await h.type(search(h), "block:x");
      expect(text(problemLine(h))).toBe("Not supported in Quiet Tasks: block:x");
      expect(h.titles(h.$(".qx-day-card-body")!)).toEqual(["a"]);
      expect(h.$(".qx-other-matches")).toBeNull();
    });

    // @tg: verifies:: [[openspec:main-view#Search problems#Still typing a value]]
    it("shows no problem for a value still being typed at the end", async () => {
      const h = await setup({ files: { Home: "- [ ] Send invoice\n- [ ] Call bank" }, settings: { defaultSection: "list" } });
      await h.type(search(h), "invoice tag:");
      expect(search(h).selectionStart).toBe("invoice tag:".length);
      expect(problemLine(h)).toBeNull();
      expect(h.titles()).toEqual(["Send invoice"]);
      // Once the cursor leaves the end (or the box), the missing value is a problem
      search(h).setSelectionRange(0, 0);
      await h.press("ArrowLeft");
      expect(text(problemLine(h))).toBe("Missing value: tag:");
    });

    // @tg: verifies:: [[openspec:main-view#Search problems#Still typing a second term]]
    it("shows no problem for a dangling OR", async () => {
      const h = await setup({ files: { Home: "- [ ] Send invoice\n- [ ] Call bank" }, settings: { defaultSection: "list" } });
      await h.type(search(h), "invoice OR ");
      expect(problemLine(h)).toBeNull();
      expect(h.titles()).toEqual(["Send invoice"]);
    });

    // @tg: verifies:: [[openspec:main-view#Search problems#Open quote]]
    it("shows no problem for an open quote", async () => {
      const h = await setup({ files: { Home: "- [ ] Pay invoice\n- [ ] Pay rent" }, settings: { defaultSection: "list" } });
      await h.type(search(h), '"pay inv');
      expect(problemLine(h)).toBeNull();
      expect(h.titles()).toEqual(["Pay invoice"]);
    });

    // @tg: verifies:: [[openspec:main-view#Search problems#Chinese interface]]
    it("names the problem in Chinese, quoting the term unchanged", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, lang: "zh", settings: { defaultSection: "list" } });
      await h.type(search(h), "date:tomorow");
      expect(text(problemLine(h))).toBe("无法识别的日期：date:tomorow");
    });

    // @tg: verifies:: [[openspec:main-view#Search problems]]
    it("does not read the text while an input method is composing", async () => {
      const h = await setup({ files: { Home: "- [ ] 工作\n- [ ] 其他" }, settings: { defaultSection: "list" } });
      const input = search(h);
      input.focus();
      input.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true }));
      input.value = '"gong';
      input.dispatchEvent(new InputEvent("input", { bubbles: true, isComposing: true }));
      await h.advance(0);
      expect(h.ctx.query).toBe("");
      input.value = '"工作';
      input.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true, data: "工作" }));
      await h.advance(0);
      expect(h.ctx.query).toBe('"工作');
      expect(h.titles()).toEqual(["工作"]);
    });
  });

  describe("search operator list", () => {
    // @tg: verifies:: [[openspec:main-view#Search operator list#List of operators]]
    it("lists the operators with a description each, then Syntax help", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: { defaultSection: "list" } });
      h.root.focus();
      await h.press("/");
      expect(operatorNames(h)).toEqual(expect.arrayContaining(["tag:", "list:", "status:", "is:", "has:", "date:", "title:", "repeat:"]));
      expect(operatorNames(h).slice(0, 7)).toEqual(["tag:", "list:", "context:", "tag-any:", "tag-self:", "context-any:", "context-self:"]);
      for (const desc of h.$$(".qx-header .qx-search-op-desc")) expect(text(desc)).not.toBe("");
      const entries = h.$$(".qx-header .qx-search-op");
      expect(text(entries[entries.length - 1])).toBe("Syntax help");
    });

    // @tg: verifies:: [[openspec:main-view#Search operator list#Choose an operator]]
    it("writes the chosen operator into the box and keeps the focus", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: { defaultSection: "list" } });
      h.root.focus();
      await h.press("/");
      await h.click(h.$('.qx-header .qx-search-op[data-op="tag"]')!);
      expect(search(h).value).toBe("tag:");
      expect(document.activeElement).toBe(search(h));
      expect(search(h).selectionStart).toBe(4);
      expect(operatorList(h)).toBeNull();
      // The value is still to be typed: no problem yet
      expect(problemLine(h)).toBeNull();
    });

    // @tg: verifies:: [[openspec:main-view#Search operator list#Choose with the keyboard]]
    it("chooses an operator with the arrow keys and Enter", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: { defaultSection: "list" } });
      h.root.focus();
      await h.press("/");
      const index = operatorNames(h).indexOf("date:");
      for (let i = 0; i <= index; i++) await h.press("ArrowDown");
      expect(h.$(".qx-header .qx-search-op.is-selected")?.dataset.op).toBe("date");
      await h.press("Enter");
      expect(search(h).value).toBe("date:");
      expect(document.activeElement).toBe(search(h));
    });

    // @tg: verifies:: [[openspec:main-view#Search operator list#Typing closes the list]]
    it("closes the list once the box holds text", async () => {
      const h = await setup({ files: { Home: "- [ ] in\n- [ ] out" }, settings: { defaultSection: "list" } });
      h.root.focus();
      await h.press("/");
      expect(operatorList(h)).not.toBeNull();
      await h.type(search(h), "i");
      expect(operatorList(h)).toBeNull();
      expect(h.ctx.query).toBe("i");
      expect(h.titles()).toEqual(["in"]);
    });

    // @tg: verifies:: [[openspec:main-view#Search operator list]]
    it("is no Tab stop, although it scrolls", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: { defaultSection: "list" } });
      search(h).focus();
      await h.advance(0);
      expect(operatorList(h)!.getAttribute("tabindex")).toBe("-1");
    });

    // @tg: verifies:: [[openspec:main-view#Search operator list#On a phone]]
    it("shows the list after tapping the search button on a phone", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, width: 400, coarse: true, settings: { defaultSection: "list" } });
      await h.click(h.$(".qx-mobile-search-btn")!);
      expect(document.activeElement).toBe(search(h));
      expect(operatorList(h)).not.toBeNull();
      await h.click(h.$('.qx-header .qx-search-op[data-op="is"]')!);
      expect(search(h).value).toBe("is:");
    });

    // @tg: verifies:: [[openspec:main-view#Search operator list#Not in Memos]]
    it("shows no operator list in Memos", async () => {
      const h = await setup({ files: { [`${MEMOS}/a.md`]: "" }, settings: { defaultSection: "memos" } });
      search(h).focus();
      await h.advance(0);
      expect(operatorList(h)).toBeNull();
    });

    // @tg: verifies:: [[openspec:main-view#Search operator list]]
    it("opens the syntax help, and leaves Enter and the arrow keys to an input method", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: { defaultSection: "list" } });
      const open = vi.spyOn(window, "open").mockImplementation(() => null);
      h.root.focus();
      await h.press("/");
      search(h).dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true, cancelable: true, isComposing: true }));
      await h.advance(0);
      expect(h.$(".qx-header .qx-search-op.is-selected")).toBeNull();
      await h.click(h.byText(".qx-header .qx-search-op", "Syntax help"));
      expect(open).toHaveBeenCalledWith("https://github.com/cr7pt0gr4ph7/obsidian-shixu/blob/v2/docs/search-syntax.md");
      open.mockRestore();
    });
  });

  describe("memo list", () => {
    // @tg: verifies:: [[openspec:memos#Memo list#Several words and exclusion]]
    it("filters memo names by the words and exclusions of the query", async () => {
      const h = await setup({
        files: { [`${MEMOS}/Team meeting.md`]: "", [`${MEMOS}/Meeting notes.md`]: "", [`${MEMOS}/Team lunch.md`]: "" },
        settings: { defaultSection: "memos" },
      });
      await h.type(search(h), "meeting -notes");
      expect([...h.$$(".qx-memo-item .qx-memo-title")].map((e) => text(e))).toEqual(["Team meeting"]);
    });

    // @tg: verifies:: [[openspec:memos#Memo list#Operators do not apply]]
    it("counts operators as matching and says that they do not apply", async () => {
      const h = await setup({ files: { [`${MEMOS}/Team meeting.md`]: "", [`${MEMOS}/Team lunch.md`]: "" }, settings: { defaultSection: "memos" } });
      await h.type(search(h), "meet is:important");
      expect([...h.$$(".qx-memo-item .qx-memo-title")].map((e) => text(e))).toEqual(["Team meeting"]);
      expect(text(h.$(".qx-header .qx-search-below"))).toBe("Operators do not apply to memos");
      await h.type(search(h), "meet");
      expect(h.$(".qx-header .qx-search-below")).toBeNull();
    });
  });

  describe("query functions for other plugins", () => {
    // @tg: verifies:: [[openspec:search-query#Query functions for other plugins#Query from another plugin]]
    it("offers parseQuery, serializeQuery, problemsOf and queryTasks as the plugin's api", async () => {
      const h = await setup({ files: { Work: "- [ ] Plan [important::yes] 📅 2026-12-21\n- [x] Old [important::yes] ✅ 2026-12-01" }, now: "2026-12-19T10:00", settings: { autoPostpone: false } });
      const api = h.plugin.queries;
      expect(api.queryTasks("is:important status:open").map((r) => [r.task.title, r.list])).toEqual([["Plan", "Work"]]);
      expect(api.serializeQuery(api.parseQuery("IS:Done"))).toBe("status:done");
      expect(api.problemsOf(api.parseQuery("date:tomorow"))).toHaveLength(1);
      expect(api.queryTasks("date:tomorow")).toEqual([]);
      h.settings.contexts = [{ name: "Work", tags: [{ tag: "work", includeSubtags: false }], color: "blue", icon: "layers" }];
      expect(api.queryTasks("context:work")).toEqual([]);
    });
  });
});
