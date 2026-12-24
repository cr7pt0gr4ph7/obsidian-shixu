import { describe, expect, it } from "vitest";
import { layoutSuggest, type SuggestBounds } from "#obsidian-plugin/view/suggest/placement";

// A 1000×800 window (10 px margins); the input is 200 px wide
const bounds: SuggestBounds = { top: 10, bottom: 790, left: 10, right: 990, height: 800 };
const lowInput = { top: 600, bottom: 630, left: 100 };
const highInput = { top: 100, bottom: 130, left: 100 };

describe("suggestion popup placement", () => {
  it("opens below if it fits, else above if it fits, else on the larger side with a max height", () => {
    expect(layoutSuggest(highInput, { width: 200, height: 300 }, bounds, null)).toMatchObject({
      placement: { side: "below", dx: 0 }, left: 100, top: 135, bottom: null, maxHeight: null,
    });
    expect(layoutSuggest(lowInput, { width: 200, height: 300 }, bounds, null)).toMatchObject({
      placement: { side: "above" }, top: null, bottom: 205, maxHeight: null,
    });
    // 590 px above, 160 below
    expect(layoutSuggest(lowInput, { width: 200, height: 700 }, bounds, null)).toMatchObject({
      placement: { side: "above" }, bottom: 205, maxHeight: 585,
    });
  });

  // @tg: verifies:: [[openspec:main-view#Stable suggestion popups#List suggestions stay above while typing]]
  it("stays above the input when the suggestions shrink enough to fit below", () => {
    const first = layoutSuggest(lowInput, { width: 200, height: 300 }, bounds, null);
    expect(first.placement.side).toBe("above");
    const next = layoutSuggest(lowInput, { width: 200, height: 60 }, bounds, first.placement);
    expect(next).toMatchObject({ placement: { side: "above" }, bottom: first.bottom, top: null, maxHeight: null });
  });

  it("stays on its side with a max height while it still fits on neither side", () => {
    const first = layoutSuggest(lowInput, { width: 200, height: 700 }, bounds, null);
    const next = layoutSuggest(lowInput, { width: 200, height: 650 }, bounds, first.placement);
    expect(next).toMatchObject({ placement: { side: "above" }, maxHeight: 585 });
    // Now it fits above: no max height any more
    expect(layoutSuggest(lowInput, { width: 200, height: 100 }, bounds, next.placement)).toMatchObject({
      placement: { side: "above" }, maxHeight: null,
    });
  });

  // @tg: verifies:: [[openspec:main-view#Stable suggestion popups#Popup moves when it no longer fits]]
  it("moves to the other side once it grows too large for its side", () => {
    const first = layoutSuggest(lowInput, { width: 200, height: 60 }, bounds, null);
    expect(first.placement.side).toBe("below");
    expect(layoutSuggest(lowInput, { width: 200, height: 155 }, bounds, first.placement).placement.side).toBe("below");
    expect(layoutSuggest(lowInput, { width: 200, height: 300 }, bounds, first.placement)).toMatchObject({
      placement: { side: "above" }, bottom: 205,
    });
  });

  // @tg: verifies:: [[openspec:main-view#Stable suggestion popups#Popup keeps its horizontal position]]
  it("keeps the left edge it was pushed to when the popup gets narrower, and moves further only when it widens", () => {
    const input = { top: 100, bottom: 130, left: 800 };
    const first = layoutSuggest(input, { width: 300, height: 100 }, bounds, null);
    expect(first).toMatchObject({ left: 690, placement: { dx: -110 } });
    expect(layoutSuggest(input, { width: 150, height: 100 }, bounds, first.placement)).toMatchObject({
      left: 690, placement: { dx: -110 },
    });
    expect(layoutSuggest(input, { width: 400, height: 100 }, bounds, first.placement)).toMatchObject({
      left: 590, placement: { dx: -210 },
    });
    // Without a previous placement it starts at the input again
    expect(layoutSuggest(input, { width: 150, height: 100 }, bounds, null).left).toBe(800);
  });

  it("keeps the offset relative to the input when the input moves (scrolling)", () => {
    const first = layoutSuggest({ top: 100, bottom: 130, left: 800 }, { width: 300, height: 100 }, bounds, null);
    expect(layoutSuggest({ top: 80, bottom: 110, left: 780 }, { width: 300, height: 100 }, bounds, first.placement)).toMatchObject({
      left: 670, top: 115,
    });
  });
});
