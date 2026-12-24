// Unit tests for the query tree: openspec/specs/search-query/spec.md, "Query problems", "Query tree", "Canonical query
// text" and "Query round trip", with a round-trip test over generated trees
import { describe, expect, it } from "vitest";
import {
  DATE_FIELDS,
  HAS_WHAT,
  IS_FLAGS,
  LIST_BY,
  NUMBER_FIELDS,
  REACHES,
  STATUS_VALUES,
  TEXT_FIELDS,
  compileQuery,
  locateProblems,
  matches,
  parseQuery,
  problemsOf,
  readDateValue,
  serializeQuery,
  withoutErrors,
  type DateValue,
  type ErrorNode,
  type QueryNode,
  type TextTerm,
} from "#obsidian-plugin/query/index";
import { lists } from "./helpers";

const read = (text: string) => parseQuery(text);
const canonical = (text: string) => serializeQuery(parseQuery(text));
const word = (value: string): QueryNode => ({ type: "word", value });
const err = (text: string, code: ErrorNode["code"]): ErrorNode => ({ type: "error", text, code });

describe("query problems", () => {
  // @tg: verifies:: [[openspec:search-query#Query problems#Bad value among good terms]]
  it("reads the terms around a bad value", () => {
    const text = "invoice date:tomorow status:open";
    expect(locateProblems(text).map((p) => [p.error.code, p.error.text, p.start, p.end])).toEqual([["bad-value", "date:tomorow", 8, 20]]);
    expect(read(text)).toEqual({ type: "and", terms: [word("invoice"), err("date:tomorow", "bad-value"), { type: "status", value: "open" }] });
  });

  // @tg: verifies:: [[openspec:search-query#Query problems#Several problems]]
  it("reports several problems in their order", () => {
    expect(problemsOf(read("block:(dog cat) x /(/ tag:"))).toEqual([err("block:(dog cat)", "unsupported"), err("/(/", "bad-regex"), err("tag:", "missing-value")]);
  });

  // @tg: verifies:: [[openspec:search-query#Query problems#Problem inside a value]]
  it("reads an operator that takes a query when its value has a problem", () => {
    expect(read("title:(bank date:tomorow)")).toEqual({
      type: "in",
      field: "title",
      term: { type: "and", terms: [word("bank"), err("date:tomorow", "bad-value")] },
    });
    expect(locateProblems("title:(bank date:tomorow)").map((p) => [p.start, p.end])).toEqual([[12, 24]]);
  });

  it("reads list:(…) as a combination of list terms", () => {
    expect(read("list:(Work OR -Home)")).toEqual(read("(list:Work OR -list:Home)"));
    expect(read("list:(task:a tag:#x/)")).toEqual({
      type: "and",
      terms: [
        { type: "list-task", term: word("a") },
        { type: "list-tag", tag: "x", nested: true },
      ],
    });
    // A problem in the query of task: stays there
    expect(read("list:(task:(a date:soon))")).toEqual({ type: "list-task", term: { type: "and", terms: [word("a"), err("date:soon", "bad-value")] } });
    expect(locateProblems("list:(task:(a date:soon))").map((p) => [p.start, p.end])).toEqual([[14, 23]]);
  });

  it("makes list:(…) one problem if a part says nothing about a list", () => {
    for (const part of ["is:open", "goal:x", "tag-any:#x", "[important]", "file:x"]) expect(read(`list:(a ${part})`)).toEqual(err(`list:(a ${part})`, "bad-value"));
    expect(read("list:()")).toEqual(err("list:()", "empty-group"));
  });

  // @tg: verifies:: [[openspec:search-query#Query problems#Whole operator as problem]]
  it("makes an operator with a value it does not take one problem", () => {
    expect(read("goal:(a b)")).toEqual(err("goal:(a b)", "bad-value"));
    expect(read("file:(task:a)")).toEqual(err("file:(task:a)", "bad-value"));
    expect(read("file:(a)")).toEqual(read("file:a"));
  });

  // @tg: verifies:: [[openspec:search-query#Query problems#Open quote is no problem]]
  it("reads an open quote without a problem", () => {
    expect(problemsOf(read('"pay inv'))).toEqual([]);
    expect(read('"pay inv')).toEqual({ type: "phrase", value: "pay inv" });
  });

  // @tg: verifies:: [[openspec:search-query#Query problems]]
  it.each([
    ["tag:", "missing-value"],
    ["tag:)", "missing-value"],
    ["status:maybe", "bad-value"],
    ["date:tomorow", "bad-value"],
    ["postponed:many", "bad-value"],
    ["estimate:long", "bad-value"],
    ["due:tomorow", "bad-value"],
    ["goal:(a b)", "bad-value"],
    ["waiting:", "missing-value"],
    ["tag:#12", "bad-value"],
    ["has:wings", "bad-value"],
    ["is:blue", "bad-value"],
    ["tag:/x/", "bad-value"],
    ["[postponed:many]", "bad-value"],
    ["[important:maybe]", "bad-value"],
    ["section:x", "unsupported"],
    ["block:", "unsupported"],
    ["[colour:red]", "unknown-field"],
    ["/(/", "bad-regex"],
    ["list:/(/", "bad-regex"],
    ["()", "empty-group"],
    ['""', "empty-group"],
    ["//", "empty-group"],
    ["[]", "empty-group"],
    ["[date]", "missing-value"],
  ])("reports %j as %s", (text, code) => {
    const problems = problemsOf(read(text));
    expect(problems.map((p) => p.code)).toEqual([code]);
  });
});

