// Helpers for the query tests: lists from Markdown task lines, and which tasks a query matches
import { parseMarkdown } from "@quiet-tasks/task-parser/format/listFile";
import type { TaskNode } from "@quiet-tasks/task-parser/model";
import { compileQuery, matches, matchesDeep, parseQuery, withoutErrors, type QueryContext, type QueryNode } from "#obsidian-plugin/query/index";

/** Today in the query tests: Saturday, 2026-12-19 */
export const NOW = "2026-12-19";

export interface TestList {
  name: string;
  path: string;
  tasks: TaskNode[];
}

/** Lists from `{ name: "- [ ] task lines" }`; a name with a `/` is a vault path (`Lists/Projects/Alpha.md`) */
export function lists(files: Record<string, string>): TestList[] {
  return Object.entries(files).map(([key, text]) => {
    const path = key.includes("/") ? key : `Projects/Tasks/${key}.md`;
    const name = path.split("/").pop()!.replace(/\.md$/, "");
    return { name, path, tasks: parseMarkdown(text, name) };
  });
}

function compiled(query: string | QueryNode, now: string, contexts: QueryContext[]) {
  const tree = typeof query === "string" ? parseQuery(query) : query;
  return compileQuery(withoutErrors(tree), now, { contexts });
}

/** Titles of every task and subtask that matches the query on its own (as the view matches, leaving out problems) */
export function matching(query: string | QueryNode, files: Record<string, string>, now = NOW, contexts: QueryContext[] = []): string[] {
  const q = compiled(query, now, contexts);
  const out: string[] = [];
  const walk = (t: TaskNode, list: TestList, root: TaskNode) => {
    if (matches(q, t, list, { subtask: t !== root, root })) out.push(t.title);
    for (const c of t.children) walk(c, list, root);
  };
  for (const l of lists(files)) for (const t of l.tasks) walk(t, l, t);
  return out;
}

/** Titles of the top-level tasks shown for the query: the task or a task below it matches */
export function shown(query: string | QueryNode, files: Record<string, string>, now = NOW, contexts: QueryContext[] = []): string[] {
  const q = compiled(query, now, contexts);
  return lists(files).flatMap((l) => l.tasks.filter((t) => matchesDeep(q, t, l)).map((t) => t.title));
}

/** Lines of tasks, one per date, titled by the date: `- [ ] on 2026-12-14 📅 2026-12-14` */
export function dated(...dates: string[]): string {
  return dates.map((d) => `- [ ] on ${d} 📅 ${d}`).join("\n");
}
