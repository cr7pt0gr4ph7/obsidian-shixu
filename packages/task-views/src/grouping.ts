// Grouping of task rows by headers: by context, by list or by the grouping rules from the settings, and
// inserting a header before every run of rows that belongs to another group than the row before it.
// Grouping never changes the order of the rows.
import type { TaskHit, TaskNode } from "@quiet-tasks/task-parser/model";
import { isValidTag } from "@quiet-tasks/task-parser/text/tags";
import { inContext, type TaskContext } from "./contexts";

/** What the headers between task rows show: nothing, or the task's context, list or grouping rule */
export type TaskGrouping = "none" | "context" | "list" | "rules";

/** The groupings, in the order the "Groups" button cycles through them */
export const TASK_GROUPINGS: readonly TaskGrouping[] = ["none", "context", "list", "rules"];

/** A saved grouping; a boolean is from when "Groups" only turned the grouping rules on and off */
// @tg: implements:: [[openspec:list-boards#Groups button]]
export function toTaskGrouping(raw: unknown): TaskGrouping {
  if (raw === true) return "rules";
  return TASK_GROUPINGS.includes(raw as TaskGrouping) ? (raw as TaskGrouping) : "none";
}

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

/** The group of a row: rows with the same key belong together */
export interface RowGroup {
  key: string;
  header: string;
}

/** How rows are grouped */
export interface RowGrouper<R> {
  /** The group of a row, or null if it is in none */
  groupOf: (row: R) => RowGroup | null;
  /** Header of rows in no group that follow a group */
  otherHeader: string;
}

/** Groups rows by the first grouping rule their task matches; null without rules */
export function groupByRules(rules: readonly ActiveGroupingRule[], otherHeader: string): RowGrouper<{ task: TaskNode }> | null {
  if (!rules.length) return null;
  return {
    otherHeader,
    groupOf: ({ task }) => {
      const r = groupOf(task, rules);
      return r && { key: String(r.index), header: r.header };
    },
  };
}

/** Groups rows by the first of the contexts their task is in; null without contexts */
// @tg: implements:: [[openspec:list-boards#Grouping by context or list]]
export function groupByContext(contexts: readonly TaskContext[], otherHeader: string): RowGrouper<{ task: TaskNode }> | null {
  if (!contexts.length) return null;
  return {
    otherHeader,
    groupOf: ({ task }) => {
      const c = contexts.find((x) => inContext(task, x));
      return c ? { key: c.name, header: c.name } : null;
    },
  };
}

/** Groups rows by the list of their task */
// @tg: implements:: [[openspec:list-boards#Grouping by context or list]]
export const GROUP_BY_LIST: RowGrouper<TaskHit> = {
  otherHeader: "",
  groupOf: ({ list }) => ({ key: list.name, header: list.name }),
};

export type GroupedItem<R> =
  | { kind: "header"; key: string; header: string; other: boolean }
  | { kind: "row"; row: R };

/**
 * Insert a header before every row whose group differs from the group of the row before it.
 * Rows in no group get no header at the start; after a group they get the `otherHeader` header,
 * so they don't look like part of the group above. Header keys are unique within the result.
 */
// @tg: implements:: [[openspec:list-boards#Group headers in a task group]]
export function groupRows<R>(rows: readonly R[], grouper: RowGrouper<NoInfer<R>> | null): GroupedItem<R>[] {
  if (!grouper) return rows.map((row) => ({ kind: "row", row }));
  const out: GroupedItem<R>[] = [];
  let prev: string | null = null;
  let n = 0;
  for (const row of rows) {
    const g = grouper.groupOf(row);
    const key = g ? g.key : null;
    if (key !== prev) out.push({ kind: "header", key: `h${n++}:${key ?? ""}`, header: g ? g.header : grouper.otherHeader, other: !g });
    prev = key;
    out.push({ kind: "row", row });
  }
  return out;
}
