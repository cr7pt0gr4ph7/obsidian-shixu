// @vitest-environment jsdom
import { fireEvent, render } from "@testing-library/svelte";
import { flushSync } from "svelte";
import { beforeEach, describe, expect, it } from "vitest";
import { setLang } from "@quiet-tasks/i18n";
import Header from "#obsidian-plugin/view/header/Header.svelte";
import { applyHeaderLevel, currentRailWidth, fitLayout, HEADER_COMPACT_CLASSES, HEADER_MEASURE_CLASS, headerLevel, measureHeader, SEARCH_GROWTH, SEARCH_TIGHT_CLASS } from "#obsidian-plugin/view/header/fit";
import { makeContext } from "./context";

/**
 * A header stand-in whose one-line width, while `measureHeader()` measures it, is `content` less `savings[i]`
 * for each step class set on it
 */
function fakeHeader(content: number, savings: number[]) {
  const el = document.createElement("div");
  el.getBoundingClientRect = () => {
    const saved = HEADER_COMPACT_CLASSES.reduce((s, c, i) => s + (el.classList.contains(c) ? (savings[i] ?? 0) : 0), 0);
    return { width: el.classList.contains(HEADER_MEASURE_CLASS) ? content - saved : 0 } as DOMRect;
  };
  return el;
}

/** A view of the given width (padding included), holding `header` */
function fakeRoot(width: number, header: HTMLElement, padding = 0) {
  const root = document.createElement("div");
  Object.defineProperty(root, "clientWidth", { get: () => width });
  root.style.paddingLeft = root.style.paddingRight = `${padding}px`;
  root.appendChild(header);
  document.body.appendChild(root);
  return root;
}

const STEPS = ["qx-cmp-btns", "qx-cmp-span", "qx-cmp-exit"];
// The breakpoints of a header needing 1000 pixels, in batch mode, each step saving 50 and the ⋯ step 100
const BREAKPOINTS = [1000, 950, 900, 850, 750];

describe("measureHeader", () => {
  it("measures the width the header needs on one line at each step before the phone header", () => {
    const el = fakeHeader(1000, [50, 50, 50, 100]);
    el.classList.add("qx-cmp-btns");
    expect(measureHeader(el)).toEqual(BREAKPOINTS);
    // The classes it had are back, and nothing else
    expect([...el.classList]).toEqual(["qx-cmp-btns"]);
  });
});

describe("headerLevel", () => {
  it("applies no step while the header fits", () => {
    expect(headerLevel(BREAKPOINTS, 1000)).toBe(0);
    expect(headerLevel(BREAKPOINTS, 1400)).toBe(0);
  });

  // @tg: verifies:: [[openspec:main-view#Header stays on one line#Narrow pane]]
  it("applies the steps in order until the header fits", () => {
    expect(headerLevel(BREAKPOINTS, 960)).toBe(1);
  });

  // @tg: verifies:: [[openspec:main-view#Header stays on one line#Very narrow pane]]
  it("shortens the day span buttons after the other steps", () => {
    expect(headerLevel(BREAKPOINTS, 920)).toBe(2);
  });

  // @tg: verifies:: [[openspec:main-view#Header stays on one line#Exit batch keeps its label]]
  it("collapses Exit batch after shortening the day spans, and skips that step outside batch mode", () => {
    expect(headerLevel(BREAKPOINTS, 870)).toBe(3);
    // Without "Exit batch" the step saves nothing, so its breakpoint equals the one before
    expect(headerLevel([1000, 950, 900, 900, 800], 900)).toBe(2);
    expect(headerLevel([1000, 950, 900, 900, 800], 899)).toBe(4);
  });

  // @tg: verifies:: [[openspec:main-view#Header stays on one line#Menu button before the phone header]]
  it("moves the other controls into the ⋯ menu after all labels are collapsed", () => {
    expect(headerLevel(BREAKPOINTS, 800)).toBe(4);
  });

  // @tg: verifies:: [[openspec:main-view#Header stays on one line#Phone header when nothing else helps]]
  it("switches to the phone header when it doesn't fit even with all other steps", () => {
    expect(headerLevel(BREAKPOINTS, 700)).toBe(5);
  });

  // @tg: verifies:: [[openspec:main-view#Header stays on one line#Wider pane]]
  it("undoes the steps once there is room again", () => {
    const el = fakeHeader(1000, [50, 50, 50, 100]);
    applyHeaderLevel(el, headerLevel(BREAKPOINTS, 700));
    expect([...el.classList]).toEqual([...STEPS, "qx-cmp-more", "qx-cmp-phone"]);
    applyHeaderLevel(el, headerLevel(BREAKPOINTS, 960));
    expect([...el.classList]).toEqual(["qx-cmp-btns"]);
  });
});