describe("query tree", () => {
  // @tg: verifies:: [[openspec:search-query#Query tree#Word and phrase]]
  it("keeps words and phrases apart", () => {
    expect(read("invoice")).toEqual(word("invoice"));
    expect(read('"invoice"')).toEqual({ type: "phrase", value: "invoice" });
  });

  // @tg: verifies:: [[openspec:search-query#Query tree#Nesting is kept]]
  it("keeps the nesting that parentheses give", () => {
    expect(read("(a b) c")).toEqual({ type: "and", terms: [{ type: "and", terms: [word("a"), word("b")] }, word("c")] });
    expect(read("a b c")).toEqual({ type: "and", terms: [word("a"), word("b"), word("c")] });
    expect(read("(a)")).toEqual(word("a"));
    expect(read("--a")).toEqual({ type: "not", term: { type: "not", term: word("a") } });
  });

  // @tg: verifies:: [[openspec:search-query#Query tree#Same meaning, same tree]]
  it("reads spellings with the same meaning as the same tree", () => {
    expect(read("is:done")).toEqual(read("status:done"));
    expect(read("[postponed::>2]")).toEqual(read("postponed:>2"));
    expect(read('date:"next friday"')).toEqual(read("date:next-friday"));
    expect(read("date:下周五")).toEqual(read("date:next-friday"));
    expect(read("task-todo:call")).toEqual(read("(call status:open)"));
    expect(read("task:call")).toEqual(read("call"));
    expect(read("has:subtask")).toEqual(read("has:subtasks"));
    expect(read("has:tags")).toEqual(read("has:tag"));
    expect(read("has:goals")).toEqual(read("has:goal"));
    expect(read("has:links")).toEqual(read("has:link"));
    expect(read("scheduled:today")).toEqual(read("date:today"));
    expect(read("due:<friday")).toEqual(read("deadline:<friday"));
    expect(read("estimate:90m")).toEqual(read("estimate:1h30m"));
    expect(serializeQuery(read("estimate:<=90m due:today"))).toBe("estimate:<=1h30m deadline:today");
    expect(read("tag:work")).toEqual(read("tag:#work"));
    expect(read("date:月底")).toEqual(read("date:end-of-month"));
    expect(read("date:eom")).toEqual(read("date:end-of-month"));
    expect(read("[important:yes]")).toEqual(read("is:important"));
    expect(read("[important:no]")).toEqual(read("-is:important"));
  });

  // @tg: verifies:: [[openspec:search-query#Query tree#Relative date stays relative]]
  it("keeps relative dates relative", () => {
    const tree = read("date:this-week");
    expect(tree).toEqual({ type: "date", field: "date", value: { kind: "period", rel: "this", unit: "week" } });
    const [list] = lists({ Home: "- [ ] a 📅 2026-12-30" });
    expect(matches(compileQuery(tree, "2026-12-19"), list.tasks[0], list)).toBe(false);
    expect(matches(compileQuery(tree, "2026-12-28"), list.tasks[0], list)).toBe(true);
  });

  // @tg: verifies:: [[openspec:search-query#Query tree#Term with a problem]]
  it("puts an error node in the place of the term", () => {
    expect(read("invoice -Date:tomorow")).toEqual({ type: "and", terms: [word("invoice"), { type: "not", term: err("Date:tomorow", "bad-value") }] });
  });

  // @tg: verifies:: [[openspec:search-query#Query tree#Error text is a complete term]]
  it("completes the text of an error that the end of the text closed", () => {
    expect(problemsOf(read('x block:"dog c'))).toEqual([err('block:"dog c"', "unsupported")]);
    expect(problemsOf(read("x (block:(a “b"))).toEqual([err('block:(a “b")', "unsupported")]);
    expect(problemsOf(read("[colour:red"))).toEqual([err("[colour:red]", "unknown-field")]);
    expect(problemsOf(read("/(x"))).toEqual([err("/(x/", "bad-regex")]);
  });

  // @tg: verifies:: [[openspec:search-query#Query tree#Repairs leave no node]]
  it("repairs a dangling OR and a stray parenthesis without a node", () => {
    expect(read("a OR")).toEqual(word("a"));
    expect(read("a) b")).toEqual({ type: "and", terms: [word("a"), word("b")] });
    expect(read("OR")).toEqual({ type: "all" });
    expect(read("(OR)")).toEqual(err("(OR)", "empty-group"));
  });
});

