// Reads quick-add fixtures (test/quick-add/fixtures/*.yaml): inputs typed as a new task's text, with the enabled
// quick-add languages, "today" and what the parser must recognize. The format is described in test/quick-add/README.md.
import { parse as parseYaml } from "yaml";
import { QUICK_ADD_LANGS, type QuickAddLang } from "../../src/parser/quickAdd";

/** What parseSmartInput returns */
export interface Parsed {
  title: string;
  due: string | null;
  deadline: string | null;
  time: string | null;
  repeat: string | null;
  important: boolean;
  urgent: boolean;
  tags: string[];
  estimate: number;
  waiting: string[];
  since: string | null;
  blockedBy: string[];
  links: { type: "source" | "link"; target: string }[];
}

export interface QuickAddCase {
  input: string;
  today: string;
  languages: QuickAddLang[];
  /** The whole expected result: fields the fixture leaves out are empty, and the title is the input */
  expect: Parsed;
  /** Why the case is expected to fail: it exposes a known bug */
  knownFailure?: string;
  /** Whether languages or today differ from the file's, so the test name shows them */
  overrides: boolean;
}

export interface QuickAddGroup {
  name: string;
  description?: string;
  cases: QuickAddCase[];
}

export interface QuickAddFixture {
  /** File name, for messages */
  name: string;
  description: string;
  groups: QuickAddGroup[];
}

const DEFAULT_TODAY = "2026-12-05"; // Saturday
const FILE_KEYS = ["description", "today", "languages", "groups"];
const GROUP_KEYS = ["name", "description", "today", "languages", "cases"];
const CASE_KEYS = ["input", "today", "languages", "expect", "known_failure"];
const EXPECT_KEYS: (keyof Parsed)[] = ["title", "due", "deadline", "time", "repeat", "important", "urgent", "tags", "estimate", "waiting", "since", "blockedBy", "links"];

type Obj = Record<string, unknown>;

function checkKeys(where: string, value: unknown, allowed: string[]): Obj {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error(`${where}: expected a mapping`);
  for (const k of Object.keys(value)) if (!allowed.includes(k)) throw new Error(`${where}: unknown key "${k}"`);
  return value as Obj;
}

function str(where: string, v: unknown): string {
  if (typeof v !== "string") throw new Error(`${where}: expected a string, got ${JSON.stringify(v)} (quote it)`);
  return v;
}

function date(where: string, v: unknown): string {
  const s = str(where, v);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) throw new Error(`${where}: expected YYYY-MM-DD, got "${s}"`);
  return s;
}

function languages(where: string, v: unknown): QuickAddLang[] {
  if (!Array.isArray(v)) throw new Error(`${where}: expected a list of languages`);
  for (const l of v) if (!QUICK_ADD_LANGS.includes(l)) throw new Error(`${where}: unknown language "${l}" (one of ${QUICK_ADD_LANGS.join(", ")})`);
  return v as QuickAddLang[];
}

function expected(where: string, input: string, v: unknown): Parsed {
  const e = checkKeys(where, v ?? {}, EXPECT_KEYS);
  const out: Parsed = { title: input.trim(), due: null, deadline: null, time: null, repeat: null, important: false, urgent: false, tags: [], estimate: 0, waiting: [], since: null, blockedBy: [], links: [] };
  if ("title" in e) out.title = str(`${where}.title`, e.title);
  if ("due" in e) out.due = date(`${where}.due`, e.due);
  if ("deadline" in e) out.deadline = date(`${where}.deadline`, e.deadline);
  if ("time" in e) {
    out.time = str(`${where}.time`, e.time);
    if (!/^\d{2}:\d{2}$/.test(out.time)) throw new Error(`${where}.time: expected HH:MM, got "${out.time}"`);
  }
  if ("repeat" in e) out.repeat = str(`${where}.repeat`, e.repeat);
  for (const k of ["important", "urgent"] as const) {
    if (!(k in e)) continue;
    if (typeof e[k] !== "boolean") throw new Error(`${where}.${k}: expected true or false`);
    out[k] = e[k] as boolean;
  }
  if ("tags" in e) {
    if (!Array.isArray(e.tags)) throw new Error(`${where}.tags: expected a list`);
    out.tags = e.tags.map((t, i) => str(`${where}.tags[${i}]`, t));
  }
  if ("estimate" in e) {
    if (typeof e.estimate !== "number") throw new Error(`${where}.estimate: expected a number of minutes`);
    out.estimate = e.estimate;
  }
  if ("since" in e) out.since = date(`${where}.since`, e.since);
  const list = (k: "waiting" | "blockedBy" | "links") => {
    const v = e[k] ?? [];
    if (!Array.isArray(v)) throw new Error(`${where}.${k}: expected a list`);
    return v.map((t, i) => str(`${where}.${k}[${i}]`, t));
  };
  out.waiting = list("waiting");
  out.blockedBy = list("blockedBy");
  out.links = list("links").map((target) => ({ type: "link", target }));
  return out;
}

/** Parse and check one fixture file; every case with several inputs becomes one case per input */
export function parseFixture(name: string, text: string): QuickAddFixture {
  const doc = checkKeys(name, parseYaml(text), FILE_KEYS);
  const fileToday = doc.today === undefined ? DEFAULT_TODAY : date(`${name}: today`, doc.today);
  const fileLangs = doc.languages === undefined ? null : languages(`${name}: languages`, doc.languages);
  if (!Array.isArray(doc.groups) || !doc.groups.length) throw new Error(`${name}: groups: is required`);
  const groups = doc.groups.map((g, gi): QuickAddGroup => {
    const gw = `${name}: group ${gi + 1}`;
    const group = checkKeys(gw, g, GROUP_KEYS);
    const gName = str(`${gw}.name`, group.name);
    const gToday = group.today === undefined ? fileToday : date(`${gw}.today`, group.today);
    const gLangs = group.languages === undefined ? fileLangs : languages(`${gw}.languages`, group.languages);
    if (!Array.isArray(group.cases) || !group.cases.length) throw new Error(`${gw} (${gName}): cases: is required`);
    const cases = group.cases.flatMap((c, ci): QuickAddCase[] => {
      const cw = `${gw} (${gName}), case ${ci + 1}`;
      const item = checkKeys(cw, c, CASE_KEYS);
      const inputs = Array.isArray(item.input) ? item.input : [item.input];
      if (!inputs.length) throw new Error(`${cw}: input: is required`);
      const today = item.today === undefined ? gToday : date(`${cw}.today`, item.today);
      const langs = item.languages === undefined ? gLangs : languages(`${cw}.languages`, item.languages);
      if (!langs) throw new Error(`${cw}: languages: is required in the case, its group or the file`);
      const knownFailure = item.known_failure === undefined ? undefined : str(`${cw}.known_failure`, item.known_failure);
      const overrides = today !== fileToday || langs.join() !== (fileLangs ?? []).join();
      return inputs.map((inp) => {
        const input = str(`${cw}.input`, inp);
        return { input, today, languages: langs, expect: expected(`${cw}.expect`, input, item.expect), knownFailure, overrides };
      });
    });
    return { name: gName, description: group.description === undefined ? undefined : str(`${gw}.description`, group.description), cases };
  });
  return { name, description: doc.description === undefined ? "" : str(`${name}: description`, doc.description), groups };
}
