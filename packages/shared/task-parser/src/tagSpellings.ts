// The one spelling shown for a tag that is written in different cases (`#Work`, `#work`), chosen as Obsidian's
// `metadataCache.getTags()` chooses it, but only from the tags of the tasks
import type { TaskNode } from "./model";
import { walkTasks } from "./tree";
import { tagKey } from "./text/tags";

/**
 * The spelling of each tag and of each path above it, by `tagKey`: the most used one, the first on a tie. A nested tag
 * counts for the paths above it too, and each path is decided on its own, so `#Work` can stand above `#work/a`
 */
// @tg: implements:: [[openspec:sidebar#Tags in different cases]]
// @tg: implements:: [[decisions#Most used spelling of a tag]]
export function tagSpellings(tags: Iterable<string>): Map<string, string> {
  const counts = new Map<string, number>();
  for (let tag of tags) {
    while (tag) {
      counts.set(tag, (counts.get(tag) || 0) + 1);
      tag = tag.slice(0, Math.max(0, tag.lastIndexOf("/")));
    }
  }
  const out = new Map<string, string>();
  for (const [tag, n] of counts) {
    const best = out.get(tagKey(tag));
    if (best === undefined || n > counts.get(best)!) out.set(tagKey(tag), tag);
  }
  return out;
}

/** The tags of every task and subtask of the lists, as written, repeated for each task */
export function tagsOfLists(lists: readonly { tasks: TaskNode[] }[]): string[] {
  const out: string[] = [];
  for (const l of lists) walkTasks(l.tasks, (t) => void out.push(...(t.tags || [])));
  return out;
}
