// @vitest-environment jsdom
import { fireEvent, render } from "@testing-library/svelte";
import { flushSync } from "svelte";
import { beforeEach, describe, expect, it } from "vitest";
import { setLang } from "../../src/i18n";
import Header from "../../src/view/header/Header.svelte";
import { fitHeader, fitLayout, HEADER_COMPACT_CLASSES } from "../../src/view/header/fit";
import { makeContext } from "./context";

/**
 * A header stand-in with three children laid out like a wrapping flex row of the given width (or its
 * `max-width`, if smaller): each step class set on the header takes `savings[i]` pixels off the row, and
 * the phone header (the last step) always fits.
 */
function fakeHeader(width: number, content: number, savings: number[]) {
  const el = document.createElement("div");
  el.getBoundingClientRect = () => ({ width }) as DOMRect;
  const kids = [0, 1, 2].map(() => el.appendChild(document.createElement("div")));
  const rowWidth = () => content - HEADER_COMPACT_CLASSES.reduce((s, c, i) => s + (el.classList.contains(c) ? (savings[i] ?? 0) : 0), 0);
  const fits = () => el.classList.contains("sx-cmp-phone") || rowWidth() <= Math.min(width, parseFloat(el.style.maxWidth) || Infinity);
  kids.forEach((k, i) => {
    k.getClientRects = () => [{}] as unknown as DOMRectList;
    // The last child moves to a second line while the row doesn't fit
    k.getBoundingClientRect = () => {
      const top = i === 2 && !fits() ? 30 : 0;
      return { top, bottom: top + 28, height: 28 } as DOMRect;
    };
  });
  return el;
}

/** A view of the given width, holding `header` */
function fakeRoot(width: number, header: HTMLElement) {
  const root = document.createElement("div");
  Object.defineProperty(root, "clientWidth", { get: () => width });
  root.appendChild(header);
  return root;
}

const STEPS = ["sx-cmp-btns", "sx-cmp-toggle", "sx-cmp-span"];

describe("fitHeader", () => {
  it("applies no step while the header fits", () => {
    const el = fakeHeader(800, 700, [50, 50, 50]);
    expect(fitHeader(el)).toBe(0);
    expect(el.className).toBe("");
  });

  // @tg: verifies:: [[openspec:main-view#Header stays on one line#Narrow pane]]
  it("applies the steps in order until the header fits", () => {
    const el = fakeHeader(800, 880, [50, 50, 50]);
    expect(fitHeader(el)).toBe(2);
    expect([...el.classList]).toEqual(["sx-cmp-btns", "sx-cmp-toggle"]);
  });

  // @tg: verifies:: [[openspec:main-view#Header stays on one line#Very narrow pane]]
  it("shortens the day span buttons after the other steps", () => {
    const el = fakeHeader(800, 940, [50, 50, 50]);
    expect(fitHeader(el)).toBe(3);
    expect([...el.classList]).toEqual(STEPS);
  });

  // @tg: verifies:: [[openspec:main-view#Header stays on one line#Menu button before the phone header]]
  it("moves the other controls into the ⋯ menu after shortening the day spans", () => {
    const el = fakeHeader(800, 1000, [50, 50, 50, 100]);
    expect(fitHeader(el)).toBe(4);
    expect([...el.classList]).toEqual([...STEPS, "sx-cmp-more"]);
  });

  // @tg: verifies:: [[openspec:main-view#Header stays on one line#Phone header when nothing else helps]]
  it("switches to the phone header when it wraps even with all other steps", () => {
    const el = fakeHeader(800, 1000, [50, 50, 50]);
    expect(fitHeader(el)).toBe(5);
    expect([...el.classList]).toEqual([...STEPS, "sx-cmp-more", "sx-cmp-phone"]);
  });

  // @tg: verifies:: [[openspec:main-view#Header stays on one line#Wider pane]]
  it("undoes the steps once there is room again", () => {
    const el = fakeHeader(800, 1000, [50, 50, 50]);
    expect(fitHeader(el)).toBe(5);
    const wide = fakeHeader(800, 820, [50, 50, 50]);
    wide.className = el.className;
    expect(fitHeader(wide)).toBe(1);
    expect([...wide.classList]).toEqual(["sx-cmp-btns"]);
  });

  it("applies every step without measuring for a phone, and measures at a given width", () => {
    const phone = fakeHeader(800, 100, []);
    expect(fitHeader(phone, { phone: true })).toBe(5);
    const el = fakeHeader(1000, 880, [50, 50, 50]);
    expect(fitHeader(el, { width: 800 })).toBe(2);
    expect(el.style.maxWidth).toBe("");
  });
});

