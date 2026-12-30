// @vitest-environment jsdom
// Renders the "screenshots" of the website (docs/website/src/screens) with the components of the plugin:
// `pnpm website:screens`. Not a test: vitest.website.config.mts runs it in the setup of the UI tests, which boots the
// plugin without Obsidian.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { afterAll, test } from "vitest";
import * as lucide from "lucide";
import compiledCss from "../../src/styles/main.scss?inline";
import { iconRegistry } from "../obsidian-stub";
import { setup } from "../ui/harness";
import { trimCss } from "./trim-css";

const WEBSITE = join(import.meta.dirname, "../../../../docs/website");
const VAULT = join(WEBSITE, "example-vault");
const OUT = join(WEBSITE, "src/screens");
const NOW = "2026-12-30T15:10";
const SVG = "http://www.w3.org/2000/svg";

const files = Object.fromEntries(
  readdirSync(VAULT, { recursive: true, withFileTypes: true })
    .filter((f) => f.isFile() && f.name.endsWith(".md"))
    .map((f) => join(f.parentPath, f.name))
    .map((path) => [relative(VAULT, path), readFileSync(path, "utf8")])
);
const rawData = JSON.parse(readFileSync(join(VAULT, ".obsidian/plugins/quiet-tasks/data.json"), "utf8"));

interface Screen {
  name: string;
  /** Commands of the plugin that open the view */
  commands: string[];
  /** The steps the header is collapsed by at the width of the picture. The plugin measures this, jsdom has no layout. */
  header?: string[];
  /** Leaves out what the picture doesn't show, and stands in for scrolling, which plain HTML can't do */
  crop?: (root: HTMLElement) => void;
}

const remove = (root: HTMLElement, selector: string) => root.querySelectorAll(selector).forEach((el) => el.remove());
const SIDEBAR = ".qx-rail, .qx-rail-resizer";

/** Leaves out the items after the first `count` that match `selector` */
const keepFirst = (root: HTMLElement, selector: string, count: number) =>
  [...root.querySelectorAll(selector)].slice(count).forEach((el) => el.remove());

/** Leaves only `selector` and the elements around it */
function keepOnly(root: HTMLElement, selector: string) {
  for (let el = root.querySelector(selector)!; el !== root; el = el.parentElement!) el.parentElement!.replaceChildren(el);
}

// @tg: implements:: [[decisions#Website screens rendered by the plugin]]
const SCREENS: Screen[] = [
  {
    name: "my-day",
    commands: ["open-day", "view-toggle-hide-completed"],
    header: ["qx-cmp-btns", "qx-cmp-span"],
    crop: (root) => {
      keepFirst(root, ".qx-day-card", 2);
      keepFirst(root, ".qx-day-card:last-child .qx-task", 3);
    },
  },
  {
    name: "week-list",
    commands: ["open-week", "view-toggle-hide-completed"],
    header: ["qx-cmp-btns", "qx-cmp-span", "qx-cmp-exit", "qx-cmp-more"],
    crop: (root) => {
      remove(root, SIDEBAR);
      // Scrolled to today
      for (const card of [...root.querySelectorAll(".qx-day-card")].slice(0, 2)) card.remove();
      keepFirst(root, ".qx-day-card", 2);
      keepFirst(root, ".qx-day-card:last-child .qx-task", 3);
    },
  },
  {
    name: "week-board",
    commands: ["open-week", "view-switch-layout"],
    crop: (root) => {
      remove(root, `${SIDEBAR}, .qx-tlb-strip-label, .qx-tlb-strip, .qx-tlb-below`);
      // Scrolled to the working hours
      let hour = "";
      for (const cell of root.querySelectorAll(".qx-tlb-label, .qx-tlb-cell")) {
        if (cell.matches(".qx-tlb-label")) hour = cell.textContent!.trim();
        if (hour < "08:00" || hour > "20:00") cell.remove();
      }
    },
  },
  {
    name: "matrix",
    commands: ["open-quadrant", "view-toggle-hide-completed"],
    crop: (root) => {
      remove(root, `${SIDEBAR}, .qx-header, .qx-filterbar-overlay`);
      for (const card of root.querySelectorAll<HTMLElement>(".qx-quad-card")) keepFirst(card, ".qx-task", 4);
    },
  },
  { name: "month", commands: ["open-month"], crop: (root) => keepOnly(root, ".qx-hm-panel") },
  { name: "what-now", commands: ["open-day", "open-what-now"], crop: (root) => keepOnly(root, ".qx-whatnow") },
];

