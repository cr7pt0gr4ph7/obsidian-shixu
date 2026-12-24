// Reordering lists of things that have an id, and moving and toggling members of a collection

/** Put the item at `from` of an array at `to`, in place */
export function moveItem(items: unknown[], from: number, to: number) {
  items.splice(to, 0, ...items.splice(from, 1));
}

/** Take a member out of a set, or add it when it is not in it */
export function toggleIn<T>(set: Set<T>, x: T) {
  if (!set.delete(x)) set.add(x);
}

/** Whether two lists hold the same things in the same order */
export function sameOrder<T>(a: readonly T[], b: readonly T[]): boolean {
  return a.length === b.length && a.every((x, i) => x === b[i]);
}

/**
 * `items` with `moving` (some of them, or new ones) placed before the item with the id `beforeId`, or at the end when it
 * is empty or not there. When that item is moving itself, they go before the first item after it that does not move
 */
export function placeBefore<T>(items: readonly T[], moving: readonly T[], idOf: (x: T) => string, beforeId: string | null | undefined): T[] {
  const set = new Set(moving);
  const rest = items.filter((x) => !set.has(x));
  const i = beforeId ? items.findIndex((x) => idOf(x) === beforeId) : -1;
  const next = i < 0 ? undefined : items.slice(i).find((x) => !set.has(x));
  const at = next === undefined ? rest.length : rest.indexOf(next);
  return [...rest.slice(0, at), ...moving, ...rest.slice(at)];
}

/** Where a block of items goes: right before one item, right after one, or (neither) at the end */
export interface BlockPlace {
  before?: string | null;
  after?: string | null;
}

/** `items` with the block `moving` placed at `place`; null when the item it names is not among those that stay */
export function placeBlock<T>(items: readonly T[], moving: readonly T[], idOf: (x: T) => string, place: BlockPlace): T[] | null {
  const rest = items.filter((x) => !moving.includes(x));
  const refId = place.before ?? place.after ?? null;
  const i = refId ? rest.findIndex((x) => idOf(x) === refId) : rest.length;
  if (i < 0) return null;
  const at = refId && !place.before ? i + 1 : i;
  return [...rest.slice(0, at), ...moving, ...rest.slice(at)];
}
