// Sort orders of the sidebar groups "My contexts", "My lists" and "Tags": the toggle in each heading cycles through them

/** How a sidebar group is ordered: the manual order, by name, or by open task count (most first) */
export type RailSort = "manual" | "name" | "count";

/** "My contexts" and "My lists" can keep their manual order; "Tags" has none */
export const MANUAL_SORTS: readonly RailSort[] = ["manual", "name", "count"];
export const TAG_SORTS: readonly RailSort[] = ["name", "count"];

/** The sort after `sort` among `sorts`, for the toggle in a group heading; anything unknown starts at the first */
export function nextSort(sorts: readonly RailSort[], sort: RailSort): RailSort {
  return sorts[(sorts.indexOf(sort) + 1) % sorts.length];
}

/** A saved sort if it is one of `sorts`, otherwise `fallback` */
export function validSort(sorts: readonly RailSort[], raw: unknown, fallback: RailSort): RailSort {
  return sorts.includes(raw as RailSort) ? (raw as RailSort) : fallback;
}

/** Names in alphabetical order: case ignored, numbers in numeric order */
export function compareNames(a: string, b: string): number {
  return a.localeCompare(b, undefined, { sensitivity: "base", numeric: true });
}

/**
 * The items in the order `sort` asks for. Ties keep the given order, or with `nameTies` (for groups without a manual
 * order) go by name. `count` is called once per item, and only for "count".
 */
export function sortItems<T>(
  items: readonly T[],
  sort: RailSort,
  name: (item: T) => string,
  count: (item: T) => number,
  nameTies = false,
): T[] {
  const list = [...items];
  if (sort === "name") list.sort((a, b) => compareNames(name(a), name(b)));
  else if (sort === "count") {
    const n = new Map(list.map((x) => [x, count(x)]));
    list.sort((a, b) => n.get(b)! - n.get(a)! || (nameTies ? compareNames(name(a), name(b)) : 0));
  }
  return list;
}