/** Draws the icon that the Obsidian of the tests only notes in `data-icon` */
function drawIcon(el: Element) {
  const id = el.getAttribute("data-icon")!;
  const svg = document.createElementNS(SVG, "svg");
  svg.setAttribute("class", "svg-icon");
  svg.setAttribute("viewBox", "0 0 24 24");
  if (iconRegistry.has(id)) {
    const box = document.createElement("div");
    box.innerHTML = iconRegistry.get(id)!;
    const drawn = box.firstElementChild!;
    if (drawn.tagName.toLowerCase() === "svg") {
      svg.setAttribute("viewBox", drawn.getAttribute("viewBox")!);
      svg.append(...drawn.childNodes);
    } else {
      svg.setAttribute("viewBox", "0 0 100 100");
      svg.append(...box.childNodes);
    }
  } else {
    const name = id.replace(/(^|-)([a-z0-9])/g, (_, __, c: string) => c.toUpperCase());
    const shapes = (lucide as unknown as Record<string, [string, Record<string, string>][]>)[name];
    if (!shapes) throw new Error(`No icon named "${id}"`);
    for (const [tag, attributes] of shapes) {
      const shape = document.createElementNS(SVG, tag);
      for (const [key, value] of Object.entries(attributes)) if (key !== "key") shape.setAttribute(key, String(value));
      svg.append(shape);
    }
  }
  el.replaceChildren(svg);
}

/** Leaves what a picture needs: elements, classes, styles and drawings */
function clean(root: HTMLElement) {
  const comments = document.createTreeWalker(root, NodeFilter.SHOW_COMMENT);
  const found: Node[] = [];
  while (comments.nextNode()) found.push(comments.currentNode);
  for (const comment of found) comment.parentNode!.removeChild(comment);
  root.normalize();

  remove(root, ".qx-hidden, .is-hidden, .qx-mobile-menu-btn, .qx-mobile-search-btn, .qx-search-clear, input[type=date]");
  for (const el of [root, ...root.querySelectorAll("*")]) {
    for (const { name } of [...el.attributes]) {
      // Some labels are drawn from an attribute
      if (compiledCss.includes(`attr(${name})`)) continue;
      if (/^(id|role|title|draggable|tabindex|for|name|aria-.*|data-.*)$/.test(name)) el.removeAttribute(name);
    }
    if (el.getAttribute("style") === "content-visibility: visible;") el.removeAttribute("style");
    if (el.hasAttribute("class")) el.setAttribute("class", el.getAttribute("class")!.trim().replace(/\s+/g, " "));
    // The picture isn't operated, so the Tab key passes over it
    if (el.matches("button, input, textarea, select, a")) el.setAttribute("tabindex", "-1");
  }
}

const rendered: Element[] = [];

test.each(SCREENS)("$name", async ({ name, commands, header, crop }) => {
  const h = await setup({ files, rawData: structuredClone(rawData), now: NOW, width: 1440 });
  for (const command of commands) await h.runCommand(command);
  const root = h.root.cloneNode(true) as HTMLElement;
  root.querySelector(".qx-header")?.classList.add(...(header ?? []));
  crop?.(root);
  for (const el of root.querySelectorAll("[data-icon]")) drawIcon(el);
  clean(root);
  mkdirSync(OUT, { recursive: true });
  writeFileSync(join(OUT, `${name}.html`), `${root.outerHTML}\n`);
  rendered.push(root);
});

afterAll(() => {
  if (rendered.length < SCREENS.length) return;
  writeFileSync(join(OUT, "plugin.css"), trimCss(compiledCss, rendered));
});
