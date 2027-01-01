// Unit tests for the meaning of queries: openspec/specs/search-query/spec.md, "Words and phrases" to "Matching a query with problems"
import { describe, expect, it } from "vitest";
import { taskCoversDate } from "@quiet-tasks/task-parser/taskDates";
import { setFieldNames } from "@quiet-tasks/task-parser/format/options";
import { ENGLISH_FIELD_NAMES } from "@quiet-tasks/task-parser/fieldNames";
import { compileListQuery, parseQuery, queryShowsClosed, readDateValue, resolveDateValue, serializeQuery, withoutErrors } from "#task-query/index";
import { dated, lists, matching, NOW, shown } from "./helpers";

describe("words and phrases", () => {
  // @tg: verifies:: [[openspec:search-query#Words and phrases#Word in each place]]
  it("matches a word in the title, a note line, a tag or the list's name, ignoring case", () => {
    const files = { Home: "- [ ] Call bank\n  > ask about invoice\n- [ ] Pay #invoices\n- [ ] Other", Invoices: "- [ ] Review" };
    expect(matching("INVOICE", files)).toEqual(["Call bank", "Pay", "Review"]);
  });

  // @tg: verifies:: [[openspec:search-query#Words and phrases#Phrase]]
  it("matches a phrase as written", () => {
    expect(matching('"pay invoice"', { Home: "- [ ] Pay invoice today\n- [ ] Invoice to pay" })).toEqual(["Pay invoice today"]);
  });

  // @tg: verifies:: [[openspec:search-query#Words and phrases#Quote inside a phrase]]
  it("reads \\\" inside a phrase as a quote", () => {
    expect(matching('"read \\"dune\\""', { Home: '- [ ] Read "Dune"\n- [ ] Read Dune' })).toEqual(['Read "Dune"']);
  });

  // @tg: verifies:: [[openspec:search-query#Words and phrases#Special characters as text]]
  it("searches for special characters as text when quoted or escaped", () => {
    const files = { Home: "- [ ] Check status:open filter\n- [ ] Cool to -1 degrees" };
    expect(matching('"status:open"', files)).toEqual(["Check status:open filter"]);
    expect(matching("\\-1", files)).toEqual(["Cool to -1 degrees"]);
    expect(matching('"-1"', files)).toEqual(["Cool to -1 degrees"]);
  });

  // @tg: verifies:: [[openspec:search-query#Words and phrases#Empty query]]
  it.each(["", "   "])("matches every task for the empty query %j", (q) => {
    expect(matching(q, { Home: "- [ ] a\n- [x] b" })).toEqual(["a", "b"]);
    expect(parseQuery(q)).toEqual({ type: "all" });
  });
});

describe("combining terms", () => {
  // @tg: verifies:: [[openspec:search-query#Combining terms#All words]]
  it("needs every word, in any place", () => {
    expect(matching("pay invoice", { Home: "- [ ] Invoice for March\n  > pay by Friday\n- [ ] Pay rent" })).toEqual(["Invoice for March"]);
  });

  // @tg: verifies:: [[openspec:search-query#Combining terms#Either word]]
  it("matches either side of OR", () => {
    expect(matching("invoice OR receipt", { Home: "- [ ] Send invoice\n- [ ] File receipt\n- [ ] Call bank" })).toEqual(["Send invoice", "File receipt"]);
  });

  // @tg: verifies:: [[openspec:search-query#Combining terms#OR binds weaker than a space]]
  it("binds OR weaker than a space", () => {
    const files = { Home: "- [ ] Pay invoice\n- [ ] Send receipt\n- [ ] Pay receipt" };
    expect(matching("pay invoice OR send receipt", files)).toEqual(["Pay invoice", "Send receipt"]);
    expect(matching("pay (invoice OR send) receipt", files)).toEqual([]);
  });

  // @tg: verifies:: [[openspec:search-query#Combining terms#Exclusion]]
  it("excludes a term or a group with -", () => {
    const files = { Home: "- [ ] Invoice paid\n- [ ] Invoice open\n- [ ] Rent paid" };
    expect(matching("invoice -paid", files)).toEqual(["Invoice open"]);
    expect(matching("-(invoice paid)", files)).toEqual(["Invoice open", "Rent paid"]);
  });

  // @tg: verifies:: [[openspec:search-query#Combining terms#Lowercase or]]
  it("reads a lowercase or as a word", () => {
    expect(matching("black or white", { Home: "- [ ] Black or white\n- [ ] Black and white" })).toEqual(["Black or white"]);
  });

  // @tg: verifies:: [[openspec:search-query#Combining terms#Open parenthesis]]
  it("closes an open parenthesis at the end", () => {
    expect(matching("call (bank OR tax", { Home: "- [ ] Call bank\n- [ ] Call tax office\n- [ ] Call mom" })).toEqual(["Call bank", "Call tax office"]);
  });

  // @tg: verifies:: [[openspec:search-query#Combining terms#Dangling OR and parenthesis]]
  it("leaves out a dangling OR and a stray parenthesis", () => {
    const files = { Home: "- [ ] Send invoice\n- [ ] Call bank" };
    for (const q of ["invoice OR", "OR invoice", "invoice)"]) expect(matching(q, files), q).toEqual(["Send invoice"]);
    expect(matching("invoice OR OR bank", files)).toEqual(["Send invoice", "Call bank"]);
  });
});

describe("regular expressions", () => {
  // @tg: verifies:: [[openspec:search-query#Regular expressions#Regular expression]]
  it("matches a regular expression in the same places as a word", () => {
    expect(matching("/v\\d+\\.\\d+/", { Home: "- [ ] Release v2.10\n- [ ] Release notes" })).toEqual(["Release v2.10"]);
  });

  // @tg: verifies:: [[openspec:search-query#Regular expressions#Slash inside a word]]
  it("does not start a regular expression inside a word", () => {
    expect(matching("a/b/c", { Home: "- [ ] Compare a/b/c\n- [ ] Compare abc" })).toEqual(["Compare a/b/c"]);
    expect(parseQuery("a/b/c")).toEqual({ type: "word", value: "a/b/c" });
  });
});

