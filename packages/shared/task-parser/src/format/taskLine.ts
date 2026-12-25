// A single task line: reading it into a task, and writing a task with its note and subtasks
import { pad, today, normDate } from "@quiet-tasks/utilities/dates";
import { leadingRepeatRule } from "#task-parser/text/repeat";
import { maskFields } from "#task-parser/text/fields";
import { isMaskedPlaceholder, MASKED_VALUE_SRC, maskPlaceholders, type PlaceholderKey, type Placeholders } from "#task-parser/text/placeholders";
import { noFields, type QuickFields } from "#task-parser/quickAdd/quickFields";
import { type EmojiField, NAMED_FIELDS } from "#task-parser/fieldNames";
import { goalLinkPath, hideInLinks, linksIn } from "#task-parser/text/links";
import { extractTags, firstTagIndex } from "#task-parser/text/tags";
import { formatDuration, parseDuration } from "@quiet-tasks/utilities/duration";
import { taskItems, type TaskLink } from "#task-parser/taskLinks";
import { BLOCKER_EMOJI_RE, DAY_EMOJIS, dayEmoji, EMOJI_BLOCKED_BY, EMOJI_DEADLINE, EMOJI_GOAL, EMOJI_GOAL_RE, EMOJI_IMPORTANT, EMOJI_LINK, EMOJI_RE, EMOJI_SHELVED, EMOJI_SOURCE, EMOJI_URGENT, emojiFields, fieldNames, fieldRe, indentText, isRepeatFieldValue, placeholderFieldSrc, splitFieldList, VALUE_RE, wikilinkInner } from "./options";
import { CALLOUT_RE, type Fence, fenceCloses, fenceOpen, indentWidth } from "./listFile";
import { blankNode, type TaskNode } from "#task-parser/model";
import { uniq } from "@quiet-tasks/utilities/text";
import { canonicalBox, isFailedStatus } from "#task-parser/statuses";

