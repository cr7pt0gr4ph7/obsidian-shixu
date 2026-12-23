// The YAML frontmatter of a file as raw text: reading its properties, and changing single ones in place
import { parseYaml } from "obsidian";

/** Split YAML frontmatter and body from the top of the text */
export function splitFrontmatter(text: string): { frontmatter: string; body: string } {
  const m = /^(---\r?\n[\s\S]*?\r?\n---\r?\n?)/.exec(text);
  if (!m) return { frontmatter: "", body: text };
  return { frontmatter: m[1], body: text.slice(m[1].length) };
}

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

/**
 * Set top-level properties in a raw frontmatter block by editing lines: an existing `<name>:` line gets the new value,
 * a missing property is appended before the closing `---`, and a missing block is created. Other lines stay byte for byte.
 * Values are written as given (quote them with `yamlScalar` where needed); an empty value leaves nothing after the colon.
 */
// @tg: implements:: [[openspec:task-lists#Writing the list appearance]] {reviewed: "fp:ea8d4f4da0c2"}
export function setFrontmatterProps(frontmatter: string, props: [name: string, value: string][]): string {
  const line = (name: string, value: string) => (value ? `${name}: ${value}` : `${name}:`);
  if (!frontmatter) return `---\n${props.map(([k, v]) => line(k, v)).join("\n")}\n---\n`;
  const eol = frontmatter.includes("\r\n") ? "\r\n" : "\n";
  const lines = frontmatter.replace(/\r?\n$/, "").split(/\r?\n/);
  const close = lines.length - 1; // the closing `---`
  const added: string[] = [];
  for (const [name, value] of props) {
    const re = new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}[ \\t]*:(?:[ \\t]|$)`);
    const i = lines.findIndex((l, idx) => idx > 0 && idx < close && re.test(l));
    if (i >= 0) lines[i] = line(name, value);
    else added.push(line(name, value));
  }
  lines.splice(close, 0, ...added);
  return lines.join(eol) + eol;
}

/**
 * Remove top-level properties from a raw frontmatter block by dropping their `<name>:` lines; other lines stay byte for
 * byte. Returns "" when no line is left between the `---` lines.
 */
// @tg: implements:: [[openspec:list-figures#Figures in all lists]]
export function removeFrontmatterProps(frontmatter: string, names: readonly string[]): string {
  if (!frontmatter) return frontmatter;
  const eol = frontmatter.includes("\r\n") ? "\r\n" : "\n";
  const lines = frontmatter.replace(/\r?\n$/, "").split(/\r?\n/);
  const close = lines.length - 1;
  const res = names.map((name) => new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}[ \\t]*:(?:[ \\t]|$)`));
  const kept = lines.filter((l, idx) => idx === 0 || idx === close || !res.some((re) => re.test(l)));
  if (kept.length === lines.length) return frontmatter;
  if (kept.length <= 2) return "";
  return kept.join(eol) + eol;
}

/** Whether a frontmatter line is the top-level `<name>:` line of one of `names` */
function isPropLine(line: string, names: string[]): boolean {
  return names.some((n) => new RegExp(`^${n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}[ \\t]*:(?:[ \\t]|$)`).test(line));
}

/**
 * Replace a top-level property of a raw frontmatter block, found under any of `names`, by `lines` (null: remove it).
 * The property's indented or `- ` lines go with it; the new lines take the place of the first line found, or are
 * appended before the closing `---`. Other lines stay byte for byte; a block left empty is removed, a missing one created.
 */
export function replaceFrontmatterProp(frontmatter: string, names: string[], lines: string[] | null): string {
  if (!frontmatter) return lines ? `---\n${lines.join("\n")}\n---\n` : "";
  const eol = frontmatter.includes("\r\n") ? "\r\n" : "\n";
  const all = frontmatter.replace(/\r?\n$/, "").split(/\r?\n/);
  const inner = all.slice(1, -1);
  const out: string[] = [];
  let at = -1;
  for (let i = 0; i < inner.length; i++) {
    if (!isPropLine(inner[i], names)) {
      out.push(inner[i]);
      continue;
    }
    if (at < 0) at = out.length;
    while (i + 1 < inner.length && /^(?:[ \t]|-[ \t]|-$)/.test(inner[i + 1])) i++;
  }
  if (lines) out.splice(at < 0 ? out.length : at, 0, ...lines);
  if (!out.length) return "";
  return ["---", ...out, "---"].join(eol) + eol;
}

/** A YAML scalar for a list color or icon: hex colors in double quotes (an unquoted `#` starts a comment), other values as they are */
export function yamlScalar(value: string): string {
  return value.startsWith("#") ? `"${value}"` : value;
}
