// @vitest-environment jsdom
// UI tests for "Open task details by double-click" (openspec/specs/task-rows/spec.md "Opening details by double-click")
import { describe, expect, it } from "vitest";
import type { Harness } from "./harness";
import { settle, setup, text } from "./harness";

const ON = { defaultSection: "all", sortMode: "manual", doubleClickOpensDetails: "on" } as const;
const FILES = { Home: "- [ ] a\n- [ ] b\n- [ ] c" };
const line = (h: Harness, task: string) => h.$(":scope > .qx-task-line", h.row(task))!;
const titleOf = (h: Harness, task: string) => h.$(".qx-title-text", h.row(task))!;
const selected = (h: Harness) => h.$$(".qx-task.is-selected").map((r) => text(r.querySelector(".qx-title-text")));
const double = async (h: Harness, el: Element, pointerType = "mouse") => {
  await h.pointerClick(el, { pointerType });
  await h.pointerClick(el, { detail: 2, pointerType });
  if (el.isConnected) await h.dblclick(el);
};

describe("opening details by double-click", () => {
  // @tg: verifies:: [[openspec:task-rows#Opening details by double-click#Click and double-click]]
  it("selects with a click and opens the details with a double-click", async () => {
    const h = await setup({ files: FILES, settings: ON });
    await h.pointerClick(line(h, "a"));
    await h.pointerClick(line(h, "b"));
    expect(selected(h)).toEqual(["b"]);
    expect(h.detail).toBeNull();
    await double(h, line(h, "c"));
    expect(h.detail!.dataset.taskId).toBe(h.row("c").dataset.id);
  });

  // @tg: verifies:: [[openspec:task-rows#Opening details by double-click#Double-click on the title]]
  it("edits the title where double-clicks do, and opens the details elsewhere", async () => {
    const h = await setup({ files: FILES, settings: ON });
    await h.pointerClick(titleOf(h, "a"));
    expect(selected(h)).toEqual(["a"]);
    await double(h, titleOf(h, "b"));
    expect(h.$(".qx-inline-edit")).not.toBeNull();
    expect(h.detail).toBeNull();

    const off = await setup({ files: FILES, settings: { ...ON, doubleClickEditsTitle: "off" } });
    await double(off, titleOf(off, "b"));
    expect(off.$(".qx-inline-edit")).toBeNull();
    expect(off.detail!.dataset.taskId).toBe(off.row("b").dataset.id);
  });

  // @tg: verifies:: [[openspec:task-rows#Opening details by double-click#Double tap]]
  it("opens the details with a double tap, also on the title", async () => {
    const h = await setup({ files: FILES, settings: ON });
    await h.pointerClick(titleOf(h, "b"), { pointerType: "touch" });
    expect(h.detail).toBeNull();
    // Without a click count
    await h.pointerClick(titleOf(h, "b"), { pointerType: "touch" });
    expect(h.detail).not.toBeNull();
  });

  // @tg: verifies:: [[openspec:task-rows#Opening details by double-click#With the keyboard]]
  it("selects with the arrow keys, opens with Enter and closes in two steps", async () => {
    const h = await setup({ files: FILES, settings: ON });
    await h.press("ArrowDown");
    await h.press("ArrowDown");
    expect(selected(h)).toEqual(["b"]);
    expect(h.detail).toBeNull();
    await h.press("Enter");
    expect(h.detail).not.toBeNull();
    await h.press("ArrowDown");
    expect(h.detail!.dataset.taskId).toBe(h.row("c").dataset.id);
    await h.press("Escape");
    expect(h.detail).toBeNull();
    expect(selected(h)).toEqual(["c"]);
    await h.press("Escape");
    expect(selected(h)).toEqual([]);
  });

  // @tg: verifies:: [[openspec:task-rows#Opening details by double-click#Selected task out of sight]]
  it("does not act on a selected task the board doesn't show", async () => {
    const h = await setup({ files: { Home: "- [ ] a\n- [ ] b", Work: "- [ ] w" }, settings: ON });
    await h.pointerClick(line(h, "a"));
    h.ctx.showList("Work");
    await settle();
    await h.press(" ");
    await h.press("Enter");
    expect(h.lines("Home")).toEqual(["- [ ] a", "- [ ] b"]);
    expect(h.detail).toBeNull();
    h.ctx.showList("Home");
    await settle();
    await h.press(" ");
    expect(h.lines("Home")![0]).toMatch(/^- \[x\] a/);
  });

  // @tg: verifies:: [[openspec:task-rows#Opening details by double-click#Off by default]]
  it("opens the details with one click by default", async () => {
    const h = await setup({ files: FILES, settings: { defaultSection: "all" } });
    await h.pointerClick(line(h, "a"));
    expect(h.detail).not.toBeNull();
    await h.press("Escape");
    expect(selected(h)).toEqual([]);
  });
});