/** A list item, with its box: `[ ]`, `[x]`, `[X]` and `[-]` as always; any other single character only before a space or the end of the line */
const TASK_LINE_RE = /^(\s*)-(?=\s|\[|$)\s?(?:\[([ xX-])\]\s?|\[([^\[\]\s])\](?:\s|$))?(.*)$/u;
/** Markdown horizontal rules (`---`, `- - -`, `***`, `___` etc.), which must not be parsed as tasks */
export const THEMATIC_BREAK_RE = /^\s*([-*_])(?:[ \t]*\1){2,}[ \t]*$/;

/** Whether the line is a task/list item (excluding horizontal rules) */
// @tg: implements:: [[openspec:task-file-format#Task lines]]
export function isTaskLine(line: string): boolean {
  return !THEMATIC_BREAK_RE.test(line) && TASK_LINE_RE.test(line);
}

/** The attributes of a task that are a date or a time, and the fields that hold them */
type DateKey = "createdAt" | "startDate" | "deadline" | "due" | "time" | "completedAt";
type DateFieldName = "created" | "start" | "scheduled" | "due" | "time" | "completion" | "cancelled";

/** Whether `field` (`[name::value]`) has a name the plugin knows and a value that field accepts */
// @tg: implements:: [[openspec:task-file-format#Unknown fields are kept whole]]
function isReadField(field: string): boolean {
  if (isMaskedPlaceholder(field.slice(field.indexOf("::") + 2, -1))) {
    return NAMED_FIELDS.some((k) => new RegExp(`^${placeholderFieldSrc(k)}$`, "iu").test(field));
  }
  const key = (Object.keys(fieldRe) as (keyof typeof fieldRe)[]).find((k) => field.replace(fieldRe[k], "") === "");
  if (!key) return false;
  if (key === "goal") return readGoalLinks(field).links.length > 0;
  if (key === "estimate" || key === "spent") return parseDuration(field.slice(field.indexOf("::") + 2, -1)) !== null;
  return true;
}

/** Parse `- [ ] title #tag 📅 2026-12-05 ⏰ 09:30 🔁 every month [重要::是] ✅ 2026-12-05` */
// @tg: implements:: [[openspec:task-file-format#Task lines]] {reviewed: "fp:4f1683a0964f"}
// @tg: implements:: [[openspec:task-file-format#Date attributes in a task line]] {reviewed: "fp:4f1683a0964f"}
// @tg: implements:: [[openspec:task-file-format#Status and field attributes]] {reviewed: "fp:4f1683a0964f"}
// @tg: implements:: [[openspec:task-file-format#Attribute value formats]] {reviewed: "fp:4f1683a0964f"}
// @tg: implements:: [[openspec:task-file-format#Repeat rule syntax]] {reviewed: "fp:4f1683a0964f"}
// @tg: implements:: [[openspec:task-file-format#Block ids at the end of task lines]]
// @tg: implements:: [[openspec:task-dependencies#Blocked-by links in a task line]] {reviewed: "fp:0ed15f9d74aa"}
// @tg: implements:: [[openspec:waiting-for#Waiting fields in a task line]] {reviewed: "fp:0ed15f9d74aa"}
// @tg: implements:: [[decisions#Blockers as Obsidian block links]] {reviewed: "fp:0ed15f9d74aa"}
// @tg: implements:: [[decisions#Two written forms of blockers]] {reviewed: "fp:0ed15f9d74aa"}
// @tg: implements:: [[decisions#Waiting is a field, not a status]] {reviewed: "fp:0ed15f9d74aa"}
// @tg: implements:: [[openspec:task-file-format#Time fields]] {confidence: partial}
// @tg: implements:: [[decisions#Time fields as inline fields]]
// @tg: implements:: [[openspec:task-file-format#Proposed time marker]]
// @tg: implements:: [[openspec:task-file-format#Deadline attribute]]
// @tg: implements:: [[openspec:task-file-format#Selectable date emoji]]
// @tg: implements:: [[decisions#Deadline as a second date with its own emoji]]
// @tg: implements:: [[decisions#Due emoji beside the scheduled emoji is the deadline]]
// @tg: implements:: [[openspec:task-file-format#Unknown fields are kept whole]]
// @tg: implements:: [[openspec:task-file-format#Links are kept whole]]
// @tg: implements:: [[openspec:task-file-format#Template placeholders]]
// @tg: implements:: [[decisions#Placeholders are kept beside the values]]
// @tg: implements:: [[openspec:task-file-format#Date, time and repeat fields]]
// @tg: implements:: [[decisions#Date fields are named as in Dataview]]
export function parseTaskLine(line: string): TaskNode | null {
  if (THEMATIC_BREAK_RE.test(line)) return null;
  const m = TASK_LINE_RE.exec(line);
  if (!m) return null;
  const node = blankNode();
  const placeholders: Placeholders = {};
  // Any box: a status's box is written as its first box, an unknown box is kept as it is
  // @tg: implements:: [[openspec:task-statuses#Status definitions]]
  // @tg: implements:: [[openspec:task-statuses#Unknown boxes]]
  node.status = canonicalBox(m[2] ?? m[3] ?? " ");
  let rest = m[4];
  // A block id ends the line in Obsidian: take it off first, so no attribute (e.g. a custom repeat rule) takes it in
  const trailingBlock = /(?:^|\s)\^([A-Za-z0-9-]+)\s*$/.exec(rest);
  if (trailingBlock) {
    node.blockId = trailingBlock[1];
    rest = rest.slice(0, trailingBlock.index);
  }

  // Template placeholders before everything else: whatever `{{…}}` holds is no attribute, link or bracket
  const templates = maskPlaceholders(rest);
  rest = templates.masked;

  // Links keep their form, so they can still be values, but nothing is read from inside them
  const inLinks = hideInLinks(rest);
  rest = inLinks.masked;
  const unmask = (s: string) => templates.unmask(inLinks.unmask(s));

  // Fields that are not read below stay in the title as they are: hide them, so no attribute is read from inside them
  const fields = maskFields(rest, { visible: isReadField });
  rest = fields.masked;

  /** Take the first match of `re` with a placeholder as its first group out of the line, as the value of `key` */
  const takePlaceholder = (key: PlaceholderKey, re: RegExp) => {
    const found = placeholders[key] ? null : re.exec(rest);
    if (!found) return;
    placeholders[key] = templates.unmask(found[1] ?? found[2]);
    rest = rest.slice(0, found.index) + " " + rest.slice(found.index + found[0].length);
  };
  const takePlaceholderField = (key: PlaceholderKey, field: (typeof NAMED_FIELDS)[number], emoji?: string) => {
    if (!templates.masked.includes("{{")) return;
    takePlaceholder(key, new RegExp(placeholderFieldSrc(field) + (emoji ? `|${emoji}\\uFE0F?\\s*(${MASKED_VALUE_SRC})` : ""), "iu"));
  };
  // Attributes with several values: a placeholder can stand beside them, and a plain name would take it in
  takePlaceholderField("goals", "goal", "\\u{1F3AF}");
  takePlaceholderField("blockedBy", "blockedBy", "\\u26D4");
  takePlaceholderField("waiting", "waiting");
  takePlaceholderField("source", "source", "\\u21AA");
  takePlaceholderField("link", "link", EMOJI_LINK);

  // Goal links first: no other attribute (a custom repeat rule) takes them in, and text inside a link is never a tag
  const goals = readGoalLinks(rest, inLinks.unmask);
  node.goals = goals.links;
  rest = goals.rest;

  // Links next, for the same reasons; an address may also hold text that looks like a tag
  const links = readTaskLinks(rest);
  rest = links.rest;

  const stripped = (re: RegExp) => {
    const before = rest;
    rest = rest.replace(re, "");
    return rest !== before;
  };
  node.important = stripped(fieldRe.important);
  node.urgent = stripped(fieldRe.urgent);
  if (stripped(EMOJI_RE.important)) node.important = true;
  if (stripped(EMOJI_RE.urgent)) node.urgent = true;
  node.shelved = stripped(fieldRe.shelved);
  if (stripped(EMOJI_RE.shelved)) node.shelved = true;
  node.proposed = stripped(fieldRe.proposed);

  const pm = fieldRe.postponed.exec(rest);
  if (pm) {
    node.postponed = Number(pm[1]) || 0;
    rest = rest.replace(pm[0], "");
  }

  const om = fieldRe.order.exec(rest);
  if (om) {
    const n = Number(om[1]);
    node.order = Number.isFinite(n) ? n : null;
    rest = rest.replace(om[0], "");
  }

  // Time fields: the first field whose value is a duration; a field with any other value stays in the title
  for (const key of ["estimate", "spent"] as const) {
    const time = readTimeField(rest, key);
    if (!time) continue;
    node[key] = time.minutes;
    rest = time.rest;
  }

  /** Take the value of an emoji or a field out of the line, for `key`: a date or time, or a placeholder. Whether there was one */
  const takeValue = (key: DateKey, re: RegExp): boolean => {
    const found = re.exec(rest);
    if (!found) return false;
    if (isMaskedPlaceholder(found[1])) placeholders[key] = templates.unmask(found[1]);
    else node[key] = key === "time" ? found[1].padStart(5, "0") : normDate(found[1]);
    rest = rest.replace(found[0], "");
    return true;
  };
  /** The same for an attribute with an emoji and a field: the emoji first, then the field if there was none; a second value stays in the title */
  const takeEither = (key: DateKey, re: RegExp, field: DateFieldName): boolean => takeValue(key, re) || takeDateField(key, field);
  const takeDateField = (key: DateKey, field: DateFieldName): boolean => {
    if (takeValue(key, fieldRe[field])) return true;
    takePlaceholderField(key, field);
    return !!placeholders[key];
  };
  takeEither("createdAt", VALUE_RE.created, "created");
  takeEither("startDate", VALUE_RE.start, "start");
  // The deadline: the first `🗓️` date (with or without the variation selector); a second one stays in the title
  const hasDeadline = takeEither("deadline", VALUE_RE.deadline, "due");

  // Prefer the selected date emoji, falling back to the other; if both appear, the other is kept verbatim in the title so it isn't lost on write-back
  // The field `[scheduled::…]` is what the Tasks plugin's Dataview format has for `⏳`
  const selected = takeValue("due", VALUE_RE[dayEmoji]) || (dayEmoji === "⏳" && takeDateField("due", "scheduled"));
  if (!selected && !takeValue("due", VALUE_RE[DAY_EMOJIS.find((e) => e !== dayEmoji)!])) takeDateField("due", "scheduled");
  // With `⏳` selected, a `📅` beside the `⏳` date is the deadline the Tasks plugin wrote in place of `🗓️`
  if (selected && dayEmoji === "⏳" && !hasDeadline) takeValue("deadline", VALUE_RE["📅"]);

  takeEither("time", VALUE_RE.time, "time");
  // The proposed marker only means something with a time
  if (!node.time && !placeholders.time) node.proposed = false;

  // Fields with one value: a placeholder beside a real value stays in the title
  for (const key of ["important", "urgent", "shelved", "proposed", "postponed", "order", "estimate", "spent"] as const) {
    if (key === "order" ? node.order === null : !node[key]) takePlaceholderField(key, key);
  }

  // A standard rule takes in the continuations the Tasks plugin knows (`on the 15th`, `when done`); other words after it are title text
  let standard = false;
  for (const mark of rest.matchAll(/🔁\s*/gu)) {
    const ruleAt = mark.index + mark[0].length;
    const rule = leadingRepeatRule(rest.slice(ruleAt), line);
    if (!rule) continue;
    node.repeat = rule.text;
    rest = rest.slice(0, mark.index) + rest.slice(ruleAt + rule.text.length);
    standard = true;
    break;
  }
  if (!standard) {
    // A custom rule runs up to the next attribute marker or tag; the tag stays in the line to be read as a tag
    const rmFallback = /🔁\s*([^📅⏳🗓🛫⏰✅❌⛔[]+)/u.exec(rest);
    if (rmFallback) {
      const tagAt = firstTagIndex(rmFallback[1]);
      const rule = tagAt < 0 ? rmFallback[1] : rmFallback[1].slice(0, tagAt);
      const tail = tagAt < 0 ? "" : rmFallback[1].slice(tagAt);
      if (isMaskedPlaceholder(rule)) placeholders.repeat = templates.unmask(rule.trim());
      else node.repeat = unmask(rule.trim());
      rest = rest.slice(0, rmFallback.index) + " " + tail + rest.slice(rmFallback.index + rmFallback[0].length);
    }
  }
  const ruleField = node.repeat || placeholders.repeat ? null : fieldRe.repeat.exec(rest);
  if (ruleField) {
    if (isMaskedPlaceholder(ruleField[1])) placeholders.repeat = templates.unmask(ruleField[1]);
    else node.repeat = unmask(ruleField[1]);
    rest = rest.replace(ruleField[0], " ");
  }

  const blockers = readBlockers(rest);
  node.blockedBy = blockers.links;
  rest = blockers.rest;

  const waiting = readWaiting(blockers.rest);
  if (waiting.people.length) {
    node.waiting = waiting.people;
    if (waiting.since) node.since = waiting.since;
    rest = waiting.rest;
  }

  if (!node.since && (node.waiting.length || placeholders.waiting)) takePlaceholderField("since", "since");

  // The day a task was completed or failed: the emojis first, and a field only without them
  const completed = takeValue("completedAt", VALUE_RE.completed);
  const failed = takeValue("completedAt", VALUE_RE.failed);
  if (!completed && !failed && !takeDateField("completedAt", "completion")) takeDateField("completedAt", "cancelled");

  // Parse native Obsidian #tags (triggered by a space or line start; doesn't affect [[note#section]])
  const tags: string[] = [];
  rest = extractTags(rest, tags);
  node.tags = tags;

  node.title = rest.replace(/\s+/g, " ").trim();
  // A line whose attributes were written after the block id (by earlier versions) has it at the end of the title:
  // read it the same way, so the next save moves it back to the end of the line
  const block = node.blockId ? null : /(?:^|\s)\^([A-Za-z0-9-]+)$/.exec(node.title);
  if (block) {
    node.blockId = block[1];
    node.title = node.title.slice(0, block.index).trim();
  }
  node.title = fields.unmask(node.title);
  // A task that has nothing but links is titled with them, so it never shows without a title
  if (!node.title && links.text) node.title = links.text;
  else node.links = links.links;

  node.title = unmask(node.title);
  node.goals = node.goals.map(templates.unmask);
  node.blockedBy = node.blockedBy.map(unmask);
  node.waiting = node.waiting.map(unmask);
  for (const l of node.links) l.target = unmask(l.target);
  if (Object.keys(placeholders).length) node.placeholders = placeholders;
  return node;
}

/** The first `[estimate::…]` or `[spent::…]` field whose value is a duration, and the text without it; null for none */
function readTimeField(text: string, key: "estimate" | "spent"): { minutes: number; rest: string } | null {
  for (const m of text.matchAll(fieldRe[key])) {
    const minutes = parseDuration(m[1]);
    if (minutes !== null) return { minutes, rest: text.slice(0, m.index) + text.slice(m.index + m[0].length) };
  }
  return null;
}

/**
 * Blockers: `[blockedBy::[[a]], [[b]]]` fields and `⛔[[a]]` links, in both forms on one line; a link named twice counts
 * once. A `⛔` not followed by a link (the Tasks plugin's `⛔ abc123`) stays in the title
 */
function readBlockers(text: string): { links: string[]; rest: string } {
  const links: string[] = [];
  const rest = text
    .replace(fieldRe.blockedBy, (_all, value: string) => {
      for (const part of splitFieldList(value)) {
        const inner = wikilinkInner(part);
        if (inner) links.push(inner);
      }
      return "";
    })
    .replace(BLOCKER_EMOJI_RE, (_all, inner: string) => {
      links.push(inner);
      return "";
    });
  return { links: uniq(links), rest };
}

/**
 * Waiting: a field naming at least one person; the since date only next to it, so fields of the user's own with these
 * names stay
 */
function readWaiting(text: string): { people: string[]; since: string | null; rest: string } {
  const wm = fieldRe.waiting.exec(text);
  const people = wm ? splitFieldList(wm[1]) : [];
  if (!wm || !people.length) return { people: [], since: null, rest: text };
  const rest = text.replace(wm[0], "");
  const sm = fieldRe.since.exec(rest);
  return {
    people: uniq(people.map((p) => (wikilinkInner(p) !== null ? `[[${wikilinkInner(p)}]]` : p))),
    since: sm ? normDate(sm[1]) : null,
    rest: sm ? rest.replace(sm[0], "") : rest,
  };
}

/**
 * The estimate, people, blockers and links written in a text as in a task line, and the text without them (for quick
 * add). The text has its template placeholders masked, and so have the values
 */
// @tg: implements:: [[openspec:quick-add-parsing#Estimate, people, blockers and links]]
export function takeWrittenFields(text: string): { fields: QuickFields; rest: string } {
  // Nothing is read from inside the other fields; a placeholder alone is read as a value from the written line only
  const { masked, unmask } = hideInLinks(text);
  const others = maskFields(masked, { visible: (f) => isReadField(f) && !isMaskedPlaceholder(f.slice(f.indexOf("::") + 2, -1)) });
  const { links, rest: a } = readTaskLinks(others.masked);
  const estimate = readTimeField(a, "estimate");
  const blockers = readBlockers(estimate?.rest ?? a);
  const waiting = readWaiting(blockers.rest);
  return {
    fields: {
      ...noFields(),
      estimate: estimate?.minutes ?? 0,
      waiting: waiting.people.map(unmask),
      since: waiting.since,
      blockedBy: blockers.links.map(unmask),
      links: links.map(({ type, target }) => ({ type, target: unmask(target) })),
    },
    rest: unmask(others.unmask(waiting.rest)),
  };
}

/** Give a new task what quick add recognized in its text besides dates, priority and tags */
// @tg: implements:: [[openspec:quick-add-parsing#Estimate, people, blockers and links]]
export function applyQuickFields(t: TaskNode, f: QuickFields) {
  if (f.estimate) t.estimate = f.estimate;
  if (f.waiting.length) {
    t.waiting = uniq([...(t.waiting ?? []), ...f.waiting]);
    t.since = f.since ?? t.since ?? today();
  }
  if (f.blockedBy.length) t.blockedBy = uniq([...(t.blockedBy ?? []), ...f.blockedBy]);
  for (const { type, target } of f.links) if (!t.links.some((l) => l.target === target)) t.links.push({ type, target, after: [] });
}

/**
 * Take the links (`[link::[[A]], https://…]` and `🔗[[A]]`) and the source links (`[source::[[A]]]` and `↪️[[A]]`) out
 * of a task line, source links first; a link written twice counts once, also as both types (then as a source link)
 */
// @tg: implements:: [[openspec:task-links#Links in a task line]]
function readTaskLinks(text: string): { links: TaskLink[]; rest: string; text: string } {
  const links: TaskLink[] = [];
  const seen = new Set<string>();
  let taken = "";
  let rest = text;
  for (const type of ["source", "link"] as const) {
    rest = rest.replace(fieldRe[type], (all, list: string | undefined, single: string | undefined) => {
      for (const target of linksIn(list ?? single ?? "")) {
        if (seen.has(target)) continue;
        seen.add(target);
        links.push({ type, target, after: [] });
      }
      taken += all;
      return " ";
    });
  }
  return { links, rest, text: taken.trim() };
}

/** The links of a line that is a list item without a checkbox and with nothing but links; null for other lines */
// @tg: implements:: [[openspec:task-links#Links among subtasks]] {reviewed: "fp:3d417199cb1f"}
export function parseLinkLine(line: string): TaskLink[] | null {
  const m = /^\s*-\s+(?!\[[ xX-]\](?:\s|$))(.*)$/.exec(line);
  if (!m) return null;
  const { masked, unmask } = maskPlaceholders(m[1]);
  const { links, rest } = readTaskLinks(masked);
  return links.length && !rest.trim() ? links.map((l) => ({ ...l, target: unmask(l.target) })) : null;
}

/**
 * The written form of these links: per type, source links first, one field, or one `↪️` or `🔗` per link with emoji
 * shorthands
 */
// @tg: implements:: [[openspec:task-links#Links in a task line]]
function linkText(links: TaskLink[]): string {
  const parts: string[] = [];
  for (const type of ["source", "link"] as const) {
    const own = links.filter((l) => l.type === type);
    if (!own.length) continue;
    const emoji = type === "source" ? EMOJI_SOURCE : EMOJI_LINK;
    parts.push(emojiFields[type] ? own.map((l) => `${emoji}${l.target}`).join(" ") : `[${fieldNames[type]}::${own.map((l) => l.target).join(", ")}]`);
  }
  return parts.join(" ");
}

/**
 * Take the goal links out of the rest of a task line: goal fields (`[goal::[[Ship v2]]]`, several links separated by
 * commas, or a plain name) and emoji shorthands (`🎯[[Ship v2]]`), in the order they appear. A second link to the same
 * note is dropped; a field without a value stays in the line.
 */
// @tg: implements:: [[openspec:task-file-format#Goal field]]
// @tg: implements:: [[openspec:task-file-format#Goal emoji shorthand]]
function readGoalLinks(text: string, unmask: (s: string) => string = (s) => s): { links: string[]; rest: string } {
  const found: { index: number; length: number; links: string[] }[] = [];
  for (const m of text.matchAll(fieldRe.goal)) {
    const value = m[1];
    // A second placeholder of the line: no name of a goal
    if (isMaskedPlaceholder(value)) continue;
    let links: string[];
    if (value.includes("[[")) {
      if (value.replace(/\[\[[^[\]]*\]\]/g, "").replace(/[\s,，]/g, "")) continue;
      links = [...value.matchAll(/\[\[([^[\]]*)\]\]/g)].map((x) => x[1].trim()).filter(Boolean);
    } else {
      links = value.trim() ? [value.trim()] : [];
    }
    if (links.length) found.push({ index: m.index!, length: m[0].length, links });
  }
  for (const m of text.matchAll(EMOJI_GOAL_RE)) {
    if (found.some((f) => m.index! >= f.index && m.index! < f.index + f.length)) continue;
    if (m[1].trim()) found.push({ index: m.index!, length: m[0].length, links: [m[1].trim()] });
  }
  if (!found.length) return { links: [], rest: text };
  found.sort((a, b) => a.index - b.index);
  const links: string[] = [];
  const seen = new Set<string>();
  for (const f of found) {
    for (const l of f.links.map((x) => unmask(x).trim())) {
      const key = goalLinkPath(l).toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      links.push(l);
    }
  }
  let rest = text;
  for (const f of [...found].reverse()) rest = rest.slice(0, f.index) + " " + rest.slice(f.index + f.length);
  return { links, rest };
}

/**
 * Write a task's note lines as `> ` lines with the given indentation. An empty note line is written as an empty line,
 * so the blocks around it stay apart, except inside code, where it is written as `>`. A callout that follows other
 * note text starts a new quote, so it stays a callout.
 */
// @tg: implements:: [[openspec:task-file-format#Subtasks and note lines]]
function noteLines(note: string[], indent: string): string[] {
  const out: string[] = [];
  let fence: Fence | null = null;
  note.forEach((n, i) => {
    if (fence) {
      out.push(n ? `${indent}> ${n}` : `${indent}>`);
      if (fenceCloses(n, fence)) fence = null;
      return;
    }
    if (!n) {
      const prev = note[i - 1];
      const next = note.slice(i + 1).find((x) => x);
      const inIndentedCode = !!prev && !!next && indentWidth(prev) >= 4 && indentWidth(next) >= 4;
      out.push(inIndentedCode ? `${indent}>` : "");
      return;
    }
    if (i > 0 && note[i - 1] && CALLOUT_RE.test(n)) out.push("");
    out.push(`${indent}> ${n}`);
    fence = fenceOpen(n);
  });
  return out;
}

// @tg: implements:: [[openspec:task-file-format#Writing task lines]] {reviewed: "fp:8aeab2ca4022"}
// @tg: implements:: [[openspec:task-file-format#Goal field]]
// @tg: implements:: [[openspec:task-file-format#Goal emoji shorthand]]
// @tg: implements:: [[openspec:task-file-format#Block ids at the end of task lines]]
// @tg: implements:: [[openspec:task-file-format#Space after date emojis]]
// @tg: implements:: [[openspec:task-file-format#Subtask indentation]]
// @tg: implements:: [[openspec:task-dependencies#Writing blocked-by links]] {reviewed: "fp:6277ba992c08"}
// @tg: implements:: [[openspec:waiting-for#Waiting fields in a task line]] {reviewed: "fp:6277ba992c08"}
// @tg: implements:: [[openspec:task-file-format#Proposed time marker]]
// @tg: implements:: [[openspec:task-links#Links among subtasks]]
// @tg: implements:: [[openspec:task-file-format#Deadline attribute]]
// @tg: implements:: [[decisions#The date follows the date emoji next to a deadline]]
// @tg: implements:: [[openspec:task-file-format#Emoji or field per attribute]]
export function serializeTask(t: TaskNode, indent = 0): string {
  const unit = indentText();
  const pad = unit.repeat(indent);
  // Links before all subtasks fit on the task line; as soon as one follows a subtask, each is a line of its own
  const items = taskItems(t);
  const firstSub = items.findIndex((it) => it.sub);
  const mixed = firstSub >= 0 && items.slice(firstSub).some((it) => it.link);
  let s = `${pad}- [${t.status}] ${t.title}`;
  if (t.tags && t.tags.length) {
    for (const tag of t.tags) s += ` #${tag}`;
  }
  const date = (emoji: string, value: string) => ` ${emoji} ${value}`;
  const ph = t.placeholders ?? {};
  /** A placeholder as the value of a field, unless the attribute has a value; `emoji` instead of a name where it is chosen */
  const field = (key: PlaceholderKey, name: Exclude<keyof typeof fieldNames, "yes">, isSet = false, emoji?: string) => {
    if (ph[key] && !isSet) s += emoji && emojiFields[name as EmojiField] ? ` ${emoji}${ph[key]}` : ` [${fieldNames[name]}::${ph[key]}]`;
  };
  const dateOf = (key: DateKey, emoji: string, name: DateFieldName) => {
    const value = t[key] || ph[key];
    if (value) s += emojiFields[name] ? date(emoji, value) : ` [${fieldNames[name]}::${value}]`;
  };
  dateOf("createdAt", "➕", "created");
  dateOf("startDate", "🛫", "start");
  dateOf("due", dayEmoji, "scheduled");
  dateOf("deadline", EMOJI_DEADLINE, "due");
  dateOf("time", "⏰", "time");
  const rule = t.repeat || ph.repeat;
  // A custom rule that would not be read back from a field keeps its emoji
  if (rule) s += emojiFields.repeat || (t.repeat && !isRepeatFieldValue(t.repeat)) ? ` 🔁 ${rule}` : ` [${fieldNames.repeat}::${rule}]`;
  if (t.important) s += emojiFields.important ? ` ${EMOJI_IMPORTANT}` : ` [${fieldNames.important}::${fieldNames.yes}]`;
  field("important", "important", t.important);
  if (t.urgent) s += emojiFields.urgent ? ` ${EMOJI_URGENT}` : ` [${fieldNames.urgent}::${fieldNames.yes}]`;
  field("urgent", "urgent", t.urgent);
  if (t.shelved) s += emojiFields.shelved ? ` ${EMOJI_SHELVED}` : ` [${fieldNames.shelved}::${fieldNames.yes}]`;
  field("shelved", "shelved", t.shelved);
  // No emoji form: always a field, and only with a time
  if (t.proposed && (t.time || ph.time)) s += ` [${fieldNames.proposed}::${fieldNames.yes}]`;
  field("proposed", "proposed", t.proposed);
  if (t.postponed > 0) s += ` [${fieldNames.postponed}::${t.postponed}]`;
  field("postponed", "postponed", t.postponed > 0);
  if (t.order !== null && t.order !== undefined) s += ` [${fieldNames.order}::${t.order}]`;
  field("order", "order", t.order !== null && t.order !== undefined);
  for (const g of t.goals || []) s += emojiFields.goal ? ` ${EMOJI_GOAL}[[${g}]]` : ` [${fieldNames.goal}::[[${g}]]]`;
  field("goals", "goal", false, EMOJI_GOAL);
  if (t.blockedBy?.length) {
    s += emojiFields.blockedBy ? t.blockedBy.map((l) => ` ${EMOJI_BLOCKED_BY}[[${l}]]`).join("") : ` [${fieldNames.blockedBy}::${t.blockedBy.map((l) => `[[${l}]]`).join(", ")}]`;
  }
  field("blockedBy", "blockedBy", false, EMOJI_BLOCKED_BY);
  field("waiting", "waiting");
  if (t.waiting?.length) {
    s += ` [${fieldNames.waiting}::${t.waiting.join(", ")}]`;
    if (t.since) s += ` [${fieldNames.since}::${t.since}]`;
  }
  if (t.waiting?.length || ph.waiting) field("since", "since", !!t.since);
  if (t.estimate > 0) s += ` [${fieldNames.estimate}::${formatDuration(t.estimate)}]`;
  field("estimate", "estimate", t.estimate > 0);
  if (t.spent > 0) s += ` [${fieldNames.spent}::${formatDuration(t.spent)}]`;
  field("spent", "spent", t.spent > 0);
  field("source", "source", false, EMOJI_SOURCE);
  field("link", "link", false, EMOJI_LINK);
  if (t.links?.length && !mixed) s += ` ${linkText(items.flatMap((it) => it.link ?? []))}`;
  if (isFailedStatus(t.status)) dateOf("completedAt", "❌", "cancelled");
  else dateOf("completedAt", "✅", "completion");
  if (t.blockId) s += ` ^${t.blockId}`;
  const lines = [s];
  lines.push(...noteLines(t.note, `${pad}  `));
  // Non-task lines among the subtasks, at their place (see `parseTaskSection`)
  const hidden = new Map<TaskNode | null, string[]>();
  for (const h of t.hiddenLines ?? []) {
    const anchor = [...h.after].reverse().find((c) => t.children.includes(c)) ?? null;
    hidden.set(anchor, [...(hidden.get(anchor) ?? []), ...h.lines.map((l) => (l ? `${pad}${unit}${l}` : ""))]);
  }
  lines.push(...(hidden.get(null) ?? []));
  for (const it of items) {
    if (it.sub) lines.push(serializeTask(it.sub, indent + 1), ...(hidden.get(it.sub) ?? []));
    else if (mixed) lines.push(`${pad}${unit}- ${linkText([it.link])}`);
  }
  return lines.join("\n");
}
