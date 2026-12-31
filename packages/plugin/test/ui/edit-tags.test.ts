// @vitest-environment jsdom
// UI tests for editing a tag in its chip (openspec/specs/task-detail/spec.md "Editing a tag in its chip"), in the task
// details, the batch details, "Modify tags" and the context dialog
import { describe, expect, it } from "vitest";
import type { TaskContext } from "@quiet-tasks/task-views/contexts";
import type { Harness } from "./harness";
import { setup, text } from "./harness";
import { line } from "./helpers";

const ALL = { defaultSection: "all" } as const;
const editField = () => document.querySelector<HTMLInputElement>(".qx-tag-edit-input");
const suggestions = () => [...document.querySelectorAll(".suggestion-container .suggestion-item")].map(text);

describe("in the task details", () => {
  const labels = (h: Harness) => h.$$(".qx-detail-tag-pill > span:first-child", h.detail!).map(text);
  const edit = async (h: Harness, tag: string) => {
    await h.pointerDblclick(h.$$(".qx-detail-tag-pill > span:first-child", h.detail!).find((s) => text(s) === tag)!);
    return editField()!;
  };
  async function open(tasks: string) {
    const h = await setup({ files: { Home: tasks }, settings: ALL });
    await h.click(line(h.row("a")));
    return h;
  }

  // @tg: verifies:: [[openspec:task-detail#Editing a tag in its chip#Rename a tag of a task]]
  it("changes the tag in its place, only in this task", async () => {
    const h = await open("- [ ] a #x #work #y\n- [ ] b #work");
    const field = await edit(h, "#work");
    expect(field.value).toBe("work");
    expect(document.activeElement).toBe(field);
    expect(suggestions()).toEqual([]);
    await h.type(field, "#office");
    await h.press("Enter", {}, field);
    expect(h.lines("Home")).toEqual(["- [ ] a #x #office #y", "- [ ] b #work"]);
    expect(labels(h)).toEqual(["#x", "#office", "#y"]);
    expect(h.detail).not.toBeNull();
    expect((document.activeElement as HTMLElement).dataset.focusKey).toBe("tag-input");
  });

  // @tg: verifies:: [[openspec:task-detail#Editing a tag in its chip#Leave the field]]
  it("takes the name over when the field is left", async () => {
    const h = await open("- [ ] a #work");
    const field = await edit(h, "#work");
    await h.type(field, "office");
    await h.blur(field);
    expect(h.lines("Home")).toEqual(["- [ ] a #office"]);
    expect(editField()).toBeNull();
  });

  // @tg: verifies:: [[openspec:task-detail#Editing a tag in its chip#Give up editing]]
  it("keeps the tag with Escape and for an empty name", async () => {
    const h = await open("- [ ] a #work");
    let field = await edit(h, "#work");
    await h.type(field, "office");
    await h.press("Escape", {}, field);
    expect(editField()).toBeNull();
    expect(h.detail).not.toBeNull();
    field = await edit(h, "#work");
    await h.type(field, "");
    await h.press("Enter", {}, field);
    expect(editField()).toBeNull();
    expect(h.lines("Home")).toEqual(["- [ ] a #work"]);
    expect(h.app.keymap.scopes).toEqual([]);
  });

  // @tg: verifies:: [[openspec:task-detail#Editing a tag in its chip#Pick a suggestion]]
  it("takes a picked suggestion and suggests no tag the task has", async () => {
    const h = await open("- [ ] a #work #offer\n- [ ] b #office");
    const field = await edit(h, "#work");
    await h.type(field, "off");
    expect(suggestions()).toEqual(["#office"]);
    await h.press("Enter", {}, field);
    expect(h.lines("Home")[0]).toBe("- [ ] a #office #offer");
    expect(editField()).toBeNull();
  });

  // @tg: verifies:: [[openspec:task-detail#Editing a tag in its chip#Name of another tag]]
  it("drops the edited tag when the task has the new one already", async () => {
    const h = await open("- [ ] a #x #work");
    const field = await edit(h, "#x");
    await h.type(field, "Work");
    await h.press("Enter", {}, field);
    expect(h.lines("Home")).toEqual(["- [ ] a #work"]);
  });

  // @tg: verifies:: [[openspec:task-detail#Editing a tag in its chip#Invalid name]]
  it("keeps an invalid name in the field, with a notice for Enter", async () => {
    const h = await open("- [ ] a #work");
    const field = await edit(h, "#work");
    await h.type(field, "123");
    await h.press("Enter", {}, field);
    expect(h.notices.at(-1)).toMatch(/^A tag cannot consist of digits only/);
    await h.blur(field);
    expect(editField()!.value).toBe("123");
    expect(editField()!.getAttribute("aria-invalid")).toBe("true");
    expect(h.lines("Home")).toEqual(["- [ ] a #work"]);
  });

  // @tg: verifies:: [[openspec:task-detail#Editing a tag in its chip#Change only the case]]
  it("changes only the case", async () => {
    const h = await open("- [ ] a #work");
    const field = await edit(h, "#work");
    await h.type(field, "Work");
    await h.press("Enter", {}, field);
    expect(h.lines("Home")).toEqual(["- [ ] a #Work"]);
  });

  it("saves the edited tag with Ctrl+Enter, which closes the details", async () => {
    const h = await open("- [ ] a #work");
    const field = await edit(h, "#work");
    await h.type(field, "office");
    await h.press("Enter", { ctrl: true }, field);
    expect(h.lines("Home")).toEqual(["- [ ] a #office"]);
    expect(h.detail).toBeNull();
  });
});

