// Colors the code of the docs while the site is built. styles/docs.css has the colors
import type { ElementContent } from "hast";
import { createHighlighterCoreSync } from "shiki/core";
import { createJavaScriptRegexEngine } from "shiki/engine/javascript";
import typescript from "shiki/langs/typescript.mjs";

const LANGUAGES = new Set(["ts", "js"]);

// The highlighter only gives colors, so each kind of code has a color that stands for it
const KINDS: Record<string, string> = { "#000001": "comment", "#000002": "keyword", "#000003": "string", "#000004": "type" };
const PLAIN = "#000000";

const highlighter = createHighlighterCoreSync({
  engine: createJavaScriptRegexEngine(),
  langs: [typescript],
  themes: [
    {
      name: "kinds",
      type: "dark",
      fg: PLAIN,
      bg: "#ffffff",
      settings: [
        { scope: ["comment", "punctuation.definition.comment"], settings: { foreground: "#000001" } },
        { scope: ["keyword", "storage", "constant.language", "variable.language"], settings: { foreground: "#000002" } },
        { scope: ["string", "punctuation.definition.string", "constant.numeric"], settings: { foreground: "#000003" } },
        { scope: ["entity.name.type", "support.type", "support.class", "entity.other.inherited-class"], settings: { foreground: "#000004" } },
        // Signs such as `=`, `|` and `=>` stay plain, and so does code inside a text
        { scope: ["keyword.operator", "storage.type.function.arrow", "meta.template.expression", "punctuation.definition.template-expression", "support.type.object.module"], settings: { foreground: PLAIN } },
        { scope: ["keyword.operator.new", "keyword.operator.expression"], settings: { foreground: "#000002" } },
      ],
    },
  ],
});

/** The parts of the code with their kind; undefined for a language that isn't colored */
export function kindsOf(code: string, language: string): { text: string; kind?: string }[] | undefined {
  if (!LANGUAGES.has(language)) return;
  const lines = highlighter.codeToTokensBase(code, { lang: "typescript", theme: "kinds" });
  return lines.flatMap((line, i) => [...(i ? [{ text: "\n" }] : []), ...line.map(({ content, color }) => ({ text: content, kind: KINDS[color?.toLowerCase() ?? ""] }))]);
}

export const highlight = (code: string, language: string): ElementContent[] =>
  (kindsOf(code, language) ?? [{ text: code }]).map(({ text, kind }) => {
    const value: ElementContent = { type: "text", value: text };
    return kind ? { type: "element", tagName: "span", properties: { className: [`code-${kind}`] }, children: [value] } : value;
  });
