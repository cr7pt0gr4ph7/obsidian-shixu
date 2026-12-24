// @vitest-environment jsdom
import { fireEvent, render } from "@testing-library/svelte";
import { describe, expect, it } from "vitest";
import { setLang } from "@quiet-tasks/i18n";
import { setQuickAddLanguages } from "@quiet-tasks/task-parser/quickAdd/quickAdd";
import PillGroup from "#obsidian-plugin/view/controls/PillGroup.svelte";
import SmartPreview from "#obsidian-plugin/view/controls/SmartPreview.svelte";
import { dropSlot, moveInArray, slideOffsets } from "#obsidian-plugin/view/controls/sortable";
import { typedText } from "#obsidian-plugin/view/controls/typedText";

const pills = [{ label: "One" }, { label: "Two", cls: "is-q2", dot: true }, { label: "Three" }];

/** A pill group that keeps its own selection, like its users do */
const setup = (selected: number) => {
  const picked: number[] = [];
  const r = render(PillGroup, { props: { pills, selected, onSelect: (i: number) => void picked.push(i) } });
  const buttons = () => [...r.container.querySelectorAll<HTMLButtonElement>("button")];
  return { ...r, picked, buttons };
};

describe("PillGroup", () => {
  it("renders the pills with the selection, labels and dots", () => {
    const { buttons, container } = setup(1);
    expect(container.querySelector("[role=radiogroup]")?.className).toBe("qx-add-pills");
    expect(buttons().map((b) => b.getAttribute("aria-checked"))).toEqual(["false", "true", "false"]);
    expect(buttons().map((b) => b.tabIndex)).toEqual([-1, 0, -1]);
    expect(buttons()[1].className).toContain("is-q2");
    expect(buttons()[1].querySelector(".qx-pri-dot")).toBeTruthy();
    expect(buttons()[0].querySelector(".qx-pill-label")?.getAttribute("data-text")).toBe("One");
  });

  it("makes the first pill the Tab stop without a selection", () => {
    const { buttons } = setup(-1);
    expect(buttons().map((b) => b.tabIndex)).toEqual([0, -1, -1]);
    expect(buttons().some((b) => b.classList.contains("is-on"))).toBe(false);
  });

  it("selects with clicks, arrow keys, Home/End and number keys", async () => {
    const { buttons, picked } = setup(0);
    await fireEvent.click(buttons()[2]);
    await fireEvent.keyDown(buttons()[0], { key: "ArrowLeft" });
    await fireEvent.keyDown(buttons()[2], { key: "ArrowRight" });
    await fireEvent.keyDown(buttons()[1], { key: "End" });
    await fireEvent.keyDown(buttons()[1], { key: "Home" });
    await fireEvent.keyDown(buttons()[0], { key: "2" });
    await fireEvent.keyDown(buttons()[0], { key: "0" });
    // Out of range and with modifiers: ignored
    await fireEvent.keyDown(buttons()[0], { key: "9" });
    await fireEvent.keyDown(buttons()[0], { key: "ArrowRight", ctrlKey: true });
    expect(picked).toEqual([2, 2, 0, 2, 0, 1, 2]);
  });
});

describe("SmartPreview", () => {
  it("is hidden until the text has something recognizable", async () => {
    setLang("en");
    setQuickAddLanguages(["en"]);
    const r = render(SmartPreview, { props: { text: "" } });
    const box = r.container.querySelector(".qx-smart-preview")!;
    expect(box.classList.contains("qx-hidden")).toBe(true);
    await r.rerender({ text: "Buy milk" });
    expect(box.classList.contains("qx-hidden")).toBe(true);
    await r.rerender({ text: "Buy milk tomorrow 9am #shop" });
    expect(box.classList.contains("qx-hidden")).toBe(false);
    expect([...box.querySelectorAll(".qx-smart-chip")].map((c) => c.className.replace("qx-smart-chip ", ""))).toEqual([
      "qx-chip-date",
      "qx-chip-time",
      "qx-chip-tag",
    ]);
    expect(box.textContent).toContain("#shop");
  });
});

describe("sortable", () => {
  const rows = ["a", "b", "c"].map((key, i) => ({ key, top: i * 30, height: 30 }));

  it.each([
    ["a", 70, { targetKey: "c", after: false }],
    ["a", 100, { targetKey: "c", after: true }],
    ["c", 5, { targetKey: "a", after: false }],
    ["b", 40, null],
    ["b", 14, { targetKey: "a", after: false }],
    ["b", 50, null],
    ["a", 20, null],
  ] as const)("drops %s dragged to y=%d next to the right row", (key, y, slot) => {
    expect(dropSlot(rows, key, y)).toEqual(slot);
  });

  it.each([
    [2, { targetKey: "a", after: false }, [1, 1, 0, 0]],
    [0, { targetKey: "c", after: false }, [0, -1, 0, 0]],
    [0, { targetKey: "d", after: true }, [0, -1, -1, -1]],
    [3, { targetKey: "b", after: false }, [0, 1, 1, 0]],
    [1, null, [0, 0, 0, 0]],
  ] as const)("slides the rows passed by row %i out of the way", (from, slot, offsets) => {
    expect(slideOffsets(["a", "b", "c", "d"], from, slot)).toEqual(offsets);
  });

  it("has nothing to reorder with one row", () => {
    expect(dropSlot(rows.slice(0, 1), "a", 100)).toBeNull();
  });

  it.each([
    ["c", "a", false, "cab", true],
    ["a", "c", true, "bca", true],
    ["a", "b", false, "abc", false],
    ["b", "a", true, "abc", false],
    ["a", "x", false, "abc", false],
  ] as const)("moves %s next to %s (after: %s)", (key, target, after, order, changed) => {
    const items = ["a", "b", "c"];
    expect(moveInArray(items, (x) => x, key, target, after)).toBe(changed);
    expect(items.join("")).toBe(order);
  });
});

describe("typedText", () => {
  const key = (key: string, init: KeyboardEventInit = {}) => new KeyboardEvent("keydown", { key, ...init });
  it.each([
    ["a", {}, "a"],
    ["A", { shiftKey: true }, "A"],
    ["ü", {}, "ü"],
    ["@", { altKey: true }, "@"],
    ["😀", {}, "😀"],
  ] as const)("takes %s as typed text", (k, init, text) => {
    expect(typedText(key(k, init))).toBe(text);
  });
  it.each([
    ["Enter", {}],
    ["Enter", { ctrlKey: true }],
    [" ", {}],
    ["Tab", { shiftKey: true }],
    ["ArrowDown", {}],
    ["Escape", {}],
    ["a", { ctrlKey: true }],
    ["a", { metaKey: true }],
    ["Dead", {}],
    ["a", { isComposing: true }],
  ] as const)("does not take %s %o as typed text", (k, init) => {
    expect(typedText(key(k, init))).toBeNull();
  });
});
