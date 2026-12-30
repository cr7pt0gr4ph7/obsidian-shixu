// @vitest-environment jsdom
// UI tests for expanding and collapsing sidebar groups by holding a drag (openspec/specs/sidebar/spec.md)
import { describe, expect, it } from "vitest";
import type { RailGroupKey } from "@quiet-tasks/task-store/settings";
import type { Harness } from "./harness";
import { setup } from "./harness";

const EXPAND = 700;
const COLLAPSE = 1500;

const head = (h: Harness, key: RailGroupKey) => h.$(`[data-rail-group="${key}"]`)!;
const isCollapsed = (h: Harness, key: RailGroupKey) => head(h, key).classList.contains("is-collapsed");
const entry = (h: Harness, key: string) => h.$(`[data-rail-key="${key}"]`)!;

/** "All" with a task `a #x` that has the subtask `s`, and these groups collapsed */
const open = (collapsed: RailGroupKey[], settings: Record<string, unknown> = {}) =>
  setup({
    files: { Home: "- [ ] a #x\n  - [ ] s", Work: "- [ ] w" },
    settings: {
      defaultSection: "all",
      collapsedRailGroups: Object.fromEntries((["contexts", "favorites", "lists", "tags"] as const).map((k) => [k, collapsed.includes(k)])) as Record<RailGroupKey, boolean>,
      ...settings,
    },
  });

/** Dispatch a drag event with types only, as a browser gives them during a drag */
function fire(target: Element, type: string, types: string[], { x = 0, y = 0, to = null }: { x?: number; y?: number; to?: Element | null } = {}) {
  const ev = new MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, relatedTarget: to });
  Object.defineProperty(ev, "dataTransfer", { value: { types, getData: () => "" } });
  target.dispatchEvent(ev);
}

