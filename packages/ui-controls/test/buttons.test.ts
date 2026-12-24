import { fireEvent, render } from "@testing-library/svelte";
import { createAttachmentKey } from "svelte/attachments";
import { describe, expect, it, vi } from "vitest";
import Checkbox from "#ui-controls/Checkbox.svelte";
import CollapseToggle from "#ui-controls/CollapseToggle.svelte";
import IconButton from "#ui-controls/IconButton.svelte";
import LabelButton from "#ui-controls/LabelButton.svelte";
import ProgressBar from "#ui-controls/ProgressBar.svelte";
import RemovablePill from "#ui-controls/RemovablePill.svelte";
import Segmented from "#ui-controls/Segmented.svelte";

const first = (c: HTMLElement) => c.firstElementChild as HTMLElement;

describe("IconButton", () => {
  it("draws the icon and names the button with its tooltip", async () => {
    const onclick = vi.fn();
    const { container, rerender } = render(IconButton, { icon: "plus", tip: "New task", placement: "top", class: ["a", { b: true }], "aria-pressed": true, onclick });
    const button = first(container);
    expect(button.dataset.icon).toBe("plus");
    expect(button.getAttribute("aria-label")).toBe("New task");
    expect(button.dataset.tooltipPosition).toBe("top");
    expect(button.className).toBe("a b");
    expect(button.getAttribute("aria-pressed")).toBe("true");
    await fireEvent.click(button);
    expect(onclick).toHaveBeenCalledTimes(1);

    await rerender({ icon: "x", tip: undefined });
    expect(button.dataset.icon).toBe("x");
    expect(button.hasAttribute("aria-label")).toBe(false);
  });

  it("passes attachments on to the button", () => {
    const attach = vi.fn();
    const { container } = render(IconButton, { icon: "plus", tip: "New", [createAttachmentKey()]: attach });
    expect(attach.mock.calls[0][0]).toBe(first(container));
  });
});

describe("LabelButton", () => {
  it("shows an icon and a label", () => {
    const { container } = render(LabelButton, { icon: "copy", label: "Copy", tip: "Copy the report", class: "qx-btn" });
    const button = first(container);
    expect([...button.children].map((e) => e.className)).toEqual(["qx-btn-ic", "qx-btn-label"]);
    expect(button.querySelector<HTMLElement>(".qx-btn-ic")!.dataset.icon).toBe("copy");
    expect(button.textContent).toBe("Copy");
    expect(button.getAttribute("aria-label")).toBe("Copy the report");
  });

  it("leaves out a missing icon and tooltip", () => {
    const { container } = render(LabelButton, { label: "Enough" });
    expect(container.querySelector(".qx-btn-ic")).toBeNull();
    expect(first(container).hasAttribute("aria-label")).toBe(false);
  });
});

describe("Segmented", () => {
  const segments = [
    { value: 1, label: "Today", short: 1, tip: "Today only" },
    { value: 7, label: "7 days" },
  ];

  it("marks the chosen button as pressed and reports a click", async () => {
    const onSelect = vi.fn();
    const { container } = render(Segmented, { segments, selected: 7, onSelect, class: "extra" });
    expect(first(container).className).toBe("qx-seg-group extra");
    expect(first(container).hasAttribute("role")).toBe(false);
    const buttons = [...container.querySelectorAll("button")];
    expect(buttons.map((b) => b.getAttribute("aria-pressed"))).toEqual(["false", "true"]);
    expect(buttons.map((b) => b.classList.contains("is-on"))).toEqual([false, true]);
    expect(buttons.map((b) => b.textContent)).toEqual(["Today", "7 days"]);
    expect(buttons[0].dataset.short).toBe("1");
    expect(buttons[0].querySelector(".qx-seg-long")).not.toBeNull();
    expect(buttons[0].getAttribute("aria-label")).toBe("Today only");
    await fireEvent.click(buttons[0]);
    expect(onSelect).toHaveBeenCalledWith(1);
  });

  it("is a list of tabs with `tabs`", () => {
    const { container } = render(Segmented, { segments, selected: 1, onSelect: () => {}, tabs: true });
    expect(first(container).getAttribute("role")).toBe("tablist");
    const buttons = [...container.querySelectorAll("button")];
    expect(buttons.map((b) => b.getAttribute("role"))).toEqual(["tab", "tab"]);
    expect(buttons.map((b) => b.getAttribute("aria-selected"))).toEqual(["true", "false"]);
    expect(buttons[0].hasAttribute("aria-pressed")).toBe(false);
  });
});