describe("operators", () => {
  // @tg: verifies:: [[openspec:search-query#Operators#Value with spaces]]
  it("takes a value with spaces in quotes", () => {
    expect(shown('list:"Side projects"', { "Side projects": "- [ ] a", Side: "- [ ] b" })).toEqual(["a"]);
  });

  // @tg: verifies:: [[openspec:search-query#Operators#Not an operator]]
  it("reads a word with a colon as a word when its first part is no operator", () => {
    const files = { Home: "- [ ] Meeting at 10:30\n- [ ] See https://example.com" };
    expect(matching("10:30", files)).toEqual(["Meeting at 10:30"]);
    expect(matching("https://example.com", files)).toEqual(["See https://example.com"]);
  });

  // @tg: verifies:: [[openspec:search-query#Operators#Case of names]]
  it("ignores the case of names and fixed values", () => {
    expect(parseQuery("Status:Open")).toEqual(parseQuery("status:open"));
  });

  // @tg: verifies:: [[openspec:search-query#Operators#No Chinese operator names]]
  it("reads a Chinese name with a colon as a word", () => {
    expect(parseQuery("标签:#工作")).toEqual({ type: "word", value: "标签:#工作" });
    expect(matching("标签:#工作", { Home: "- [ ] 标签:#工作 说明\n- [ ] 其他" })).toEqual(["标签:#工作 说明"]);
  });
});

describe("text operators", () => {
  // @tg: verifies:: [[openspec:search-query#Text operators#Title and note]]
  it("matches title: in the title and note: in the note only", () => {
    const files = { Home: "- [ ] Call bank\n  > ask about invoice" };
    expect(matching("title:bank", files)).toEqual(["Call bank"]);
    expect(matching("note:invoice", files)).toEqual(["Call bank"]);
    expect(matching("title:invoice", files)).toEqual([]);
    expect(matching("note:bank", files)).toEqual([]);
  });

  // @tg: verifies:: [[openspec:search-query#Text operators#Content leaves out tags and list]]
  it("matches content: in title or note, not in tags or the list's name", () => {
    const files = { Work: "- [ ] Send invoice\n- [ ] Review\n  > see invoice\n- [ ] Bill #invoice", Invoices: "- [ ] Pay" };
    expect(matching("content:invoice", files)).toEqual(["Send invoice", "Review"]);
  });

  // @tg: verifies:: [[openspec:search-query#Text operators#Same line]]
  it("needs the whole value of line: within one line", () => {
    expect(matching("line:(ask invoice)", { Home: "- [ ] Ask bank\n  > invoice missing\n- [ ] Ask about invoice" })).toEqual(["Ask about invoice"]);
  });

  // @tg: verifies:: [[openspec:search-query#Text operators#Case]]
  it("matches case as written with match-case: and ignoring it with ignore-case:", () => {
    const files = { Home: "- [ ] Update API docs\n- [ ] Visit apiary" };
    expect(matching("match-case:API", files)).toEqual(["Update API docs"]);
    expect(matching("api", files)).toEqual(["Update API docs", "Visit apiary"]);
    expect(matching("ignore-case:API", files)).toEqual(["Update API docs", "Visit apiary"]);
    expect(matching("match-case:(ignore-case:API)", files)).toEqual(["Update API docs", "Visit apiary"]);
    expect(matching("match-case:/Api/", files)).toEqual([]);
  });

  // @tg: verifies:: [[openspec:search-query#Text operators#Group as value]]
  it("takes a group as value", () => {
    expect(matching("title:(call (bank OR tax))", { Home: "- [ ] Call bank\n- [ ] Call tax office\n- [ ] Bank holiday" })).toEqual(["Call bank", "Call tax office"]);
  });
});

describe("list and tag operators", () => {
  // @tg: verifies:: [[openspec:search-query#List and tag operators#List by name]]
  it("matches list: on the whole name, ignoring case", () => {
    expect(shown("list:work", { Work: "- [ ] a", Homework: "- [ ] b" })).toEqual(["a"]);
    expect(shown("list:/work$/", { Work: "- [ ] a", Homework: "- [ ] b", Workshop: "- [ ] c" })).toEqual(["a", "b"]);
  });

  // @tg: verifies:: [[openspec:search-query#List expressions#Lists by a task in them]]
  it("matches list:(task:…) for every task of a list that contains a matching task", () => {
    const files = { Bank: "- [ ] Call Anna\n- [ ] Pay rent", Home: "- [ ] Clean", Old: "- [ ] o\n  - [x] recall ✅ 2026-12-01" };
    expect(shown("list:(task:call)", files)).toEqual(["Call Anna", "Pay rent", "o"]);
    expect(shown("-list:(task:call)", files)).toEqual(["Clean"]);
    expect(shown("list:(task:call) pay", files)).toEqual(["Pay rent"]);
  });

  // @tg: verifies:: [[openspec:search-query#List expressions#Task query]]
  it("takes a whole query in task:, which one task has to match", () => {
    const files = { A: "- [ ] Call Anna #x", B: "- [ ] Call Ben\n- [ ] Write #x", C: "- [x] c ✅ 2026-12-01\n  - [ ] d" };
    expect(shown("list:(task:(call tag:#x))", files)).toEqual(["Call Anna"]);
    expect(shown("list:(task:(status:done))", files)).toEqual(["c"]);
    expect(shown("list:(task:(is:subtask))", files)).toEqual(["c"]);
    expect(shown("list:(task:(list:b))", files)).toEqual(["Call Ben", "Write"]);
  });

  // @tg: verifies:: [[openspec:search-query#List expressions#Name of the list is no text of its tasks]]
  it("leaves the list's name out of the text in list:(task:…)", () => {
    const files = { Work: "- [ ] Write", Home: "- [ ] Work out" };
    expect(shown("list:(task:work)", files)).toEqual(["Work out"]);
    expect(shown("list:(task:(-work))", files)).toEqual(["Write"]);
  });

  // @tg: verifies:: [[openspec:search-query#List expressions#Combined terms]]
  it("combines terms in list:(…)", () => {
    const files = { Work: "- [ ] w", Home: "- [ ] Call Anna\n- [ ] h", Trips: "- [ ] t" };
    expect(shown("list:(Work OR Home)", files)).toEqual(["w", "Call Anna", "h"]);
    expect(shown("list:((Work OR Home) -task:call)", files)).toEqual(["w"]);
    expect(shown("list:(Work Home)", files)).toEqual([]);
  });

  // @tg: verifies:: [[openspec:search-query#List and tag operators#File and path]]
  it("matches file: in the file name and path: in the vault path", () => {
    const files = { "Lists/Projects/Alpha.md": "- [ ] a", "Lists/Home.md": "- [ ] h" };
    expect(shown("path:Projects/", files)).toEqual(["a"]);
    expect(shown("file:ho", files)).toEqual(["h"]);
    expect(shown("file:md", files)).toEqual([]);
  });

  // @tg: verifies:: [[openspec:search-query#List and tag operators#Exact tag]]
  it("matches exactly the named tag", () => {
    const files = { Home: "- [ ] a #work\n- [ ] b #work/client\n- [ ] c #homework" };
    expect(matching("tag:#work", files)).toEqual(["a"]);
    expect(matching("tag:work", files)).toEqual(["a"]);
    expect(matching("tag:#WORK", files)).toEqual(["a"]);
  });

  // @tg: verifies:: [[openspec:search-query#List and tag operators#Nested tags]]
  it("matches the tags nested below a tag with a trailing slash", () => {
    const files = { Home: "- [ ] a #work\n- [ ] b #work/client\n- [ ] c #work/client/acme" };
    expect(matching("tag:#work/", files)).toEqual(["b", "c"]);
    expect(matching("tag:#work OR tag:#work/", files)).toEqual(["a", "b", "c"]);
  });
});

