// Reads task syntax fixtures (test/task-syntax/fixtures/*.yaml): task lines and what the parser must read from them.
// The format is described in test/task-syntax/README.md.
import { parse as parseYaml } from "yaml";
import { DAY_EMOJIS } from "../../src/tasks/format/options";
import type { TaskNode } from "../../src/tasks/model";
import type { DayEmoji } from "../../src/settings";

/** What parseTaskLine reads from a line, without what only a list gives a task (notes, subtasks, the id) */
export type ParsedLine = Omit<TaskNode, "id" | "note" | "children" | "links" | "blockId" | "placeholders"> & {
  sources: string[];
  links: string[];
  blockId: string | null;
  placeholders: Record<string, string>;
};

export interface TaskSyntaxCase {
  input: string;
  dateEmoji: DayEmoji;
  /** The whole expected result: fields the fixture leaves out are empty; null for a line that is no task */
  expect: ParsedLine | null;
  /** Why the case is expected to fail: it exposes a known bug */
  knownFailure?: string;
  /** Whether the date emoji differs from the file's, so the test name shows it */
  overrides: boolean;
}

export interface TaskSyntaxGroup {
  name: string;
  description?: string;
  cases: TaskSyntaxCase[];
}

export interface TaskSyntaxFixture {
  /** File name, for messages */
  name: string;
  description: string;
  groups: TaskSyntaxGroup[];
}

const FILE_KEYS = ["description", "date_emoji", "groups"];
const GROUP_KEYS = ["name", "description", "date_emoji", "cases"];
const CASE_KEYS = ["input", "date_emoji", "task", "expect", "known_failure"];

const STATUS = { open: " ", done: "x", failed: "-" } as const;
const DATES = ["createdAt", "startDate", "due", "deadline", "since", "completedAt"] as const;
const FLAGS = ["important", "urgent", "shelved", "proposed"] as const;
const NUMBERS = ["postponed", "order", "estimate", "spent"] as const;
const LISTS = ["tags", "goals", "blockedBy", "waiting", "sources", "links"] as const;
const STRINGS = ["title", "repeat", "blockId"] as const;
const EXPECT_KEYS: string[] = ["status", "time", "placeholders", ...STRINGS, ...DATES, ...FLAGS, ...NUMBERS, ...LISTS];

type Obj = Record<string, unknown>;

function checkKeys(where: string, value: unknown, allowed?: string[]): Obj {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error(`${where}: expected a mapping`);
  if (allowed) for (const k of Object.keys(value)) if (!allowed.includes(k)) throw new Error(`${where}: unknown key "${k}"`);
  return value as Obj;
}

function str(where: string, v: unknown): string {
  if (typeof v !== "string") throw new Error(`${where}: expected a string, got ${JSON.stringify(v)} (quote it)`);
  return v;
}

function matching(where: string, v: unknown, re: RegExp, form: string): string {
  const s = str(where, v);
  if (!re.test(s)) throw new Error(`${where}: expected ${form}, got "${s}"`);
  return s;
}

function dateEmoji(where: string, v: unknown): DayEmoji {
  if (!DAY_EMOJIS.includes(v as DayEmoji)) throw new Error(`${where}: expected one of ${DAY_EMOJIS.join(", ")}`);
  return v as DayEmoji;
}

/** The text after the dash and the status box, as the title is when nothing is read from the line */
const textOf = (line: string) => line.replace(/^\s*-\s*(?:\[[ xX-]\])?/, "").trim();

