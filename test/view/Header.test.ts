// @vitest-environment jsdom
import { fireEvent, render } from "@testing-library/svelte";
import { flushSync } from "svelte";
import { beforeEach, describe, expect, it } from "vitest";
import { setLang } from "../../src/i18n";
import Header from "../../src/view/header/Header.svelte";
import { fitHeader, HEADER_COMPACT_CLASSES } from "../../src/view/header/fit";
import { makeContext } from "./context";

/**
 * A header stand-in with three children laid out like a wrapping flex row of the given width: each
 * step class set on the header takes `savings[i]` pixels off the row.
 */
function fakeHeader(width: number, content: number, savings: number[]) {
  const el = document.createElement("div");
  const kids = [0, 1, 2].map(() => el.appendChild(document.createElement("div")));
  const rowWidth = () => content - HEADER_COMPACT_CLASSES.reduce((s, c, i) => s + (el.classList.contains(c) ? savings[i] : 0), 0);
  kids.forEach((k, i) => {
    k.getClientRects = () => [{}] as unknown as DOMRectList;
    // The last child moves to a second line while the row doesn't fit
    k.getBoundingClientRect = () => {
      const top = i === 2 && rowWidth() > width ? 30 : 0;
      return { top, bottom: top + 28, height: 28 } as DOMRect;
    };
  });
  return el;
}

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
  it("shortens the day span buttons last", () => {
    const el = fakeHeader(800, 960, [50, 50, 50]);
    expect(fitHeader(el)).toBe(3);
    expect([...el.classList]).toEqual(["sx-cmp-btns", "sx-cmp-toggle", "sx-cmp-span"]);
  });

  // @tg: verifies:: [[openspec:main-view#Header stays on one line#Wider pane]]
  it("undoes the steps once there is room again", () => {
    const el = fakeHeader(800, 1000, [50, 50, 50]);
    expect(fitHeader(el)).toBe(3);
    const wide = fakeHeader(800, 820, [50, 50, 50]);
    wide.className = el.className;
    expect(fitHeader(wide)).toBe(1);
    expect([...wide.classList]).toEqual(["sx-cmp-btns"]);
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
    expect([...container.querySelectorAll(".sx-seg-btn")].map((e) => e.getAttribute("aria-label"))).toEqual(["Today only", "3 days", "7 days"]);

    const btn = container.querySelector<HTMLButtonElement>(".sx-hide-done-btn")!;
    const before = ctx.hideDone();
    expect(btn.title).toBe(before ? "Click to show completed tasks" : "Click to hide completed tasks");
    await fireEvent.click(btn);
    flushSync();
    expect(ctx.hideDone()).toBe(!before);
    expect(btn.title).toBe(before ? "Click to hide completed tasks" : "Click to show completed tasks");
    expect(btn.getAttribute("aria-pressed")).toBe(String(!before));
    expect(container.querySelector<HTMLInputElement>(".sx-hide-done-toggle input")!.checked).toBe(!before);
  });

  it("marks the Report, sort and Batch buttons as collapsible", () => {
    const { ctx } = makeContext({ Inbox: "- [ ] a\n" });
    ctx.section = "day";
    const { container } = render(Header, { props: { ctx } });
    const labels = [...container.querySelectorAll(".sx-collapsible .sx-btn-label")].map((e) => e.textContent);
    expect(labels).toEqual(["Report", "Priority first", "Batch"]);
  });
});