describe("context operator", () => {
  const work = { name: "Work", tags: [{ tag: "work", includeSubtags: true }] };
  const deep = { name: "Deep work", tags: [{ tag: "focus", includeSubtags: false }] };
  const files = { Home: "- [ ] a #work\n- [ ] b\n  - [ ] c #work/client\n- [ ] d #home" };

  // @tg: verifies:: [[openspec:search-query#Context operator#Tasks of a context]]
  it("matches the tasks of a context, by name and ignoring case, and a task with a subtask in it", () => {
    expect(shown("context:work", files, NOW, [work])).toEqual(["a", "b"]);
    expect(shown("CONTEXT:WORK", files, NOW, [work])).toEqual(["a", "b"]);
    expect(matching("context:Work", files, NOW, [work])).toEqual(["a", "b", "c"]);
    expect(matching("title:b context:Work", files, NOW, [work])).toEqual(["b"]);
  });

  // @tg: verifies:: [[openspec:search-query#Context operator#Not in a context]]
  it("hides only the tasks that are themselves in the context with -context:", () => {
    expect(matching("-context:Work", files, NOW, [work])).toEqual(["b", "d"]);
    expect(shown("-context:Work", files, NOW, [work])).toEqual(["b", "d"]);
  });

  // @tg: verifies:: [[openspec:search-query#Context operator#Name with spaces and unknown names]]
  it("takes a name in quotes, and matches nothing for an unknown name", () => {
    const f = { Home: "- [ ] a #focus\n- [ ] b" };
    expect(shown('context:"deep work"', f, NOW, [work, deep])).toEqual(["a"]);
    expect(shown("context:Garden", f, NOW, [work, deep])).toEqual([]);
    expect(shown("context:Work", f)).toEqual([]);
  });

  // @tg: verifies:: [[openspec:search-query#Context operator]]
  it("keeps the name as typed in the tree, and reports a regular expression or group as a bad value", () => {
    expect(parseQuery('context:"Deep work"')).toEqual({ type: "context", term: { type: "phrase", value: "Deep work" }, reach: "auto" });
    expect(parseQuery("Context-Self:Work")).toEqual({ type: "context", term: { type: "word", value: "Work" }, reach: "self" });
    expect(serializeQuery(parseQuery("CONTEXT-ANY:Work"))).toBe("context-any:Work");
    expect(serializeQuery(parseQuery("Context:Work"))).toBe("context:Work");
    expect(parseQuery("context:/w/")).toMatchObject({ type: "error", code: "bad-value" });
    expect(parseQuery("context:(a b)")).toMatchObject({ type: "error", code: "bad-value" });
    expect(parseQuery("context:")).toMatchObject({ type: "error", code: "missing-value" });
  });
});

describe("reach of tag and context operators", () => {
  const work = { name: "Work", tags: [{ tag: "work", includeSubtags: false }] };
  const tagged = { Home: "- [ ] a #x\n- [ ] b\n  - [ ] c #x\n- [ ] d" };
  const inWork = { Home: "- [ ] a #work\n- [ ] b\n  - [ ] c #work\n- [ ] d" };

  // @tg: verifies:: [[openspec:search-query#Reach of tag and context operators#Tag on a subtask]]
  it("matches tag: on a task with a tagged subtask, and -tag: on a task without the tag itself", () => {
    expect(matching("tag:#x", tagged)).toEqual(["a", "b", "c"]);
    expect(matching("title:b tag:#x", tagged)).toEqual(["b"]);
    expect(matching("-tag:#x", tagged)).toEqual(["b", "d"]);
    expect(shown("-tag:#x", tagged)).toEqual(["b", "d"]);
    // Under two minus signs the task and its subtasks count again
    expect(matching("-(-tag:#x)", tagged)).toEqual(["a", "b", "c"]);
  });

  // @tg: verifies:: [[openspec:search-query#Reach of tag and context operators#Always with subtasks]]
  it("looks at the task and its subtasks with tag-any: and context-any:, also negated", () => {
    expect(matching("tag-any:#x", tagged)).toEqual(["a", "b", "c"]);
    expect(matching("-tag-any:#x", tagged)).toEqual(["d"]);
    expect(matching("context-any:Work", inWork, NOW, [work])).toEqual(["a", "b", "c"]);
    expect(matching("-context-any:Work", inWork, NOW, [work])).toEqual(["d"]);
    expect(shown("-context-any:Work", inWork, NOW, [work])).toEqual(["d"]);
  });

  // @tg: verifies:: [[openspec:search-query#Reach of tag and context operators#Only the task itself]]
  it("looks at the task itself with tag-self: and context-self:, also not negated", () => {
    expect(matching("tag-self:#x", tagged)).toEqual(["a", "c"]);
    expect(matching("title:b tag-self:#x", tagged)).toEqual([]);
    expect(matching("-tag-self:#x", tagged)).toEqual(["b", "d"]);
    expect(matching("context-self:Work", inWork, NOW, [work])).toEqual(["a", "c"]);
    expect(matching("-context-self:Work", inWork, NOW, [work])).toEqual(["b", "d"]);
    // A parent is still shown for a subtask that matches the whole query
    expect(shown("context-self:Work", inWork, NOW, [work])).toEqual(["a", "b"]);
  });

  // @tg: verifies:: [[openspec:search-query#Reach of tag and context operators]]
  it("reads and writes the reach in the operator name", () => {
    expect(parseQuery("tag:#x")).toEqual({ type: "tag", tag: "x", nested: false, reach: "auto" });
    expect(parseQuery("Tag-Any:x/")).toEqual({ type: "tag", tag: "x", nested: true, reach: "any" });
    expect(serializeQuery(parseQuery("TAG-SELF:x"))).toBe("tag-self:#x");
    expect(parseQuery("tag-self:")).toMatchObject({ type: "error", code: "missing-value" });
    expect(parseQuery("tag-any:#12")).toMatchObject({ type: "error", code: "bad-value" });
  });
});

