// @vitest-environment jsdom
// UI tests for text dropped on the view (openspec/specs/task-clipboard/spec.md "Dropping text on the view") and tasks dropped
// on a note (openspec/specs/obsidian-links/spec.md "Dropping a task on a note")
import { describe, expect, it } from "vitest";
import type { Harness } from "./harness";
import { setup, text } from "./harness";

const line = (row: HTMLElement) => row.querySelector<HTMLElement>(":scope > .qx-task-line")!;
const marked = (h: Harness) => h.$$(".is-drag-over, .is-drop-before, .is-drop-after, .is-drop-into");

describe("dropping text on the view", () => {
  // @tg: verifies:: [[openspec:task-clipboard#Dropping text on the view#After a task]]
  it("adds the dropped task lines after the task under the pointer", async () => {
    const h = await setup({ files: { Home: "- [ ] a\n- [ ] b" }, settings: { defaultSection: "all" } });
    const drag = await h.dragText("- [ ] x 📅 2026-12-09\n  - [ ] y\n", line(h.row("a")));
    expect(drag.effect).toBe("copy");
    expect(marked(h)).toEqual([h.row("a")]);
    expect(h.row("a").classList).toContain("is-drop-after");
    await drag.drop();
    expect(marked(h)).toEqual([]);
    expect(h.lines("Home")).toEqual(["- [ ] a", "- [ ] x 📅 2026-12-09", "  - [ ] y", "- [ ] b"]);
    expect(h.notices.at(-1)).toBe("Pasted 1 task");
    await h.click(h.$(".qx-undo-btn")!);
    expect(h.lines("Home")).toEqual(["- [ ] a", "- [ ] b"]);
  });

  // @tg: verifies:: [[openspec:task-clipboard#Dropping text on the view#On a card]]
  it("gives the tasks what the card stands for", async () => {
    const h = await setup({ files: { Home: "- [ ] a", Work: "" }, settings: { defaultSection: "schedule" } });
    await (await h.dragText("- [ ] x", h.$('.qx-tl-slot[data-hour="14"]')!)).drop();
    expect(h.store.lists.flatMap((l) => l.tasks).find((t) => t.title === "x")).toMatchObject({ due: "2026-12-05", time: "14:00" });
    await (await h.dragText("- [ ] y", h.railItem("Work"))).drop();
    expect(h.lines("Work")).toContain("- [ ] y");
    await h.click(h.railItem("Matrix"));
    const quad = h.$('.qx-quad-card[data-quad="0"]')!;
    const drag = await h.dragText("- [ ] z", quad.querySelector(".qx-quad-head")!);
    expect(marked(h)).toEqual([quad]);
    await drag.drop();
    expect(h.titles(quad)).toEqual(["z"]);
  });

  // @tg: verifies:: [[openspec:task-clipboard#Dropping text on the view#Other text]]
  it("creates nothing from other text, and keeps a pending cut", async () => {
    const h = await setup({ files: { Home: "- [ ] a\n- [ ] b" }, settings: { defaultSection: "all" } });
    await h.click(line(h.row("a")));
    await h.clipboardEvent("cut");
    await (await h.dragText("milk\neggs", line(h.row("b")))).drop();
    expect(h.lines("Home")).toEqual(["- [ ] a", "- [ ] b"]);
    expect(h.notices.at(-1)).toBe("The dropped text holds no tasks");
    expect(h.row("a").classList).toContain("is-cut");
  });

  // @tg: verifies:: [[openspec:task-clipboard#Dropping text on the view#Not taken]]
  it("leaves files, links, text fields and boards without a paste target alone", async () => {
    const h = await setup({ files: { Home: "- [ ] a" }, settings: { defaultSection: "all" } });
    expect((await h.dragText("x", line(h.row("a")), { "text/uri-list": "https://example.com" })).taken).toBe(false);
    expect((await h.dragText("x", h.$(".qx-search")!)).taken).toBe(false);
    await h.click(h.railItem("Statistics"));
    expect((await h.dragText("- [ ] x", h.$(".qx-board, .qx-body")!)).taken).toBe(false);
  });
});

describe("dropping a task on a note", () => {
  const LINK = (title: string) => `\\[\\[Home#\\^qx-[a-z0-9]{6}\\|${title}\\]\\]`;

  // @tg: verifies:: [[openspec:obsidian-links#Dropping a task on a note#Task without a block id]]
  it("writes a link to the task at the place of the drop and gives the task a block id", async () => {
    const h = await setup({ files: { Home: "- [ ] Call Bob\n- [ ] b ^mine" }, settings: { defaultSection: "all" } });
    const task = h.row("Call Bob");
    const b = h.row("b");
    const { view, editor } = await h.openNote("Plan.md", "Next: \n", { cursor: 6 });
    const ev = await h.dragToNote(task, view);
    expect(ev.defaultPrevented).toBe(true);
    expect(editor.getValue()).toMatch(new RegExp(`^Next: ${LINK("Call Bob")}\n$`));
    expect(h.lines("Home")[0]).toMatch(/^- \[ \] Call Bob \^qx-[a-z0-9]{6}$/);
    editor.setCursor({ line: 1, ch: 0 });
    await h.dragToNote(b, view);
    expect(editor.getValue().split("\n")[1]).toBe("[[Home#^mine|b]]");
  });

  // @tg: verifies:: [[openspec:obsidian-links#Dropping a task on a note#Selection]]
  it("writes a link per task of a selection, with one undo step for the block ids", async () => {
    const h = await setup({ files: { Home: "- [ ] a\n- [ ] b" }, settings: { defaultSection: "all" } });
    await h.click(h.button("Batch", h.header));
    for (const t of ["a", "b"]) await h.click(line(h.row(t)));
    const row = h.row("a");
    const { view, editor } = await h.openNote("Plan.md", "", { cursor: 0 });
    await h.dragToNote(row, view);
    expect(editor.getValue()).toMatch(new RegExp(`^${LINK("a")}\n${LINK("b")}$`));
    await h.store.undo();
    expect(h.lines("Home")).toEqual(["- [ ] a", "- [ ] b"]);
  });

  // @tg: verifies:: [[openspec:obsidian-links#Dropping a task on a note#List file]]
  it("does not write into a list file", async () => {
    const h = await setup({ files: { Home: "- [ ] a", Work: "- [ ] w" }, settings: { defaultSection: "all" } });
    const row = h.row("a");
    const { view, editor } = await h.openNote("Projects/Tasks/Work.md", undefined, { cursor: 0 });
    await h.dragToNote(row, view);
    expect(text({ textContent: editor.getValue() } as Element)).toContain("- [ ] w");
    expect(editor.changes).toEqual([]);
    expect(h.lines("Home")).toEqual(["- [ ] a"]);
    expect(h.notices.at(-1)).toBe("Links to tasks can't be dropped into list files");
  });
});
