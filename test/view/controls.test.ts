// @vitest-environment jsdom
import { fireEvent, render } from "@testing-library/svelte";
import { describe, expect, it } from "vitest";
import { setLang } from "../../src/i18n";
import { setQuickAddLanguages } from "../../src/parser/quickAdd";
import PillGroup from "../../src/view/controls/PillGroup.svelte";
import SmartPreview from "../../src/view/controls/SmartPreview.svelte";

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
    expect(container.querySelector("[role=radiogroup]")?.className).toBe("sx-add-pills");
    expect(buttons().map((b) => b.getAttribute("aria-checked"))).toEqual(["false", "true", "false"]);
    expect(buttons().map((b) => b.tabIndex)).toEqual([-1, 0, -1]);
    expect(buttons()[1].className).toContain("is-q2");
    expect(buttons()[1].querySelector(".sx-pri-dot")).toBeTruthy();
    expect(buttons()[0].querySelector(".sx-pill-label")?.getAttribute("data-text")).toBe("One");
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
    const box = r.container.querySelector(".sx-smart-preview")!;
    expect(box.classList.contains("sx-hidden")).toBe(true);
    await r.rerender({ text: "Buy milk" });
    expect(box.classList.contains("sx-hidden")).toBe(true);
    await r.rerender({ text: "Buy milk tomorrow 9am #shop" });
    expect(box.classList.contains("sx-hidden")).toBe(false);
    expect([...box.querySelectorAll(".sx-smart-chip")].map((c) => c.className.replace("sx-smart-chip ", ""))).toEqual([
      "sx-chip-date",
      "sx-chip-time",
      "sx-chip-tag",
    ]);
    expect(box.textContent).toContain("#shop");
  });
});
