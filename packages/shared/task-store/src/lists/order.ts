// The place of a list the user creates in the manual order of the lists

/**
 * `names` (the lists in their order) with the new list `name` at the top. If one of its folders holds lists already, it
 * goes right before the first list of the innermost such folder instead: on top within that folder, which keeps its
 * place among the other folders.
 */
// @tg: implements:: [[openspec:task-lists#Duplicate and new list files]]
export function insertNewList(names: readonly string[], name: string): string[] {
  const out = names.filter((n) => n !== name);
  const folders = name.split("/").slice(0, -1);
  for (let depth = folders.length; depth > 0; depth--) {
    const prefix = `${folders.slice(0, depth).join("/")}/`;
    const at = out.findIndex((n) => n.startsWith(prefix));
    if (at >= 0) return [...out.slice(0, at), name, ...out.slice(at)];
  }
  return [name, ...out];
}
