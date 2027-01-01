// Reads and runs the YAML fixtures of the parsers (test/quick-add, test/task-syntax). A file has groups of cases; settings
// (e.g. "today") are given in the file, a group or a case, and inherited. Anything unknown is an error, not ignored.
import { readdirSync, readFileSync } from "node:fs";
import { describe, it } from "vitest";
import { parse as parseYaml } from "yaml";

export type Obj = Record<string, unknown>;

/** What a case of any format has, besides what its format adds */
export interface FixtureCase {
  input: string;
  /** Why the case is expected to fail: it exposes a known bug */
  knownFailure?: string;
  /** Whether a setting differs from the file's, so the test name shows it */
  overrides: boolean;
}

export interface FixtureGroup<C> {
  name: string;
  description?: string;
  cases: C[];
}

export interface Fixture<C> {
  /** File name, for messages */
  name: string;
  description: string;
  groups: FixtureGroup<C>[];
}

export function checkKeys(where: string, value: unknown, allowed?: readonly string[]): Obj {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error(`${where}: expected a mapping`);
  if (allowed) for (const k of Object.keys(value)) if (!allowed.includes(k)) throw new Error(`${where}: unknown key "${k}"`);
  return value as Obj;
}

export function str(where: string, v: unknown): string {
  if (typeof v !== "string") throw new Error(`${where}: expected a string, got ${JSON.stringify(v)} (quote it)`);
  return v;
}

function matching(where: string, v: unknown, re: RegExp, form: string): string {
  const s = str(where, v);
  if (!re.test(s)) throw new Error(`${where}: expected ${form}, got "${s}"`);
  return s;
}
export const date = (where: string, v: unknown) => matching(where, v, /^\d{4}-\d{2}-\d{2}$/, "YYYY-MM-DD");
export const time = (where: string, v: unknown) => matching(where, v, /^\d{2}:\d{2}$/, "HH:MM");

export function bool(where: string, v: unknown): boolean {
  if (typeof v !== "boolean") throw new Error(`${where}: expected true or false`);
  return v;
}

export function num(where: string, v: unknown): number {
  if (typeof v !== "number") throw new Error(`${where}: expected a number`);
  return v;
}

export function strings(where: string, v: unknown): string[] {
  if (!Array.isArray(v)) throw new Error(`${where}: expected a list`);
  return v.map((t, i) => str(`${where}[${i}]`, t));
}

/** What a fixture format adds to the common one: its settings `S`, and `T` for each case */
export interface FixtureFormat<S, T> {
  /** Keys of the settings, in the file, a group and a case */
  settingKeys: string[];
  /** Keys of a case besides `input`, `known_failure` and the settings */
  caseKeys: string[];
  /** The settings in force in `obj`, given those around it (undefined: in the file itself); `at` names a key in messages */
  settings: (at: (key: string) => string, obj: Obj, outer?: S) => S;
  toCase: (where: string, input: string, item: Obj, settings: S) => T;
}

/** Parse and check one fixture file; every case with several inputs becomes one case per input */
export function parseFixtureFile<S, T>(name: string, text: string, format: FixtureFormat<S, T>): Fixture<FixtureCase & T> {
  const { settingKeys, caseKeys, settings, toCase } = format;
  const doc = checkKeys(name, parseYaml(text), ["description", "groups", ...settingKeys]);
  const ofFile = settings((k) => `${name}: ${k}`, doc);
  if (!Array.isArray(doc.groups) || !doc.groups.length) throw new Error(`${name}: groups: is required`);
  const groups = doc.groups.map((g, gi): FixtureGroup<FixtureCase & T> => {
    const gw = `${name}: group ${gi + 1}`;
    const group = checkKeys(gw, g, ["name", "description", "cases", ...settingKeys]);
    const gName = str(`${gw}.name`, group.name);
    const ofGroup = settings((k) => `${gw}.${k}`, group, ofFile);
    if (!Array.isArray(group.cases) || !group.cases.length) throw new Error(`${gw} (${gName}): cases: is required`);
    const cases = group.cases.flatMap((c, ci) => {
      const cw = `${gw} (${gName}), case ${ci + 1}`;
      const item = checkKeys(cw, c, ["input", "known_failure", ...caseKeys, ...settingKeys]);
      const inputs = Array.isArray(item.input) ? item.input : [item.input];
      if (!inputs.length) throw new Error(`${cw}: input: is required`);
      const ofCase = settings((k) => `${cw}.${k}`, item, ofGroup);
      const knownFailure = item.known_failure === undefined ? undefined : str(`${cw}.known_failure`, item.known_failure);
      const overrides = JSON.stringify(ofCase) !== JSON.stringify(ofFile);
      return inputs.map((inp) => {
        const input = str(`${cw}.input`, inp);
        return { input, knownFailure, overrides, ...toCase(cw, input, item, ofCase) };
      });
    });
    return { name: gName, description: group.description === undefined ? undefined : str(`${gw}.description`, group.description), cases };
  });
  return { name, description: doc.description === undefined ? "" : str(`${name}: description`, doc.description), groups };
}

/**
 * One test per case of every fixture in the folder `dir`; `settingsOf` is added to the names of cases with settings of their own.
 * A case with a known failure passes as long as it fails, and fails once it passes: then remove its `known_failure`.
 */
export function runFixtures<C extends FixtureCase>(dir: string, parse: (name: string, text: string) => Fixture<C>, settingsOf: (c: C) => string, check: (c: C) => void) {
  const files = readdirSync(dir).filter((f) => f.endsWith(".yaml"));
  for (const fx of files.sort().map((f) => parse(f, readFileSync(dir + f, "utf8")))) {
    describe(fx.description ? `${fx.name}: ${fx.description}` : fx.name, () => {
      for (const group of fx.groups) {
        describe(group.name, () => {
          for (const c of group.cases) {
            it(JSON.stringify(c.input) + (c.overrides ? ` [${settingsOf(c)}]` : ""), c.knownFailure ? { fails: true } : {}, () => check(c));
          }
        });
      }
    });
  }
}