describe("top-level and whole-tree groups", () => {
  const work = { name: "Work", tags: [{ tag: "work", includeSubtags: false }] };
  const home = { name: "Home", tags: [{ tag: "home", includeSubtags: false }] };
  const car = { name: "Car", tags: [{ tag: "car", includeSubtags: false }] };
  const files = { Home: "- [ ] a #work\n- [ ] b\n  - [ ] c #work\n- [ ] d #home #car\n- [ ] e #home\n- [ ] f #work\n  - [ ] g #work" };
  const cx = [work, home, car];

  // @tg: verifies:: [[openspec:search-query#Top-level and whole-tree groups#Only the top-level task]]
  it("tests is:(…) on the top-level task alone, so no subtask brings its parent in", () => {
    expect(shown("is:(context:Work)", files, NOW, cx)).toEqual(["a", "f"]);
    expect(shown("is:(context:Work OR context:Home -context:Car)", files, NOW, cx)).toEqual(["a", "e", "f"]);
    // A subtask tested against is:(…) uses its top-level task
    expect(matching("is:(context:Work)", files, NOW, cx)).toEqual(["a", "f", "g"]);
    expect(matching("is:(-is:subtask)", files, NOW, cx)).toEqual(["a", "b", "c", "d", "e", "f", "g"]);
  });

  // @tg: verifies:: [[openspec:search-query#Top-level and whole-tree groups#Task or a task below it]]
  it("tests has:(…) on the task and on each task below it", () => {
    expect(shown("has:(context:Work)", files, NOW, cx)).toEqual(["a", "b", "f"]);
    expect(shown("has:(title:c)", files, NOW, cx)).toEqual(["b"]);
    // Each task on its own: the terms must hold for the same task
    expect(shown("has:(title:b context:Work)", files, NOW, cx)).toEqual([]);
  });

  // @tg: verifies:: [[openspec:search-query#Top-level and whole-tree groups#Subtasks in a context]]
  it("finds the top-level tasks with a subtask in a context, not those only in it themselves", () => {
    expect(shown("has:(is:subtask context:Work)", files, NOW, cx)).toEqual(["b", "f"]);
    expect(shown("-is:subtask has:(is:subtask context:Work)", files, NOW, cx)).toEqual(["b", "f"]);
  });

  // @tg: verifies:: [[openspec:search-query#Top-level and whole-tree groups]]
  it("reads and writes the groups, always in parentheses, and keeps is: and has: with a value as before", () => {
    expect(parseQuery("is:(context:Work)")).toEqual({ type: "scope", scope: "top", term: { type: "context", term: { type: "word", value: "Work" }, reach: "auto" } });
    expect(parseQuery("HAS:(a b)")).toEqual({ type: "scope", scope: "tree", term: { type: "and", terms: [{ type: "word", value: "a" }, { type: "word", value: "b" }] } });
    expect(serializeQuery(parseQuery("is:(important)"))).toBe("is:(important)");
    expect(serializeQuery(parseQuery("has:((a) OR b)"))).toBe("has:(a OR b)");
    expect(parseQuery("is:important")).toEqual({ type: "is", flag: "important" });
    expect(parseQuery("has:note")).toEqual({ type: "has", what: "note" });
    expect(parseQuery("is:(date:tomorow)")).toEqual({ type: "scope", scope: "top", term: { type: "error", text: "date:tomorow", code: "bad-value" } });
    expect(serializeQuery(parseQuery("is:()"))).toBe("is:(())");
    expect(matching("is:(date:tomorow) a", { Home: "- [ ] a\n- [ ] b" })).toEqual(["a"]);
  });
});

