// @vitest-environment jsdom
// The compatibility rendering of setting definitions for Obsidian before 1.13 (src/settings-compat.ts)
import { describe, expect, it, vi } from "vitest";
import type { SettingDefinitionItem } from "obsidian";
import { groupDescription, renderSettingDefinitions } from "../src/settings-compat";

const LABELS = { moveUp: "Move up", moveDown: "Move down", delete: "Delete" };

/** A control store over a plain object */
function store(values: Record<string, unknown> = {}) {
  return {
    values,
    getControlValue: (key: string) => values[key],
    setControlValue: vi.fn((key: string, value: unknown) => {
      values[key] = value;
    }),
  };
}

function render(items: SettingDefinitionItem[], s = store()) {
  const el = document.createElement("div");
  document.body.replaceChildren(el);
  const cleanups = renderSettingDefinitions(s, el, items, LABELS);
  const rows = () => [...el.querySelectorAll<HTMLElement>(".setting-item")];
  const row = (name: string) => rows().find((r) => r.querySelector(".setting-item-name")?.textContent === name)!;
  return { el, s, cleanups, rows, row };
}

describe("renderSettingDefinitions", () => {
  it("renders groups as headings with their description, followed by their items", () => {
    const { rows } = render([
      { type: "group", heading: "General", items: [groupDescription("About general"), { name: "A", desc: "a" }] },
      { name: "Top" },
    ]);
    expect(rows().map((r) => [r.classList.contains("setting-item-heading"), r.querySelector(".setting-item-name")!.textContent, r.querySelector(".setting-item-description")!.textContent])).toEqual([
      [true, "General", "About general"],
      [false, "A", "a"],
      [false, "Top", ""],
    ]);
  });

  it("binds controls to the store, using the default for a missing value", () => {
    const { row, s } = render(
      [
        { name: "Toggle", control: { type: "toggle", key: "on" } },
        { name: "Choice", control: { type: "dropdown", key: "choice", defaultValue: "b", options: { a: "A", b: "B" } } },
        { name: "Text", control: { type: "text", key: "text", placeholder: "…" } },
        { name: "Number", control: { type: "number", key: "n", defaultValue: 3 } },
      ],
      store({ on: true, text: "hello" })
    );
    const toggle = row("Toggle").querySelector("input")!;
    const select = row("Choice").querySelector("select")!;
    const text = row("Text").querySelector("input")!;
    const num = row("Number").querySelector("input")!;
    expect([toggle.checked, select.value, text.value, text.placeholder]).toEqual([true, "b", "hello", "…"]);
    toggle.checked = false;
    toggle.dispatchEvent(new Event("change"));
    select.value = "a";
    select.dispatchEvent(new Event("change"));
    text.value = "bye";
    text.dispatchEvent(new Event("input"));
    num.value = "";
    num.dispatchEvent(new Event("change"));
    expect(s.values).toEqual({ on: false, choice: "a", text: "bye", n: 3 });
  });

  it("keeps a value the validator rejects and marks the row", async () => {
    const { row, s } = render([{ name: "Text", control: { type: "text", key: "text", validate: (v) => (v ? undefined : "Required") } }]);
    const input = row("Text").querySelector("input")!;
    input.value = "";
    input.dispatchEvent(new Event("input"));
    await Promise.resolve();
    expect(s.setControlValue).not.toHaveBeenCalled();
    expect(row("Text").classList.contains("is-invalid")).toBe(true);
    input.value = "x";
    input.dispatchEvent(new Event("input"));
    await vi.waitFor(() => expect(s.values.text).toBe("x"));
    expect(row("Text").classList.contains("is-invalid")).toBe(false);
  });

  it("skips hidden items, runs actions and collects the cleanups of render callbacks", () => {
    const action = vi.fn();
    const cleanup = vi.fn();
    const { rows, row, cleanups } = render([
      { name: "Hidden", visible: () => false },
      { type: "group", heading: "Hidden group", visible: false, items: [{ name: "In hidden group" }] },
      { name: "Action", action },
      { name: "Custom", render: (setting) => (setting.settingEl.addClass("custom"), cleanup) },
    ]);
    expect(rows().map((r) => r.querySelector(".setting-item-name")!.textContent)).toEqual(["Action", "Custom"]);
    row("Action").click();
    expect(action).toHaveBeenCalledWith(row("Action"), 0);
    expect(row("Custom").classList.contains("custom")).toBe(true);
    expect(cleanups).toEqual([cleanup]);
  });

  it("gives list items buttons to move and delete them, and an add row; an empty list shows its empty state", () => {
    const onReorder = vi.fn();
    const onDelete = vi.fn();
    const add = vi.fn();
    const list = (items: SettingDefinitionItem[]): SettingDefinitionItem => ({
      type: "list",
      heading: "Things",
      items: items as never,
      emptyState: "Nothing yet",
      onReorder,
      onDelete,
      addItem: { name: "Add thing", action: add },
    });
    const { row, el } = render([list([{ name: "One" }, { name: "Two" }])]);
    const button = (name: string, label: string) => row(name).querySelector<HTMLButtonElement>(`button[aria-label='${label}']`)!;
    expect(button("One", "Move up").disabled).toBe(true);
    expect(button("Two", "Move down").disabled).toBe(true);
    button("Two", "Move up").click();
    expect(onReorder).toHaveBeenCalledWith(1, 0);
    button("One", "Move down").click();
    expect(onReorder).toHaveBeenLastCalledWith(0, 1);
    button("Two", "Delete").click();
    expect(onDelete).toHaveBeenCalledWith(1);
    row("Add thing").querySelector("button")!.click();
    expect(add).toHaveBeenCalled();
    expect(el.textContent).not.toContain("Nothing yet");

    const empty = render([list([])]);
    expect(empty.el.textContent).toContain("Nothing yet");
  });

  it("shows pages inline under their name", () => {
    const { rows } = render([{ type: "page", name: "Advanced", desc: "More", items: [{ name: "Deep" }] }]);
    expect(rows().map((r) => r.querySelector(".setting-item-name")!.textContent)).toEqual(["Advanced", "Deep"]);
  });
});
