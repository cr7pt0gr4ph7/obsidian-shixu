// Which pages the docs have: those of the list in pages.ts whose Markdown file exists
import { existsSync, readFileSync, statSync } from "node:fs";
import { posix, resolve } from "node:path";
import { LINKS } from "../links";
import { PAGE_LIST, type DocPage } from "./pages";
import { idsOf, parse, type Parsed } from "./parse";

export const DOCS_HOME = "/docs/";

const sources = Object.fromEntries(
  Object.entries(import.meta.glob<string>("../../../*.md", { query: "?raw", import: "default", eager: true })).map(([path, text]) => [posix.basename(path), text]),
);

export const GROUPS = PAGE_LIST.map((group) => ({ ...group, id: group.title.toLowerCase().replaceAll(" ", "-"), pages: group.pages.filter(({ file }) => file in sources) })).filter(
  ({ pages }) => pages.length,
);
export const PAGES = GROUPS.flatMap(({ title, pages }) => pages.map((page) => ({ ...page, group: title })));

/** The title of a page without the backticks around code in it */
export const plainTitle = ({ title }: DocPage) => title.replaceAll("`", "");

export const addressOf = ({ file }: DocPage) => `${DOCS_HOME}${file.replace(/\.md$/, "")}/`;

const parsed = new Map<string, Parsed>();
/** The content of a page, by its file name in docs/ */
export function contentOf(file: string): Parsed {
  let content = parsed.get(file);
  if (!content) parsed.set(file, (content = parse(sources[file])));
  return content;
}

// ---------- Links ----------

/** The folder of the repository. Astro runs in docs/website */
const ROOT = resolve(process.cwd(), "../..");
/** GitHub drops links with `obsidian://`, so the Markdown files have the page of the plugin, or of BRAT, on the web */
const IN_OBSIDIAN = new Map([
  ["https://obsidian.md/plugins?id=quiet-tasks", LINKS.obsidian],
  ["https://obsidian.md/plugins?id=obsidian42-brat", LINKS.brat],
]);

/**
 * The address for a link in a file of docs/: a page of the site if the target is one, otherwise the file on GitHub.
 * Throws if the target or its heading doesn't exist, so that a broken link fails the build.
 */
export function resolveLink(href: string, from?: string): string {
  const inObsidian = IN_OBSIDIAN.get(href);
  if (inObsidian) return inObsidian;
  if (/^([a-z][a-z\d+.-]*:|\/\/)/i.test(href)) return href;
  const [, path, query = "", hash = ""] = /^([^?#]*)(\?[^#]*)?(#.*)?$/s.exec(href)!;
  const anchor = decodeURIComponent(hash.slice(1));
  // As on GitHub, a slash at the start is the root of the repository
  const target = path ? posix.normalize(path.startsWith("/") ? path.slice(1) : posix.join("docs", decodeURIComponent(path))) : `docs/${from}`;
  const file = posix.dirname(target) === "docs" ? posix.basename(target) : "";

  const page = PAGES.find((p) => p.file === file);
  if (page) {
    if (anchor && !contentOf(file).ids.has(anchor)) throw new Error(`"${href}": ${target} has no heading "#${anchor}"`);
    return file === from ? hash || addressOf(page) : addressOf(page) + hash;
  }
  const coming = PAGE_LIST.some(({ pages }) => pages.some((p) => p.file === file));
  const onDisk = resolve(ROOT, target);
  if (!coming) {
    if (target.startsWith("..") || !existsSync(onDisk)) throw new Error(`"${href}": there is no ${target}`);
    if (anchor && target.startsWith("docs/") && target.endsWith(".md") && !idsOf(readFileSync(onDisk, "utf8")).has(anchor)) {
      throw new Error(`"${href}": ${target} has no heading "#${anchor}"`);
    }
  }
  const kind = !coming && statSync(onDisk).isDirectory() ? "tree" : "blob";
  return `${LINKS.repository}/${kind}/v2/${encodeURI(target)}${query}${hash}`;
}