describe("canonical query text", () => {
  // @tg: verifies:: [[openspec:search-query#Canonical query text#Normalized spelling]]
  it("writes one spelling per tree", () => {
    expect(canonical("[postponed::>2]  IS:Done “pay invoice” tag:work")).toBe('postponed:>2 status:done "pay invoice" tag:#work');
  });

  // @tg: verifies:: [[openspec:search-query#Canonical query text#Escaped words]]
  it("escapes the characters of a word that would change it", () => {
    expect(canonical("10:30")).toBe("10\\:30");
    expect(canonical('"10:30"')).toBe('"10:30"');
    expect(canonical("\\OR")).toBe("\\OR");
    expect(serializeQuery(word("-a(b)c d"))).toBe("\\-a\\(b\\)c\\ d");
    expect(serializeQuery(word("/x"))).toBe("\\/x");
    expect(serializeQuery(word("[x]"))).toBe("\\[x]");
    expect(serializeQuery(word('a"b\\c：d'))).toBe('a\\"b\\\\c\\：d');
  });

  // @tg: verifies:: [[openspec:search-query#Canonical query text#Parentheses]]
  it("writes parentheses only where the tree needs them", () => {
    expect(canonical("a b OR c")).toBe("a b OR c");
    expect(canonical("a (b OR c)")).toBe("a (b OR c)");
    expect(canonical("(a b) c")).toBe("(a b) c");
    expect(canonical("task-todo:call x")).toBe("(call status:open) x");
    expect(canonical("-(a b)")).toBe("-(a b)");
    expect(canonical("(a OR b) OR c")).toBe("(a OR b) OR c");
  });

  // @tg: verifies:: [[openspec:search-query#Canonical query text#Error text unchanged]]
  it("writes an error's text unchanged", () => {
    expect(canonical("IS:Done   Status:maybe  “x y”")).toBe('status:done Status:maybe "x y"');
  });

  // @tg: verifies:: [[openspec:search-query#Canonical query text#Operator values]]
  it("writes a word, phrase or regular expression directly after the colon, anything else in parentheses", () => {
    expect(canonical("title:(bank)")).toBe("title:bank");
    expect(canonical("title:(-bank)")).toBe("title:(-bank)");
    expect(canonical("title:(tag:x)")).toBe("title:(tag:#x)");
    expect(canonical("title:/(/")).toBe("title:(/(/)");
    expect(canonical("list:(task:(a) tag:x/) list:(task:(a -b))")).toBe("(list:(task:a) list:(tag:#x/)) list:(task:(a -b))");
    expect(canonical("list:a/b repeat:/week/ path:“x y”")).toBe('list:a/b repeat:/week/ path:"x y"');
    expect(canonical("date:today..+7d subtasks:2..5 postponed:>=1")).toBe("date:today..+7d subtasks:2..5 postponed:>=1");
  });
});