describe("status and flag operators", () => {
  // @tg: verifies:: [[openspec:search-query#Status and flag operators#Status]]
  it("matches status:", () => {
    const files = { Home: "- [ ] a\n- [x] b\n- [-] c" };
    expect(matching("status:open", files)).toEqual(["a"]);
    expect(matching("status:done", files)).toEqual(["b"]);
    expect(matching("status:failed", files)).toEqual(["c"]);
    expect(matching("status:closed", files)).toEqual(["b", "c"]);
  });

  // @tg: verifies:: [[openspec:search-query#Status and flag operators#Status through is]]
  it("takes the status values through is:", () => {
    const files = { Home: "- [ ] a\n- [x] b" };
    expect(matching("is:done", files)).toEqual(["b"]);
    expect(matching("-is:open", files)).toEqual(["b"]);
  });

  // @tg: verifies:: [[openspec:search-query#Status and flag operators#Flags]]
  it("matches the flags of is:", () => {
    const files = {
      Home: "- [ ] a [important::yes]\n- [ ] b 🔁 every week 📅 2026-12-20\n- [ ] c 📅 2026-12-18\n- [x] d 📅 2026-12-18 ✅ 2026-12-18\n- [ ] e [urgent::yes] [shelved::yes] [postponed::2]",
    };
    expect(matching("is:important", files)).toEqual(["a"]);
    expect(matching("is:repeating", files)).toEqual(["b"]);
    expect(matching("is:overdue", files)).toEqual(["c"]);
    expect(matching("is:urgent", files)).toEqual(["e"]);
    expect(matching("is:shelved", files)).toEqual(["e"]);
    expect(matching("is:postponed", files)).toEqual(["e"]);
  });

  // @tg: verifies:: [[openspec:search-query#Status and flag operators#Overdue by the deadline]]
  it("matches is:overdue by the deadline too", () => {
    expect(matching("is:overdue", { Home: "- [ ] a 📅 2026-12-21 🗓️ 2026-12-18\n- [ ] b 🗓️ 2026-12-18\n- [ ] c 🗓️ 2026-12-19\n- [x] d 🗓️ 2026-12-18 ✅ 2026-12-18" })).toEqual(["a", "b"]);
  });

  // @tg: verifies:: [[openspec:search-query#Status and flag operators#Presence of the newer fields]]
  it("matches has: with deadline, goal, estimate and link", () => {
    const files = { Home: "- [ ] a 🗓️ 2026-12-20\n- [ ] b [goal::[[Ship v2]]]\n- [ ] c [estimate::1h]\n- [ ] d [link::[[Plan]]]\n- [ ] e" };
    expect(matching("has:deadline", files)).toEqual(["a"]);
    for (const q of ["has:goal", "has:goals"]) expect(matching(q, files), q).toEqual(["b"]);
    expect(matching("has:estimate", files)).toEqual(["c"]);
    for (const q of ["has:link", "has:links"]) expect(matching(q, files), q).toEqual(["d"]);
  });

  // @tg: verifies:: [[openspec:search-query#Status and flag operators#Status types]]
  it("matches the type of the status, apart from is:waiting", () => {
    const files = { Home: "- [/] a\n- [&] b\n- [ ] c [waiting::Bob]\n- [ ] d" };
    for (const q of ["status:in-progress", "is:in-progress"]) expect(matching(q, files), q).toEqual(["a"]);
    expect(matching("status:waiting", files)).toEqual(["b"]);
    expect(parseQuery("is:waiting")).toEqual({ type: "is", flag: "waiting" });
    for (const q of ["status:in-progress", "status:waiting"]) expect(queryShowsClosed(parseQuery(q)), q).toBe(false);
  });

  // @tg: verifies:: [[openspec:search-query#Status and flag operators#Any context]]
  it("matches has:context by the task's own tags", () => {
    const files = { Home: "- [ ] a #work\n- [ ] b\n  - [ ] c #home\n- [ ] d #x" };
    const contexts = ["work", "home"].map((tag) => ({ name: tag, tags: [{ tag, includeSubtags: false }] }));
    for (const q of ["has:context", "has:contexts"]) expect(matching(q, files, NOW, contexts), q).toEqual(["a", "c"]);
    expect(matching("is:(-has:(has:context))", files, NOW, contexts)).toEqual(["d"]);
  });

  // @tg: verifies:: [[openspec:search-query#Status and flag operators#Presence]]
  it("matches the presence operators of has: and is:subtask", () => {
    const files = { Home: "- [ ] a ⏰ 09:00 📅 2026-12-20\n- [ ] b #x\n- [ ] c\n  - [ ] d\n- [ ] e 🛫 2026-12-20\n  > a note" };
    expect(matching("has:time", files)).toEqual(["a"]);
    expect(matching("has:date", files)).toEqual(["a"]);
    expect(matching("has:tag", files)).toEqual(["b"]);
    expect(matching("has:tags", files)).toEqual(["b"]);
    expect(matching("has:subtasks", files)).toEqual(["c"]);
    expect(matching("has:subtask", files)).toEqual(["c"]);
    expect(matching("is:subtask", files)).toEqual(["d"]);
    expect(matching("has:start", files)).toEqual(["e"]);
    expect(matching("has:note", files)).toEqual(["e"]);
  });
});

describe("number operators", () => {
  // @tg: verifies:: [[openspec:search-query#Number operators#Comparison]]
  it("compares the postponed count", () => {
    const files = { Home: "- [ ] a [postponed::1]\n- [ ] b [postponed::3]\n- [ ] c" };
    expect(matching("postponed:>2", files)).toEqual(["b"]);
    expect(matching("postponed:1", files)).toEqual(["a"]);
    expect(matching("postponed:0", files)).toEqual(["c"]);
    expect(matching("postponed:<=1", files)).toEqual(["a", "c"]);
    expect(matching("postponed:>=1", files)).toEqual(["a", "b"]);
    expect(matching("postponed:<1", files)).toEqual(["c"]);
  });

  // @tg: verifies:: [[openspec:search-query#Number operators#Range of subtasks]]
  it("matches a range of direct subtasks", () => {
    const subs = (n: number) => Array.from({ length: n }, (_, i) => `  - [${i % 2 ? "x" : " "}] s${i}`).join("\n");
    expect(shown("subtasks:2..5", { Home: `- [ ] a\n${subs(2)}\n- [ ] b\n${subs(6)}` })).toEqual(["a"]);
  });

  // @tg: verifies:: [[openspec:search-query#Number operators#Repeat rule]]
  it("matches the text of the repeat rule", () => {
    const files = { Home: "- [ ] a 🔁 every week\n- [ ] b 🔁 every 2 weeks\n- [ ] c 🔁 every month\n- [ ] d" };
    expect(matching("repeat:week", files)).toEqual(["a", "b"]);
    expect(matching('repeat:"every week"', files)).toEqual(["a"]);
  });
});

describe("estimate operator", () => {
  // @tg: verifies:: [[openspec:search-query#Estimate operator#Compare estimates]]
  it("compares the estimate a row shows", () => {
    const files = { Home: "- [ ] a [estimate::30m]\n- [ ] b [estimate::2h]\n- [ ] c\n- [ ] d\n  - [ ] d1 [estimate::30m]\n  - [ ] d2 [estimate::45m]" };
    expect(matching("estimate:<=30m", files)).toEqual(["a", "d1"]);
    expect(matching("estimate:>1h", files)).toEqual(["b", "d"]);
    expect(matching("estimate:1h..2h", files)).toEqual(["b", "d"]);
    expect(matching("estimate:1h15m", files)).toEqual(["d"]);
    expect(matching("-has:estimate", files)).toEqual(["c"]);
  });

  // @tg: verifies:: [[openspec:search-query#Estimate operator#Not a duration]]
  it("reports a value that is no duration", () => {
    expect(parseQuery("estimate:long")).toEqual({ type: "error", text: "estimate:long", code: "bad-value" });
  });
});

describe("link operator", () => {
  // @tg: verifies:: [[openspec:search-query#Goal, waiting and link operators#Link]]
  it("looks for the text in the address, note name and title of links", () => {
    const files = { Home: "- [ ] a [link::[[Plan]]]\n- [ ] b [link::[Docs](https://example.com/x)]" };
    expect(matching("link:plan", files)).toEqual(["a"]);
    expect(matching("link:example.com", files)).toEqual(["b"]);
    expect(matching("link:docs", files)).toEqual(["b"]);
  });
});

