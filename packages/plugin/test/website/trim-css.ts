import postcss, { type AtRule } from "postcss";
import selectorParser from "postcss-selector-parser";

/** States a picture never has */
const DROPPED_STATES = new Set([":focus", ":focus-within", ":focus-visible", ":active", ":disabled", ":checked", ":indeterminate"]);

/**
 * Whether `selector` styles something in `roots`, now or while the pointer is over it. States and pseudo-elements are
 * left out of the comparison, since no element matches them in a page that isn't shown.
 */
function isUsed(selector: string, roots: Element[]): boolean {
  let dropped = false;
  const plain = selectorParser((parsed) => {
    parsed.walkPseudos((pseudo) => {
      // `:not(:hover)`, `:not(:focus)`: true for an element at rest
      if (pseudo.value === ":not" && /:(hover|focus|active)/.test(String(pseudo))) return void pseudo.remove();
      if (pseudo.nodes.length || pseudo.parent?.parent?.type === "pseudo") return;
      if (DROPPED_STATES.has(pseudo.value)) dropped = true;
      else if (/^::/.test(pseudo.value) || pseudo.value === ":hover") {
        // A compound of only a pseudo-element (`.a ::before`) still needs a selector
        const alone = [pseudo.prev(), pseudo.next()].every((n) => !n || n.type === "combinator");
        if (alone) pseudo.replaceWith(selectorParser.universal());
        else pseudo.remove();
      }
    });
  }).processSync(selector);
  if (dropped || plain.includes("scrollbar")) return false;
  return roots.some((root) => root.matches(plain) || root.querySelector(plain));
}

/**
 * The rules of the plugin's stylesheet `css` that style something in `roots`. The pictures are of a wide window with a
 * mouse and are scaled to the page, so rules for narrow windows and touch screens are left out.
 */
export function trimCss(css: string, roots: Element[]): string {
  const sheet = postcss.parse(css);
  sheet.walkComments((comment) => void comment.remove());
  sheet.walkAtRules("media", (media) => {
    if (/max-width|pointer: coarse|hover: none/.test(media.params)) media.remove();
  });
  sheet.walkRules((rule) => {
    if ((rule.parent as AtRule).name?.endsWith("keyframes")) return;
    const used = rule.selectors.filter((selector) => isUsed(selector, roots));
    if (used.length) rule.selectors = used;
    else rule.remove();
  });
  sheet.walkAtRules((rule) => {
    if (rule.nodes && !rule.nodes.length) rule.remove();
  });
  const rest = sheet.toString();
  sheet.walkAtRules(/keyframes$/, (frames) => {
    if (!new RegExp(`animation[^;]*\\b${frames.params}\\b`).test(rest)) frames.remove();
  });
  sheet.walkRules((rule) => void (rule.raws.before = "\n"));
  return `/* Generated from the stylesheet of the plugin by \`pnpm website:screens\`: don't edit */${sheet.toString()}\n`;
}
