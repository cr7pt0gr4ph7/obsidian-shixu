// @vitest-environment jsdom
// UI tests for "Modify tags…" in the task menu (openspec/specs/task-detail/spec.md "Modify tags dialog")
import { describe, expect, it } from "vitest";
import type { Harness } from "./harness";
import { settle, setup, text } from "./harness";
import { line } from "./helpers";

const ALL = { defaultSection: "all" } as const;
const dialog = (h: Harness) => h.modal.contentEl;
const input = (h: Harness) => h.$(".qx-tag-input", dialog(h)) as HTMLInputElement;
const labels = (h: Harness) => h.$$(".qx-batch-pill-label", dialog(h)).map(text);
const pill = (h: Harness, label: string) => h.$$(".qx-batch-pill", dialog(h)).find((p) => text(h.$(".qx-batch-pill-label", p)) === label)!;
const act = (h: Harness, label: string, tip: string) => h.click(h.$$("button", pill(h, label)).find((b) => b.getAttribute("aria-label") === tip)!);
const applyButton = (h: Harness) => h.button("Apply", dialog(h)) as HTMLButtonElement;
const undo = (h: Harness) => h.press("z", { ctrl: true }, h.root);
async function open(h: Harness, title: string) {
  await h.contextmenu(line(h.row(title)));
  await h.chooseMenu("Modify tags…");
}

