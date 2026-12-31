// Reads a Markdown file of docs/ as GitHub does: the same headings get the same ids
import type { Element, ElementContent, Root, RootContent } from "hast";
import Slugger from "github-slugger";
import { hastToHtml, htmlToHast, markdownToHast } from "satteri";

export interface Heading {
  depth: number;
  id: string;
  text: string;
  /** Has code in it, such as `GET /v1/hello` */
  code: boolean;
  /** Is the name of a tab */
  tab?: boolean;
}

export interface Parsed {
  /** The id of the `#` title, which links from other files may use */
  titleId?: string;
  /** The first paragraph after the title */
  intro: ElementContent[];
  body: RootContent[];
  /** The headings below the title */
  headings: Heading[];
  /** Everything a link can point at */
  ids: Set<string>;
}

type Node = Root | RootContent;

export const isElement = (node: Node | undefined, ...tags: string[]): node is Element => node?.type === "element" && (!tags.length || tags.includes(node.tagName));
export const isBlank = (node: Node) => node.type === "comment" || (node.type === "text" && !node.value.trim());

export function textOf(node: Node): string {
  if (node.type === "text") return node.value;
  return "children" in node ? node.children.map(textOf).join("") : "";
}

export function* elementsIn(nodes: Node[]): Generator<Element> {
  for (const node of nodes) {
    if (isElement(node)) yield node;
    if ("children" in node) yield* elementsIn(node.children);
  }
}

/** Name of the element for a group of tabs, which render.ts turns into HTML */
export const TABS = "docs-tabs";

/** The tree of a file, with its HTML such as `<kbd>` as elements too */
function treeOf(markdown: string): RootContent[] {
  const tree = markdownToHast(markdown) as Root;
  // What follows the language of a code block would be lost in HTML, and with it the caption
  for (const el of elementsIn([tree])) {
    const meta = (el.data as { meta?: string } | undefined)?.meta;
    const title = meta && /\btitle="([^"]*)"/.exec(meta)?.[1];
    if (title) el.properties = { ...el.properties, dataTitle: title };
  }
  return (htmlToHast(hastToHtml(tree as Parameters<typeof hastToHtml>[0]), { fragment: true }) as Root).children;
}

/**
 * What stands between `<!-- tabs: Label -->` and `<!-- /tabs -->` becomes one element with a `<section>` for each tab,
 * which starts with a heading. GitHub shows the headings one below the other.
 */
function groupTabs(nodes: RootContent[]): RootContent[] {
  const out: RootContent[] = [];
  let group: Element | undefined;
  for (const node of nodes) {
    const marker = node.type === "comment" ? node.value.trim() : "";
    const label = /^tabs:\s*(.+)$/.exec(marker)?.[1];
    if (label) {
      if (group) throw new Error(`"<!-- ${marker} -->" stands inside other tabs`);
      group = { type: "element", tagName: TABS, properties: { ariaLabel: label }, children: [] };
      out.push(group);
    } else if (marker === "/tabs") {
      if (!group?.children.length) throw new Error('"<!-- /tabs -->" has no tabs before it');
      group = undefined;
    } else if (!group) out.push(node);
    else if (isElement(node, "h2", "h3")) group.children.push({ type: "element", tagName: "section", properties: {}, children: [node] });
    else if (group.children.length) (group.children.at(-1) as Element).children.push(node as ElementContent);
    else if (!isBlank(node)) throw new Error("Tabs start with a heading");
  }
  if (group) throw new Error('"<!-- /tabs -->" is missing');
  return out;
}

function outline(nodes: RootContent[]) {
  const slugger = new Slugger();
  const headings: Heading[] = [];
  const ids = new Set<string>();
  for (const el of elementsIn(nodes)) {
    const own = el.properties.id ?? el.properties.name;
    if (own) ids.add(String(own));
    if (!/^h[1-6]$/.test(el.tagName) || el.properties.id) continue;
    const text = textOf(el).trim();
    const id = slugger.slug(text);
    el.properties = { ...el.properties, id };
    ids.add(id);
    headings.push({ depth: Number(el.tagName[1]), id, text, code: [...elementsIn(el.children)].some((child) => child.tagName === "code") });
  }
  return { headings, ids };
}

/** "Name (Note)" of a tab */
export function splitTab(text: string) {
  const [, name, note] = /^(.*?)(?:\s*\(([^()]+)\))?$/.exec(text)!;
  return { name, note };
}

export const idsOf = (markdown: string) => outline(treeOf(markdown)).ids;

/** The line at the top of a file that links to its translations, such as `plugin-api.zh.md`: they aren't on the site */
const isLanguages = (node: RootContent) => isElement(node, "p") && [...elementsIn([node])].some((el) => el.tagName === "a" && /^[^/:]+\.[a-z]{2}\.md$/.test(String(el.properties.href)));

export function parse(markdown: string): Parsed {
  const nodes = groupTabs(treeOf(markdown));
  const { headings, ids } = outline(nodes);
  const inTabs = new Set(nodes.filter((node) => isElement(node, TABS)).flatMap((node) => (node as Element).children.map((tab) => String(((tab as Element).children[0] as Element).properties.id))));
  for (const heading of headings) if (inTabs.has(heading.id)) Object.assign(heading, { tab: true, text: splitTab(heading.text).name });
  const body = nodes.filter((node) => !isBlank(node));
  const title = isElement(body[0], "h1") ? (body.shift() as Element) : undefined;
  if (body[0] && isLanguages(body[0])) body.shift();
  const intro = title && isElement(body[0], "p") ? (body.shift() as Element).children : [];
  return { titleId: title && String(title.properties.id), intro, body, headings: headings.slice(title ? 1 : 0), ids };
}