describe("Checkbox", () => {
  it("reports the new state", async () => {
    const onChange = vi.fn();
    const { container, getByLabelText } = render(Checkbox, { label: "Completed only", checked: false, onChange, class: "qx-toggle extra" });
    const input = getByLabelText("Completed only") as HTMLInputElement;
    expect(input.hasAttribute("role")).toBe(false);
    expect(first(container).className).toBe("qx-toggle extra");
    await fireEvent.click(input);
    expect(onChange).toHaveBeenCalledWith(true);
  });

  it("can be a switch and disabled", () => {
    const { container, getByRole } = render(Checkbox, { label: "Subtags", checked: true, isSwitch: true, disabled: true, inputClass: "inp" });
    const input = getByRole("switch") as HTMLInputElement;
    expect([input.checked, input.disabled, input.className]).toEqual([true, true, "inp"]);
    expect(first(container).classList.contains("is-disabled")).toBe(true);
  });
});

describe("RemovablePill", () => {
  it("opens with its label and is removed with ×", async () => {
    const onOpen = vi.fn();
    const onRemove = vi.fn();
    const { container } = render(RemovablePill, { label: "#home", labelClass: "l", onOpen, onRemove, removeTip: "Remove", class: "pill", "data-link": "x" });
    expect(first(container).className).toBe("pill");
    expect(first(container).dataset.link).toBe("x");
    await fireEvent.click(container.querySelector(".l")!);
    expect([onOpen.mock.calls.length, onRemove.mock.calls.length]).toEqual([1, 0]);
    const rm = container.querySelector(".qx-tag-rm")!;
    expect([rm.textContent, rm.getAttribute("aria-label")]).toEqual(["×", "Remove"]);
    await fireEvent.click(rm);
    expect([onOpen.mock.calls.length, onRemove.mock.calls.length]).toEqual([1, 1]);
  });

  it("has no × when it can't be removed", () => {
    const { container } = render(RemovablePill, { label: "#home" });
    expect(container.textContent!.trim()).toBe("#home");
  });
});

describe("ProgressBar", () => {
  it("fills the bar and announces the value on request", async () => {
    const { container, rerender } = render(ProgressBar, { percent: 40, class: "bar", fillClass: "fill" });
    expect(container.querySelector<HTMLElement>(".bar > .fill")!.style.width).toBe("40%");
    expect(first(container).hasAttribute("role")).toBe(false);
    await rerender({ announced: true });
    expect(first(container).getAttribute("role")).toBe("progressbar");
    expect(first(container).getAttribute("aria-valuenow")).toBe("40");
  });
});

describe("CollapseToggle", () => {
  it("toggles its state and turns the chevron", async () => {
    const { container } = render(CollapseToggle, { label: "Subtasks", collapsed: true });
    const button = first(container);
    const chevron = container.querySelector<HTMLElement>(".qx-collapse-chev")!;
    expect([button.getAttribute("aria-expanded"), chevron.dataset.icon]).toEqual(["false", "chevron-right"]);
    await fireEvent.click(button);
    expect([button.getAttribute("aria-expanded"), chevron.dataset.icon]).toEqual(["true", "chevron-down"]);
  });

  it("leaves the state to onToggle and keeps the label as its name under a tooltip", async () => {
    const onToggle = vi.fn();
    const { container, getByRole } = render(CollapseToggle, { label: "Lists", collapsed: false, onToggle, tip: "Collapse" });
    await fireEvent.click(first(container));
    expect(onToggle).toHaveBeenCalledTimes(1);
    expect(first(container).getAttribute("aria-expanded")).toBe("true");
    expect(first(container).getAttribute("aria-label")).toBe("Collapse");
    expect(getByRole("button", { name: "Lists" })).toBe(first(container));
  });
});
