// @vitest-environment jsdom
// UI tests for the notice after a change that hides a task (openspec/specs/main-view/spec.md "Notice when a change hides a task")
import { describe, expect, it } from "vitest";
import type { Harness, SetupOptions } from "./harness";
import { settle, setup } from "./harness";
import type { ViewFilter } from "../../src/view/filters";

const line = (row: HTMLElement) => row.querySelector<HTMLElement>(":scope > .qx-task-line")!;
const id = (h: Harness, title: string) => h.row(title).dataset.id!;
const hidden = (h: Harness) => h.notices.filter((n) => n.includes("hidden now"));
const open = (section: string, files: Record<string, string>, settings: SetupOptions["settings"] = {}) =>
  setup({ files, settings: { defaultSection: section as "day", autoPostpone: false, ...settings } });

async function filter(h: Harness, ...filters: ViewFilter[]) {
  h.ctx.filters = filters;
  h.ctx.render();
  await settle();
}

async function search(h: Harness, query: string) {
  h.ctx.query = query;
  h.ctx.render();
  await settle();
}

describe("notice when a change hides a task", () => {
  // @tg: verifies:: [[openspec:main-view#Notice when a change hides a task#Tag filter]]
  it("names the filter that hides a subtask made a top-level task", async () => {
    const h = await open("all", { Home: "- [ ] p #home\n  - [ ] s\n- [ ] q #home" });
    await filter(h, { kind: "tag", value: "home", negated: false });
    await h.click(h.$(".qx-chevron", h.row("p"))!);
    await h.drag(h.row("s"), line(h.row("q")));
    expect(h.lines("Home")).toEqual(["- [ ] p #home", "- [ ] s", "- [ ] q #home"]);
    expect(h.queryRow("s")).toBeNull();
    expect(hidden(h)).toEqual(['"s" is hidden now: filter "#home"']);
  });

  // @tg: verifies:: [[openspec:main-view#Notice when a change hides a task#Edited task]]
  it("says that the search hides an edited task", async () => {
    const h = await open("all", { Home: "- [ ] Buy milk\n- [ ] Buy eggs" });
    await search(h, "buy");
    await h.store.update(id(h, "Buy milk"), { title: "Get milk" });
    await settle();
    expect(hidden(h)).toEqual(['"Get milk" is hidden now: no match for the search']);
  });

  // @tg: verifies:: [[openspec:main-view#Notice when a change hides a task#Quick filter]]
  it("names the quick filter and counts several tasks", async () => {
    const h = await open("all", { Home: "- [ ] a [important::yes]\n- [ ] b [important::yes]\n- [ ] c [important::yes]" });
    h.ctx.quickFilter = "important";
    h.ctx.render();
    await settle();
    await h.store.applyDrop([id(h, "a"), id(h, "b")], "edit", (t) => void (t.important = false));
    await settle();
    expect(hidden(h)).toEqual(['2 tasks are hidden now: filter "Important"']);
  });

  // @tg: verifies:: [[openspec:main-view#Notice when a change hides a task#Chosen context]]
  it("names the chosen context", async () => {
    const h = await open("all", { Home: "- [ ] a #work" }, { contexts: [{ name: "Work", tags: [{ tag: "work", includeSubtags: true }], icon: "briefcase", color: "blue" }], activeContext: { kind: "context", name: "Work" } });
    await h.store.update(id(h, "a"), { tags: [] });
    await settle();
    expect(hidden(h)).toEqual(['"a" is hidden now: context "Work"']);
  });

  // @tg: verifies:: [[openspec:main-view#Notice when a change hides a task#Completed subtask]]
  it("names Hide completed for a completed subtask that becomes a top-level task", async () => {
    const h = await open("day", { Home: "- [ ] p 📅 2026-12-05\n  - [ ] x\n  - [x] s ✅ 2026-12-04\n- [ ] q 📅 2026-12-05" });
    await h.click(h.$(".qx-chevron", h.row("p"))!);
    await h.store.applyDrop([h.store.lists[0].tasks[0].children[1].id], "reschedule", (t) => void (t.due = "2026-12-05"), { toTopLevel: true });
    await settle();
    expect(hidden(h)).toEqual(['"s" is hidden now: "Hide completed" is on']);
  });

  // @tg: verifies:: [[openspec:main-view#Notice when a change hides a task#Moved on purpose]]
  it("gives no notice for a move to another list or day, completing or deleting", async () => {
    const h = await open("all", { Home: "- [ ] a 📅 2026-12-05\n- [ ] b 📅 2026-12-05\n- [ ] c 📅 2026-12-05\n- [ ] d 📅 2026-12-05", Work: "" });
    await filter(h, { kind: "list", value: "Home", negated: false });
    h.ctx.quickFilter = "today";
    h.ctx.render();
    await settle();
    await h.drag(h.row("a"), h.railItem("Work"));
    await h.store.postpone(id(h, "b"), "2026-12-07");
    await settle();
    await h.store.batchComplete([id(h, "c")]);
    await settle();
    await h.store.batchDelete([id(h, "d")]);
    await settle();
    expect(h.titles()).toEqual([]);
    expect(hidden(h)).toEqual([]);
  });

  // @tg: verifies:: [[openspec:main-view#Notice when a change hides a task#Undo and filters]]
  it("gives no notice for an undo, a changed file or a changed filter", async () => {
    const h = await open("all", { Home: "- [ ] a\n- [ ] b #x" });
    await h.store.update(id(h, "a"), { tags: ["x"] });
    await filter(h, { kind: "tag", value: "x", negated: false });
    expect(h.titles()).toEqual(["a", "b"]);
    await h.click(h.$(".qx-undo-btn")!);
    expect(h.titles()).toEqual(["b"]);
    await h.vault.externalModify("Projects/Tasks/Home.md", "- [ ] a\n- [ ] b\n");
    await h.advance(1000);
    expect(hidden(h)).toEqual([]);
  });
});
