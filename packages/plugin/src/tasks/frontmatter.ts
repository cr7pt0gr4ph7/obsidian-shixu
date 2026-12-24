// The properties of a raw YAML frontmatter block, read with Obsidian's YAML parser
import { parseYaml } from "obsidian";

/** Parsed frontmatter blocks, keyed by their raw text (`colorOf` / `iconOf` run for every row on every render) */
const parsedFrontmatter = new Map<string, Record<string, unknown>>();

/** Top-level properties of a raw frontmatter block (`---` … `---`); an empty object if there is none or it is not valid YAML */
export function parseFrontmatter(frontmatter: string): Record<string, unknown> {
  if (!frontmatter) return {};
  let parsed = parsedFrontmatter.get(frontmatter);
  if (!parsed) {
    const inner = frontmatter.replace(/^---\r?\n/, "").replace(/\r?\n?---\r?\n?$/, "");
    try {
      const value: unknown = parseYaml(inner);
      parsed = value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
    } catch {
      parsed = {};
    }
    if (parsedFrontmatter.size > 500) parsedFrontmatter.clear();
    parsedFrontmatter.set(frontmatter, parsed);
  }
  return parsed;
}