describe("query round trip", () => {
  // @tg: verifies:: [[openspec:search-query#Query round trip#Tree to text to tree]]
  it("reads the canonical text of a tree as the same tree", () => {
    const tree: QueryNode = {
      type: "and",
      terms: [
        word("OR"),
        { type: "phrase", value: 'a "b"' },
        {
          type: "not",
          term: {
            type: "or",
            terms: [
              { type: "status", value: "done" },
              { type: "date", field: "completed", value: { kind: "count", rel: "last", n: 30, unit: "d" } },
            ],
          },
        },
        { type: "and", terms: [word("x"), word("y:z")] },
      ],
    };
    const text = serializeQuery(tree);
    expect(text).toBe('\\OR "a \\"b\\"" -(status:done OR completed:last-30d) (x y\\:z)');
    expect(parseQuery(text)).toEqual(tree);
  });

  // @tg: verifies:: [[openspec:search-query#Query round trip#Tree with errors]]
  it("reads errors back in their places", () => {
    const tree: QueryNode = {
      type: "or",
      terms: [
        { type: "and", terms: [err("tag:", "missing-value"), word("x")] },
        { type: "not", term: err("block:(a b)", "unsupported") },
      ],
    };
    const text = serializeQuery(tree);
    expect(text).toBe("tag: x OR -block:(a b)");
    expect(parseQuery(text)).toEqual(tree);
  });

  // @tg: verifies:: [[openspec:search-query#Query round trip#Errors in a group]]
  it("reads errors in a group back", () => {
    const tree: QueryNode = { type: "and", terms: [word("x"), { type: "and", terms: [word("y"), err("tag:", "missing-value")] }] };
    const text = serializeQuery(tree);
    expect(text).toBe("x (y tag:)");
    expect(parseQuery(text)).toEqual(tree);
  });

  // @tg: verifies:: [[openspec:search-query#Query round trip#Canonical text is stable]]
  it("keeps a canonical text as it is", () => {
    expect(canonical('status:done "pay invoice" tag:#work')).toBe('status:done "pay invoice" tag:#work');
  });

  it("leaves out the errors and what they leave empty for matching", () => {
    expect(withoutErrors(read("invoice date:tomorow"))).toEqual(word("invoice"));
    expect(withoutErrors(read("title:(bank date:tomorow)"))).toEqual({ type: "in", field: "title", term: word("bank") });
    expect(withoutErrors(read("-block:x"))).toEqual({ type: "all" });
  });
});

/** A small deterministic random generator (mulberry32) */
function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Texts that read as one `error` node, standing wherever a term can */
const ERROR_TEXTS = ["tag:", "Status:maybe", "date:tomorow", "block:(dog cat)", 'section:"a b"', "[colour:red]", "/(/", "()", '""', "[]", "list:(a is:open)", "postponed:many", "[important:maybe]", "Date：x"];
/** Characters that words and phrases are built from, the special ones included */
const CHARS = ["a", "b", "Z", "1", "-", "/", ":", "：", "(", ")", '"', "“", "\\", " ", "[", "]", "#", "O", "R", "*", "é", "工"];
const DATE_TEXTS = ["2026-12-31", "+3d", "-2w", "+0d", "12/24", "today", "tomorrow", "yesterday", "end-of-month", "friday", "next-friday", "coming-monday", "weekend", "this-weekend", "this-week", "last-month", "next-year", "next-7d", "last-2w", "2026-12", "2026", "<today", ">=2026-01-01", "today..+7d", "none", "any"];

