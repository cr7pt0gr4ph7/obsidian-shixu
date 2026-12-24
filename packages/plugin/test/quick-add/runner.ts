// Reads quick-add fixtures (test/quick-add/fixtures/*.yaml): inputs typed as a new task's text, with the enabled
// quick-add languages, "today" and what the parser must recognize. The format is described in test/quick-add/README.md.
import { QUICK_ADD_LANGS, type QuickAddLang } from "#obsidian-plugin/parser/quickAdd";
import { bool, checkKeys, date, type FixtureCase, type FixtureFormat, num, parseFixtureFile, str, strings, time } from "../yamlFixtures";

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

export interface QuickAddCase extends FixtureCase {
  today: string;
  languages: QuickAddLang[];
  /** The whole expected result: fields the fixture leaves out are empty, and the title is the input */
  expect: Parsed;
}

const DEFAULT_TODAY = "2026-12-05"; // Saturday
const EXPECT_KEYS: (keyof Parsed)[] = ["title", "due", "deadline", "time", "repeat", "important", "urgent", "tags", "estimate", "waiting", "since", "blockedBy", "links"];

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
  if ("time" in e) out.time = time(`${where}.time`, e.time);
  if ("repeat" in e) out.repeat = str(`${where}.repeat`, e.repeat);
  for (const k of ["important", "urgent"] as const) if (k in e) out[k] = bool(`${where}.${k}`, e[k]);
  if ("tags" in e) out.tags = strings(`${where}.tags`, e.tags);
  if ("estimate" in e) out.estimate = num(`${where}.estimate`, e.estimate);
  if ("since" in e) out.since = date(`${where}.since`, e.since);
  if ("waiting" in e) out.waiting = strings(`${where}.waiting`, e.waiting);
  if ("blockedBy" in e) out.blockedBy = strings(`${where}.blockedBy`, e.blockedBy);
  if ("links" in e) out.links = strings(`${where}.links`, e.links).map((target) => ({ type: "link", target }));
  return out;
}

const FORMAT: FixtureFormat<{ today: string; languages: QuickAddLang[] | null }, Pick<QuickAddCase, "today" | "languages" | "expect">> = {
  settingKeys: ["today", "languages"],
  caseKeys: ["expect"],
  settings: (at, obj, outer) => ({
    today: obj.today === undefined ? (outer?.today ?? DEFAULT_TODAY) : date(at("today"), obj.today),
    languages: obj.languages === undefined ? (outer?.languages ?? null) : languages(at("languages"), obj.languages),
  }),
  toCase: (where, input, item, { today, languages }) => {
    if (!languages) throw new Error(`${where}: languages: is required in the case, its group or the file`);
    return { today, languages, expect: expected(`${where}.expect`, input, item.expect) };
  },
};

export const parseFixture = (name: string, text: string) => parseFixtureFile(name, text, FORMAT);
