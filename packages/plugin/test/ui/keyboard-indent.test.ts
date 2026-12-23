// @vitest-environment jsdom
// UI tests for Alt+→ and Alt+← (openspec/specs/task-operations/spec.md "Indenting tasks with the keyboard" and
// "Unindenting subtasks with the keyboard")
import { describe, expect, it } from "vitest";
import type { Harness } from "./harness";
import { setup, text } from "./harness";

const line = (row: HTMLElement) => row.querySelector<HTMLElement>(":scope > .qx-task-line")!;
const ALL = { defaultSection: "all", sortMode: "manual" } as const;
const MY_DAY = { defaultSection: "day", sortMode: "manual" } as const;

const select = (h: Harness, title: string) => h.click(line(h.row(title)));
const expand = (h: Harness, title: string) => h.click(h.$(".qx-chevron", h.row(title))!);
const indent = (h: Harness) => h.press("ArrowRight", { alt: true });
const unindent = (h: Harness) => h.press("ArrowLeft", { alt: true });
async function batch(h: Harness, ...titles: string[]) {
  await h.click(h.button("Batch"));
  for (const t of titles) await h.click(line(h.row(t)));
}

describe("indenting with the keyboard", () => {
  // @tg: verifies:: [[openspec:task-operations#Indenting tasks with the keyboard#Indent a task]]
  it("makes the selected task the last subtask of the task above, expanded and still selected, as one undo step", async () => {
    const h = await setup({ files: { Home: "- [ ] a\n  - [ ] s\n- [ ] b\n- [ ] c" }, settings: ALL });
    const before = h.file("Home");
    await select(h, "b");
    const id = h.ctx.selectedId;
    await indent(h);
    expect(h.lines("Home")).toEqual(["- [ ] a", "  - [ ] s", "  - [ ] b", "- [ ] c"]);
    expect(h.row("b").classList).toContain("is-selected");
    expect(h.ctx.selectedId).toBe(id);
    await h.press("z", { ctrl: true });
    expect(h.file("Home")).toBe(before);
  });

  // @tg: verifies:: [[openspec:task-operations#Indenting tasks with the keyboard#Into the task above of another list]]
  it("indents below the task shown above on a day card, whichever list it is in", async () => {
    const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05 [order::1]", Work: "- [ ] w 📅 2026-12-05 [order::2]" }, settings: MY_DAY });
    await select(h, "w");
    await indent(h);
    expect(h.lines("Home")[1]).toMatch(/^ {2}- \[ \] w 📅 2026-12-05/);
    expect(h.lines("Work")).toEqual([]);
  });

  // @tg: verifies:: [[openspec:task-operations#Indenting tasks with the keyboard#Nothing above]]
  it("does nothing for the first task of a card", async () => {
    const h = await setup({ files: { Home: "- [ ] a\n- [ ] b", Work: "- [ ] w" }, settings: ALL });
    await select(h, "w");
    await indent(h);
    expect(h.lines("Work")).toEqual(["- [ ] w"]);
    expect(h.lines("Home")).toEqual(["- [ ] a", "- [ ] b"]);
    expect(h.notices).toEqual([]);
  });

  // @tg: verifies:: [[openspec:task-operations#Indenting tasks with the keyboard#Subtasks go no deeper]]
  it("leaves a subtask where it is and says so", async () => {
    const h = await setup({ files: { Home: "- [ ] a\n  - [ ] s\n  - [ ] t" }, settings: ALL });
    await expand(h, "a");
    await select(h, "t");
    await indent(h);
    expect(h.lines("Home")).toEqual(["- [ ] a", "  - [ ] s", "  - [ ] t"]);
    expect(h.notices.at(-1)).toBe("A subtask can't be moved below another subtask");
  });

  // @tg: verifies:: [[openspec:task-operations#Indenting tasks with the keyboard#Indent a batch selection]]
  it("indents the ticked tasks together below the task above the topmost one and keeps the selection", async () => {
    const h = await setup({ files: { Home: "- [ ] a\n- [ ] b\n- [ ] c\n- [ ] d" }, settings: ALL });
    const before = h.file("Home");
    await batch(h, "b", "d");
    await indent(h);
    expect(h.lines("Home")).toEqual(["- [ ] a", "  - [ ] b", "  - [ ] d", "- [ ] c"]);
    expect(h.ctx.batchMode).toBe(true);
    expect(h.ctx.batchIds.size).toBe(2);
    await h.press("z", { ctrl: true });
    expect(h.file("Home")).toBe(before);
  });

  // @tg: verifies:: [[openspec:task-operations#Indenting tasks with the keyboard#Ticked with the checkbox]]
  it("works while the checkbox that ticked the task has the focus", async () => {
    const h = await setup({ files: { Home: "- [ ] a\n- [ ] b" }, settings: ALL });
    await h.click(h.button("Batch"));
    const box = h.$(".qx-batch-chk", h.row("b"))!;
    await h.click(box);
    box.focus();
    await h.press("ArrowRight", { alt: true }, box);
    expect(h.lines("Home")).toEqual(["- [ ] a", "  - [ ] b"]);
  });

  // @tg: verifies:: [[openspec:task-operations#Indenting tasks with the keyboard#Selection over two cards]]
  it("asks for tasks of one card when the selection spans two", async () => {
    const h = await setup({ files: { Home: "- [ ] a\n- [ ] b", Work: "- [ ] w\n- [ ] x" }, settings: ALL });
    await batch(h, "b", "x");
    await indent(h);
    expect(h.lines("Home")).toEqual(["- [ ] a", "- [ ] b"]);
    expect(h.lines("Work")).toEqual(["- [ ] w", "- [ ] x"]);
    expect(h.notices.at(-1)).toBe("Select tasks of one card to move them");
  });

  // @tg: verifies:: [[openspec:task-operations#Indenting tasks with the keyboard#Tab keeps moving the focus]]
  it("leaves Tab to the browser and the key alone in a text field", async () => {
    const h = await setup({ files: { Home: "- [ ] a\n- [ ] b" }, settings: ALL });
    await select(h, "b");
    let prevented = true;
    h.root.addEventListener("keydown", (ev) => (prevented = ev.defaultPrevented), { once: true });
    await h.press("Tab");
    expect(prevented).toBe(false);
    const search = h.$(".qx-search")!;
    search.focus();
    await h.press("ArrowRight", { alt: true }, search);
    expect(h.lines("Home")).toEqual(["- [ ] a", "- [ ] b"]);
  });
});

