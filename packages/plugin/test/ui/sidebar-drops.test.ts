// @vitest-environment jsdom
// UI tests for drops on sidebar entries and the order of "My favorites" (openspec/specs/sidebar/spec.md)
import { describe, expect, it } from "vitest";
import type { Harness } from "./harness";
import { setup } from "./harness";
import { line } from "./helpers";

const fav = (h: Harness, kind: "list" | "tag", name: string) => h.$(`[data-rail-key="favorites:${kind}:${name}"]`)!;
const favorites = (h: Harness) => h.$$('[data-rail-key^="favorites:"]').map((el) => el.dataset.railKey!.replace(/^favorites:\w+:/, ""));

describe("dropping tasks on the sidebar", () => {
  // @tg: verifies:: [[openspec:task-rows#Dragging tasks#Drop target highlight]]
  it("highlights a list until the task leaves it or is dropped", async () => {
    const h = await setup({ files: { Home: "- [ ] a", Work: "- [ ] w" }, settings: { defaultSection: "all" } });
    const away = await h.dragAcross(h.row("a"), h.railItem("Work"), h.railItem("Statistics"));
    expect(h.railItem("Work").classList).not.toContain("is-drag-over");
    await away.cancel();
    const drag = await h.dragAcross(h.row("a"), h.railItem("Work"));
    expect(h.railItem("Work").classList).toContain("is-drag-over");
    await drag.drop();
    expect(h.railItem("Work").classList).not.toContain("is-drag-over");
    expect(h.lines("Work")).toEqual(["- [ ] w", "- [ ] a"]);
  });

  // @tg: verifies:: [[openspec:sidebar#Dropping tasks on tags and My day#Drop on a tag]]
  it("adds the tag and leaves the task and a subtask where they are", async () => {
    const h = await setup({ files: { Home: "- [ ] a\n  - [ ] s\n- [ ] b #work" }, settings: { defaultSection: "all" } });
    const drag = await h.dragAcross(h.row("a"), h.railItem("work"));
    expect(h.railItem("work").classList).toContain("is-drag-over");
    await drag.drop();
    expect(h.railItem("work").classList).not.toContain("is-drag-over");
    expect(h.lines("Home")).toEqual(["- [ ] a #work", "  - [ ] s", "- [ ] b #work"]);
    expect(h.notices.at(-1)).toBe("Added #work to 1 task");
    await h.click(h.$(".qx-chevron", h.row("a"))!);
    await h.drag(h.row("s"), h.railItem("work"));
    expect(h.lines("Home")[1]).toBe("  - [ ] s #work");
    const before = h.notices.length;
    await h.drag(h.row("b"), h.railItem("work"));
    expect(h.notices).toHaveLength(before);
  });

  // @tg: verifies:: [[openspec:sidebar#Tags in different cases#Drop on a tag in another case]]
  it("leaves a task with the tag in another case unchanged and adds the shown spelling", async () => {
    const h = await setup({ files: { Home: "- [ ] a #Work\n- [ ] b #work\n- [ ] c #work\n- [ ] d" }, settings: { defaultSection: "all" } });
    await h.drag(h.row("a"), h.railItem("work"));
    await h.drag(h.row("d"), h.railItem("work"));
    expect(h.lines("Home")).toEqual(["- [ ] a #Work", "- [ ] b #work", "- [ ] c #work", "- [ ] d #work"]);
  });

  // @tg: verifies:: [[openspec:sidebar#Dropping tasks on tags and My day#Selection on a tag]]
  it("adds the tag to a selection in one step and keeps batch mode", async () => {
    const h = await setup({ files: { Home: "- [ ] a\n- [ ] b #work\n- [ ] c" }, settings: { defaultSection: "all" } });
    await h.click(h.button("Batch", h.header));
    for (const t of ["a", "b", "c"]) await h.click(line(h.row(t)));
    await h.drag(h.row("a"), h.railItem("work"));
    expect(h.lines("Home")).toEqual(["- [ ] a #work", "- [ ] b #work", "- [ ] c #work"]);
    expect(h.notices.at(-1)).toBe("Added #work to 2 tasks");
    expect(h.ctx.batchMode).toBe(true);
    expect(h.ctx.batchIds.size).toBe(3);
    await h.click(h.$(".qx-undo-btn")!);
    expect(h.lines("Home")).toEqual(["- [ ] a", "- [ ] b #work", "- [ ] c"]);
  });

  // @tg: verifies:: [[openspec:sidebar#Dropping tasks on tags and My day#Selected task with a selected subtask on a tag]]
  it("adds the tag to a selected subtask of a selected task, but not to its other subtasks", async () => {
    const h = await setup({ files: { Home: "- [ ] a #work\n  - [ ] s\n  - [ ] t" }, settings: { defaultSection: "all" } });
    await h.click(h.$(".qx-chevron", h.row("a"))!);
    await h.click(h.button("Batch", h.header));
    for (const t of ["a", "s"]) await h.click(line(h.row(t)));
    await h.drag(h.row("a"), h.railItem("work"));
    expect(h.lines("Home")).toEqual(["- [ ] a #work", "  - [ ] s #work", "  - [ ] t"]);
    expect(h.notices.at(-1)).toBe("Added #work to 1 task");
  });

  // @tg: verifies:: [[openspec:sidebar#Dropping tasks on tags and My day#Nested tag on its parent tag]]
  it("adds a tag to a task that only has one nested below it", async () => {
    const h = await setup({ files: { Home: "- [ ] a #work/meetings\n- [ ] b #work" }, settings: { defaultSection: "all" } });
    await h.drag(h.row("a"), h.railItem("work"));
    expect(h.lines("Home")).toEqual(["- [ ] a #work/meetings #work", "- [ ] b #work"]);
  });

  // @tg: verifies:: [[openspec:sidebar#Dropping tasks on tags and My day#Drop on My day]]
  it("moves a task to today, a subtask as a top-level task", async () => {
    const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-09\n  - [ ] s" }, settings: { defaultSection: "all" } });
    await h.click(h.$(".qx-chevron", h.row("a"))!);
    await h.drag(h.row("s"), h.railItem("My day"));
    await h.drag(h.row("a"), h.railItem("My day"));
    expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-05", "- [ ] s 📅 2026-12-05"]);
    expect(h.notices.at(-1)).toBe("Rescheduled to Today");
    const other = await h.dragAcross(h.row("a"), h.railItem("My week"));
    expect(h.railItem("My week").classList).not.toContain("is-drag-over");
    await other.cancel();
  });
});