describe("in pills that wait for Apply", () => {
  const dialog = (h: Harness) => h.modal.contentEl;
  const pill = (h: Harness, tag: string) => h.$$(".qx-batch-pill", dialog(h)).find((p) => text(h.$(".qx-batch-pill-label", p)) === tag)!;
  const labels = (h: Harness) => h.$$(".qx-batch-pill-label", dialog(h)).map(text);
  const button = (h: Harness, tag: string, tip: string) => h.$$("button", pill(h, tag)).find((b) => b.getAttribute("aria-label") === tip)!;
  const applyButton = (h: Harness) => h.button("Apply", dialog(h)) as HTMLButtonElement;
  async function open(tasks: string, ...selected: string[]) {
    const h = await setup({ files: { Home: tasks }, settings: ALL });
    if (selected.length) await h.click(h.button("Batch"));
    for (const t of selected) await h.click(line(h.row(t)));
    await h.contextmenu(line(h.row("a")));
    await h.chooseMenu("Modify tags…");
    return h;
  }
  async function rename(h: Harness, tag: string, to: string) {
    await h.pointerDblclick(h.$(".qx-batch-pill-label", pill(h, tag))!);
    await h.type(editField()!, to);
    await h.press("Enter", {}, editField()!);
  }

  // @tg: verifies:: [[openspec:task-detail#Editing a tag in its chip#Rename a tag of several tasks]]
  it("renames a tag only in the tasks that have it, in one undo step", async () => {
    const h = await open("- [ ] a #one #both\n- [ ] b #both", "a", "b");
    await rename(h, "#one", "uno");
    expect(labels(h)).toEqual(["#uno", "#both"]);
    expect(pill(h, "#uno").classList).toContain("is-added");
    expect(text(h.$(".qx-batch-pill-count", pill(h, "#uno")))).toBe("1/2");
    expect(h.modals).toHaveLength(1);
    expect(h.lines("Home")).toEqual(["- [ ] a #one #both", "- [ ] b #both"]);
    await rename(h, "#both", "all");
    await h.click(applyButton(h));
    expect(h.lines("Home")).toEqual(["- [ ] a #uno #all", "- [ ] b #all"]);
    await h.press("z", { ctrl: true }, h.root);
    expect(h.lines("Home")).toEqual(["- [ ] a #one #both", "- [ ] b #both"]);
  });

  // @tg: verifies:: [[openspec:task-detail#Editing a tag in its chip#Take a new name back]]
  it("takes a new name back, by its button and by typing the old one", async () => {
    const h = await open("- [ ] a #one");
    await rename(h, "#one", "uno");
    await h.click(button(h, "#uno", 'Leave "#one" as it is'));
    expect(labels(h)).toEqual(["#one"]);
    expect(applyButton(h).disabled).toBe(true);
    await rename(h, "#one", "uno");
    await rename(h, "#uno", "one");
    expect(labels(h)).toEqual(["#one"]);
    expect(applyButton(h).disabled).toBe(true);
  });

  it("edits a tag still to be added in its place, but none to be removed", async () => {
    const h = await open("- [ ] a #one");
    for (const t of ["x", "y"]) {
      const add = h.$(".qx-tag-input", dialog(h)) as HTMLInputElement;
      await h.type(add, t);
      await h.press("Enter", {}, add);
    }
    await rename(h, "#x", "z");
    expect(labels(h)).toEqual(["#one", "#z", "#y"]);
    await h.click(button(h, "#one", 'Remove "#one"'));
    await h.pointerDblclick(h.$(".qx-batch-pill-label", pill(h, "#one"))!);
    expect(editField()).toBeNull();
    await h.click(applyButton(h));
    expect(h.lines("Home")).toEqual(["- [ ] a #z #y"]);
  });

  it("gives a tag that every task is to get its new name in all of them", async () => {
    const h = await open("- [ ] a #one\n- [ ] b", "a", "b");
    await h.click(button(h, "#one", 'Add "#one" to every task'));
    await rename(h, "#one", "uno");
    await h.click(applyButton(h));
    expect(h.lines("Home")).toEqual(["- [ ] a #uno", "- [ ] b #uno"]);
  });

  // @tg: verifies:: [[openspec:task-detail#Editing a tag in its chip#Apply while editing]]
  it.each(["click", "Ctrl+Enter"])("takes over the name being typed (%s)", async (way) => {
    const h = await open("- [ ] a #one");
    await h.pointerDblclick(h.$(".qx-batch-pill-label", pill(h, "#one"))!);
    expect(applyButton(h).disabled).toBe(true);
    await h.type(editField()!, "uno");
    expect(applyButton(h).disabled).toBe(false);
    if (way === "click") await h.click(applyButton(h));
    else await h.press("Enter", { ctrl: true }, editField()!);
    expect(h.lines("Home")).toEqual(["- [ ] a #uno"]);
  });

  it("stays open while the edited name is invalid", async () => {
    const h = await open("- [ ] a #one");
    await h.pointerDblclick(h.$(".qx-batch-pill-label", pill(h, "#one"))!);
    await h.type(editField()!, "1,2");
    await h.click(applyButton(h));
    expect(h.notices).toHaveLength(1);
    expect(h.modals).toHaveLength(1);
    expect(h.lines("Home")).toEqual(["- [ ] a #one"]);
  });

  it("edits tags in the batch details too", async () => {
    const h = await setup({ files: { Home: "- [ ] a #one\n- [ ] b #one" }, settings: ALL });
    await h.click(h.button("Batch"));
    for (const t of ["a", "b"]) await h.click(line(h.row(t)));
    await h.click(h.$(".qx-batch-details")!);
    const panel = h.$(".qx-batch-detail")!;
    await h.pointerDblclick(h.$(".qx-batch-pill-label", panel)!);
    await h.type(editField()!, "uno");
    await h.press("Enter", {}, editField()!);
    expect(h.lines("Home")).toEqual(["- [ ] a #one", "- [ ] b #one"]);
    await h.click(h.button("Apply", panel));
    expect(h.lines("Home")).toEqual(["- [ ] a #uno", "- [ ] b #uno"]);
  });
});

