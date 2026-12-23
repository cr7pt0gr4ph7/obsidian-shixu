// The `html` tagged template: builds a DocumentFragment from HTML markup, escaping interpolated values

/** Only this module can create raw HTML values: the constructor checks for it */
const RAW_TOKEN = Symbol("html.Raw");

/** Markup inserted as-is by the `html` tag: an HTML string or a DocumentFragment (not exported, see `html.raw`) */
class RawHtml {
  /** Private, so that no other object type checks as `html.Raw` */
  private readonly value: string | DocumentFragment;

  constructor(token: symbol, value: string | DocumentFragment) {
    if (token !== RAW_TOKEN) throw new TypeError("html.Raw values are created with html.raw() or html.fragment()");
    this.value = value;
  }

  static unwrap(raw: RawHtml): string | DocumentFragment {
    return raw.value;
  }
}

const ESCAPES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

/** Text escaped for HTML, safe both between tags and inside quoted attribute values */
function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (c) => ESCAPES[c]);
}

/** Parses HTML markup into a DocumentFragment, through a template element so that scripts don't run */
function htmlToFragment(markup: string): DocumentFragment {
  const template = document.createElement("template");
  template.innerHTML = markup.trim();
  return template.content;
}

/** Comment marking where the n-th interpolated fragment goes; the nonce keeps raw strings from faking one */
function slotComment(nonce: string, n: number): string {
  return `<!--html-fragment:${nonce}:${n}-->`;
}

/** The markup for one interpolated value; fragments are collected in `fragments` and stand in as comments */
function interpolate(value: unknown, nonce: string, fragments: DocumentFragment[]): string {
  if (value == null) return "";
  if (Array.isArray(value)) return value.map((v) => interpolate(v, nonce, fragments)).join("");
  if (value instanceof RawHtml) {
    const raw = RawHtml.unwrap(value);
    if (typeof raw === "string") return raw;
    fragments.push(raw);
    return slotComment(nonce, fragments.length - 1);
  }
  return escapeHtml(String(value));
}

/**
 * Builds a DocumentFragment from a template literal of HTML markup, e.g. for a setting's description:
 *
 * ```ts
 * html`Saved in <code>${folder}</code>. ${html.fragment(link)}`
 * ```
 *
 * Interpolated values are escaped, so they show as text, except `html.Raw` values from `html.raw()` (inserted as
 * markup) and `html.fragment()` (whose nodes are moved into the result, keeping their event listeners). `null` and
 * `undefined` insert nothing, and arrays insert each of their items. Fragments can only stand between tags, not inside
 * an attribute value.
 */
export function html(strings: TemplateStringsArray, ...values: unknown[]): DocumentFragment {
  const nonce = Math.random().toString(36).slice(2);
  const fragments: DocumentFragment[] = [];
  let markup = strings[0];
  values.forEach((value, i) => {
    markup += interpolate(value, nonce, fragments) + strings[i + 1];
  });
  const result = htmlToFragment(markup);
  if (fragments.length > 0) {
    const slots = new Map<string, Comment>();
    const walker = document.createTreeWalker(result, NodeFilter.SHOW_COMMENT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) slots.set(`<!--${node.nodeValue}-->`, node as Comment);
    fragments.forEach((fragment, n) => slots.get(slotComment(nonce, n))?.replaceWith(fragment));
  }
  return result;
}

export namespace html {
  /** Markup that the `html` tag inserts as-is; created only by `html.raw()` and `html.fragment()` */
  export type Raw = RawHtml;

  /** Marks an HTML string to be inserted as markup instead of escaped text; never pass untrusted text */
  export function raw(value: string): Raw {
    return new RawHtml(RAW_TOKEN, value);
  }

  /** Marks a DocumentFragment to be inserted into the result; its nodes are moved there, so use it only once */
  export function fragment(value: DocumentFragment): Raw {
    return new RawHtml(RAW_TOKEN, value);
  }

  /** Whether a value was created by `html.raw()` or `html.fragment()` */
  export function isRaw(obj: unknown): obj is Raw {
    return obj instanceof RawHtml;
  }
}