describe("date operators", () => {
  // @tg: verifies:: [[openspec:search-query#Date operators#Planned span]]
  it("matches date: on the days from the start date to the date", () => {
    expect(matching("date:today", { Home: "- [ ] a 🛫 2026-12-17 📅 2026-12-21\n- [ ] b 📅 2026-12-19\n- [ ] c 📅 2026-12-20" })).toEqual(["a", "b"]);
  });

  // @tg: verifies:: [[openspec:search-query#Date operators#Comparison uses the date]]
  it("compares the date itself, not the start date", () => {
    expect(matching("date:<today", { Home: "- [ ] a 🛫 2026-12-17 📅 2026-12-21\n- [ ] b 📅 2026-12-18" })).toEqual(["b"]);
  });

  // @tg: verifies:: [[openspec:search-query#Date operators#Other dates]]
  it("matches completed:, created: and start:", () => {
    const files = { Home: "- [x] a ✅ 2026-12-10\n- [-] b ❌ 2026-12-19\n- [ ] c ➕ 2026-11-01\n- [ ] d 🛫 2026-12-19" };
    expect(matching("completed:today", files)).toEqual(["b"]);
    expect(matching("completed:<today", files)).toEqual(["a"]);
    expect(matching("created:2026-11", files)).toEqual(["c"]);
    expect(matching("start:today", files)).toEqual(["d"]);
  });

  // @tg: verifies:: [[openspec:search-query#Date operators#None and any]]
  it("matches none and any", () => {
    const files = { Home: "- [ ] a 📅 2026-12-19\n- [ ] b 🛫 2026-12-19\n- [ ] c" };
    expect(matching("date:none", files)).toEqual(["c"]);
    expect(matching("date:any", files)).toEqual(["a", "b"]);
    expect(matching("start:any", files)).toEqual(["b"]);
  });

  // @tg: verifies:: [[openspec:search-query#Date operators#Deadline]]
  it("matches deadline: and due: on the deadline only", () => {
    const files = { Home: "- [ ] a 📅 2026-12-19 🗓️ 2026-12-23\n- [ ] b 🗓️ 2026-12-19\n- [ ] c 📅 2026-12-23" };
    for (const q of ["deadline:today", "due:today"]) expect(matching(q, files), q).toEqual(["b"]);
    expect(matching("deadline:next-7d", files)).toEqual(["a", "b"]);
    expect(matching("deadline:none", files)).toEqual(["c"]);
  });

  // @tg: verifies:: [[openspec:search-query#Date operators#Same tasks as the Today filter]]
  it("matches date:today and scheduled:today for the tasks the Today filter shows", () => {
    const files = {
      Home: "- [ ] a 📅 2026-12-19\n- [ ] b 🛫 2026-12-17 📅 2026-12-21\n- [ ] c 🗓️ 2026-12-19\n- [ ] d 📅 2026-12-21 🗓️ 2026-12-19\n- [ ] e 📅 2026-12-18\n- [ ] f 🛫 2026-12-19",
    };
    for (const q of ["date:today", "scheduled:today"]) expect(matching(q, files), q).toEqual(["a", "b", "c", "f"]);
    expect(lists(files)[0].tasks.filter((t) => taskCoversDate(t, NOW)).map((t) => t.title)).toEqual(["a", "b", "c", "f"]);
  });

  // @tg: verifies:: [[openspec:search-query#Date operators#Completed task without a date]]
  it("matches date: for a completed task without a date on its completion date", () => {
    const files = { Home: "- [x] a ✅ 2026-12-19\n- [x] b 📅 2026-12-18 ✅ 2026-12-19\n- [-] c ❌ 2026-12-17\n- [x] d" };
    expect(matching("date:today", files)).toEqual(["a"]);
    expect(lists(files)[0].tasks.filter((t) => taskCoversDate(t, NOW)).map((t) => t.title)).toEqual(["a"]);
    expect(matching("date:<today", files)).toEqual(["b", "c"]);
    expect(matching("date:none", files)).toEqual(["a", "c", "d"]);
    expect(matching("date:any", files)).toEqual(["b"]);
  });
});

