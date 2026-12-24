// Reads task syntax fixtures (test/task-syntax/fixtures/*.yaml): task lines and what the parser must read from them.
// The format is described in test/task-syntax/README.md.
import { DAY_EMOJIS } from "#task-parser/format/options";
import type { TaskNode } from "#task-parser/model";
import type { DayEmoji } from "#task-parser/format/options";
import { bool, checkKeys, date, type FixtureCase, type FixtureFormat, num, parseFixtureFile, str, strings, time } from "../yamlFixtures";

/** What parseTaskLine reads from a line, without what only a list gives a task (notes, subtasks, the id) */
export type ParsedLine = Omit<TaskNode, "id" | "note" | "children" | "links" | "blockId" | "placeholders"> & {
  sources: string[];
  links: string[];
  blockId: string | null;
  placeholders: Record<string, string>;
};

export interface TaskSyntaxCase extends FixtureCase {
  dateEmoji: DayEmoji;
  /** The whole expected result: fields the fixture leaves out are empty; null for a line that is no task */
  expect: ParsedLine | null;
}

const STATUS = { open: " ", done: "x", failed: "-", "in-progress": "/", waiting: "&", scheduled: "<", unclear: "?", "unknown-!": "!" } as const;
const DATES = ["createdAt", "startDate", "due", "deadline", "since", "completedAt"] as const;
const FLAGS = ["important", "urgent", "shelved", "proposed"] as const;
const NUMBERS = ["postponed", "order", "estimate", "spent"] as const;
const LISTS = ["tags", "goals", "blockedBy", "waiting", "sources", "links"] as const;
const STRINGS = ["title", "repeat", "blockId"] as const;
const EXPECT_KEYS: string[] = ["status", "time", "placeholders", ...STRINGS, ...DATES, ...FLAGS, ...NUMBERS, ...LISTS];

function dateEmoji(where: string, v: unknown): DayEmoji {
  if (!DAY_EMOJIS.includes(v as DayEmoji)) throw new Error(`${where}: expected one of ${DAY_EMOJIS.join(", ")}`);
  return v as DayEmoji;
}

/** The text after the dash and the status box, as the title is when nothing is read from the line */
const textOf = (line: string) => line.replace(/^\s*-\s*(?:\[[ xX-]\]|\[[^\[\]\s]\](?=\s|$))?/, "").trim();

function expected(where: string, input: string, v: unknown): ParsedLine {
  const e = checkKeys(where, v ?? {}, EXPECT_KEYS);
  const out: ParsedLine = {
    title: textOf(input), status: " ", createdAt: null, startDate: null, due: null, deadline: null, time: null, repeat: null,
    important: false, urgent: false, shelved: false, proposed: false, completedAt: null, postponed: 0, order: null, estimate: 0, spent: 0,
    tags: [], goals: [], blockedBy: [], waiting: [], since: null, sources: [], links: [], blockId: null, placeholders: {},
  };
  if ("status" in e) {
    if (!Object.keys(STATUS).includes(String(e.status))) throw new Error(`${where}.status: expected one of ${Object.keys(STATUS).join(", ")}`);
    out.status = STATUS[e.status as keyof typeof STATUS];
  }
  if ("time" in e) out.time = time(`${where}.time`, e.time);
  for (const k of STRINGS) if (k in e) out[k] = str(`${where}.${k}`, e[k]);
  for (const k of DATES) if (k in e) out[k] = date(`${where}.${k}`, e[k]);
  for (const k of FLAGS) if (k in e) out[k] = bool(`${where}.${k}`, e[k]);
  for (const k of NUMBERS) if (k in e) out[k] = num(`${where}.${k}`, e[k]);
  for (const k of LISTS) if (k in e) out[k] = strings(`${where}.${k}`, e[k]);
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

const FORMAT: FixtureFormat<DayEmoji, Pick<TaskSyntaxCase, "dateEmoji" | "expect">> = {
  settingKeys: ["date_emoji"],
  caseKeys: ["task", "expect"],
  settings: (at, obj, outer) => (obj.date_emoji === undefined ? (outer ?? DAY_EMOJIS[0]) : dateEmoji(at("date_emoji"), obj.date_emoji)),
  toCase: (where, input, item, emoji) => {
    const isTask = item.task === undefined || bool(`${where}.task`, item.task);
    if (!isTask && "expect" in item) throw new Error(`${where}: a line that is no task has no expect:`);
    if (/[\r\n]/.test(input)) throw new Error(`${where}.input: expected a single line`);
    return { dateEmoji: emoji, expect: isTask ? expected(`${where}.expect`, input, item.expect) : null };
  },
};

export const parseFixture = (name: string, text: string) => parseFixtureFile(name, text, FORMAT);
