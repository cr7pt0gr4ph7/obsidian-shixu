// Browser APIs that jsdom lacks (matchMedia, clipboard, scrollIntoView, CSS.escape, requestAnimationFrame), installed once
// per UI test file. Obsidian's own additions to elements come with its module (packages/obsidian-browser/src/dom.ts)

// Compiled by Vite once per run, not in every test file: Sass takes about a second
import compiledCss from "../../src/styles/main.scss?inline";

let installed = false;

/** Coarse pointer (touch device) emulation for `(pointer: coarse)`, and `(prefers-reduced-motion: reduce)` */
export const media = { coarse: false, width: 1200, reducedMotion: true };

/** What the plugin wrote to the clipboard; set `failing` to make writes reject, `unreadable` to make reads reject */
export const clipboard = { text: "" as string | null, failing: false, unreadable: false };

/**
 * `matchMedia` answering from this module's `media`. `matches` is live, as on a real MediaQueryList: the plugin keeps
 * the list it got and reads it again later.
 */
function matchMedia(q: string) {
  return {
    get matches() {
      return /pointer:\s*coarse/.test(q) ? media.coarse : /prefers-reduced-motion:\s*reduce/.test(q) ? media.reducedMotion : /max-width:\s*(\d+)px/.test(q) ? media.width <= Number(/max-width:\s*(\d+)px/.exec(q)![1]) : false;
    },
    media: q,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
  };
}

export function installDom() {
  // Every time: a test that imports a fresh copy of the harness (after `vi.resetModules()`) installs that copy's
  // `matchMedia`, and the file's own harness must take it back, or its `media` settings would be ignored
  (window as any).matchMedia = matchMedia;
  if (installed) return;
  installed = true;
  // Like a browser (and unlike jsdom), fire "change" when a text field loses focus with a value
  // different from the one it had when it was focused or last changed.
  const isTextField = (el: EventTarget | null): el is HTMLInputElement | HTMLTextAreaElement =>
    el instanceof HTMLTextAreaElement ||
    (el instanceof HTMLInputElement && !["checkbox", "radio", "button", "submit", "file"].includes(el.type));
  const committed = new WeakMap<Element, string>();
  document.addEventListener("focusin", (ev) => {
    if (isTextField(ev.target)) committed.set(ev.target, ev.target.value);
  }, true);
  document.addEventListener("change", (ev) => {
    if (isTextField(ev.target)) committed.set(ev.target, ev.target.value);
  }, true);
  document.addEventListener("focusout", (ev) => {
    const el = ev.target;
    if (!isTextField(el) || !committed.has(el)) return;
    const before = committed.get(el);
    committed.delete(el);
    if (before !== el.value) el.dispatchEvent(new Event("change", { bubbles: true }));
  }, true);

  const E = Element.prototype as any;
  E.scrollIntoView = function () {};
  E.scrollTo = function (opts: { top?: number; left?: number }) {
    if (opts?.top !== undefined) this.scrollTop = opts.top;
  };
  if (!E.setPointerCapture) {
    E.setPointerCapture = function () {};
    E.releasePointerCapture = function () {};
    E.hasPointerCapture = function () {
      return false;
    };
  }

  const w = window as any;
  if (!w.CSS) w.CSS = {};
  if (!w.CSS.escape) w.CSS.escape = (s: string) => String(s).replace(/(["\\\]\[#.:>+~*^$|=!'(){}\s/])/g, "\\$1");
  globalThis.CSS = w.CSS;
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: {
      writeText: async (t: string) => {
        if (clipboard.failing) throw new Error("clipboard unavailable");
        clipboard.text = t;
      },
      readText: async () => {
        if (clipboard.unreadable) throw new Error("clipboard unavailable");
        return clipboard.text ?? "";
      },
    },
  });
  if (!w.requestAnimationFrame) {
    w.requestAnimationFrame = (cb: FrameRequestCallback) => setTimeout(() => cb(Date.now()), 16);
    w.cancelAnimationFrame = (id: number) => clearTimeout(id);
  }
}

/** The plugin's stylesheet with each `@media (max-width: Npx)` block kept (unwrapped) when `width` ≤ N, else dropped */
function cssForWidth(width: number): string {
  const css = compiledCss;
  let out = "";
  let pos = 0;
  const re = /@media\s*\(max-width:\s*(\d+)px\)\s*\{/g;
  for (let m = re.exec(css); m; m = re.exec(css)) {
    let depth = 1;
    let i = re.lastIndex;
    while (depth) {
      if (css[i] === "{") depth++;
      else if (css[i] === "}") depth--;
      i++;
    }
    out += css.slice(pos, m.index);
    if (width <= Number(m[1])) out += css.slice(re.lastIndex, i - 1);
    pos = re.lastIndex = i;
  }
  return out + css.slice(pos);
}

/**
 * Emulate a view `width` pixels wide: `matchMedia("(max-width: …)")` answers for it, and the plugin's stylesheet is
 * loaded with its width media queries resolved, so `getComputedStyle` shows the phone or desktop layout.
 * `null` removes the stylesheet (the default: most tests don't need styles).
 */
export function setViewWidth(width: number | null) {
  media.width = width ?? 1200;
  document.getElementById("qx-test-styles")?.remove();
  if (width === null) return;
  const style = document.createElement("style");
  style.id = "qx-test-styles";
  style.textContent = cssForWidth(width);
  document.head.appendChild(style);
}