describe("fitLayout", () => {
  // @tg: verifies:: [[openspec:mobile#Phone layout#Phone header]]
  it("always uses the phone header and the drawer in a phone window", () => {
    const header = fakeHeader(100, []);
    const root = fakeRoot(400, header);
    expect(fitLayout(root, header, [100, 100, 100, 100, 100], 196, true)).toEqual({ level: 5, drawer: true });
    expect(root.classList).toContain("qx-rail-drawer");
    expect(header.classList).toContain("qx-cmp-phone");
  });

  // @tg: verifies:: [[openspec:mobile#Phone layout#Narrow view in a wide window]]
  it("turns the sidebar into a drawer when the view is at most 760 pixels wide and the header is the phone header", () => {
    const header = fakeHeader(1000, []);
    const root = fakeRoot(700, header);
    expect(fitLayout(root, header, BREAKPOINTS, 196, false)).toEqual({ level: 5, drawer: true });
    expect(root.classList).toContain("qx-rail-drawer");
  });

  // @tg: verifies:: [[openspec:mobile#Phone layout#Phone header beside the sidebar]]
  it("keeps the sidebar beside the phone header in a view wider than 760 pixels", () => {
    const header = fakeHeader(1000, []);
    const root = fakeRoot(1000, header);
    expect(fitLayout(root, header, [1200, 1100, 1000, 950, 900], 196, false)).toEqual({ level: 5, drawer: false });
    expect(root.classList).not.toContain("qx-rail-drawer");
    // ... and beside a header that fits with the ⋯ step
    expect(fitLayout(root, header, BREAKPOINTS, 196, false)).toEqual({ level: 4, drawer: false });
    expect([...header.classList].filter((c) => c !== SEARCH_TIGHT_CLASS)).toEqual([...STEPS, "qx-cmp-more"]);
  });

  // @tg: verifies:: [[openspec:mobile#Phone layout#Sidebar beside a header that fits]]
  it("keeps the sidebar while the header and the board fit beside it", () => {
    const header = fakeHeader(300, []);
    const root = fakeRoot(700, header);
    expect(fitLayout(root, header, [300, 300, 300, 300, 300], 196, false)).toEqual({ level: 0, drawer: false });
  });

  // @tg: verifies:: [[openspec:mobile#Phone layout#Board too narrow beside the sidebar]]
  it("turns the sidebar into a drawer when the board would get less than 360 pixels, though the header fits", () => {
    const header = fakeHeader(300, []);
    const bp = [300, 300, 300, 300, 300];
    expect(fitLayout(fakeRoot(556, header), header, bp, 196, false)).toEqual({ level: 0, drawer: false });
    const root = fakeRoot(555, header);
    expect(fitLayout(root, header, bp, 196, false)).toEqual({ level: 5, drawer: true });
    expect(root.classList).toContain("qx-rail-drawer");
    expect(header.classList).toContain("qx-cmp-phone");
    // A wide sidebar narrows the board as well, but in a view wider than 760 pixels it stays
    expect(fitLayout(fakeRoot(700, header), header, bp, 360, false).drawer).toBe(true);
    expect(fitLayout(fakeRoot(800, header), header, bp, 460, false)).toEqual({ level: 0, drawer: false });
  });

  // @tg: verifies:: [[openspec:mobile#Phone layout#No switching back and forth]]
  it("decides by the width beside the sidebar, whether the sidebar is shown or a drawer", () => {
    // 504 pixels beside the sidebar: too narrow for a header needing 600, with or without the drawer
    const header = fakeHeader(600, []);
    const root = fakeRoot(700, header);
    const bp = [600, 600, 600, 600, 600];
    expect(fitLayout(root, header, bp, 196, false)).toEqual({ level: 5, drawer: true });
    expect(fitLayout(root, header, bp, 196, false)).toEqual({ level: 5, drawer: true });
    // Once it fits beside the sidebar, both switch back
    expect(fitLayout(root, header, [480, 480, 480, 480, 480], 196, false)).toEqual({ level: 0, drawer: false });
    expect(root.classList).not.toContain("qx-rail-drawer");
  });

  // @tg: verifies:: [[openspec:mobile#Phone layout#No switching back and forth]]
  it("leaves the view's padding out of the width beside the sidebar", () => {
    // A 732 pixel view with 16 pixels of padding on either side has 550 pixels beside a 150 pixel sidebar
    const header = fakeHeader(560, []);
    const root = fakeRoot(732, header, 16);
    expect(fitLayout(root, header, [560, 560, 560, 560, 560], 150, false)).toEqual({ level: 5, drawer: true });
    expect(fitLayout(root, header, [550, 550, 550, 550, 550], 150, false)).toEqual({ level: 0, drawer: false });
  });

  // @tg: verifies:: [[openspec:main-view#Focused search box#No room for the wider box]]
  it("marks a header without room for the focused search box, at every step but the phone header", () => {
    const header = fakeHeader(1000, []);
    const tight = (width: number) => {
      const { level } = fitLayout(fakeRoot(width, header), header, BREAKPOINTS, 0, false);
      return [level, header.classList.contains(SEARCH_TIGHT_CLASS)];
    };
    expect(tight(1000 + SEARCH_GROWTH)).toEqual([0, false]);
    expect(tight(1000 + SEARCH_GROWTH - 1)).toEqual([0, true]);
    expect(tight(1000)).toEqual([0, true]);
    expect(tight(950 + SEARCH_GROWTH)).toEqual([1, false]);
    expect(tight(950)).toEqual([1, true]);
    expect(tight(850)).toEqual([3, true]);
    expect(tight(750)).toEqual([4, true]);
    expect(tight(740)).toEqual([5, false]);
  });
});