describe("modify tags dialog", () => {
  // @tg: verifies:: [[openspec:task-detail#Tags, goals, blockers and people of several tasks#Tag in different cases on several tasks]]
  it("shows a tag in different cases once and removes every spelling", async () => {
    const h = await setup({ files: { Home: "- [ ] a #Work\n- [ ] b #work\n- [ ] c #work" }, settings: ALL });
    await h.click(h.button("Batch"));
    for (const t of ["a", "b"]) await h.click(line(h.row(t)));
    await open(h, "a");
    expect(labels(h)).toEqual(["#work"]);
    expect(h.$(".qx-batch-pill-count", pill(h, "#work"))).toBeNull();
    await act(h, "#work", 'Remove "#work" from every task');
    await h.click(applyButton(h));
    expect(h.lines("Home")).toEqual(["- [ ] a", "- [ ] b", "- [ ] c #work"]);
  });

  // @tg: verifies:: [[openspec:task-detail#Modify tags dialog#Add and remove tags of a task]]
  it("shows the tags of a task and changes them in one undo step", async () => {
    const h = await setup({ files: { Home: "- [ ] a #home #old\n- [ ] b #work" }, settings: ALL });
    await open(h, "a");
    expect(text(h.modal.titleEl)).toBe("Modify tags");
    expect(text(h.$(".qx-batch-names", dialog(h)))).toBe("a");
    expect(labels(h)).toEqual(["#home", "#old"]);
    expect(applyButton(h).disabled).toBe(true);
    await act(h, "#old", 'Remove "#old"');
    await h.type(input(h), "wo");
    const items = [...document.querySelectorAll<HTMLElement>(".suggestion-container .suggestion-item")];
    expect(items.map(text)).toEqual(["#work", "Add tag#wo"]);
    await h.click(items[0]);
    expect(pill(h, "#work").classList).toContain("is-added");
    expect(h.lines("Home")[0]).toBe("- [ ] a #home #old");
    await h.click(applyButton(h));
    expect(h.modals).toHaveLength(0);
    expect(h.lines("Home")).toEqual(["- [ ] a #home #work", "- [ ] b #work"]);
    await undo(h);
    expect(h.lines("Home")[0]).toBe("- [ ] a #home #old");
  });

  // @tg: verifies:: [[openspec:task-detail#Modify tags dialog#Modify the tags of a selection]]
  it("changes the tags of every selected task in one undo step and keeps batch mode", async () => {
    const h = await setup({ files: { Home: "- [ ] a #both #one\n- [ ] b #both\n- [ ] c #both" }, settings: ALL });
    await h.click(h.button("Batch"));
    for (const t of ["a", "b"]) await h.click(line(h.row(t)));
    await open(h, "a");
    expect(text(h.modal.titleEl)).toBe("Modify tags of 2 tasks");
    expect(text(h.$(".qx-batch-pill-count", pill(h, "#one")))).toBe("1/2");
    expect(h.$(".qx-batch-pill-count", pill(h, "#both"))).toBeNull();
    await act(h, "#one", 'Add "#one" to every task');
    await act(h, "#both", 'Remove "#both" from every task');
    await h.type(input(h), "new");
    await h.press("Enter", {}, input(h));
    await h.click(applyButton(h));
    expect(h.lines("Home")).toEqual(["- [ ] a #one #new", "- [ ] b #one #new", "- [ ] c #both"]);
    expect(h.notices).toContain("Changed 2 tasks");
    expect(h.ctx.batchMode).toBe(true);
    expect(h.ctx.batchIds.size).toBe(2);
    await undo(h);
    expect(h.lines("Home")).toEqual(["- [ ] a #both #one", "- [ ] b #both", "- [ ] c #both"]);
  });

  // @tg: verifies:: [[openspec:task-detail#Modify tags dialog#Modify tags with the keyboard]]
  it("adds the typed tag with Enter and applies with Enter in the empty input", async () => {
    const h = await setup({ files: { Home: "- [ ] a" }, settings: ALL });
    await open(h, "a");
    await h.type(input(h), "trip");
    await h.press("Enter", {}, input(h));
    expect(labels(h)).toEqual(["#trip"]);
    expect(h.lines("Home")).toEqual(["- [ ] a"]);
    await h.press("Enter", {}, input(h));
    expect(h.modals).toHaveLength(0);
    expect(h.lines("Home")).toEqual(["- [ ] a #trip"]);
  });

  // @tg: verifies:: [[openspec:task-detail#Modify tags dialog#Typed tag counts]]
  it.each(["click", "Ctrl+Enter"])("takes over a tag that was not entered (%s)", async (way) => {
    const h = await setup({ files: { Home: "- [ ] a" }, settings: ALL });
    await open(h, "a");
    await h.type(input(h), "trip");
    expect(applyButton(h).disabled).toBe(false);
    if (way === "click") await h.click(applyButton(h));
    else await h.press("Enter", { ctrl: true }, input(h));
    expect(h.lines("Home")).toEqual(["- [ ] a #trip"]);
  });

  // @tg: verifies:: [[openspec:task-detail#Modify tags dialog#Invalid typed tag]]
  it("stays open for text that can't be a tag", async () => {
    const h = await setup({ files: { Home: "- [ ] a" }, settings: ALL });
    await open(h, "a");
    await h.type(input(h), "123");
    await h.click(applyButton(h));
    expect(h.notices).toHaveLength(1);
    expect(h.modals).toHaveLength(1);
    expect(h.lines("Home")).toEqual(["- [ ] a"]);
  });

  // @tg: verifies:: [[openspec:task-detail#Modify tags dialog#Cancel the dialog]]
  it.each(["Cancel", "Escape"])("changes nothing with %s", async (way) => {
    const h = await setup({ files: { Home: "- [ ] a #x" }, settings: ALL });
    await open(h, "a");
    await act(h, "#x", 'Remove "#x"');
    if (way === "Cancel") await h.click(h.button("Cancel", dialog(h)));
    else {
      h.modal.close(); // Obsidian closes a dialog on Escape itself
      await settle();
    }
    expect(h.modals).toHaveLength(0);
    expect(h.lines("Home")).toEqual(["- [ ] a #x"]);
  });

  // @tg: verifies:: [[openspec:task-detail#Modify tags dialog]]
  it("closes when the task is gone", async () => {
    const h = await setup({ files: { Home: "- [ ] a" }, settings: ALL });
    await open(h, "a");
    await h.store.batchDelete([h.store.lists[0].tasks[0].id]);
    await h.advance(0);
    expect(h.modals).toHaveLength(0);
  });
});