describe("holding a drag over a group heading", () => {
  // @tg: verifies:: [[openspec:sidebar#Expanding groups while dragging#Expand by holding a task]]
  it("expands a collapsed group, whose entries then take the task", async () => {
    const h = await open(["lists"]);
    const drag = await h.dragAcross(h.row("a"), head(h, "lists"));
    await h.advance(EXPAND - 50);
    expect(isCollapsed(h, "lists")).toBe(true);
    await h.advance(50);
    expect(isCollapsed(h, "lists")).toBe(false);
    await drag.cancel();
    await h.drag(h.row("a"), entry(h, "lists:list:Work"));
    expect(h.lines("Work")).toContain("- [ ] a #x");
  });

  // @tg: verifies:: [[openspec:sidebar#Expanding groups while dragging]]
  it("expands under a pointer that stops as it reaches the heading, without a dragover", async () => {
    const h = await open(["lists"]);
    fire(head(h, "lists"), "dragenter", ["text/qx-task"]);
    await h.advance(EXPAND);
    expect(isCollapsed(h, "lists")).toBe(false);
  });

  // @tg: verifies:: [[openspec:sidebar#Expanding groups while dragging#Passing over a heading]]
  it("leaves a group alone that the drag only passes", async () => {
    const h = await open(["lists"]);
    const types = ["text/qx-task"];
    fire(head(h, "lists"), "dragover", types);
    await h.advance(EXPAND - 50);
    fire(head(h, "tags"), "dragover", types, { y: 30 });
    await h.advance(EXPAND);
    expect(isCollapsed(h, "lists")).toBe(true);
    // Out of the sidebar, and a drag that was cancelled
    for (const to of [h.row("a"), null]) {
      fire(head(h, "lists"), "dragover", types);
      fire(head(h, "lists"), "dragleave", types, { to });
      await h.advance(COLLAPSE);
      expect(isCollapsed(h, "lists")).toBe(true);
    }
  });

  // @tg: verifies:: [[openspec:sidebar#Expanding groups while dragging#Collapse by holding a task]]
  it("collapses an expanded group after a longer time", async () => {
    const h = await open([]);
    await h.dragAcross(h.row("a"), head(h, "lists"));
    await h.advance(COLLAPSE - 50);
    expect(isCollapsed(h, "lists")).toBe(false);
    await h.advance(50);
    expect(isCollapsed(h, "lists")).toBe(true);
  });

  // @tg: verifies:: [[openspec:sidebar#Expanding groups while dragging#One change per visit]]
  it("changes a group once until the pointer has left it", async () => {
    const h = await open(["lists"]);
    const types = ["text/qx-task"];
    const hold = async (el: Element, y: number, ms: number) => {
      // The browser repeats dragover while the pointer rests; a hand also moves it a little
      for (let t = 0; t < ms; t += 50) {
        fire(el, "dragover", types, { x: t % 100 ? 1 : 0, y });
        await h.advance(50);
      }
    };
    await hold(head(h, "lists"), 0, 5000);
    expect(isCollapsed(h, "lists")).toBe(false);
    await hold(entry(h, "lists:list:Work"), 30, 100);
    await hold(head(h, "lists"), 0, 5000);
    expect(isCollapsed(h, "lists")).toBe(false);
    await hold(h.railItem("All"), 60, 100);
    await hold(head(h, "lists"), 0, COLLAPSE + 50);
    expect(isCollapsed(h, "lists")).toBe(true);
    await hold(head(h, "lists"), 0, 5000);
    expect(isCollapsed(h, "lists")).toBe(true);
  });

  // @tg: verifies:: [[openspec:sidebar#Expanding groups while dragging]]
  it("ignores a heading that slid under the resting pointer", async () => {
    const h = await open(["lists"]);
    const types = ["text/qx-task"];
    fire(head(h, "tags"), "dragover", types, { y: 5 });
    await h.advance(COLLAPSE);
    expect(isCollapsed(h, "tags")).toBe(true);
    fire(head(h, "lists"), "dragover", types, { y: 5 });
    await h.advance(COLLAPSE);
    expect(isCollapsed(h, "lists")).toBe(true);
    fire(head(h, "lists"), "dragover", types, { y: 6 });
    await h.advance(EXPAND);
    expect(isCollapsed(h, "lists")).toBe(false);
  });

  // @tg: verifies:: [[openspec:sidebar#Expanding groups while dragging#Holding over the entries]]
  it("keeps a group expanded while the drag is held over its entries", async () => {
    const h = await open([]);
    await h.dragAcross(h.row("a"), head(h, "lists"), entry(h, "lists:list:Work"));
    await h.advance(COLLAPSE * 2);
    expect(isCollapsed(h, "lists")).toBe(false);
  });

  // @tg: verifies:: [[openspec:sidebar#Expanding groups while dragging#State after the drag]]
  it.each(["drop", "cancel"] as const)("keeps and saves the new states after a %s", async (how) => {
    const h = await open(["tags"]);
    const types = ["text/qx-task"];
    const drag = await h.dragAcross(h.row("a"), head(h, "tags"));
    await h.advance(EXPAND);
    fire(head(h, "lists"), "dragover", types, { y: 30 });
    await h.advance(COLLAPSE);
    await drag[how]();
    await h.advance(COLLAPSE * 2);
    expect([isCollapsed(h, "tags"), isCollapsed(h, "lists")]).toEqual([false, true]);
    expect(h.saved.collapsedRailGroups).toMatchObject({ tags: false, lists: true });
  });

  // @tg: verifies:: [[openspec:sidebar#Expanding groups while dragging#Groups that can't take the drag]]
  it("reacts only in groups with entries that take what is dragged", async () => {
    const all: RailGroupKey[] = ["contexts", "favorites", "lists", "tags"];
    /** The groups that expand when `source` is held over each heading in turn */
    const expanded = async (h: Harness, source: Element) => {
      const drag = await h.dragAcross(source, h.railItem("All"));
      const types = source.matches(".qx-task") ? ["text/qx-task"] : ["text/qx-col"];
      for (const [i, key] of all.entries()) {
        fire(head(h, key), "dragover", types, { y: 10 * (i + 1) });
        await h.advance(EXPAND);
      }
      await drag.cancel();
      return all.filter((k) => !isCollapsed(h, k));
    };
    const subtask = async (settings: Record<string, unknown>) => {
      const h = await open(all, settings);
      await h.click(h.$(".qx-chevron", h.row("a"))!);
      return expanded(h, h.row("s"));
    };
    const task = async (settings: Record<string, unknown>) => {
      const h = await open(all, settings);
      return expanded(h, h.row("a"));
    };
    expect(await task({})).toEqual(["lists", "tags"]);
    expect(await task({ pinnedLists: ["Work"] })).toEqual(["favorites", "lists", "tags"]);
    expect(await subtask({ pinnedLists: ["Work"] })).toEqual(["tags"]);
    expect(await subtask({ pinnedTags: ["x"] })).toEqual(["favorites", "tags"]);
  });

  // @tg: verifies:: [[openspec:sidebar#Expanding groups while dragging]]
  it("reacts to lists, favorites and contexts in their own group", async () => {
    const cases: [string, RailGroupKey[], Record<string, unknown>?][] = [
      ["text/qx-col", ["lists"]],
      ["text/qx-col", [], { listSort: "name" }],
      ["text/qx-fav-list", ["favorites"]],
      ["text/qx-fav-tag", ["favorites"]],
      ["text/qx-context", ["contexts"]],
      ["text/plain", []],
    ];
    const all: RailGroupKey[] = ["contexts", "favorites", "lists", "tags"];
    for (const [type, want, settings] of cases) {
      const h = await open(all, settings);
      for (const [i, key] of all.entries()) {
        fire(head(h, key), "dragover", [type], { y: 10 * (i + 1) });
        await h.advance(EXPAND);
      }
      expect(all.filter((k) => !isCollapsed(h, k)), type).toEqual(want);
    }
  });
});