function expected(where: string, input: string, v: unknown): ParsedLine {
  const e = checkKeys(where, v ?? {}, EXPECT_KEYS);
  const out: ParsedLine = {
    title: textOf(input), status: " ", createdAt: null, startDate: null, due: null, deadline: null, time: null, repeat: null,
    important: false, urgent: false, shelved: false, proposed: false, completedAt: null, postponed: 0, order: null, estimate: 0, spent: 0,
    tags: [], goals: [], blockedBy: [], waiting: [], since: null, sources: [], links: [], blockId: null, placeholders: {},
  };
  if ("status" in e) {
    if (!Object.hasOwn(STATUS, String(e.status))) throw new Error(`${where}.status: expected one of ${Object.keys(STATUS).join(", ")}`);
    out.status = STATUS[e.status as keyof typeof STATUS];
  }
  if ("time" in e) out.time = matching(`${where}.time`, e.time, /^\d{2}:\d{2}$/, "HH:MM");
  for (const k of STRINGS) if (k in e) out[k] = str(`${where}.${k}`, e[k]);
  for (const k of DATES) if (k in e) out[k] = matching(`${where}.${k}`, e[k], /^\d{4}-\d{2}-\d{2}$/, "YYYY-MM-DD");
  for (const k of FLAGS) {
    if (!(k in e)) continue;
    if (typeof e[k] !== "boolean") throw new Error(`${where}.${k}: expected true or false`);
    out[k] = e[k];
  }
  for (const k of NUMBERS) {
    if (!(k in e)) continue;
    if (typeof e[k] !== "number") throw new Error(`${where}.${k}: expected a number`);
    out[k] = e[k];
  }
  for (const k of LISTS) {
    if (!(k in e)) continue;
    const list = e[k];
    if (!Array.isArray(list)) throw new Error(`${where}.${k}: expected a list`);
    out[k] = list.map((t, i) => str(`${where}.${k}[${i}]`, t));
  }
  if ("placeholders" in e) {
    const w = `${where}.placeholders`;
    out.placeholders = Object.fromEntries(Object.entries(checkKeys(w, e.placeholders)).map(([k, p]) => [k, str(`${w}.${k}`, p)]));
  }
  return out;
}

/** What parseTaskLine returned, in the form fixtures expect it */
export function toParsedLine(node: TaskNode | null): ParsedLine | null {
  if (!node) return null;
  const { id: _id, note: _note, children: _children, links, blockId, placeholders, ...rest } = node;
  const targets = (type: "source" | "link") => links.filter((l) => l.type === type).map((l) => l.target);
  return { ...rest, sources: targets("source"), links: targets("link"), blockId: blockId ?? null, placeholders: { ...placeholders } };
}

/** Parse and check one fixture file; every case with several inputs becomes one case per input */
export function parseFixture(name: string, text: string): TaskSyntaxFixture {
  const doc = checkKeys(name, parseYaml(text), FILE_KEYS);
  const fileEmoji = doc.date_emoji === undefined ? DAY_EMOJIS[0] : dateEmoji(`${name}: date_emoji`, doc.date_emoji);
  if (!Array.isArray(doc.groups) || !doc.groups.length) throw new Error(`${name}: groups: is required`);
  const groups = doc.groups.map((g, gi): TaskSyntaxGroup => {
    const gw = `${name}: group ${gi + 1}`;
    const group = checkKeys(gw, g, GROUP_KEYS);
    const gName = str(`${gw}.name`, group.name);
    const gEmoji = group.date_emoji === undefined ? fileEmoji : dateEmoji(`${gw}.date_emoji`, group.date_emoji);
    if (!Array.isArray(group.cases) || !group.cases.length) throw new Error(`${gw} (${gName}): cases: is required`);
    const cases = group.cases.flatMap((c, ci): TaskSyntaxCase[] => {
      const cw = `${gw} (${gName}), case ${ci + 1}`;
      const item = checkKeys(cw, c, CASE_KEYS);
      const inputs = Array.isArray(item.input) ? item.input : [item.input];
      if (!inputs.length) throw new Error(`${cw}: input: is required`);
      const emoji = item.date_emoji === undefined ? gEmoji : dateEmoji(`${cw}.date_emoji`, item.date_emoji);
      if (item.task !== undefined && typeof item.task !== "boolean") throw new Error(`${cw}.task: expected true or false`);
      if (item.task === false && "expect" in item) throw new Error(`${cw}: a line that is no task has no expect:`);
      const knownFailure = item.known_failure === undefined ? undefined : str(`${cw}.known_failure`, item.known_failure);
      return inputs.map((inp) => {
        const input = str(`${cw}.input`, inp);
        if (/[\r\n]/.test(input)) throw new Error(`${cw}.input: expected a single line`);
        return { input, dateEmoji: emoji, expect: item.task === false ? null : expected(`${cw}.expect`, input, item.expect), knownFailure, overrides: emoji !== fileEmoji };
      });
    });
    return { name: gName, description: group.description === undefined ? undefined : str(`${gw}.description`, group.description), cases };
  });
  return { name, description: doc.description === undefined ? "" : str(`${name}: description`, doc.description), groups };
}
