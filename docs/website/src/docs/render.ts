// Turns the content of a Markdown file into the HTML of its page. styles/docs.css has the look
import type { ImageMetadata } from "astro";
import { getImage } from "astro:assets";
import type { Element, ElementContent, Properties, RootContent } from "hast";
import { posix } from "node:path";
import { hastToHtml } from "satteri";
import { drawApp, readApp } from "./app";
import { highlight } from "./highlight";
import { contentOf, resolveLink } from "./index";
import { elementsIn, isBlank, isElement, splitTab, TABS, textOf } from "./parse";

const images = import.meta.glob<ImageMetadata>("../../../images/**/*.{png,jpg,jpeg,webp,avif,gif,svg}", { import: "default", eager: true });

const h = (tagName: string, properties: Properties, children: ElementContent[] = []): Element => ({ type: "element", tagName, properties, children });
const only = (el: Element) => {
  const children = el.children.filter((child) => !isBlank(child));
  return children.length === 1 ? children[0] : undefined;
};
const toHtml = (nodes: RootContent[]) => hastToHtml(nodes as Parameters<typeof hastToHtml>[0]);

/** Code up to this length stays on one line. Two such columns fit a phone */
const SHORT_CODE = 16;

const rowsOf = (table: Element) =>
  [...elementsIn(table.children)].filter((row) => row.tagName === "tr").map((row) => row.children.filter((cell) => isElement(cell, "th", "td")));

/** All tables with two columns are of one kind, wider ones are if they have the same headings */
const kind = ([head]: Element[][]) => (head.length > 2 ? head.map((cell) => textOf(cell).trim()).join("|") : "narrow");

/** How much of the width each column gets, relative to the others */
function columnShares(rows: Element[][]): number[] {
  const wide = rows[0].length > 2;
  // The longest text of a column says how much of the width it gets. A long text can wrap, so it only counts up to a limit.
  // In a wide table, names in code count more: their letters are wider, and they are easier to read on one line
  const weight = (cell: Element) => textOf(cell).length * (wide && isElement(only(cell), "code") ? 1.5 : 1);
  return rows[0].map((_, i) => 3 + Math.min(wide ? 45 : 60, Math.max(8, ...rows.map((row) => (row[i] ? weight(row[i]) : 0)))));
}

