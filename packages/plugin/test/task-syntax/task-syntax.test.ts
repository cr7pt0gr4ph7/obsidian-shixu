// Runs every task syntax fixture in test/task-syntax/fixtures (format: test/task-syntax/README.md)
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { ENGLISH_FIELD_NAMES } from "../../src/settings";
import { setDayEmoji, setFieldNames } from "../../src/tasks/format/options";
import { parseTaskLine } from "../../src/tasks/format/taskLine";
import { expectFailure } from "../expect-failure";
import { parseFixture, toParsedLine } from "./runner";

const dir = fileURLToPath(new URL("./fixtures/", import.meta.url));
const fixtures = readdirSync(dir)
  .filter((f) => f.endsWith(".yaml"))
  .sort()
  .map((f) => parseFixture(f, readFileSync(dir + f, "utf8")));

describe("task syntax fixtures", () => {
  for (const fx of fixtures) {
    describe(fx.description ? `${fx.name}: ${fx.description}` : fx.name, () => {
      for (const group of fx.groups) {
        describe(group.name, () => {
          for (const c of group.cases) {
            const name = JSON.stringify(c.input) + (c.overrides ? ` [${c.dateEmoji}]` : "");
            it(name, c.knownFailure ? expectFailure(c.knownFailure) : {}, () => {
              setFieldNames(ENGLISH_FIELD_NAMES);
              setDayEmoji(c.dateEmoji);
              expect(toParsedLine(parseTaskLine(c.input))).toEqual(c.expect);
            });
          }
        });
      }
    });
  }
});

describe("task syntax fixture format", () => {
  /** A fixture with one group "g" holding `cases` */
  const g = (cases: string, head = "") => `${head}groups:\n  - name: g\n    cases:\n${cases}`;
  const parse = (text: string) => parseFixture("t.yaml", text).groups[0].cases;

  it("fills in the fields a case leaves out", () => {
    const [c] = parse(g("      - input: '- [x]  a 📅 2026-12-06'\n        expect: { status: done, due: 2026-12-06 }\n"));
    expect(c.expect).toEqual({
      title: "a 📅 2026-12-06", status: "x", createdAt: null, startDate: null, due: "2026-12-06", deadline: null, time: null, repeat: null,
      important: false, urgent: false, shelved: false, proposed: false, completedAt: null, postponed: 0, order: null, estimate: 0, spent: 0,
      tags: [], goals: [], blockedBy: [], waiting: [], since: null, sources: [], links: [], blockId: null, placeholders: {},
    });
  });

  it("makes one case per input and inherits the date emoji from the group and the file", () => {
    const cases = parse("date_emoji: 📅\ngroups:\n  - name: g\n    date_emoji: ⏳\n    cases:\n      - input: ['- a', '- b']\n      - input: '- c'\n        date_emoji: 📅\n");
    expect(cases.map((c) => [c.input, c.dateEmoji, c.overrides])).toEqual([["- a", "⏳", true], ["- b", "⏳", true], ["- c", "📅", false]]);
  });

  it("expects null for a line that is no task", () => {
    expect(parse(g("      - input: '---'\n        task: false\n"))[0].expect).toBeNull();
  });

  it.each([
    ["an unknown file key", "languages: [en]\ngroups: []", /unknown key "languages"/],
    ["a file without groups", "description: x", /groups: is required/],
    ["an unknown group key", "groups:\n  - name: g\n    case: []", /unknown key "case"/],
    ["an unknown case key", g("      - input: '- x'\n        expected: {}\n"), /unknown key "expected"/],
    ["an unknown expect key", g("      - input: '- x'\n        expect: { date: 2026-12-06 }\n"), /unknown key "date"/],
    ["an unknown date emoji", g("      - input: '- x'\n", "date_emoji: 🛫\n"), /expected one of/],
    ["an unknown status", g("      - input: '- x'\n        expect: { status: x }\n"), /expected one of open, done, failed/],
    ["an unquoted task line", g("      - input:\n          - [x]\n"), /expected a string/],
    ["an input with several lines", g('      - input: "- a\\n- b"\n'), /expected a single line/],
    ["a time that is not HH:MM", g("      - input: '- x'\n        expect: { time: '9:00' }\n"), /expected HH:MM/],
    ["a date that is not YYYY-MM-DD", g("      - input: '- x'\n        expect: { due: 2026-12-6 }\n"), /expected YYYY-MM-DD/],
    ["a result for a line that is no task", g("      - input: '---'\n        task: false\n        expect: {}\n"), /has no expect/],
  ])("rejects %s", (_name, text, message) => {
    expect(() => parse(text)).toThrow(message);
  });
});
