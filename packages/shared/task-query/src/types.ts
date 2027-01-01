// Node types of the search query tree. Trees are plain JSON data (no class instances), so they can be stored by saved
// filters and by other plugins, and compared with a deep equality

/** Problem codes of an `error` node */
export type ProblemCode = "missing-value" | "bad-value" | "unsupported" | "unknown-field" | "bad-regex" | "empty-group";

export type TextField = "title" | "note" | "content" | "line";
export type ListBy = "name" | "file" | "path";
/** `in-progress` and `waiting`: the types of the task's status, so custom statuses count too */
export type StatusValue = "open" | "done" | "failed" | "closed" | "in-progress" | "waiting";
export type IsFlag = "important" | "urgent" | "repeating" | "shelved" | "postponed" | "overdue" | "waiting" | "blocked" | "actionable" | "favorite" | "subtask";
export type HasWhat = "note" | "subtasks" | "tag" | "date" | "start" | "time" | "deadline" | "goal" | "link" | "estimate" | "context";
export type NumberField = "postponed" | "subtasks" | "estimate";
export type DateField = "date" | "start" | "deadline" | "completed" | "created";
/**
 * Which tasks `tag:` and `context:` look at: `auto` the task and the tasks below it, but only the task itself under an
 * odd number of `-` (as the tag filter does); `any` always the task and the tasks below it; `self` always the task itself
 */
export type Reach = "auto" | "any" | "self";

export const STATUS_VALUES: StatusValue[] = ["open", "done", "failed", "closed", "in-progress", "waiting"];
export const IS_FLAGS: IsFlag[] = ["important", "urgent", "repeating", "shelved", "postponed", "overdue", "waiting", "blocked", "actionable", "favorite", "subtask"];
export const HAS_WHAT: HasWhat[] = ["note", "subtasks", "tag", "date", "start", "time", "deadline", "goal", "link", "estimate", "context"];
export const TEXT_FIELDS: TextField[] = ["title", "note", "content", "line"];
export const LIST_BY: ListBy[] = ["name", "file", "path"];
export const NUMBER_FIELDS: NumberField[] = ["postponed", "subtasks", "estimate"];
export const DATE_FIELDS: DateField[] = ["date", "start", "deadline", "completed", "created"];
export const REACHES: Reach[] = ["auto", "any", "self"];

/** A whole, non-negative number (minutes for `estimate:`), a comparison with one, or a range of two (both included) */
export type NumberValue =
  | { kind: "eq"; n: number }
  | { kind: "cmp"; op: "<" | "<=" | ">" | ">="; n: number }
  | { kind: "range"; from: number; to: number };

export type WeekdayName = "monday" | "tuesday" | "wednesday" | "thursday" | "friday" | "saturday" | "sunday";

/** A single day: a calendar date, an offset from today, a month and day of the current year, or a named day */
export type DayValue =
  | { kind: "date"; date: string }
  | { kind: "offset"; n: number; unit: "d" | "w" | "m" }
  | { kind: "md"; month: number; day: number }
  | { kind: "named"; name: "today" | "tomorrow" | "yesterday" | "end-of-month" }
  | { kind: "weekday"; weekday: WeekdayName; prefix: "next" | "coming" | null }
  | { kind: "weekend"; prefix: "this" | "next" | "coming" | null };

/** A date value: a day, a period, a comparison, a range, or the presence of the date */
export type DateValue =
  | { kind: "day"; day: DayValue }
  | { kind: "period"; rel: "this" | "next" | "last"; unit: "week" | "month" | "year" }
  | { kind: "count"; rel: "next" | "last"; n: number; unit: "d" | "w" | "m" }
  | { kind: "month"; year: number; month: number }
  | { kind: "year"; year: number }
  | { kind: "cmp"; op: "<" | "<=" | ">" | ">="; day: DayValue }
  | { kind: "range"; from: DayValue; to: DayValue }
  | { kind: "none" }
  | { kind: "any" };

/** A term whose text could not be read: its text as typed (one complete term) and the problem's code */
export interface ErrorNode {
  type: "error";
  text: string;
  code: ProblemCode;
}

export type WordNode = { type: "word"; value: string };
export type PhraseNode = { type: "phrase"; value: string };
export type RegexNode = { type: "regex"; source: string };
/** The value of `list:`, `file:`, `path:`, `repeat:`, `waiting:` and `link:` */
export type TextTerm = WordNode | PhraseNode | RegexNode;

export type QueryNode =
  | { type: "all" }
  | ErrorNode
  | { type: "and"; terms: QueryNode[] }
  | { type: "or"; terms: QueryNode[] }
  | { type: "not"; term: QueryNode }
  | WordNode
  | PhraseNode
  | RegexNode
  | { type: "in"; field: TextField; term: QueryNode }
  /**
   * `is:(…)` (`top`): the term, tested on the top-level task alone; `has:(…)` (`tree`): the term, tested on the task
   * and on each task below it on its own. Inside, `tag` and `context` look at the one task tested
   */
  | { type: "scope"; scope: "top" | "tree"; term: QueryNode }
  | { type: "case"; sensitive: boolean; term: QueryNode }
  | { type: "list"; by: ListBy; term: TextTerm }
  /** `list:(task:…)`: the tasks of the lists in which a task or subtask matches the term */
  | { type: "list-task"; term: QueryNode }
  /** `list:(tag:…)`: the tasks of the lists whose file has the tag in its frontmatter */
  | { type: "list-tag"; tag: string; nested: boolean }
  /** The tasks of a context ("Work"), by its name (a word or phrase), case ignored */
  | { type: "context"; term: WordNode | PhraseNode; reach: Reach }
  | { type: "tag"; tag: string; nested: boolean; reach: Reach }
  | { type: "status"; value: StatusValue }
  | { type: "is"; flag: IsFlag }
  | { type: "has"; what: HasWhat }
  | { type: "number"; field: NumberField; value: NumberValue }
  | { type: "repeat"; term: TextTerm }
  /**
   * The tasks that count for a goal, by its name (a word or phrase), case ignored; with `reach: "self"` (`goal-self:`)
   * the tasks whose own line names it. The field is left out otherwise, as in trees stored before it existed
   */
  | { type: "goal"; term: WordNode | PhraseNode; reach?: "self" }
  /** The tasks that wait for a person whose name contains the text */
  | { type: "waiting"; term: TextTerm }
  /** The tasks with a link that contains the text (a note's name, a title or a web address) */
  | { type: "link"; term: TextTerm }
  | { type: "date"; field: DateField; value: DateValue };

export type NodeType = QueryNode["type"];