describe("date values", () => {
  // @tg: verifies:: [[openspec:search-query#Date values#Periods]]
  it("matches calendar weeks from Monday to Sunday", () => {
    const files = { Home: dated("2026-12-13", "2026-12-14", "2026-12-20", "2026-12-21") };
    expect(matching("date:this-week", files)).toEqual(["on 2026-12-14", "on 2026-12-20"]);
    expect(matching("date:next-week", files)).toEqual(["on 2026-12-21"]);
    expect(matching("date:last-week", files)).toEqual(["on 2026-12-13"]);
  });

  // @tg: verifies:: [[openspec:search-query#Date values#Offsets and counted periods]]
  it("matches offsets, counted periods and ranges", () => {
    const files = { Home: dated("2026-12-19", "2026-12-26", "2026-12-27") };
    expect(matching("date:+7d", files)).toEqual(["on 2026-12-26"]);
    expect(matching("date:next-7d", files)).toEqual(["on 2026-12-19", "on 2026-12-26"]);
    expect(matching("date:today..+8d", files)).toEqual(["on 2026-12-19", "on 2026-12-26", "on 2026-12-27"]);
  });

  // @tg: verifies:: [[openspec:search-query#Date values#Weekday words]]
  it("reads the weekday and end-of-month words of quick add, in English and Chinese", () => {
    const files = { Home: dated("2026-12-25", "2026-12-31") };
    for (const q of ["date:friday", "date:next-friday", 'date:"next friday"', "date:下周五"]) expect(matching(q, files), q).toEqual(["on 2026-12-25"]);
    for (const q of ["date:月底", "date:end-of-month", "date:eom", 'date:"end of month"']) expect(matching(q, files), q).toEqual(["on 2026-12-31"]);
  });

  // @tg: verifies:: [[openspec:search-query#Date values#Month and day]]
  it("reads M/D as a day of the current year", () => {
    expect(matching("date:1/5", { Home: dated("2026-01-05", "2027-01-05") })).toEqual(["on 2026-01-05"]);
    expect(matching("date:1月5日", { Home: dated("2026-01-05", "2027-01-05") })).toEqual(["on 2026-01-05"]);
  });

  // @tg: verifies:: [[openspec:search-query#Date values#Month and year]]
  it("matches a month or a year", () => {
    const files = { Home: "- [x] a ✅ 2026-11-30\n- [x] b ✅ 2026-12-01" };
    expect(matching("completed:2026-12", files)).toEqual(["b"]);
    expect(matching("completed:2026", files)).toEqual(["a", "b"]);
  });

  // @tg: verifies:: [[openspec:search-query#Date values#Day change]]
  it("resolves relative values against the day of evaluation", () => {
    const files = { Home: dated("2026-12-20") };
    expect(matching("date:today", files, "2026-12-19")).toEqual([]);
    expect(matching("date:today", files, "2026-12-20")).toEqual(["on 2026-12-20"]);
  });

  // @tg: verifies:: [[openspec:search-query#Date values]]
  it.each([
    ["2026-12-31", "2026-12-31", "2026-12-31"],
    ["today", "2026-12-19", "2026-12-19"],
    ["tomorrow", "2026-12-20", "2026-12-20"],
    ["yesterday", "2026-12-18", "2026-12-18"],
    ["明天", "2026-12-20", "2026-12-20"],
    ["后天", "2026-12-21", "2026-12-21"],
    ["day-after-tomorrow", "2026-12-21", "2026-12-21"],
    ["weekend", "2026-12-19", "2026-12-19"],
    ["next-weekend", "2026-12-26", "2026-12-26"],
    ["coming-weekend", "2026-12-26", "2026-12-26"],
    ["this-weekend", "2026-12-19", "2026-12-19"],
    ["coming-monday", "2026-12-21", "2026-12-21"],
    ["monday", "2026-12-21", "2026-12-21"],
    ["saturday", "2026-12-19", "2026-12-19"],
    ["本周六", "2026-12-19", "2026-12-19"],
    ["12/24", "2026-12-24", "2026-12-24"],
    ["-1d", "2026-12-18", "2026-12-18"],
    ["+1w", "2026-12-26", "2026-12-26"],
    ["-1w", "2026-12-12", "2026-12-12"],
    ["+1m", "2027-01-19", "2027-01-19"],
    ["-1m", "2026-11-19", "2026-11-19"],
    ["this-week", "2026-12-14", "2026-12-20"],
    ["this-month", "2026-12-01", "2026-12-31"],
    ["next-month", "2027-01-01", "2027-01-31"],
    ["last-month", "2026-11-01", "2026-11-30"],
    ["this-year", "2026-01-01", "2026-12-31"],
    ["next-year", "2027-01-01", "2027-12-31"],
    ["last-year", "2025-01-01", "2025-12-31"],
    ["next-1w", "2026-12-19", "2026-12-26"],
    ["last-1w", "2026-12-12", "2026-12-19"],
    ["next-1m", "2026-12-19", "2027-01-19"],
    ["last-2d", "2026-12-17", "2026-12-19"],
    ["2026-02", "2026-02-01", "2026-02-28"],
    ["2026", "2026-01-01", "2026-12-31"],
    ["<today", null, "2026-12-18"],
    ["<=2026-01-01", null, "2026-01-01"],
    [">2027-01-01", "2027-01-02", null],
    [">=2027-01-01", "2027-01-01", null],
    ["2026-12-30..2027-01-01", "2026-12-30", "2027-01-01"],
  ])("resolves date:%s on Saturday 2026-12-19 to %s .. %s", (value, from, to) => {
    const v = readDateValue(value);
    expect(v, value).not.toBeNull();
    expect(resolveDateValue(v!, "2026-12-19")).toMatchObject({ kind: "span", from, to });
  });

  it("resolves none, any and a range ending before it starts", () => {
    expect(resolveDateValue(readDateValue("none")!, NOW)).toEqual({ kind: "none" });
    expect(resolveDateValue(readDateValue("any")!, NOW)).toEqual({ kind: "any" });
    expect(resolveDateValue(readDateValue("+1d..today")!, NOW)).toEqual({ kind: "nothing" });
    expect(matching("date:+1d..today", { Home: dated("2026-12-19", "2026-12-20") })).toEqual([]);
  });

  it.each(["tomorow", "2026-13-01", "13/1", "2/30", "this-day", "<this-week", "today..", "next-friday-x"])("does not read %j as a date", (value) => {
    expect(readDateValue(value)).toBeNull();
  });

  it("clamps an offset in months to the end of the month", () => {
    expect(matching("date:+1m", { Home: dated("2027-02-28", "2027-03-03") }, "2027-01-31")).toEqual(["on 2027-02-28"]);
  });
});

describe("fields in square brackets", () => {
  // @tg: verifies:: [[openspec:search-query#Fields in square brackets#Same as the operators]]
  it("reads square brackets as their operator", () => {
    expect(parseQuery("[important]")).toEqual(parseQuery("is:important"));
    expect(parseQuery("[postponed:>2]")).toEqual(parseQuery("postponed:>2"));
    expect(parseQuery("[date:<today]")).toEqual(parseQuery("date:<today"));
    expect(parseQuery("[shelved:null]")).toEqual(parseQuery("-is:shelved"));
    expect(parseQuery('[date:"next friday"]')).toEqual(parseQuery("date:next-friday"));
    expect(parseQuery("[subtasks：2]")).toEqual(parseQuery("subtasks:2"));
  });

  // @tg: verifies:: [[openspec:search-query#Fields in square brackets#Copied from a task line]]
  it("reads a field copied from a task line", () => {
    expect(matching("[important::yes]", { Home: "- [ ] a [important::yes]\n- [ ] b" })).toEqual(["a"]);
  });

  // @tg: verifies:: [[openspec:search-query#Fields in square brackets#Goal and person copied from a task line]]
  it("reads a goal, person and estimate copied from a task line", () => {
    expect(parseQuery("[goal::[[Ship v2]]]")).toEqual(parseQuery('goal:"Ship v2"'));
    expect(parseQuery("[waiting::[[Alice]]]")).toEqual(parseQuery("waiting:Alice"));
    expect(parseQuery("[estimate::1h]")).toEqual(parseQuery("estimate:1h"));
    expect(parseQuery("[deadline:this-week]")).toEqual(parseQuery("due:this-week"));
  });

  // @tg: verifies:: [[openspec:search-query#Fields in square brackets#Configured and built-in names]]
  it("looks field names up like a task line, configured names first", () => {
    setFieldNames({ ...ENGLISH_FIELD_NAMES, important: "prio" });
    const files = { Home: "- [ ] a [prio::yes]\n- [ ] b" };
    for (const q of ["[prio]", "[重要]", "[important]", "[PRIO::yes]"]) expect(matching(q, files), q).toEqual(["a"]);
    // A configured name shadows a built-in one: "important" configured for "urgent" reads as urgent
    setFieldNames({ ...ENGLISH_FIELD_NAMES, urgent: "important", important: "prio" });
    expect(parseQuery("[important]")).toEqual({ type: "is", flag: "urgent" });
    expect(parseQuery("[order:1]")).toMatchObject({ type: "error", code: "unknown-field" });
  });

  // @tg: verifies:: [[openspec:search-query#Fields in square brackets#Date fields copied from a task line]]
  it("reads the date fields of a task line, also under configured names", () => {
    setFieldNames({ ...ENGLISH_FIELD_NAMES, due: "by" });
    const files = { Home: "- [ ] a [scheduled::2026-12-05] [by::2026-12-09]\n- [ ] b 📅 2026-12-06" };
    expect(matching("[scheduled::2026-12-05]", files)).toEqual(["a"]);
    expect(matching("[by::2026-12-09]", files)).toEqual(["a"]);
    expect(matching("[scheduled]", files)).toEqual(["a", "b"]);
  });
});