describe("order of the favorites", () => {
  const open = () =>
    setup({
      files: { A: "- [ ] a #x #y", B: "", C: "" },
      settings: { defaultSection: "all", listOrder: ["A", "B", "C"], pinnedLists: ["C", "A", "B"], pinnedTags: ["y", "x"], listSort: "name" },
    });

  // @tg: verifies:: [[openspec:sidebar#Reordering favorites#Drag a favorite]]
  it("reorders the favorites and not My lists", async () => {
    const h = await open();
    expect(favorites(h)).toEqual(["C", "A", "B", "y", "x"]);
    const drag = await h.dragAcross(fav(h, "list", "C"), fav(h, "list", "A"));
    expect(fav(h, "list", "A").classList).toContain("is-drop-after");
    await drag.drop();
    expect(favorites(h)).toEqual(["A", "C", "B", "y", "x"]);
    await h.drag(fav(h, "list", "B"), fav(h, "list", "A"));
    await h.drag(fav(h, "tag", "x"), fav(h, "tag", "y"));
    expect(favorites(h)).toEqual(["B", "A", "C", "x", "y"]);
    expect(h.saved.pinnedLists).toEqual(["B", "A", "C"]);
    expect(h.settings.listOrder).toEqual(["A", "B", "C"]);
  });

  // @tg: verifies:: [[openspec:sidebar#Reordering favorites#Lists and tags stay apart]]
  it("refuses a favorite on an entry of the other kind and on My lists", async () => {
    const h = await open();
    const targets = [fav(h, "tag", "x"), h.$('[data-rail-key="lists:list:A"]')!, h.$('.qx-list-section[data-list="A"]')!];
    for (const target of targets) {
      const drag = await h.dragAcross(fav(h, "list", "C"), target);
      expect(h.$$(".is-drop-before, .is-drop-after, .is-drag-over")).toEqual([]);
      await drag.drop();
    }
    expect(favorites(h)).toEqual(["C", "A", "B", "y", "x"]);
    expect(h.settings.listOrder).toEqual(["A", "B", "C"]);
  });
});
