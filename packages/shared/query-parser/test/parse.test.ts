// Unit tests for the core query syntax, with operators that only these tests define
import { describe, expect, it } from "vitest";
import { createQueryParser, type SyntaxNode } from "#query-parser/index";

const parse = createQueryParser([
  { name: "any", acceptsSubexpressions: true, acceptsValues: true },
  { name: "value", acceptsSubexpressions: false, acceptsValues: true },
  { name: "Query", acceptsSubexpressions: true, acceptsValues: false },
]);

/** A short notation of a tree, to compare its shape */
function show(n: SyntaxNode | null): string {
  if (!n) return "null";
  switch (n.type) {
    case "word":
      return n.value;
    case "phrase":
      return `"${n.value}"`;
    case "regex":
      return `/${n.source}/`;
    case "and":
    case "or":
      return `${n.type}(${n.terms.map(show).join(", ")})`;
    case "not":
      return `not(${show(n.term)})`;
    case "group":
      return `group(${show(n.term)})`;
    case "bracket":
      return `[${n.name}|${n.value}]`;
    case "operator":
      return `${n.name}<${show(n.value)}>${n.problem ? "!" + n.problem : ""}`;
  }
}
const shape = (text: string) => show(parse(text));

describe("core syntax", () => {
  it.each([
    ["", "null"],
    ["a b", "and(a, b)"],
    ["a b OR c -d", "or(and(a, b), and(c, not(d)))"],
    ["a or b", "and(a, or, b)"],
    ["--a - b", "and(not(not(a)), -, b)"],
    ["(a (b OR c)) ()", "and(group(and(a, group(or(b, c)))), group(null))"],
    ['"a string with spaces" “x \\" y”', 'and("a string with spaces", "x " y")'],
    ["a\\ b \\-c \\OR", "and(a b, -c, OR)"],
    ["/a b\\/\\d/ a/b/c", "and(/a b/\\d/, a/b/c)"],
    ["[a] [a:b] [ a :: “b ] c” ] []", "and([a|null], [a|b], [a|b ] c], [|null])"],
    ["[a::[[b c]]]", "[a|[[b c]]]"],
    ["a) OR OR b OR", "or(a, b)"],
  ])("reads %j", (text, expected) => {
    expect(shape(text)).toBe(expected);
  });
});

describe("operators", () => {
  it.each([
    ["any:(a OR b) c", "and(any<group(or(a, b))>, c)"],
    ["any:a:b/c", "any<a:b/c>"],
    ['any:"a string with spaces"', 'any<"a string with spaces">'],
    ["any:/a b/", "any</a b/>"],
    ["ANY：x query:(value:y)", "and(any<x>, Query<group(value<y>)>)"],
    ["-any:x", "not(any<x>)"],
  ])("reads %j", (text, expected) => {
    expect(shape(text)).toBe(expected);
  });

  it.each([
    ["any:", "any<null>!missing-value"],
    ["any: a", "and(any<null>!missing-value, a)"],
    ["(any:)", "group(any<null>!missing-value)"],
    ["value:(a b)", "value<group(and(a, b))>!subexpression-not-accepted"],
    ["value:(any:a)", "value<group(any<a>)>!subexpression-not-accepted"],
    ["value:()", "value<group(null)>!subexpression-not-accepted"],
    ["query:a", "Query<a>!value-not-accepted"],
    ['query:"a b"', 'Query<"a b">!value-not-accepted'],
  ])("reads %j with its problem", (text, expected) => {
    expect(shape(text)).toBe(expected);
  });

  it("takes parentheses around a single value as the value", () => {
    expect(shape("value:((a))")).toBe("value<group(group(a))>");
    expect(shape("query:(a)")).toBe("Query<group(a)>");
  });

  it.each([
    ["10:30", "10:30"],
    ["https://example.com/a?b=(c)", "and(https://example.com/a?b=, group(c))"],
    ["foo:bar", "foo:bar"],
    ["foo:(a b)", "and(foo:, group(and(a, b)))"],
    ['foo:"a b"', 'and(foo:, "a b")'],
    ["\\any:x any\\:x", "and(any:x, any:x)"],
    [":x", ":x"],
  ])("reads %j as text, its name being no operator", (text, expected) => {
    expect(shape(text)).toBe(expected);
  });

  it("knows no operators unless some are passed", () => {
    expect(show(createQueryParser([])("any:a value:b"))).toBe("and(any:a, value:b)");
  });

  it.each(["", "a b", "a\tb", "a:b", "a：b", "a(b", "-a", "[a", "/a", 'a"'])("refuses the operator name %j", (name) => {
    expect(() => createQueryParser([{ name, acceptsSubexpressions: true, acceptsValues: true }])).toThrow("Invalid operator name");
  });

  it("allows digits in a name, and refuses a name defined twice", () => {
    const def = (name: string) => ({ name, acceptsSubexpressions: false, acceptsValues: true });
    expect(show(createQueryParser([def("p1"), def("10")])("p1:x 10:30"))).toBe("and(p1<x>, 10<30>)");
    expect(() => createQueryParser([def("a"), def("A")])).toThrow("defined twice");
  });
});

describe("positions", () => {
  it("gives every node its place in the text", () => {
    const n = parse("a -any:(b  c) ");
    expect(n).toMatchObject({ type: "and", start: 0, end: 13, text: "a -any:(b  c)" });
    expect(n).toHaveProperty("terms.1", expect.objectContaining({ type: "not", start: 2, end: 13 }));
    expect(n).toHaveProperty("terms.1.term.value.term", expect.objectContaining({ type: "and", start: 8, end: 12, text: "b  c" }));
  });

  it.each([
    ['any:(a "b', 'any:(a "b")'],
    ["-(a OR /b", "-(a OR /b/)"],
    ['[a:"b', '[a:"b"]'],
    ["[a::[[b", "[a::[[b]]]"],
  ])("completes the text of %j", (text, completed) => {
    expect(parse(text)).toMatchObject({ text: completed, end: text.length });
  });
});