describe("Obsidian task operators", () => {
  // @tg: verifies:: [[openspec:search-query#Obsidian task operators#Task operators]]
  it("matches task:, task-todo: and task-done:", () => {
    const files = { Home: "- [ ] Call bank\n- [x] Call tax office\n- [ ] Email bank" };
    expect(matching("task:call", files)).toEqual(["Call bank", "Call tax office"]);
    expect(matching("task-todo:call", files)).toEqual(["Call bank"]);
    expect(matching("task-done:(call OR email)", files)).toEqual(["Call tax office"]);
  });
});

describe("subtasks in queries", () => {
  // @tg: verifies:: [[openspec:search-query#Subtasks in queries#Subtask matches]]
  it("shows a task for a matching subtask", () => {
    const files = { Home: "- [ ] Taxes\n  - [ ] Send invoice #x\n- [ ] Other" };
    expect(shown("invoice", files)).toEqual(["Taxes"]);
    expect(shown("tag:#x", files)).toEqual(["Taxes"]);
  });

  // @tg: verifies:: [[openspec:search-query#Subtasks in queries#Terms on the same task]]
  it("needs all terms on the same task", () => {
    expect(shown("call status:open", { Home: "- [x] Call bank\n  - [ ] Write letter" })).toEqual([]);
  });

  // @tg: verifies:: [[openspec:search-query#Subtasks in queries#Exclusion looks at one task]]
  it("tests an exclusion on each task on its own", () => {
    expect(shown("-tag:#x", { Home: "- [ ] a #x\n- [ ] b\n  - [ ] c #x" })).toEqual(["b"]);
  });

  // @tg: verifies:: [[openspec:search-query#Subtasks in queries#Top-level tasks only]]
  it("tells subtasks from top-level tasks with is:subtask", () => {
    expect(shown("release -is:subtask", { Home: "- [ ] Release\n  - [ ] Release notes\n- [ ] Plan\n  - [ ] Release date" })).toEqual(["Release"]);
  });
});

describe("punctuation variants", () => {
  // @tg: verifies:: [[openspec:search-query#Punctuation variants#Curly quotes]]
  it("reads curly quotes like straight ones", () => {
    const files = { Home: "- [ ] Pay invoice today\n- [ ] Invoice to pay" };
    expect(matching("“pay invoice”", files)).toEqual(["Pay invoice today"]);
    expect(matching("„pay invoice“", files)).toEqual(["Pay invoice today"]);
  });

  // @tg: verifies:: [[openspec:search-query#Punctuation variants#Full-width colon]]
  it("reads a full-width colon after an operator name", () => {
    expect(parseQuery("status：open")).toEqual(parseQuery("status:open"));
    expect(parseQuery("[postponed：：>2]")).toEqual(parseQuery("postponed:>2"));
  });
});

describe("matching a query with problems", () => {
  // @tg: verifies:: [[openspec:search-query#Matching a query with problems#Rest of the query]]
  it("matches the rest of the query in the view", () => {
    const files = { Home: "- [ ] Send invoice\n- [ ] Call bank" };
    for (const q of ["invoice date:tomorow", "invoice OR date:tomorow", "invoice -block:x", "title:(invoice date:tomorow)"]) {
      expect(matching(q, files), q).toEqual(["Send invoice"]);
    }
  });

  // @tg: verifies:: [[openspec:search-query#Matching a query with problems#Nothing remains]]
  it("matches every task when nothing remains", () => {
    expect(matching("date:tomorow", { Home: "- [ ] Send invoice\n- [ ] Call bank" })).toEqual(["Send invoice", "Call bank"]);
    expect(serializeQuery(parseQuery("date:tomorow"))).toBe("date:tomorow");
  });
});

describe("lists a query finds by themselves", () => {
  const files = {
    Work: "- [ ] Call bank",
    "Projects/Tasks/Side work.md": "- [ ] Paint",
    "Archive/Home.md": "- [ ] Fix network",
  };
  const found = (query: string) => {
    const test = compileListQuery(withoutErrors(parseQuery(query)), NOW);
    return test && lists(files).filter(test).map((l) => l.name);
  };

  it.each([
    ["work", ["Work", "Side work"]],
    ["work side", ["Side work"]],
    ['"side work"', ["Side work"]],
    ["/^w/", ["Work"]],
    ["match-case:Work", ["Work"]],
    ["work -side", ["Work"]],
    ["(side OR home)", ["Side work", "Home"]],
    ["bank", []],
  ])("looks for the text of %j in the list's name", (query, names) => {
    expect(found(query)).toEqual(names);
  });

  // @tg: verifies:: [[openspec:main-view#Matching lists#List operators]]
  it.each([
    ["list:work", ["Work"]],
    ["file:work", ["Work", "Side work"]],
    ["path:archive", ["Home"]],
    ["list:(task:network)", ["Home"]],
    ["list:work OR home", ["Work", "Home"]],
  ])("finds lists with the list operators of %j", (query, names) => {
    expect(found(query)).toEqual(names);
  });

  // @tg: verifies:: [[openspec:main-view#Matching lists#Other operators are ignored]]
  it.each([
    ["work status:open", ["Work", "Side work"]],
    ["home OR status:open", ["Home"]],
    ["home -is:important title:x", ["Home"]],
    ["home date:tomorow", ["Home"]],
  ])("leaves the other operators of %j out", (query, names) => {
    expect(found(query)).toEqual(names);
  });

  // @tg: verifies:: [[openspec:main-view#Matching lists#Other operators are ignored]]
  it.each(["", "status:open", "title:work", "-work", "-list:work status:open"])("finds no lists for %j", (query) => {
    expect(found(query)).toBeNull();
  });
});