describe("in the context dialog", () => {
  const WORK: TaskContext = {
    name: "Work",
    tags: [{ tag: "work", includeSubtags: false }, { tag: "office", includeSubtags: true }],
    color: "blue",
    icon: "briefcase",
  };
  const badges = (h: Harness) => h.$$(".qx-batch-pill-label", h.modal.contentEl);
  async function open() {
    const h = await setup({ files: { Home: "- [ ] a #job/x" }, settings: { ...ALL, contexts: [structuredClone(WORK)] } });
    await h.contextmenu(h.$('.qx-rail-contexts [data-rail-key="contexts:Work"]')!);
    await h.chooseMenu("Edit context");
    return h;
  }

  // @tg: verifies:: [[openspec:contexts#Context dialog#Edit a tag in its badge]]
  it("changes the tag of a badge and keeps its sub-tags setting", async () => {
    const h = await open();
    await h.pointerDblclick(badges(h)[0]);
    await h.type(editField()!, "job");
    expect(suggestions()).toEqual(["#job", "#job/x"]);
    await h.press("Enter", {}, editField()!);
    expect(badges(h).map(text)).toEqual(["#job", "#office"]);
    expect(h.modals).toHaveLength(1);
    await h.click(h.button("Save", h.modal.contentEl));
    expect(h.plugin.settings.contexts[0].tags).toEqual([{ tag: "job", includeSubtags: false }, { tag: "office", includeSubtags: true }]);
  });

  it("drops a badge that becomes one the context has, and saves with a name being typed", async () => {
    const h = await open();
    await h.pointerDblclick(badges(h)[0]);
    await h.type(editField()!, "Office");
    await h.press("Escape", {}, editField()!);
    expect(badges(h).map(text)).toEqual(["#work", "#office"]);
    await h.pointerDblclick(badges(h)[0]);
    await h.type(editField()!, "Office");
    await h.click(h.button("Save", h.modal.contentEl));
    expect(h.plugin.settings.contexts[0].tags).toEqual([{ tag: "office", includeSubtags: true }]);
  });
});