describe("unindenting with the keyboard", () => {
  // @tg: verifies:: [[openspec:task-operations#Unindenting subtasks with the keyboard#Unindent a subtask]]
  it("puts the subtask right after its task as a top-level task, as one undo step", async () => {
    const h = await setup({ files: { Home: "- [ ] a\n  - [ ] s\n  - [ ] t\n- [ ] b" }, settings: ALL });
    const before = h.file("Home");
    await expand(h, "a");
    await select(h, "s");
    await unindent(h);
    expect(h.lines("Home")).toEqual(["- [ ] a", "  - [ ] t", "- [ ] s", "- [ ] b"]);
    expect(h.row("s").classList).toContain("is-selected");
    await h.press("z", { ctrl: true });
    expect(h.file("Home")).toBe(before);
  });

  // @tg: verifies:: [[openspec:task-operations#Unindenting subtasks with the keyboard#Back after indenting]]
  it("undoes an indent in the list when pressed right after it", async () => {
    const h = await setup({ files: { Home: "- [ ] a\n- [ ] b\n- [ ] c" }, settings: ALL });
    await select(h, "b");
    await indent(h);
    await unindent(h);
    expect(h.lines("Home")).toEqual(["- [ ] a", "- [ ] b", "- [ ] c"]);
  });

  // @tg: verifies:: [[openspec:task-operations#Unindenting subtasks with the keyboard#On a day card]]
  it("gives a subtask the day of the card it is shown on, with a notice", async () => {
    const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05\n  - [ ] s\n- [ ] b 📅 2026-12-05" }, settings: MY_DAY });
    await expand(h, "a");
    await select(h, "s");
    await unindent(h);
    const card = h.$$(".qx-day-card").find((c) => text(c.querySelector(".qx-day-card-title")).includes("Today"))!;
    expect(h.titles(card)).toEqual(["a", "s", "b"]);
    expect(h.file("Home")).toMatch(/^- \[ \] s 📅 2026-12-05/m);
    expect(h.notices.at(-1)).toMatch(/^Rescheduled to/);
  });

  // @tg: verifies:: [[openspec:task-operations#Unindenting subtasks with the keyboard#Nested subtask]]
  it("moves a subtask of a subtask one level up", async () => {
    const h = await setup({ files: { Home: "- [ ] a\n  - [ ] s\n    - [ ] deep\n  - [ ] t" }, settings: ALL });
    await expand(h, "a");
    await expand(h, "s");
    await select(h, "deep");
    await unindent(h);
    expect(h.lines("Home")).toEqual(["- [ ] a", "  - [ ] s", "  - [ ] deep", "  - [ ] t"]);
  });

  // @tg: verifies:: [[openspec:task-operations#Unindenting subtasks with the keyboard#Unindent a batch selection]]
  it("moves the ticked subtasks of one task together", async () => {
    const h = await setup({ files: { Home: "- [ ] a\n  - [ ] s\n  - [ ] t\n  - [ ] u\n- [ ] b\n  - [ ] v" }, settings: ALL });
    await expand(h, "a");
    await expand(h, "b");
    await batch(h, "s", "u");
    await unindent(h);
    expect(h.lines("Home")).toEqual(["- [ ] a", "  - [ ] t", "- [ ] s", "- [ ] u", "- [ ] b", "  - [ ] v"]);
    expect(h.ctx.batchIds.size).toBe(2);
    await h.click(line(h.row("v")));
    await h.click(line(h.row("u")));
    await h.click(line(h.row("s")));
    await h.click(line(h.row("t")));
    await unindent(h);
    expect(h.notices.at(-1)).toBe("Select subtasks of one task to make them top-level tasks");
  });

  // @tg: verifies:: [[openspec:task-operations#Unindenting subtasks with the keyboard#Top-level task]]
  it("leaves a top-level task alone", async () => {
    const h = await setup({ files: { Home: "- [ ] a\n- [ ] b" }, settings: ALL });
    await select(h, "b");
    await unindent(h);
    expect(h.lines("Home")).toEqual(["- [ ] a", "- [ ] b"]);
    expect(h.notices).toEqual([]);
  });

  // @tg: verifies:: [[openspec:commands#Clipboard and keyboard move commands#Indent and unindent by command]]
  it("offers both as commands where the keys apply", async () => {
    const h = await setup({ files: { Home: "- [ ] a\n- [ ] b" }, settings: ALL });
    await select(h, "b");
    expect(h.available("task-unindent")).toBe(false);
    await h.runCommand("task-indent");
    expect(h.lines("Home")).toEqual(["- [ ] a", "  - [ ] b"]);
    expect(h.available("task-indent")).toBe(false);
    await h.runCommand("task-unindent");
    expect(h.lines("Home")).toEqual(["- [ ] a", "- [ ] b"]);
  });
});
