// The `app` code blocks of the docs: parts of the app to try out, described in YAML. render.ts draws them, and the script
// in components/docs/QuickAddDemos.astro makes them work
import type { Element, ElementContent, Properties } from "hast";
import { parse } from "yaml";
import { TEXTS } from "../i18n";
import { LANGUAGES, readQuickAdd } from "../quickAdd";

type Language = (typeof LANGUAGES)[number]["id"];

export interface QuickAddDemo {
  text: string;
  examples: string[];
  /** The parts that are switched off at first, such as `due` */
  keep: string[];
  languages: Language[];
  /** The title before, for a title that is edited */
  title?: string;
}

const texts = (value: unknown) => Array.isArray(value) && value.every((entry) => typeof entry === "string");
const KEYS: Record<string, (value: unknown) => boolean> = {
  text: (value) => typeof value === "string",
  title: (value) => typeof value === "string",
  examples: texts,
  keep: texts,
  languages: (value) => texts(value) && (value as string[]).every((id) => LANGUAGES.some((language) => language.id === id)),
};

/** Reads a block, and throws if it says something that has no effect */
export function readApp(source: string): QuickAddDemo {
  const { part, ...fields } = (parse(source) ?? {}) as Record<string, unknown>;
  if (part !== "quick-add") throw new Error(`an "app" block has no part "${part}", only "quick-add"`);
  for (const [key, value] of Object.entries(fields)) {
    if (!(key in KEYS)) throw new Error(`an "app" block has no "${key}", only ${Object.keys(KEYS).join(", ")}`);
    if (!KEYS[key](value)) throw new Error(`"${key}" of an "app" block has the wrong value`);
  }
  if (!fields.text) throw new Error('an "app" block needs a "text"');
  const demo = { examples: [], keep: [], languages: ["en"], ...fields } as unknown as QuickAddDemo;
  const parts = readDemo(demo).chips.map((chip) => chip.part as string);
  const unknown = demo.keep.find((name) => !parts.includes(name));
  if (unknown) throw new Error(`"keep" of an "app" block names "${unknown}", but its text only has ${parts.join(", ")}`);
  return demo;
}

const readDemo = ({ text, languages, title, keep }: QuickAddDemo) =>
  readQuickAdd(text, "en", TEXTS.en.quickAdd.chips, { input: languages, from: title, off: new Set(keep) as never });

const h = (tagName: string, properties: Properties, ...children: (ElementContent | string)[]): Element => ({
  type: "element",
  tagName,
  properties,
  children: children.map((child) => (typeof child === "string" ? { type: "text", value: child } : child)),
});

/** The box as the build draws it, so that nothing jumps when the script takes over */
// @tg: implements:: [[decisions#Parts of the app in the docs]]
export function drawApp(demo: QuickAddDemo, id: string): Element {
  const t = TEXTS.en.docs.demo;
  const { chips, line } = readDemo(demo);
  const tries = demo.examples.length ? [demo.text, ...demo.examples] : [];
  const examples = h(
    "div",
    { className: ["part"] },
    h("span", {}, t.examples),
    h("div", { className: ["row"] }, ...tries.map((text, i) => h("button", { type: "button", className: ["try"], ariaPressed: String(!i) }, text))),
  );
  return h(
    "div",
    { className: ["quick-add"], role: "group", ariaLabel: t.label, dataDemo: JSON.stringify(demo) },
    ...(tries.length ? [examples] : []),
    h(
      "div",
      { className: ["part"] },
      h("label", { htmlFor: [id] }, demo.title === undefined ? t.input : t.title),
      ...(demo.title === undefined ? [] : [h("p", {}, t.before.replace("{}", () => demo.title!))]),
      h("input", { id, type: "text", value: demo.text, maxLength: 200, autoComplete: ["off"] }),
      h(
        "div",
        { className: ["row", "chips"] },
        ...chips.map(({ part, text }) => {
          const on = !demo.keep.includes(part);
          return h("button", { type: "button", className: ["chip"], ariaPressed: String(on), title: on ? t.keep : t.use }, h("span", {}, text));
        }),
      ),
    ),
    h("div", { className: ["part"] }, h("span", {}, t.file), h("code", { ariaLive: "polite" }, line)),
  );
}
