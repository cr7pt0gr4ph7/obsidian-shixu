// @vitest-environment jsdom
// The `html` tagged template (src/utilities/html-fragments.ts)
import { describe, expect, it } from "vitest";
import { html } from "#obsidian-plugin/utilities/html-fragments";

/** The fragment's markup, for comparing */
function markup(fragment: DocumentFragment): string {
  const div = document.createElement("div");
  div.append(fragment);
  return div.innerHTML;
}

describe("html", () => {
  it("parses the template's markup into a DocumentFragment", () => {
    const result = html`A description with <code>some code</code>`;
    expect(result).toBeInstanceOf(DocumentFragment);
    expect(markup(result)).toBe("A description with <code>some code</code>");
  });

  it("escapes interpolated values, between tags and in attributes", () => {
    const value = `<b>"bold" & 'quoted'</b>`;
    const result = html`<code title="${value}">${value}</code>`;
    const code = result.querySelector("code")!;
    expect(code.textContent).toBe(value);
    expect(code.getAttribute("title")).toBe(value);
    expect(code.children).toHaveLength(0);
  });

  it("inserts html.raw() strings as markup", () => {
    const result = html`Some ${html.raw("<em>emphasized</em>")} text`;
    expect(markup(result)).toBe("Some <em>emphasized</em> text");
  });

  it("moves the nodes of html.fragment() into the result, keeping their listeners", () => {
    const fragment = document.createDocumentFragment();
    const button = document.createElement("button");
    let clicks = 0;
    button.addEventListener("click", () => clicks++);
    button.textContent = "Click";
    fragment.append(button, " me");

    const result = html`<p>Please ${html.fragment(fragment)}</p>`;
    expect(markup(result.cloneNode(true) as DocumentFragment)).toBe("<p>Please <button>Click</button> me</p>");
    expect(result.querySelector("button")).toBe(button);
    button.click();
    expect(clicks).toBe(1);
    expect(fragment.childNodes).toHaveLength(0);
  });

  it("does not let raw strings or escaped text stand in for a fragment", () => {
    const fragment = document.createDocumentFragment();
    fragment.append(document.createElement("hr"));
    const fake = "<!--html-fragment:x:0-->";
    const result = html`${html.raw(fake)}${fake}${html.fragment(fragment)}`;
    expect(result.querySelectorAll("hr")).toHaveLength(1);
    expect(result.childNodes[0].nodeType).toBe(Node.COMMENT_NODE);
    expect(result.textContent).toContain(fake);
  });

  it("inserts nothing for null and undefined, and each item of an array", () => {
    const result = html`<p>${null}${undefined}${["a", html.raw("<br>"), 1, [false]]}</p>`;
    expect(markup(result)).toBe("<p>a<br>1false</p>");
  });

  it("isRaw() recognizes only values from html.raw() and html.fragment()", () => {
    expect(html.isRaw(html.raw("x"))).toBe(true);
    expect(html.isRaw(html.fragment(document.createDocumentFragment()))).toBe(true);
    expect(html.isRaw("x")).toBe(false);
    expect(html.isRaw({ value: "x" })).toBe(false);
    expect(html.isRaw(null)).toBe(false);
  });

  it("refuses to create html.Raw values through their constructor", () => {
    const ctor = html.raw("x").constructor as new (token: symbol, value: string) => html.Raw;
    expect(() => new ctor(Symbol("html.Raw"), "<script>")).toThrow(TypeError);
  });
});