describe("fitLayout", () => {
  // @tg: verifies:: [[openspec:mobile#Phone layout#Phone header]]
  it("always uses the phone header and the drawer in a phone window", () => {
    const header = fakeHeader(400, 100, []);
    const root = fakeRoot(400, header);
    expect(fitLayout(root, header, 196, true)).toEqual({ level: 5, drawer: true });
    expect(root.classList).toContain("sx-rail-drawer");
  });

  // @tg: verifies:: [[openspec:mobile#Phone layout#Narrow view in a wide window]]
  it("turns the sidebar into a drawer when the view is at most 760 pixels wide and the header is the phone header", () => {
    const header = fakeHeader(504, 1000, [50, 50, 50]);
    const root = fakeRoot(700, header);
    expect(fitLayout(root, header, 196, false)).toEqual({ level: 5, drawer: true });
    expect(root.classList).toContain("sx-rail-drawer");
  });

  // @tg: verifies:: [[openspec:mobile#Phone layout#Phone header beside the sidebar]]
  it("keeps the sidebar beside the phone header in a view wider than 760 pixels", () => {
    const header = fakeHeader(800, 1000, [50, 50, 50]);
    const root = fakeRoot(1000, header);
    expect(fitLayout(root, header, 196, false)).toEqual({ level: 5, drawer: false });
    expect(root.classList).not.toContain("sx-rail-drawer");
  });

  // @tg: verifies:: [[openspec:mobile#Phone layout#Sidebar beside a header that fits]]
  it("keeps the sidebar while the header fits, however narrow the view", () => {
    const header = fakeHeader(504, 300, []);
    const root = fakeRoot(700, header);
    expect(fitLayout(root, header, 196, false)).toEqual({ level: 0, drawer: false });
  });

  // @tg: verifies:: [[openspec:mobile#Phone layout#No switching back and forth]]
  it("measures the header at its width beside the sidebar while the sidebar is a drawer", () => {
    // With the sidebar hidden the header is 700 pixels wide and its 600 pixels would fit, but beside the
    // sidebar it is only 504 pixels wide: it stays the phone header and the sidebar stays a drawer
    const header = fakeHeader(700, 600, [20, 20, 20]);
    const root = fakeRoot(700, header);
    root.classList.add("sx-rail-drawer");
    expect(fitLayout(root, header, 196, false)).toEqual({ level: 5, drawer: true });
    // Once it fits beside the sidebar, both switch back
    const roomy = fakeHeader(700, 480, []);
    const root2 = fakeRoot(700, roomy);
    root2.classList.add("sx-rail-drawer");
    expect(fitLayout(root2, roomy, 196, false)).toEqual({ level: 0, drawer: false });
    expect(root2.classList).not.toContain("sx-rail-drawer");
  });

  // @tg: verifies:: [[openspec:mobile#Phone layout#No switching back and forth]]
  it("measures the header beside the sidebar without the view's padding", () => {
    // A 732 pixel view with 16 pixels of padding on either side: beside a 150 pixel sidebar the header is 550
    // pixels wide, not 582, so its 560 pixels don't fit there and the sidebar stays a drawer
    const header = fakeHeader(700, 560, [0, 0, 0, 0]);
    const root = fakeRoot(732, header);
    root.classList.add("sx-rail-drawer");
    expect(fitLayout(root, header, 150, false)).toEqual({ level: 5, drawer: true });
    const beside = fakeHeader(550, 560, [0, 0, 0, 0]);
    expect(fitLayout(fakeRoot(732, beside), beside, 150, false)).toEqual({ level: 5, drawer: true });
  });
});

describe("Header", () => {
  beforeEach(() => setLang("en"));

  // @tg: verifies:: [[openspec:main-view#Header stays on one line#Hide completed as an icon button]]
  it("has short day span labels and a Hide completed icon button for the collapse steps", async () => {
    const { ctx } = makeContext({ Inbox: "- [ ] a\n" });
    ctx.section = "day";
    const { container } = render(Header, { props: { ctx } });
    expect([...container.querySelectorAll<HTMLElement>(".sx-seg-btn")].map((e) => e.dataset.short)).toEqual(["1", "3", "7"]);

    const btn = container.querySelector<HTMLButtonElement>(".sx-hide-done-btn")!;
    const before = ctx.hideDone();
    expect(btn.title).toBe(before ? "Show completed" : "Hide completed");
    expect(btn.dataset.icon).toBe(before ? "square" : "square-check-big");
    await fireEvent.click(btn);
    flushSync();
    expect(ctx.hideDone()).toBe(!before);
    expect(btn.title).toBe(before ? "Hide completed" : "Show completed");
    expect(btn.dataset.icon).toBe(before ? "square-check-big" : "square");
    expect(btn.getAttribute("aria-pressed")).toBe(String(!before));
    expect(container.querySelector<HTMLInputElement>(".sx-hide-done-toggle input")!.checked).toBe(!before);
  });

  it("marks the Report, sort, Batch and Groups buttons as collapsible", () => {
    const { ctx } = makeContext({ Inbox: "- [ ] a\n" });
    ctx.section = "day";
    const { container } = render(Header, { props: { ctx } });
    const labels = [...container.querySelectorAll(".sx-collapsible .sx-btn-label")].map((e) => e.textContent);
    expect(labels).toEqual(["Report", "Priority first", "Batch", "Groups"]);
  });
});
