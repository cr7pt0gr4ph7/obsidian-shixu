/** The context named `name` (case ignored), or null */
export function findContext<T extends { name: string }>(contexts: readonly T[] | undefined, name: string | null | undefined): T | null {
  if (!name) return null;
  const key = name.toLowerCase();
  return (contexts || []).find((c) => c.name.toLowerCase() === key) || null;
}