// @tg: implements:: [[decisions#Website docs from the Markdown files]]
export async function renderDoc(file: string) {
  const { titleId, intro, body, headings } = contentOf(file);
  const problems: string[] = [];
  const pictures = new Map<string, Properties>();
  for (const { tagName, properties } of elementsIn([...intro, ...body])) {
    if (tagName !== "img" || pictures.has(String(properties.src))) continue;
    try {
      pictures.set(String(properties.src), await picture(String(properties.src)));
    } catch (error) {
      problems.push((error as Error).message);
    }
  }
  let buttons = 0;
  let demos = 0;

  function link(el: Element): Element {
    try {
      return h("a", { ...el.properties, href: resolveLink(String(el.properties.href), file) }, el.children.map(change));
    } catch (error) {
      problems.push((error as Error).message);
      return el;
    }
  }

  /** `> **Title** text` */
  function callout(quote: Element): Element | undefined {
    const [first, ...rest] = quote.children.filter((child) => !isBlank(child));
    if (!isElement(first, "p") || !isElement(first.children[0], "strong")) return;
    const [title, ...words] = first.children;
    const text = words.some((word) => !isBlank(word)) ? [h("p", {}, words.map(change))] : [];
    return h("div", { className: ["callout"], role: "note" }, [h("p", { className: ["callout-title"] }, (title as Element).children.map(change)), ...text, ...rest.map(change)]);
  }

  /** `**[Text](address)**` as a paragraph of its own */
  function button(paragraph: Element): Element | undefined {
    const strong = only(paragraph);
    const anchor = isElement(strong, "strong") ? only(strong) : undefined;
    if (!isElement(anchor, "a")) return;
    const { properties, children } = link(anchor);
    return h("p", {}, [h("a", { ...properties, className: buttons++ ? ["button", "button-outline"] : ["button"] }, children)]);
  }

  /** Part of a cell: `<pre>` stands by itself, other text is a paragraph */
  function paragraph(nodes: ElementContent[]): Element {
    const [first, ...rest] = nodes.filter((node) => !isBlank(node));
    return isElement(first, "pre") && !rest.length ? code(first) : h("p", {}, nodes.map(change));
  }

  /** A cell with several paragraphs has `<br><br>` between them */
  function cell(el: Element): Element | undefined {
    const parts: ElementContent[][] = [[]];
    const nodes = el.children;
    for (let i = 0; i < nodes.length; i++) {
      let next = i + 1;
      while (next < nodes.length && isBlank(nodes[next])) next++;
      if (isElement(nodes[i], "br") && isElement(nodes[next], "br")) {
        parts.push([]);
        i = next;
      } else parts.at(-1)!.push(nodes[i]);
    }
    if (parts.length > 1) return h(el.tagName, el.properties, parts.map(paragraph));
  }

  // Tables of the same kind have the same columns, so that they line up below each other
  const shares = new Map<string, number[]>();
  for (const el of elementsIn(body)) {
    if (el.tagName !== "table") continue;
    const rows = rowsOf(el);
    const same = shares.get(kind(rows));
    shares.set(kind(rows), columnShares(rows).map((share, i) => Math.max(share, same?.[i] ?? 0)));
  }

  function table(el: Element): Element {
    const rows = rowsOf(el);
    const wide = rows[0].length > 2;
    const share = shares.get(kind(rows))!;
    const sum = share.reduce((a, b) => a + b);
    const columns = h("colgroup", {}, share.map((part) => h("col", { style: `width:${((part / sum) * 100).toFixed(1)}%` })));
    const label = `Table: ${rows[0].map((cell) => textOf(cell).trim()).filter(Boolean).join(", ")}`;
    return h("div", { className: ["table", ...(wide ? ["table-wide"] : [])], tabIndex: 0, role: "region", ariaLabel: label }, [h("table", {}, [columns, ...el.children.map(change)])]);
  }

  /** A code block. One in a table cell is written as HTML, with `<br>` between the lines, `→` for a tab and `·` for a space */
  function code(pre: Element): Element {
    const block = only(pre);
    if (!isElement(block, "code")) return h("figure", { className: ["code"] }, [h("pre", { tabIndex: 0 }, [h("code", {}, pre.children.flatMap(spaces))])]);
    const text = textOf(pre).replace(/\n$/, "");
    const classes = [block.properties.className].flat().map(String);
    if (classes.includes("language-app")) return app(text) ?? pre;
    const title = block.properties.dataTitle;
    const language = classes.find((name) => name.startsWith("language-"))?.slice("language-".length) ?? "";
    const lines = h("pre", { tabIndex: 0 }, [h("code", {}, highlight(text, language))]);
    return h("figure", { className: ["code"] }, title ? [h("figcaption", {}, [{ type: "text", value: String(title) }]), lines] : [lines]);
  }

  function spaces(node: ElementContent): ElementContent[] {
    if (isElement(node, "br")) return [{ type: "text", value: "\n" }];
    return textOf(node)
      .split(/(→ *|·+)/)
      .map((part, i) => (i % 2 ? h("span", { className: ["space"] }, [{ type: "text", value: part }]) : { type: "text", value: part }));
  }

  function app(source: string): Element | undefined {
    try {
      return drawApp(readApp(source), `quick-add-${++demos}`);
    } catch (error) {
      problems.push((error as Error).message);
    }
  }

  /** The heading of a tab is its name, and the note in brackets after it a chip: `## Name (Recommended)` */
  function tabs(group: Element): Element {
    const panels = group.children.map((section) => {
      const [heading, ...content] = (section as Element).children as [Element, ...ElementContent[]];
      return { id: String(heading.properties.id), heading, content, ...splitTab(textOf(heading).trim()) };
    });
    const list = panels.map(({ id, name, note }, i) =>
      h("button", { type: "button", className: ["tab"], role: "tab", id: `tab-${id}`, ariaControls: [id], ariaSelected: String(!i), tabIndex: i ? -1 : 0 }, [
        h("span", {}, [{ type: "text", value: name }]),
        ...(note ? [h("span", { className: ["tab-note"] }, [{ type: "text", value: note }])] : []),
      ]),
    );
    return h("div", { className: ["tabs"] }, [
      h("div", { className: ["tab-list"], role: "tablist", ariaLabel: group.properties.ariaLabel }, list),
      ...panels.map(({ id, heading, content }, i) =>
        h("section", { className: ["tab-panel"], role: "tabpanel", id, ariaLabelledBy: [`tab-${id}`], hidden: i > 0 }, [h(heading.tagName, { className: ["tab-title"] }, heading.children), ...content.map(change)]),
      ),
    ]);
  }

  function change<T extends RootContent>(node: T): T | Element {
    if (!isElement(node)) return node;
    let changed: Element | undefined;
    if (node.tagName === "a" && node.properties.href) changed = link(node);
    else if (node.tagName === "p") changed = button(node);
    else if (node.tagName === "blockquote") changed = callout(node);
    else if (node.tagName === "table") changed = table(node);
    else if (node.tagName === "td") changed = cell(node);
    else if (node.tagName === "pre") changed = code(node);
    else if (node.tagName === TABS) changed = tabs(node);
    else if (node.tagName === "code" && [...textOf(node)].length <= SHORT_CODE) changed = h("code", { className: ["short"] }, node.children);
    else if (node.tagName === "img") changed = h("img", { ...sized(node.properties, pictures.get(String(node.properties.src)) ?? {}) });
    return changed ?? h(node.tagName, node.properties, node.children.map(change));
  }

  const html = { intro: toHtml(intro.map(change)), body: toHtml(body.map(change)) };
  if (problems.length) throw new Error(`docs/${file} has mistakes:\n${problems.map((problem) => `  ${problem}`).join("\n")}`);

  // The names of endpoints are too long for the narrow list next to the page
  const deep = !headings.some(({ depth, code }) => depth === 3 && code);
  const contents = headings.filter(({ depth, tab }) => !tab && (depth === 2 || (deep && depth === 3)));
  return { titleId, ...html, contents, tabs: body.some((node) => isElement(node, TABS)), demos: demos > 0 };
}

/** An image of docs/images, made smaller for the web */
async function picture(src: string): Promise<Properties> {
  // Opening a page of the site contacts no other server
  if (/^([a-z][a-z\d+.-]*:|\/\/)/i.test(src)) throw new Error(`"${src}": put the image in docs/images`);
  const path = posix.normalize(decodeURIComponent(src));
  const image = images[`../../../${path}`];
  if (!image) throw new Error(`"${src}": there is no image docs/${path}`);
  const { width, height, format } = image;
  if (format === "svg" || format === "gif") return { src: image.src, width, height };
  const small = await getImage({ src: image, width: Math.min(width, 1600), format: "webp" });
  return { src: small.src, width, height };
}

/** An `<img>` with a width of its own keeps it, and its shape */
function sized(own: Properties, image: Properties): Properties {
  const width = Number(own.width) || Number(image.width);
  return { ...own, ...image, width, height: Math.round((width * Number(image.height)) / Number(image.width)), loading: "lazy", decoding: "async" };
}
