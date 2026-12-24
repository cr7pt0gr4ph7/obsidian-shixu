// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { tooltip } from "#obsidian-plugin/view/attach";

const attrs = (el: HTMLElement) =>
  Object.fromEntries([...el.attributes].filter((a) => a.name === "aria-label" || a.name.startsWith("data-tooltip-")).map((a) => [a.name, a.value]));

describe("tooltip attachment", () => {
  // @tg: [[decisions#Tooltip placement by position]]
  it("writes the text into aria-label and the options into data-tooltip-* attributes", () => {
    const el = document.createElement("button");
    tooltip("New task (N)", { placement: "right", classes: ["a", "b"], delay: 300, gap: 8 })(el);
    expect(attrs(el)).toEqual({
      "aria-label": "New task (N)",
      "data-tooltip-position": "right",
      "data-tooltip-classes": "a b",
      "data-tooltip-delay": "300",
      "data-tooltip-gap": "8",
    });
  });

  it("leaves out the default placement and unset options", () => {
    const el = document.createElement("button");
    tooltip("Search", { placement: "bottom" })(el);
    expect(attrs(el)).toEqual({ "aria-label": "Search" });
  });

  it("sets nothing without text", () => {
    const el = document.createElement("span");
    expect(tooltip(undefined, { placement: "top" })(el)).toBeUndefined();
    tooltip("", { placement: "top" })(el);
    expect(attrs(el)).toEqual({});
  });

  it("removes its attributes on cleanup, so a re-run with other options starts clean", () => {
    const el = document.createElement("button");
    const cleanup = tooltip("Close", { placement: "left", gap: 4 })(el);
    (cleanup as () => void)();
    expect(attrs(el)).toEqual({});
    tooltip("Close")(el);
    expect(attrs(el)).toEqual({ "aria-label": "Close" });
  });
});
