// What the search query language asks the task store: goals, people and blockers, which depend on links into other notes
import { personOf } from "@quiet-tasks/task-store/blockers/dependencies";
import { isWaiting } from "@quiet-tasks/task-store/blockers/waiting";
import { parseDefaultTags } from "@quiet-tasks/task-store/lists/defaults";
import type { QueryFacts, QueryList, QueryTask } from "@quiet-tasks/task-query";
import type { TaskStore } from "./store";
import type { ListInfo, TaskNode } from "@quiet-tasks/task-parser/model";
import { parseFrontmatter } from "@quiet-tasks/task-store/tasks/frontmatter";

/** The tags of a note's frontmatter, from the properties Obsidian reads them from: `tags` or `tag`, in any case */
export function frontmatterTags(frontmatter: string): string[] {
  return Object.entries(parseFrontmatter(frontmatter)).flatMap(([key, value]) => (/^tags?$/i.test(key) ? parseDefaultTags(value) : []));
}

/** The facts of the store's own tasks (a query is only run on the tasks and lists of the store) */
// @tg: implements:: [[openspec:search-query#Goal, waiting and link operators]] {confidence: partial}
// @tg: implements:: [[openspec:search-query#List expressions]] {confidence: partial}
// @tg: implements:: [[openspec:search-query#Status and flag operators]] {confidence: partial}
export function queryFacts(store: TaskStore): QueryFacts {
  const task = (t: QueryTask) => t as TaskNode;
  return {
    // Also the goals whose note is missing, by the name their chip shows
    goals: (t, list: QueryList) => (t.goals.length ? store.goalLinks(task(t), list as ListInfo).map((g) => g.name) : []),
    listGoals: (list) => store.listGoals(list.name).map((g) => g.name),
    listTags: (list) => frontmatterTags(store.list(list.name)?.frontmatter ?? ""),
    isFavorite: (list) => store.isListPinned(list.name),
    changes: () => store.changes,
    people: (t, list) => {
      if (!isWaiting(task(t))) return [];
      return task(t).waiting.flatMap((entry) => {
        const p = personOf(store, entry, list.path);
        return p.display === p.name ? [p.name] : [p.name, p.display];
      });
    },
    isBlocked: (t) => store.deps.isBlocked(task(t)),
    isActionable: (t) => store.deps.isActionable(task(t)),
  };
}