describe("currentRailWidth", () => {
  // @tg: verifies:: [[openspec:main-view#Header stays on one line#Sidebar resized]]
  it("follows the sidebar's width while its border is dragged, before the setting is saved", () => {
    // A 1556 pixel view with a 196 pixel sidebar (saved) leaves 1360 pixels: too narrow for a 1380 pixel header
    const header = fakeHeader(1380, []);
    const root = fakeRoot(1556, header);
    const bp = [1380, 1330, 1280, 1280, 1180];
    const rail = document.createElement("div");
    expect(fitLayout(root, header, bp, currentRailWidth(rail, 196), false).level).toBe(1);
    // Dragged to its narrowest: 1406 pixels beside it, so the full header fits, though 196 is still saved
    rail.style.setProperty("--qx-rail-width", "150px");
    expect(fitLayout(root, header, bp, currentRailWidth(rail, 196), false).level).toBe(0);
    // Dragged wider: 1256 pixels beside it, so it takes the ⋯ step instead of wrapping
    rail.style.setProperty("--qx-rail-width", "300px");
    expect(fitLayout(root, header, bp, currentRailWidth(rail, 196), false).level).toBe(4);
  });

  it("falls back to the saved width while the variable isn't set", () => {
    expect(currentRailWidth(document.createElement("div"), 196)).toBe(196);
    expect(currentRailWidth(null, 196)).toBe(196);
  });
});

describe("Header", () => {
  beforeEach(() => setLang("en"));

  // @tg: verifies:: [[openspec:main-view#Header search and toggles#Hide completed button]]
  it("has short day span labels for the collapse steps and a Hide completed icon button", async () => {
    const { ctx } = makeContext({ Inbox: "- [ ] a\n" });
    ctx.section = "day";
    const { container } = render(Header, { props: { ctx } });
    expect([...container.querySelectorAll<HTMLElement>(".qx-seg-btn")].map((e) => e.dataset.short)).toEqual(["1", "3", "7"]);

    const btn = container.querySelector<HTMLButtonElement>(".qx-hide-done-btn")!;
    const before = ctx.hideDone();
    expect(btn.getAttribute("aria-label")).toBe(before ? "Show completed" : "Hide completed");
    expect(btn.dataset.icon).toBe(before ? "square" : "square-check-big");
    await fireEvent.click(btn);
    flushSync();
    expect(ctx.hideDone()).toBe(!before);
    expect(btn.getAttribute("aria-label")).toBe(before ? "Hide completed" : "Show completed");
    expect(btn.dataset.icon).toBe(before ? "square-check-big" : "square");
    // blue icon while completed tasks are shown
    expect(btn.getAttribute("aria-pressed")).toBe(String(before));
    expect(btn.classList.contains("is-on")).toBe(before);
    // the switch it replaces is gone
    expect(container.querySelector(".qx-toggle")).toBeNull();
  });

  it("marks the Report, sort, Batch and Groups buttons as collapsible", () => {
    const { ctx } = makeContext({ Inbox: "- [ ] a\n" });
    ctx.section = "day";
    const { container } = render(Header, { props: { ctx } });
    const labels = [...container.querySelectorAll(".qx-collapsible .qx-btn-label")].map((e) => e.textContent);
    expect(labels).toEqual(["Report", "Priority first", "Groups", "Batch"]);
  });
});