function generate(rand: () => number, depth: number): QueryNode {
  const pick = <T,>(xs: readonly T[]) => xs[Math.floor(rand() * xs.length)];
  const text = () => {
    let s = "";
    const n = 1 + Math.floor(rand() * 6);
    for (let i = 0; i < n; i++) s += pick(CHARS);
    return s;
  };
  const textTerm = (): TextTerm => {
    const r = rand();
    if (r < 0.4) return { type: "word", value: text() };
    if (r < 0.8) return { type: "phrase", value: text() };
    return { type: "regex", source: pick(["a+", "v\\d", "x/y", "^b$", "[ab]c", "\\/"]).replace("\\/", "a/b") };
  };
  const errorNode = () => parseQuery(pick(ERROR_TEXTS)) as ErrorNode;
  const leaf = (): QueryNode => {
    switch (Math.floor(rand() * 15)) {
      case 0:
      case 1:
        return { type: "word", value: text() };
      case 2:
        return { type: "phrase", value: text() };
      case 3:
        return textTerm();
      case 4:
        return errorNode();
      case 5: {
        if (rand() < 0.3) {
          const term = textTerm();
          return { type: "context", term: term.type === "regex" ? { type: "word", value: text() } : term, reach: pick(REACHES) };
        }
        if (rand() < 0.2) return { type: "list-tag", tag: pick(["work", "a/b"]), nested: rand() < 0.5 };
        return { type: "list", by: pick(LIST_BY), term: textTerm() };
      }
      case 6:
        return { type: "tag", tag: pick(["work", "工作", "a/b", "x_y-z"]), nested: rand() < 0.5, reach: pick(REACHES) };
      case 7:
        return { type: "status", value: pick(STATUS_VALUES) };
      case 8:
        return rand() < 0.5 ? { type: "is", flag: pick(IS_FLAGS) } : { type: "has", what: pick(HAS_WHAT) };
      case 9:
        return {
          type: "number",
          field: pick(NUMBER_FIELDS),
          value: pick([{ kind: "eq", n: 0 }, { kind: "cmp", op: ">=", n: 3 }, { kind: "range", from: 2, to: 5 }] as const),
        };
      case 10:
        return { type: "repeat", term: textTerm() };
      case 11:
        return { type: "date", field: pick(DATE_FIELDS), value: readDateValue(pick(DATE_TEXTS)) as DateValue };
      case 12: {
        const term = textTerm();
        return { type: "goal", term: term.type === "regex" ? { type: "word", value: text() } : term };
      }
      case 13:
        return { type: rand() < 0.5 ? "waiting" : "link", term: textTerm() };
      default:
        return errorNode();
    }
  };
  if (depth <= 0 || rand() < 0.3) return leaf();
  switch (Math.floor(rand() * 5)) {
    case 0:
    case 1: {
      const n = 2 + Math.floor(rand() * 3);
      return { type: rand() < 0.5 ? "and" : "or", terms: Array.from({ length: n }, () => generate(rand, depth - 1)) };
    }
    case 2:
      return { type: "not", term: generate(rand, depth - 1) };
    case 3:
      if (rand() < 0.3) return { type: "scope", scope: rand() < 0.5 ? "top" : "tree", term: generate(rand, depth - 1) };
      if (rand() < 0.2) return { type: "list-task", term: generate(rand, depth - 1) };
      return { type: "in", field: pick(TEXT_FIELDS), term: generate(rand, depth - 1) };
    default:
      return { type: "case", sensitive: rand() < 0.5, term: generate(rand, depth - 1) };
  }
}

describe("generated round trip", () => {
  // @tg: verifies:: [[openspec:search-query#Query round trip#Tree to text to tree]]
  // @tg: verifies:: [[openspec:search-query#Query round trip#Tree with errors]]
  // @tg: verifies:: [[openspec:search-query#Query round trip#Canonical text is stable]]
  it("reads the canonical text of 3000 generated trees as the same tree, and keeps canonical texts stable", () => {
    const rand = rng(20261219);
    for (let i = 0; i < 3000; i++) {
      const tree = generate(rand, 4);
      const text = serializeQuery(tree);
      const back = parseQuery(text);
      expect(back, text).toEqual(tree);
      expect(serializeQuery(back), text).toBe(text);
    }
  });

  it("gives every error text, read alone, exactly its node", () => {
    for (const t of ERROR_TEXTS) {
      const node = parseQuery(t);
      expect(node.type, t).toBe("error");
      expect((node as ErrorNode).text, t).toBe(t);
    }
  });
});
