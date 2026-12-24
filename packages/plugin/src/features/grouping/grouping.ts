// Grouping of task rows by headers: grouping rules from the settings, matching tasks against them, and
// inserting a header before every run of rows that belongs to another group than the row before it.
// Grouping never changes the order of the rows.
import type { TaskNode } from "@quiet-tasks/task-parser/model";
import { isValidTag } from "@quiet-tasks/task-parser/text/tags";

/** A header shown above the tasks that match `match` (a search expression; for now only `#tag`) */
export interface GroupingRule {
  enabled: boolean;
  header: string;
  match: string;
}

/** A parsed match expression */
export type GroupMatcher = { kind: "tag"; tag: string };

/** Parse a match expression; null if it is not supported. Supported: `#tag`, also nested (`#Projects/External`). */
// @tg: implements:: [[openspec:list-boards#Grouping rules]]
export function parseGroupMatch(match: string): GroupMatcher | null {
  const m = match.trim();
  if (!m.startsWith("#")) return null;
  const tag = m.slice(1);
  return isValidTag(tag) ? { kind: "tag", tag } : null;
}

/** Whether the task has the tag, or a nested tag below it (`#a` matches `#a/b`); case is ignored, as in Obsidian */
function hasTag(t: TaskNode, tag: string): boolean {
  const want = tag.toLowerCase();
  return (t.tags || []).some((x) => {
    const have = x.toLowerCase();
    return have === want || have.startsWith(want + "/");
  });
}

/** Whether the task matches the parsed expression */
export function matchesGroup(t: TaskNode, m: GroupMatcher): boolean {
  return m.kind === "tag" && hasTag(t, m.tag);
}

/** A rule that is enabled and has a valid match expression, ready for matching */
export interface ActiveGroupingRule {
  /** Index in the settings' rule list; identifies the group */
  index: number;
  header: string;
  matcher: GroupMatcher;
}

/** The enabled rules with a valid match expression, in order */
export function activeGroupingRules(rules: readonly GroupingRule[] | undefined): ActiveGroupingRule[] {
  const out: ActiveGroupingRule[] = [];
  (rules || []).forEach((r, index) => {
    if (!r || !r.enabled) return;
    const matcher = parseGroupMatch(r.match || "");
    if (matcher) out.push({ index, header: (r.header || "").trim() || r.match.trim(), matcher });
  });
  return out;
}

/** The first rule the task matches, or null */
export function groupOf(t: TaskNode, rules: readonly ActiveGroupingRule[]): ActiveGroupingRule | null {
  return rules.find((r) => matchesGroup(t, r.matcher)) || null;
}

export type GroupedItem<R> =
  | { kind: "header"; key: string; header: string; other: boolean }
  | { kind: "row"; row: R };

/**
 * Insert a header before every row whose group differs from the group of the row before it.
 * Rows matching no rule get no header at the start; after a group they get the `otherHeader` header,
 * so they don't look like part of the group above. Header keys are unique within the result.
 */
// @tg: implements:: [[openspec:list-boards#Group headers in a task group]]
export function groupRows<R extends { task: TaskNode }>(
  rows: readonly R[],
  rules: readonly ActiveGroupingRule[],
  otherHeader: string
): GroupedItem<R>[] {
  if (!rules.length) return rows.map((row) => ({ kind: "row", row }));
  const out: GroupedItem<R>[] = [];
  let prev: ActiveGroupingRule | null | undefined = undefined;
  let n = 0;
  for (const row of rows) {
    const g = groupOf(row.task, rules);
    if (g !== prev && (g || prev)) {
      out.push({ kind: "header", key: `h${n++}:${g ? g.index : "other"}`, header: g ? g.header : otherHeader, other: !g });
    }
    prev = g;
    out.push({ kind: "row", row });
  }
  return out;
}
