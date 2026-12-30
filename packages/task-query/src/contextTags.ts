// Which tasks belong to a context ("Work", "Home"): the tag rule shared by the sidebar's chosen context and the search's
// `context:` operator. Without imports, so that the query module can use it without the store or Obsidian
/** A tag of a context: `includeSubtags` also covers the tags nested below it (`work` covers `work/meetings`) */
export interface ContextTag {
  tag: string;
  includeSubtags: boolean;
}

/** What the tag rule reads of a context */
export interface ContextTags {
  tags: ContextTag[];
}

/** What the tag rule reads of a task */
export interface TaggedTask {
  tags: string[];
  children: TaggedTask[];
}

/** Whether a tag of a task matches a tag of a context (or a hidden tag); case is ignored, as in Obsidian */
export function tagMatches(have: string, want: ContextTag): boolean {
  const h = have.toLowerCase();
  const w = want.tag.toLowerCase();
  return h === w || (want.includeSubtags && h.startsWith(w + "/"));
}

/** Whether the task itself (not its subtasks) has one of the context's tags */
export function hasContextTag(t: Pick<TaggedTask, "tags">, c: ContextTags): boolean {
  return (t.tags || []).some((tag) => c.tags.some((w) => tagMatches(tag, w)));
}

/** Whether the task belongs to the context: it or one of its subtasks has one of the context's tags */
// @tg: implements:: [[openspec:contexts#Tasks in a context]]
export function inContext(t: TaggedTask, c: ContextTags): boolean {
  return hasContextTag(t, c) || t.children.some((child) => inContext(child, c));
}
