// The fields an expression can read

/** The only access an expression has to its surroundings */
export interface ExpressionContext {
  fields: {
    /** The value of the field that the expression calls `name`; undefined when there is none */
    get(name: string): unknown;
  };
}

/** The name of a field as expressions write it: `Due date` is `Due_date`, `task/size` is `task_size` */
// @tg: implements:: [[openspec:template-expressions#Field names]]
export function toFieldName(name: string): string {
  return name.replace(/[-/\\ .:;#+~]/g, "_");
}

/** Fields under the names that expressions use. When several get the same name, the first one is used */
export function createFields(fields: Iterable<readonly [name: string, value: unknown]>): ExpressionContext["fields"] {
  const byName = new Map<string, unknown>();
  for (const [name, value] of fields) {
    const key = toFieldName(name);
    if (!byName.has(key)) byName.set(key, value);
  }
  return { get: (name) => byName.get(name) };
}
