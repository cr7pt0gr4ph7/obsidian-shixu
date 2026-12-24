// The search box's help for the query language: the sentence of the problem shown below the box, and the operator list
// shown while the box is empty
import packageJson from "#obsidian-plugin/package.json" with { type: "json" };
import { tr } from "#obsidian-plugin/i18n";
import { recognizedFieldNames } from "#obsidian-plugin/tasks/format/options";
import { locateProblems, type LocatedProblem } from "#obsidian-plugin/query/index";

/** The user documentation of the query language, opened by "Syntax help" */
export const SEARCH_SYNTAX_URL = `${packageJson.repository.url}/blob/v2/docs/search-syntax.md`;

/** Operators in the order the list shows them */
export const OPERATOR_LIST = [
  "tag",
  "list",
  "context",
  "tag-any",
  "tag-self",
  "context-any",
  "context-self",
  "status",
  "is",
  "has",
  "date",
  "start",
  "deadline",
  "completed",
  "created",
  "goal",
  "waiting",
  "link",
  "title",
  "note",
  "content",
  "line",
  "file",
  "path",
  "repeat",
  "estimate",
  "postponed",
  "subtasks",
  "task",
  "task-todo",
  "task-done",
  "match-case",
  "ignore-case",
] as const;

/** The description of an operator in the interface language */
export function operatorDescription(name: (typeof OPERATOR_LIST)[number]): string {
  return tr(`query.op.${name}`);
}

const DATE_OPS = new Set(["date", "scheduled", "start", "deadline", "due", "completed", "created"]);
const NUMBER_OPS = new Set(["postponed", "subtasks"]);

/** The problem shown for a text: its first one, except a missing value at the end with the cursor behind it */
// @tg: implements:: [[openspec:main-view#Search problems]]
export function shownProblem(text: string, cursor: number | null): LocatedProblem | null {
  for (const p of locateProblems(text)) {
    if (p.error.code === "missing-value" && p.end === text.length && cursor === text.length) continue;
    return p;
  }
  return null;
}

/** The sentence of a problem in the interface language, quoting the term as typed */
// @tg: implements:: [[openspec:main-view#Search problems]]
export function problemMessage(p: LocatedProblem): string {
  const term = p.error.text;
  switch (p.error.code) {
    case "missing-value":
      return tr("query.problem.missingValue", { term });
    case "bad-value": {
      const name = /^\[?\s*([^:：\]\s]+)/.exec(term)?.[1].toLowerCase() ?? "";
      if (DATE_OPS.has(name)) return tr("query.problem.badDate", { term });
      if (recognizedFieldNames("estimate").some((n) => n.toLowerCase() === name)) return tr("query.problem.badDuration", { term });
      if (NUMBER_OPS.has(name)) return tr("query.problem.badNumber", { term });
      return tr("query.problem.badValue", { term });
    }
    case "unsupported":
      return tr("query.problem.unsupported", { term });
    case "unknown-field":
      return tr("query.problem.unknownField", { term });
    case "bad-regex":
      return tr("query.problem.badRegex", { term });
    case "empty-group":
      return tr("query.problem.emptyGroup", { term });
  }
}
