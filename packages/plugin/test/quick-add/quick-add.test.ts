// Runs every quick-add fixture in test/quick-add/fixtures (format: test/quick-add/README.md)
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { parseSmartInput, setQuickAddLanguages } from "../../src/parser/quickAdd";
import { expectFailure } from "../expect-failure";
import { parseFixture } from "./runner";

const dir = fileURLToPath(new URL("./fixtures/", import.meta.url));
const fixtures = readdirSync(dir)
  .filter((f) => f.endsWith(".yaml"))
  .sort()
  .map((f) => parseFixture(f, readFileSync(dir + f, "utf8")));

describe("quick-add fixtures", () => {
  for (const fx of fixtures) {
    describe(fx.description ? `${fx.name}: ${fx.description}` : fx.name, () => {
      for (const group of fx.groups) {
        describe(group.name, () => {
          for (const c of group.cases) {
            const name = c.overrides ? `${JSON.stringify(c.input)} [${c.languages.join(", ") || "no language"}; ${c.today}]` : JSON.stringify(c.input);
            it(name, c.knownFailure ? expectFailure(c.knownFailure) : {}, () => {
              setQuickAddLanguages(c.languages);
              expect(parseSmartInput(c.input, c.today)).toEqual(c.expect);
            });
          }
        });
      }
    });
  }
});

describe("quick-add fixture format", () => {
  const parse = (text: string) => parseFixture("t.yaml", text);
  const one = (caseYaml: string, head = "languages: [en]\n") => parse(`${head}groups:\n  - name: g\n    cases:\n${caseYaml}`);

  it("fills in the fields a case leaves out", () => {
    const fx = one("      - input: ' x tomorrow '\n        expect: { due: 2026-12-06 }\n");
    expect(fx.groups[0].cases[0].expect).toEqual({ title: "x tomorrow", due: "2026-12-06", deadline: null, time: null, repeat: null, important: false, urgent: false, tags: [], estimate: 0, waiting: [], since: null, blockedBy: [], links: [] });
  });

  it("makes one case per input and inherits today and languages from the group and the file", () => {
    const fx = parse("today: 2026-12-09\nlanguages: [zh]\ngroups:\n  - name: g\n    languages: [de]\n    cases:\n      - input: [a, b]\n      - input: c\n        today: 2026-12-10\n");
    expect(fx.groups[0].cases.map((c) => [c.input, c.languages, c.today])).toEqual([["a", ["de"], "2026-12-09"], ["b", ["de"], "2026-12-09"], ["c", ["de"], "2026-12-10"]]);
  });

  /** A fixture with one group "g" holding `cases` */
  const g = (cases: string, head = "languages: [en]\n") => `${head}groups:\n  - name: g\n    cases:\n${cases}`;
  it.each([
    ["an unknown file key", "language: [en]\ngroups: []", /unknown key "language"/],
    ["a file without groups", "languages: [en]", /groups: is required/],
    ["an unknown group key", "groups:\n  - name: g\n    case: []", /unknown key "case"/],
    ["an unknown case key", g("      - input: x\n        expected: {}\n"), /unknown key "expected"/],
    ["an unknown expect key", g("      - input: x\n        expect: { date: 2026-12-06 }\n"), /unknown key "date"/],
    ["an unknown language", g("      - input: x\n        languages: [fr]\n"), /unknown language "fr"/],
    ["an unquoted number as a time", g("      - input: x\n        expect: { time: 900 }\n"), /expected a string/],
    ["a time that is not HH:MM", g("      - input: x\n        expect: { time: '9:00' }\n"), /expected HH:MM/],
    ["a case without languages", g("      - input: x\n", ""), /languages: is required/],
  ])("rejects %s", (_name, text, message) => {
    expect(() => parse(text)).toThrow(message);
  });
});
