// @vitest-environment jsdom
// UI tests for openspec/specs/contexts/spec.md
import { describe, expect, it } from "vitest";
import { PALETTE } from "@quiet-tasks/task-store/lists/appearance";
import type { TaskContext } from "@quiet-tasks/task-views/contexts";
import { Harness, settle, setup, text } from "./harness";
import { line, WORK } from "./helpers";

const HOME: TaskContext = { name: "Home", tags: [{ tag: "home", includeSubtags: true }], color: "green", icon: "home" };

/** Entries of "My contexts" */
const contextItems = (h: Harness) => h.$$(".qx-rail-contexts .qx-rail-item:not(.qx-rail-unassigned)");
const unassigned = (h: Harness) => h.$(".qx-rail-contexts .qx-rail-unassigned");
const contextItem = (h: Harness, name: string) => h.$(`.qx-rail-contexts [data-rail-key="contexts:${name}"]`)!;
const contextLabels = (h: Harness) => contextItems(h).map((el) => text(el.querySelector(".qx-rail-label")));
const badge = (el: Element) => el.querySelector(".qx-rail-badge")?.textContent ?? null;
const heading = (h: Harness) => h.byText(".qx-rail-group-row", "My contexts");
const plusButton = (h: Harness) => heading(h).querySelector<HTMLElement>(".qx-rail-plus:not(.qx-rail-context-sort)");
const sortButton = (h: Harness) => heading(h).querySelector<HTMLElement>(".qx-rail-context-sort");
const clearButton = (h: Harness) => heading(h).querySelector<HTMLElement>(".qx-rail-tag-clear");
/** Tag badges of the open context dialog, and the input that adds one */
const tagBadges = (h: Harness) => h.$$(".qx-batch-pill", h.modal.contentEl);
const tagLabels = (h: Harness) => tagBadges(h).map((b) => text(b.querySelector(".qx-batch-pill-label")));
const tagInput = (h: Harness) => h.$(".qx-tag-input", h.modal.contentEl) as HTMLInputElement;
const badgeButton = (h: Harness, i: number, tip: string) => h.$$("button", tagBadges(h)[i]).find((b) => b.getAttribute("aria-label") === tip)!;
const subtagsOn = (h: Harness, i: number) => badgeButton(h, i, "Include sub-tags").getAttribute("aria-pressed") === "true";
const nameField = (h: Harness) => h.modal.contentEl.querySelector(".qx-context-name") as HTMLInputElement;

/** Fill in the open context dialog without tags: the name, then the tags, each entered with Enter */
async function fillDialog(h: Harness, name: string, tags: [string, boolean][]) {
  await h.type(nameField(h), name);
  for (const [i, [tag, subtags]] of tags.entries()) {
    await h.type(tagInput(h), tag);
    await h.press("Enter", {}, tagInput(h));
    if (subtagsOn(h, i) !== subtags) await h.click(badgeButton(h, i, "Include sub-tags"));
  }
}

async function contextMenu(h: Harness, name: string, item: string) {
  await h.contextmenu(contextItem(h, name));
  await h.chooseMenu(item);
}

describe("contexts", () => {
  describe("My contexts group", () => {
    // @tg: verifies:: [[openspec:contexts#My contexts group#Entries with counts]]
    it("lists the contexts with the number of their open tasks", async () => {
      const h = await setup({ files: { Inbox: "- [ ] a #work\n- [ ] b #work\n- [ ] c #home\n- [x] d #home" }, settings: { contexts: [WORK, HOME] } });
      expect(contextLabels(h)).toEqual(["Work", "Home"]);
      expect(badge(contextItem(h, "Work"))).toBe("2");
      expect(badge(contextItem(h, "Home"))).toBe("1");
      // Between the sections and "My favorites"
      const groups = h.$$(".qx-rail-group-row").map((g) => text(g.querySelector(".qx-rail-group-toggle")));
      expect(groups.slice(0, 2)).toEqual(["My contexts", "My favorites"]);
    });

    // @tg: verifies:: [[openspec:contexts#My contexts group#Counts ignore the chosen context]]
    it("keeps the counts of the other contexts while one is chosen", async () => {
      const h = await setup({ files: { Inbox: "- [ ] c #home" }, settings: { contexts: [WORK, HOME] } });
      await h.click(contextItem(h, "Work"));
      expect(badge(contextItem(h, "Home"))).toBe("1");
    });

    // @tg: verifies:: [[openspec:contexts#My contexts group#Entry tooltip]]
    it("shows the tags of a context in its tooltip, to the right", async () => {
      const work: TaskContext = { ...WORK, tags: [{ tag: "work", includeSubtags: true }, { tag: "office", includeSubtags: false }] };
      const h = await setup({ settings: { contexts: [work, { ...HOME, name: "Empty", tags: [] }] } });
      expect(contextItem(h, "Work").getAttribute("aria-label")).toBe("Tags: #work (with sub-tags), #office");
      expect(contextItem(h, "Work").dataset.tooltipPosition).toBe("right");
      expect(contextItem(h, "Empty").getAttribute("aria-label")).toBe("No tags yet: edit the context to add some");
    });

    // @tg: verifies:: [[openspec:contexts#My contexts group#No contexts]]
    it("shows a hint without contexts", async () => {
      const h = await setup({ files: { Inbox: "- [ ] a" } });
      expect(contextItems(h)).toHaveLength(0);
      expect(text(h.$(".qx-rail-empty-context"))).toMatch(/^No contexts yet/);
      expect(plusButton(h)!.getAttribute("aria-label")).toBe("New context");
    });

    // @tg: verifies:: [[openspec:contexts#My contexts group#New context button]]
    it("opens the New context dialog from the + in its heading", async () => {
      const h = await setup();
      await h.click(plusButton(h)!);
      expect(h.modal.titleEl.textContent).toBe("New context");
      expect(tagBadges(h)).toHaveLength(0);
      expect(nameField(h).value).toBe("");
    });

    // @tg: verifies:: [[openspec:contexts#My contexts group#Collapse the group]]
    it("collapses the group and keeps it collapsed after a restart", async () => {
      const h = await setup({ settings: { contexts: [WORK] } });
      await h.click(heading(h).querySelector(".qx-rail-group-toggle")!);
      expect(contextItems(h)).toHaveLength(0);
      expect(h.saved.collapsedRailGroups.contexts).toBe(true);
      await h.restart();
      expect(contextItems(h)).toHaveLength(0);
    });
  });

  describe("context dialog", () => {
    // @tg: verifies:: [[openspec:contexts#Context dialog#Create a context]]
    it("creates a context with its tags and their Include sub-tags setting", async () => {
      const h = await setup();
      await h.click(plusButton(h)!);
      await fillDialog(h, "Work", [
        ["#work", true],
        ["office", false],
      ]);
      await h.click(h.button("Save", h.modal.contentEl));
      expect(h.modals).toHaveLength(0);
      expect(contextLabels(h)).toEqual(["Work"]);
      expect(h.saved.contexts).toEqual([
        {
          name: "Work",
          tags: [
            { tag: "work", includeSubtags: true },
            { tag: "office", includeSubtags: false },
          ],
          color: "blue",
          icon: "layers",
        },
      ]);
    });

    // @tg: verifies:: [[openspec:contexts#Context dialog#Pick a suggestion for the typed tag]]
    it("adds a picked suggestion as a badge and does not suggest it again", async () => {
      const h = await setup({ files: { Inbox: "- [ ] laundry #home/laundry" } });
      await h.click(plusButton(h)!);
      await h.type(nameField(h), "Home");
      await h.type(tagInput(h), "#home");
      const suggestions = () => [...document.querySelectorAll(".suggestion-container .suggestion-item")].map(text);
      expect(suggestions()).toEqual(["#home", "#home/laundry"]);
      await h.press("Enter", {}, tagInput(h));
      expect(tagLabels(h)).toEqual(["#home"]);
      expect(tagInput(h).value).toBe("");
      expect(h.modals).toHaveLength(1);
      await h.type(tagInput(h), "#home");
      expect(suggestions()).toEqual(["#home/laundry"]);
      await h.type(tagInput(h), "");
      await h.click(h.button("Save", h.modal.contentEl));
      expect(h.saved.contexts[0].tags).toEqual([{ tag: "home", includeSubtags: true }]);
    });

    // @tg: verifies:: [[openspec:contexts#Context dialog#Include sub-tags of a badge]]
    it("switches Include sub-tags in the badge", async () => {
      const h = await setup({ settings: { contexts: [WORK] } });
      await contextMenu(h, "Work", "Edit context");
      expect(text(tagBadges(h)[0])).toBe("#work/…");
      expect(subtagsOn(h, 0)).toBe(true);
      await h.click(badgeButton(h, 0, "Include sub-tags"));
      expect(text(tagBadges(h)[0])).toBe("#work");
      expect(subtagsOn(h, 0)).toBe(false);
      // Nothing is saved before "Save"
      expect(h.ctx.store.getSettings().contexts).toEqual([WORK]);
      await h.click(h.button("Save", h.modal.contentEl));
      expect(h.saved.contexts[0].tags).toEqual([{ tag: "work", includeSubtags: false }]);
    });

    // @tg: verifies:: [[openspec:contexts#Context dialog#Remove a tag]]
    it("removes a tag with the x of its badge", async () => {
      const tags = ["work", "office"].map((tag) => ({ tag, includeSubtags: true }));
      const h = await setup({ settings: { contexts: [{ ...WORK, tags }] } });
      await contextMenu(h, "Work", "Edit context");
      await h.click(badgeButton(h, 0, 'Remove "#work"'));
      expect(tagLabels(h)).toEqual(["#office"]);
      await h.click(h.button("Cancel", h.modal.contentEl));
      expect(h.ctx.store.getSettings().contexts[0].tags).toEqual(tags);
      await contextMenu(h, "Work", "Edit context");
      await h.click(badgeButton(h, 0, 'Remove "#work"'));
      await h.click(h.button("Save", h.modal.contentEl));
      expect(h.saved.contexts[0].tags).toEqual([tags[1]]);
    });

    // @tg: verifies:: [[openspec:contexts#Context dialog#Save with a typed tag]]
    it("takes over a tag still in the input when saving", async () => {
      const h = await setup();
      await h.click(plusButton(h)!);
      await h.type(nameField(h), "Work");
      await h.type(tagInput(h), "#work");
      nameField(h).focus();
      await h.press("Enter", {}, nameField(h));
      expect(h.modals).toHaveLength(0);
      expect(h.saved.contexts[0].tags).toEqual([{ tag: "work", includeSubtags: true }]);
    });

    // @tg: verifies:: [[openspec:contexts#Context dialog#Enter in the tag input]]
    it("adds the typed tag with Enter and saves with the next one", async () => {
      const h = await setup();
      await h.click(plusButton(h)!);
      await fillDialog(h, "Work", [["work", true]]);
      expect(h.modals).toHaveLength(1);
      await h.press("Enter", {}, tagInput(h));
      expect(h.modals).toHaveLength(0);
      expect(h.saved.contexts).toHaveLength(1);
    });

    // @tg: verifies:: [[openspec:contexts#Context dialog#Edit a context]]
    it("renames a context in its place", async () => {
      const h = await setup({ settings: { contexts: [WORK, HOME] } });
      await contextMenu(h, "Work", "Edit context");
      expect(h.modal.titleEl.textContent).toBe("Edit context");
      await h.type(nameField(h), "Job");
      await h.press("Enter", {}, nameField(h));
      expect(h.modals).toHaveLength(0);
      expect(contextLabels(h)).toEqual(["Job", "Home"]);
      expect(h.saved.contexts[0]).toEqual({ name: "Job", tags: [{ tag: "work", includeSubtags: true }], color: "blue", icon: "briefcase" });
    });

    // @tg: verifies:: [[openspec:contexts#Context dialog#Rename the chosen context]]
    it("keeps a renamed context chosen", async () => {
      const h = await setup({ settings: { contexts: [WORK], activeContext: "Work" } });
      await contextMenu(h, "Work", "Edit context");
      await h.type(nameField(h), "Job");
      await h.click(h.button("Save", h.modal.contentEl));
      expect(h.saved.activeContext).toEqual({ kind: "context", name: "Job" });
      expect(contextItem(h, "Job").classList).toContain("is-active");
    });

    // @tg: verifies:: [[openspec:contexts#Context dialog#Duplicate name]]
    it("refuses a name another context has", async () => {
      const h = await setup({ settings: { contexts: [WORK] } });
      await h.click(plusButton(h)!);
      await fillDialog(h, "work", [["x", true]]);
      await h.click(h.button("Save", h.modal.contentEl));
      expect(h.notices.at(-1)).toBe('A context named "work" already exists');
      expect(h.modals).toHaveLength(1);
      expect(h.saved.contexts).toHaveLength(1);
    });

    // @tg: verifies:: [[openspec:contexts#Context dialog#Empty name]]
    it("asks for a name", async () => {
      const h = await setup();
      await h.click(plusButton(h)!);
      await h.click(h.button("Save", h.modal.contentEl));
      expect(h.notices.at(-1)).toBe("Give the context a name");
      expect(h.modals).toHaveLength(1);
    });

    // @tg: verifies:: [[openspec:contexts#Context dialog#Invalid tag]]
    it("refuses a tag that is not a valid tag", async () => {
      const h = await setup();
      await h.click(plusButton(h)!);
      await h.type(nameField(h), "Work");
      await h.type(tagInput(h), "#123");
      await h.press("Enter", {}, tagInput(h));
      expect(h.notices).toEqual(['"123" is not a valid tag']);
      expect(tagBadges(h)).toHaveLength(0);
      expect(tagInput(h).value).toBe("#123");
      await h.click(h.button("Save", h.modal.contentEl));
      expect(h.notices).toEqual(['"123" is not a valid tag', '"123" is not a valid tag']);
      expect(h.modals).toHaveLength(1);
    });

    // @tg: verifies:: [[openspec:contexts#Context dialog#Repeated tag]]
    it("keeps a repeated tag once, as it was", async () => {
      const h = await setup();
      await h.click(plusButton(h)!);
      await fillDialog(h, "Work", [["work", false]]);
      await h.type(tagInput(h), "#Work");
      await h.press("Enter", {}, tagInput(h));
      expect(tagLabels(h)).toEqual(["#work"]);
      expect(tagInput(h).value).toBe("");
      await h.click(h.button("Save", h.modal.contentEl));
      expect(h.saved.contexts).toEqual([{ name: "Work", tags: [{ tag: "work", includeSubtags: false }], color: "blue", icon: "layers" }]);
    });
  });

  describe("default list", () => {
    const OFFICE: TaskContext = { ...WORK, defaultList: "Office" };
    const files = { Home: "- [ ] h", Office: "- [ ] o" };
    const listField = (h: Harness) => h.modal.contentEl.querySelector(".qx-context-list") as HTMLInputElement;
    const clearList = (h: Harness) => h.modal.contentEl.querySelector<HTMLElement>(".qx-context-list-clear");

    // @tg: verifies:: [[openspec:contexts#Default list of a context#Choose a default list]]
    it("saves the list typed or picked in the dialog", async () => {
      const h = await setup({ files, settings: { contexts: [WORK] } });
      await contextMenu(h, "Work", "Edit context");
      expect(listField(h).value).toBe("");
      expect(listField(h).placeholder).toBe("None");
      expect(clearList(h)).toBeNull();
      // Text that names no list is dropped
      await h.change(listField(h), "Offic");
      expect(listField(h).value).toBe("");
      // Left in the field when saving
      await h.type(listField(h), "office");
      await h.click(h.button("Save", h.modal.contentEl));
      expect(h.saved.contexts).toEqual([OFFICE]);
      await h.restart();
      await contextMenu(h, "Work", "Edit context");
      expect(listField(h).value).toBe("Office");
      // Enter picks the suggestion first and saves only when pressed again
      await h.type(listField(h), "hom");
      await h.press("Enter", {}, listField(h));
      expect(h.modals).toHaveLength(1);
      expect(listField(h).value).toBe("Home");
      await h.press("Enter", {}, listField(h));
      expect(h.modals).toHaveLength(0);
      expect(h.saved.contexts[0].defaultList).toBe("Home");
    });

    // @tg: verifies:: [[openspec:contexts#Default list of a context#Remove the default list]]
    it.each(["empty", "button"])("removes the default list (%s)", async (how) => {
      const h = await setup({ files, settings: { contexts: [OFFICE] } });
      await contextMenu(h, "Work", "Edit context");
      if (how === "empty") await h.change(listField(h), "");
      else await h.click(clearList(h)!);
      expect(listField(h).value).toBe("");
      expect(clearList(h)).toBeNull();
      await h.click(h.button("Save", h.modal.contentEl));
      expect(h.saved.contexts).toEqual([WORK]);
    });

    // @tg: verifies:: [[openspec:contexts#Default list of a context#Default list renamed]]
    it("follows a rename of the list", async () => {
      const h = await setup({ files, settings: { contexts: [OFFICE, HOME] } });
      await h.store.renameList("Office", "Job");
      expect(h.saved.contexts).toEqual([{ ...WORK, defaultList: "Job" }, HOME]);
    });

    // @tg: verifies:: [[openspec:contexts#Default list of a context#Default list deleted]]
    it("is removed with the list", async () => {
      const h = await setup({ files, settings: { contexts: [OFFICE] } });
      await h.store.deleteList("Office");
      expect(h.saved.contexts).toEqual([WORK]);
    });

    // @tg: verifies:: [[openspec:task-lists#Undoing a list deletion]]
    it("has a deleted default list again once the deletion is undone", async () => {
      const h = await setup({ files, settings: { contexts: [OFFICE] } });
      await h.store.deleteList("Office");
      await h.store.undo();
      expect(h.saved.contexts).toEqual([OFFICE]);
    });
  });

  describe("new task in a context", () => {
    const OFFICE: TaskContext = { ...WORK, defaultList: "Office" };
    const files = { Errands: "", Home: "- [ ] h", Office: "- [ ] o" };
    const field = (h: Harness, sel: string) => (h.modal.contentEl.querySelector(sel) as HTMLInputElement).value;
    const presets = (h: Harness) => [field(h, ".qx-field-list"), field(h, ".qx-field-tag").trim()];

    // @tg: verifies:: [[openspec:contexts#Context menu#New task at the top]]
    it("is the first menu entry, followed by a separator", async () => {
      const h = await setup({ files, settings: { contexts: [WORK] } });
      await h.contextmenu(contextItem(h, "Work"));
      expect(h.menu.items.slice(0, 3).map((i) => (i.isSeparator ? "-" : i.title))).toEqual(["New task", "-", "Edit context"]);
    });

    // @tg: verifies:: [[openspec:contexts#New task in a context#Default list chosen]]
    it("opens the dialog with the default list and the context's first tag", async () => {
      const h = await setup({ files, settings: { contexts: [OFFICE], defaultSection: "all" } });
      h.store.lastAddList = "Home";
      await contextMenu(h, "Work", "New task");
      expect(h.modal.titleEl.textContent).toBe("New task");
      expect(presets(h)).toEqual(["Office", "#work"]);
      expect(h.saved.activeContext ?? null).toBeNull();
      await h.type(h.modal.contentEl.querySelector(".qx-add-title-inp") as HTMLInputElement, "report");
      await h.click(h.button("Create task", h.modal.contentEl));
      expect(h.lines("Office")).toContain("- [ ] report #work");
      expect(badge(contextItem(h, "Work"))).toBe("1");
    });

    // @tg: verifies:: [[openspec:contexts#New task in a context#No default list]]
    // @tg: verifies:: [[openspec:contexts#New task in a context#Default list missing]]
    it.each([
      ["no default list", WORK],
      ["a default list that is gone", { ...WORK, defaultList: "Gone" }],
    ])("takes the list of the previous new task with %s", async (_, context) => {
      const h = await setup({ files, settings: { contexts: [context], defaultSection: "all" } });
      h.store.lastAddList = "Home";
      await contextMenu(h, "Work", "New task");
      expect(presets(h)).toEqual(["Home", "#work"]);
    });

    // @tg: verifies:: [[openspec:contexts#New task in a context#Already in the context]]
    it("adds no tag when the list's default tags put the task in the context", async () => {
      const h = await setup({ files: { Home: "- [ ] h", "Projects/Tasks/Office.md": "---\ndefault-tags: [work/office]\n---\n# Office\n" }, settings: { contexts: [OFFICE], defaultSection: "all" } });
      await contextMenu(h, "Work", "New task");
      expect(presets(h)).toEqual(["Office", "#work/office"]);
    });

    // @tg: verifies:: [[openspec:contexts#New task in a context]]
    it("adds no tag for a context without tags", async () => {
      const h = await setup({ files, settings: { contexts: [{ ...OFFICE, tags: [] }], defaultSection: "all" } });
      await contextMenu(h, "Work", "New task");
      expect(presets(h)).toEqual(["Office", ""]);
    });
  });

  describe("choosing a context", () => {
    // @tg: verifies:: [[openspec:contexts#Choosing a context#Choose a context]]
    it("marks the clicked context as chosen", async () => {
      const h = await setup({ settings: { contexts: [WORK, HOME] } });
      await h.click(contextItem(h, "Work"));
      expect(contextItem(h, "Work").classList).toContain("is-active");
      expect(h.saved.activeContext).toEqual({ kind: "context", name: "Work" });
    });

    // @tg: verifies:: [[openspec:contexts#Choosing a context#Choose another context]]
    it("replaces the chosen context", async () => {
      const h = await setup({ settings: { contexts: [WORK, HOME], activeContext: "Work" } });
      await h.click(contextItem(h, "Home"));
      expect(contextItem(h, "Home").classList).toContain("is-active");
      expect(contextItem(h, "Work").classList).not.toContain("is-active");
    });

    // @tg: verifies:: [[openspec:contexts#Choosing a context#Clear by clicking again]]
    it("clears the choice when the chosen context is clicked again", async () => {
      const h = await setup({ settings: { contexts: [WORK], activeContext: "Work" } });
      await h.click(contextItem(h, "Work"));
      expect(contextItem(h, "Work").classList).not.toContain("is-active");
      expect(h.saved.activeContext).toBeNull();
    });

    // @tg: verifies:: [[openspec:contexts#Choosing a context#Clear with the heading button]]
    it("clears the choice with the × in the heading", async () => {
      const h = await setup({ settings: { contexts: [WORK] } });
      expect(clearButton(h)).toBeNull();
      await h.click(contextItem(h, "Work"));
      await h.click(clearButton(h)!);
      expect(h.saved.activeContext).toBeNull();
      expect(clearButton(h)).toBeNull();
    });

    // @tg: verifies:: [[openspec:contexts#Choosing a context#Kept after a restart]]
    it("keeps the chosen context after a restart", async () => {
      const h = await setup({ settings: { contexts: [WORK] } });
      await h.click(contextItem(h, "Work"));
      await h.restart();
      expect(contextItem(h, "Work").classList).toContain("is-active");
    });

    // @tg: verifies:: [[openspec:contexts#Choosing a context]]
    it("stays on Memos and Statistics", async () => {
      const h = await setup({ settings: { contexts: [WORK] } });
      await h.click(h.railItem("Statistics"));
      await h.click(contextItem(h, "Work"));
      expect(h.ctx.section).toBe("stats");
    });
  });

  describe("chosen context narrows every board", () => {
    // @tg: verifies:: [[openspec:contexts#Chosen context narrows every board#Board shows only the context]]
    it("shows only the tasks of the context in All", async () => {
      const h = await setup({ files: { Inbox: "- [ ] report #work\n- [ ] laundry #home" }, settings: { contexts: [WORK], defaultSection: "all" } });
      expect(h.titles()).toEqual(["report", "laundry"]);
      await h.click(contextItem(h, "Work"));
      expect(h.titles()).toEqual(["report"]);
    });

    // @tg: verifies:: [[openspec:contexts#Chosen context narrows every board]]
    it("narrows My day too", async () => {
      const h = await setup({ files: { Inbox: "- [ ] report #work 📅 2026-12-05\n- [ ] laundry #home 📅 2026-12-05" }, settings: { contexts: [WORK], activeContext: "Work" } });
      expect(h.ctx.section).toBe("day");
      expect(h.titles()).toEqual(["report"]);
    });

    // @tg: verifies:: [[openspec:contexts#Chosen context narrows every board#Together with a tag filter]]
    it("applies tag filters inside the context", async () => {
      const work: TaskContext = { ...WORK, tags: [{ tag: "work", includeSubtags: true }, { tag: "office", includeSubtags: true }] };
      const h = await setup({
        files: { Inbox: "- [ ] a #work #urgent\n- [ ] b #office\n- [ ] c #home #urgent" },
        settings: { contexts: [work], activeContext: "Work", defaultSection: "all" },
      });
      expect(h.titles()).toEqual(["a", "b"]);
      h.ctx.activeTag = "urgent";
      await settle();
      expect(h.titles()).toEqual(["a"]);
    });

    // @tg: verifies:: [[openspec:contexts#Chosen context narrows every board#Other matches stay in the context]]
    it("lists only matches of the context under Matches in other views", async () => {
      const h = await setup({ files: { Inbox: "- [ ] report #work\n- [ ] report card #home" }, settings: { contexts: [WORK], activeContext: "Work" } });
      h.ctx.query = "report";
      await settle();
      expect(h.$$(".qx-other-match-title").map(text)).toEqual(["report"]);
    });

    // @tg: verifies:: [[openspec:contexts#Chosen context narrows every board#Remove all filters keeps the context]]
    it("keeps the context when all filters are removed", async () => {
      const h = await setup({ files: { Inbox: "- [ ] a #work #urgent 📅 2026-12-05" }, settings: { contexts: [WORK], activeContext: "Work" } });
      h.ctx.activeTag = "urgent";
      await settle();
      await h.click(h.$(".qx-filterbar .qx-filter-clear-all")!);
      expect(h.ctx.filters).toEqual([]);
      expect(h.saved.activeContext).toEqual({ kind: "context", name: "Work" });
      expect(contextItem(h, "Work").classList).toContain("is-active");
    });
  });

  describe("unassigned tasks", () => {
    const FILES = { Inbox: "- [ ] a #work\n- [ ] b #home\n- [ ] c" };
    const UNASSIGNED = { kind: "unassigned" } as const;

    // @tg: verifies:: [[openspec:contexts#Unassigned tasks#Unassigned entry]]
    it("ends My contexts with Unassigned and its count", async () => {
      const h = await setup({ files: FILES, settings: { contexts: [WORK] } });
      const items = h.$$(".qx-rail-contexts .qx-rail-item");
      expect(items.at(-1)).toBe(unassigned(h));
      expect(text(unassigned(h)!.querySelector(".qx-rail-label"))).toBe("Unassigned");
      expect(badge(unassigned(h)!)).toBe("2");
      expect(unassigned(h)!.querySelector(".qx-rail-more")).toBeNull();
      const ic = unassigned(h)!.querySelector<HTMLElement>(".qx-list-ic")!;
      expect(ic.classList).toContain("qx-list-ic-xs");
      expect(ic.dataset.icon).toBe("inbox");
      expect(unassigned(h)!.getAttribute("aria-label")).toBe("Tasks that belong to no context");
      expect(unassigned(h)!.dataset.tooltipPosition).toBe("right");
    });

    // @tg: verifies:: [[openspec:contexts#Unassigned tasks#No entry without contexts]]
    it("shows no Unassigned without contexts", async () => {
      const h = await setup({ files: FILES });
      expect(unassigned(h)).toBeNull();
    });

    // @tg: verifies:: [[openspec:contexts#Unassigned tasks#Show unassigned tasks]]
    it("shows only the tasks in no context", async () => {
      const h = await setup({ files: FILES, settings: { contexts: [WORK], defaultSection: "all" } });
      await h.click(unassigned(h)!);
      expect(unassigned(h)!.classList).toContain("is-active");
      expect(h.saved.activeContext).toEqual(UNASSIGNED);
      expect(h.titles()).toEqual(["b", "c"]);
      expect(badge(h.railItem("All"))).toBe("2");
      expect(badge(contextItem(h, "Work"))).toBe("1");
    });

    // @tg: verifies:: [[openspec:contexts#Unassigned tasks#Switch between Unassigned and a context]]
    it("switches between Unassigned and a context, and clears it", async () => {
      const h = await setup({ files: FILES, settings: { contexts: [WORK], activeContext: UNASSIGNED } });
      await h.click(contextItem(h, "Work"));
      expect(unassigned(h)!.classList).not.toContain("is-active");
      expect(h.saved.activeContext).toEqual({ kind: "context", name: "Work" });
      await h.click(unassigned(h)!);
      expect(contextItem(h, "Work").classList).not.toContain("is-active");
      await h.click(unassigned(h)!);
      expect(h.saved.activeContext).toBeNull();
      await h.click(unassigned(h)!);
      await h.click(clearButton(h)!);
      expect(h.saved.activeContext).toBeNull();
    });

    // @tg: verifies:: [[openspec:contexts#Unassigned tasks#Unassigned kept after a restart]]
    it("keeps Unassigned after a restart", async () => {
      const h = await setup({ files: FILES, settings: { contexts: [WORK] } });
      await h.click(unassigned(h)!);
      await h.restart();
      expect(unassigned(h)!.classList).toContain("is-active");
    });

    // @tg: verifies:: [[openspec:contexts#Unassigned tasks#Deleting the last context]]
    it("clears Unassigned when the last context is deleted", async () => {
      const h = await setup({ files: FILES, settings: { contexts: [WORK], activeContext: UNASSIGNED, defaultSection: "all" } });
      await contextMenu(h, "Work", "Delete context");
      await h.click(h.button("Delete", h.modal.contentEl));
      expect(h.saved.activeContext).toBeNull();
      expect(unassigned(h)).toBeNull();
      expect(h.titles()).toEqual(["a", "b", "c"]);
    });
  });

  describe("context pills in All", () => {
    const pills = (h: Harness) => h.$$(".qx-filterbar .qx-filter-context");
    const pill = (h: Harness, label: string) => pills(h).find((el) => text(el) === label)!;

    // @tg: verifies:: [[openspec:contexts#Context pills in All#Pills after the tags]]
    it("ends the filter bar of All with a separator and the contexts, then Unassigned", async () => {
      const h = await setup({ files: { Inbox: "- [ ] a #work" }, settings: { contexts: [WORK, HOME], defaultSection: "all" } });
      expect(pills(h).map(text)).toEqual(["Work", "Home", "Unassigned"]);
      expect(pills(h).map((el) => h.$(".qx-filter-ic", el)?.dataset.icon)).toEqual(["shapes", "shapes", "shapes"]);
      const bar = [...h.$(".qx-filterbar")!.children];
      const first = bar.indexOf(pills(h)[0]);
      expect(bar[first - 1].classList).toContain("qx-filter-sep");
      expect(bar.slice(first).every((el) => el.classList.contains("qx-filter-context"))).toBe(true);
      expect(bar.slice(0, first).some((el) => el.classList.contains("qx-filter-tag"))).toBe(true);
    });

    // @tg: verifies:: [[openspec:contexts#Context pills in All#Choose a context from its pill]]
    it("chooses a context from its pill", async () => {
      const h = await setup({ files: { Inbox: "- [ ] a #work\n- [ ] b" }, settings: { contexts: [WORK], defaultSection: "all" } });
      await h.click(pill(h, "Work"));
      expect(h.saved.activeContext).toEqual({ kind: "context", name: "Work" });
      expect(pill(h, "Work").classList).toContain("is-active");
      expect(pill(h, "Unassigned").classList).not.toContain("is-active");
      expect(contextItem(h, "Work").classList).toContain("is-active");
      expect(h.titles()).toEqual(["a"]);
      await h.click(pill(h, "Unassigned"));
      expect(h.titles()).toEqual(["b"]);
    });

    // @tg: verifies:: [[openspec:contexts#Context pills in All#Clear from the pill]]
    it("clears the choice from the chosen pill, but not with Remove all filters", async () => {
      const h = await setup({ files: { Inbox: "- [ ] a #work\n- [ ] b" }, settings: { contexts: [WORK], activeContext: { kind: "unassigned" }, defaultSection: "all" } });
      expect(pill(h, "Unassigned").classList).toContain("is-active");
      h.ctx.activeTag = "work";
      await settle();
      await h.click(h.$(".qx-filterbar .qx-filter-clear-all")!);
      expect(h.saved.activeContext ?? { kind: "unassigned" }).toEqual({ kind: "unassigned" });
      expect(pill(h, "Unassigned").classList).toContain("is-active");
      await h.click(pill(h, "Unassigned"));
      expect(h.saved.activeContext).toBeNull();
      expect(h.titles()).toEqual(["a", "b"]);
    });

    // @tg: verifies:: [[openspec:contexts#Context pills in All#No pills without contexts or outside All]]
    it("shows no pills without contexts, in a single list or on My day", async () => {
      const none = await setup({ files: { Inbox: "- [ ] a #work" }, settings: { defaultSection: "all" } });
      expect(pills(none)).toHaveLength(0);
      const h = await setup({ files: { Inbox: "- [ ] a #work" }, settings: { contexts: [WORK], defaultSection: "all" } });
      await h.click(h.$('.qx-rail-lists [data-rail-key="lists:list:Inbox"]')!);
      expect(h.ctx.section).toBe("single-list");
      expect(pills(h)).toHaveLength(0);
      await h.click(h.railItem("My day"));
      expect(pills(h)).toHaveLength(0);
    });
  });

  describe("pill of the chosen context", () => {
    const pills = (h: Harness) => h.$$(".qx-filterbar .qx-filter-pill.is-active");
    const contextPills = (h: Harness) => h.$$(".qx-filterbar .qx-filter-context").map(text);

    // @tg: verifies:: [[openspec:contexts#Pill of the chosen context#Pill on a planning board]]
    it("shows the context on My day and clears it with a click", async () => {
      const h = await setup({ files: { Inbox: "- [ ] a #work 📅 2026-12-05\n- [ ] b 📅 2026-12-05" }, settings: { contexts: [WORK], activeContext: "Work" } });
      expect(h.ctx.section).toBe("day");
      expect(pills(h).map(text)).toEqual(["Work ×"]);
      expect(h.titles()).toEqual(["a"]);
      await h.click(pills(h)[0]);
      expect(h.saved.activeContext).toBeNull();
      expect(h.titles()).toEqual(["a", "b"]);
      expect(h.$(".qx-filterbar")).toBeNull();
    });

    // @tg: verifies:: [[openspec:contexts#Pill of the chosen context#Pill next to other filters]]
    it("comes before the filter pills and leaves them alone", async () => {
      const h = await setup({ files: { Inbox: "- [ ] a #work #urgent 📅 2026-12-05" }, settings: { contexts: [WORK], activeContext: "Work", defaultSection: "week" } });
      h.ctx.activeTag = "urgent";
      await settle();
      expect(pills(h).map(text)).toEqual(["Work ×", "urgent ×"]);
      await h.click(pills(h)[0]);
      expect(h.saved.activeContext).toBeNull();
      expect(pills(h).map(text)).toEqual(["urgent ×"]);
    });

    // @tg: verifies:: [[openspec:contexts#Pill of the chosen context#Pill for Unassigned]]
    it("names Unassigned", async () => {
      const h = await setup({ files: { Inbox: "- [ ] a" }, settings: { contexts: [WORK], activeContext: { kind: "unassigned" }, defaultSection: "month" } });
      expect(contextPills(h)).toEqual(["Unassigned ×"]);
    });

    // @tg: verifies:: [[openspec:contexts#Pill of the chosen context#Pill in a single list, the matrix and Statistics]]
    it("shows only the chosen context in a single list, the matrix and Statistics", async () => {
      const h = await setup({ files: { Inbox: "- [ ] a #work" }, settings: { contexts: [WORK, HOME], activeContext: "Work", defaultSection: "all" } });
      await h.click(h.$('.qx-rail-lists [data-rail-key="lists:list:Inbox"]')!);
      expect(h.ctx.section).toBe("single-list");
      expect(contextPills(h)).toEqual(["Work ×"]);
      for (const section of ["Matrix", "Statistics"]) {
        await h.click(h.railItem(section));
        expect(contextPills(h), section).toEqual(["Work ×"]);
      }
      await h.click(h.railItem("All"));
      expect(contextPills(h)).toEqual(["Work", "Home", "Unassigned"]);
      const matrix = await setup({ files: { Inbox: "- [ ] a #work" }, settings: { contexts: [WORK, HOME], activeContext: "Work", defaultSection: "all", boardLayout: "matrix" } });
      expect(matrix.ctx.matrixShown()).toBe(true);
      expect(contextPills(matrix)).toEqual(["Work ×"]);
    });

    // @tg: verifies:: [[openspec:contexts#Pill of the chosen context#No pill on boards the context does not narrow]]
    it("shows no pill on Memos, Goals and Activity", async () => {
      const h = await setup({ files: { Inbox: "- [ ] a #work" }, settings: { contexts: [WORK], activeContext: "Work" } });
      for (const section of ["memos", "goals", "activity"] as const) {
        h.ctx.section = section;
        await settle();
        expect(contextPills(h), section).toEqual([]);
      }
    });
  });

  describe("counts in a chosen context", () => {
    // @tg: verifies:: [[openspec:contexts#Counts in a chosen context#Section and list counts]]
    it("counts only tasks of the context in the sections and lists", async () => {
      const h = await setup({ files: { Inbox: "- [ ] a #work\n- [ ] b #home" }, settings: { contexts: [WORK] } });
      expect(badge(h.railItem("All"))).toBe("2");
      await h.click(contextItem(h, "Work"));
      expect(badge(h.railItem("All"))).toBe("1");
      expect(badge(h.$('.qx-rail-lists [data-rail-key="lists:list:Inbox"]')!)).toBe("1");
    });

    // @tg: verifies:: [[openspec:contexts#Counts in a chosen context#Tag counts]]
    it("counts only tasks of the context in Tags", async () => {
      const h = await setup({ files: { Inbox: "- [ ] a #work #call\n- [ ] b #home #call" }, settings: { contexts: [WORK] } });
      const tag = () => h.$('.qx-rail-tags [data-rail-key="tags:tag:call"]')!;
      expect(badge(tag())).toBe("2");
      await h.click(contextItem(h, "Work"));
      expect(badge(tag())).toBe("1");
    });

    // @tg: verifies:: [[openspec:contexts#Counts in a chosen context#Statistics]]
    it("counts only tasks of the context in the statistics", async () => {
      const h = await setup({ files: { Inbox: "- [ ] a #work\n- [ ] b #home" }, settings: { contexts: [WORK], activeContext: "Work" } });
      await h.click(h.railItem("Statistics"));
      const kpi = h.$$(".qx-kpi-card").find((c) => text(c.querySelector(".qx-kpi-label")) === "Open tasks")!;
      expect(text(kpi.querySelector(".qx-kpi-val"))).toBe("1");
    });
  });

  describe("context color and icon", () => {
    // @tg: verifies:: [[openspec:contexts#Context color and icon#Icon in its color]]
    it("shows the context's icon in its color", async () => {
      const h = await setup({ settings: { contexts: [WORK, { ...HOME, color: "#2563eb" }] } });
      const ic = (name: string) => contextItem(h, name).querySelector<HTMLElement>(".qx-list-ic")!;
      expect(ic("Work").dataset.icon).toBe("briefcase");
      expect(ic("Work").classList).toContain("c-blue");
      expect(ic("Home").dataset.icon).toBe("home");
      expect(ic("Home").style.getPropertyValue("--qx-c")).toBe("#2563eb");
    });

    // @tg: verifies:: [[openspec:contexts#Context color and icon#Default color and icon]]
    it("gives a new context the next free theme color and the layers icon", async () => {
      const h = await setup({ settings: { contexts: [WORK] } });
      await h.click(plusButton(h)!);
      expect(h.modal.contentEl.querySelector(".qx-appear-swatch.is-on")!.getAttribute("aria-label")).toBe("Green");
      expect(h.modal.contentEl.querySelector<HTMLElement>(".qx-appear-icon-btn.is-on")!.dataset.icon).toBe("layers");
    });

    // @tg: verifies:: [[openspec:contexts#Context color and icon#Change color and icon]]
    it("saves the color and icon picked in the dialog", async () => {
      const h = await setup({ settings: { contexts: [WORK] } });
      await contextMenu(h, "Work", "Edit context");
      await h.click(h.modal.contentEl.querySelector('.qx-appear-swatch.c-rose')!);
      await h.click(h.modal.contentEl.querySelector('.qx-appear-icon-btn[data-icon="rocket"]')!);
      await h.click(h.button("Save", h.modal.contentEl));
      expect(h.saved.contexts[0]).toMatchObject({ color: "rose", icon: "rocket" });
      const ic = contextItem(h, "Work").querySelector<HTMLElement>(".qx-list-ic")!;
      expect(ic.classList).toContain("c-rose");
      expect(ic.dataset.icon).toBe("rocket");
    });

    // @tg: verifies:: [[openspec:contexts#Context color and icon#Live preview of a context]]
    it("previews the name, color and icon before saving", async () => {
      const h = await setup({ settings: { contexts: [WORK] } });
      await contextMenu(h, "Work", "Edit context");
      const preview = h.modal.contentEl.querySelector(".qx-appear-preview")!;
      const badge = preview.querySelector<HTMLElement>(".qx-appear-badge")!;
      expect(text(preview.querySelector(".qx-appear-name"))).toBe("Work");
      expect(badge.classList).toContain("c-blue");
      expect(badge.dataset.icon).toBe("briefcase");
      await h.type(nameField(h), "Job");
      await h.click(h.modal.contentEl.querySelector('.qx-appear-swatch.c-rose')!);
      await h.click(h.modal.contentEl.querySelector('.qx-appear-icon-btn[data-icon="rocket"]')!);
      expect(text(preview.querySelector(".qx-appear-name"))).toBe("Job");
      expect(text(preview.querySelector(".qx-appear-sub"))).toBe("Color: Rose");
      expect(badge.classList).toContain("c-rose");
      expect(badge.dataset.icon).toBe("rocket");
      expect(h.store.getSettings().contexts[0]).toMatchObject({ name: "Work", color: "blue", icon: "briefcase" });
    });

    // @tg: verifies:: [[openspec:contexts#Context color and icon#Random context color]]
    it("saves another theme color after Randomize colors", async () => {
      const h = await setup({ settings: { contexts: [WORK] } });
      await contextMenu(h, "Work", "Edit context");
      await h.click(h.modal.contentEl.querySelector('.qx-appear-random')!);
      await h.click(h.button("Save", h.modal.contentEl));
      expect(PALETTE.filter((c) => c !== "blue")).toContain(h.saved.contexts[0].color);
    });

    // @tg: verifies:: [[openspec:contexts#Context color and icon#Icon opens Edit context]]
    it("opens Edit context from the icon without choosing the context", async () => {
      const h = await setup({ settings: { contexts: [WORK] } });
      await h.click(contextItem(h, "Work").querySelector(".qx-list-ic")!);
      expect(h.modal.titleEl.textContent).toBe("Edit context");
      expect(h.saved.activeContext ?? null).toBeNull();
    });
  });

  describe("reorder contexts", () => {
    const ERRANDS: TaskContext = { name: "Errands", tags: [{ tag: "errands", includeSubtags: true }], color: "purple", icon: "layers" };
    const THREE = { contexts: [WORK, HOME, ERRANDS], defaultSection: "all" as const };

    // @tg: verifies:: [[openspec:contexts#Reorder contexts#Move a context up]]
    it("moves a context before the one it is dropped on when moved up, kept after a restart", async () => {
      const h = await setup({ settings: THREE });
      await h.drag(contextItem(h, "Errands"), contextItem(h, "Work"));
      expect(contextLabels(h)).toEqual(["Errands", "Work", "Home"]);
      expect(h.saved.contexts.map((c: TaskContext) => c.name)).toEqual(["Errands", "Work", "Home"]);
      await h.restart();
      expect(contextLabels(h)).toEqual(["Errands", "Work", "Home"]);
    });

    // @tg: verifies:: [[openspec:contexts#Reorder contexts#Move a context down]]
    it("moves a context after the one it is dropped on when moved down, also in the pills of All", async () => {
      const h = await setup({ files: { Inbox: "- [ ] a" }, settings: THREE });
      await h.drag(contextItem(h, "Work"), contextItem(h, "Errands"));
      expect(contextLabels(h)).toEqual(["Home", "Errands", "Work"]);
      expect(h.$$(".qx-filterbar .qx-filter-context").map(text)).toEqual(["Home", "Errands", "Work", "Unassigned"]);
    });

    // @tg: verifies:: [[openspec:contexts#Reorder contexts#Drop indicator]]
    it("shows a line on the side where the dragged context will land", async () => {
      const h = await setup({ settings: THREE });
      const up = await h.dragOver(contextItem(h, "Errands"), contextItem(h, "Work"));
      expect(contextItem(h, "Work").classList).toContain("is-drop-before");
      expect(contextItem(h, "Work").classList).not.toContain("is-drop-after");
      await up();
      expect(contextItem(h, "Work").classList).not.toContain("is-drop-before");
      expect(contextLabels(h)).toEqual(["Errands", "Work", "Home"]);
      // Dragging Errands down onto Home lands below it
      const down = await h.dragOver(contextItem(h, "Errands"), contextItem(h, "Home"));
      expect(contextItem(h, "Home").classList).toContain("is-drop-after");
      expect(contextItem(h, "Home").classList).not.toContain("is-drop-before");
      await down();
      expect(contextLabels(h)).toEqual(["Work", "Home", "Errands"]);
    });

    // @tg: verifies:: [[openspec:contexts#Reorder contexts#Unassigned stays last]]
    it("keeps Unassigned last: it is neither draggable nor a drop target", async () => {
      const h = await setup({ settings: THREE });
      expect(unassigned(h)!.getAttribute("draggable")).toBeNull();
      await h.drag(contextItem(h, "Work"), unassigned(h)!);
      expect(contextLabels(h)).toEqual(["Work", "Home", "Errands"]);
      expect(h.$$(".qx-rail-contexts .qx-rail-item").at(-1)).toBe(unassigned(h));
    });
  });

  describe("dropping tasks on a context", () => {
    const OFFICE: TaskContext = { ...WORK, tags: [...WORK.tags, { tag: "office", includeSubtags: false }] };

    // @tg: verifies:: [[openspec:contexts#Dropping tasks on a context#Drop on a context]]
    it("adds the context's first tag, also in a sorted order", async () => {
      const h = await setup({ files: { Inbox: "- [ ] a #home" }, settings: { defaultSection: "all", contexts: [OFFICE], contextSort: "name" } });
      const drag = await h.dragAcross(h.row("a"), contextItem(h, "Work"));
      expect(contextItem(h, "Work").classList).toContain("is-drag-over");
      await drag.drop();
      expect(contextItem(h, "Work").classList).not.toContain("is-drag-over");
      expect(h.lines("Inbox")).toEqual(["- [ ] a #home #work"]);
      expect(h.notices.at(-1)).toBe("Added #work to 1 task");
      expect(h.settings.activeContext).toBeNull();
    });

    // @tg: verifies:: [[openspec:contexts#Dropping tasks on a context#Task with a tag of the context]]
    it("leaves tasks that have another tag of the context", async () => {
      const lines = ["- [ ] a #office", "- [ ] b #work/meetings"];
      const h = await setup({ files: { Inbox: lines.join("\n") }, settings: { defaultSection: "all", contexts: [OFFICE] } });
      const before = h.notices.length;
      for (const t of ["a", "b"]) await h.drag(h.row(t), contextItem(h, "Work"));
      expect(h.lines("Inbox")).toEqual(lines);
      expect(h.notices).toHaveLength(before);
      expect(h.store.canUndo).toBe(false);
    });

    // @tg: verifies:: [[openspec:contexts#Dropping tasks on a context#Task in the context through a subtask]]
    it("tags a task that only a subtask puts in the context", async () => {
      const h = await setup({ files: { Inbox: "- [ ] a\n  - [ ] s #work" }, settings: { defaultSection: "all", contexts: [WORK] } });
      await h.drag(h.row("a"), contextItem(h, "Work"));
      expect(h.lines("Inbox")).toEqual(["- [ ] a #work", "  - [ ] s #work"]);
      expect(h.notices.at(-1)).toBe("Added #work to 1 task");
    });

    // @tg: verifies:: [[openspec:contexts#Dropping tasks on a context#Subtask on a context]]
    it("tags a dragged subtask in its place, also when its task is in the context", async () => {
      const h = await setup({ files: { Inbox: "- [ ] a #work\n  - [ ] s\n- [ ] b\n  - [ ] t" }, settings: { defaultSection: "all", contexts: [WORK] } });
      for (const t of ["a", "b"]) await h.click(h.$(".qx-chevron", h.row(t))!);
      await h.drag(h.row("s"), contextItem(h, "Work"));
      await h.drag(h.row("t"), contextItem(h, "Work"));
      expect(h.lines("Inbox")).toEqual(["- [ ] a #work", "  - [ ] s #work", "- [ ] b", "  - [ ] t #work"]);
    });

    // @tg: verifies:: [[openspec:contexts#Dropping tasks on a context#Selection on a context]]
    it("tags the selected tasks that are not in the context in one step and keeps batch mode", async () => {
      const h = await setup({ files: { Inbox: "- [ ] a\n- [ ] b #office\n- [ ] c" }, settings: { defaultSection: "all", contexts: [OFFICE] } });
      await h.click(h.button("Batch", h.header));
      for (const t of ["a", "b", "c"]) await h.click(line(h.row(t)));
      await h.drag(h.row("b"), contextItem(h, "Work"));
      expect(h.lines("Inbox")).toEqual(["- [ ] a #work", "- [ ] b #office", "- [ ] c #work"]);
      expect(h.notices.at(-1)).toBe("Added #work to 2 tasks");
      expect(h.ctx.batchMode).toBe(true);
      expect(h.ctx.batchIds.size).toBe(3);
      await h.click(h.$(".qx-undo-btn")!);
      expect(h.lines("Inbox")).toEqual(["- [ ] a", "- [ ] b #office", "- [ ] c"]);
    });

    // @tg: verifies:: [[openspec:contexts#Dropping tasks on a context#Selected task with a selected subtask]]
    it("tags a selected task and its selected subtask, but not its other subtasks", async () => {
      const lines = ["- [ ] a", "  - [ ] s", "  - [ ] t"];
      const h = await setup({ files: { Inbox: lines.join("\n") }, settings: { defaultSection: "all", contexts: [WORK] } });
      await h.click(h.$(".qx-chevron", h.row("a"))!);
      await h.click(h.button("Batch", h.header));
      for (const t of ["a", "s"]) await h.click(line(h.row(t)));
      await h.drag(h.row("s"), contextItem(h, "Work"));
      expect(h.lines("Inbox")).toEqual(["- [ ] a #work", "  - [ ] s #work", "  - [ ] t"]);
      expect(h.notices.at(-1)).toBe("Added #work to 2 tasks");
      await h.click(h.$(".qx-undo-btn")!);
      expect(h.lines("Inbox")).toEqual(lines);
    });

    it("tags only the selected subtask that is not in the context, though its task is", async () => {
      const h = await setup({ files: { Inbox: "- [ ] a #work\n  - [ ] s\n  - [ ] t #work" }, settings: { defaultSection: "all", contexts: [WORK] } });
      await h.click(h.$(".qx-chevron", h.row("a"))!);
      await h.click(h.button("Batch", h.header));
      for (const t of ["a", "s", "t"]) await h.click(line(h.row(t)));
      await h.drag(h.row("a"), contextItem(h, "Work"));
      expect(h.lines("Inbox")).toEqual(["- [ ] a #work", "  - [ ] s #work", "  - [ ] t #work"]);
      expect(h.notices.at(-1)).toBe("Added #work to 1 task");
    });

    it("tags both of two selected subtasks of one task", async () => {
      const h = await setup({ files: { Inbox: "- [ ] a\n  - [ ] s\n  - [ ] t" }, settings: { defaultSection: "all", contexts: [WORK] } });
      await h.click(h.$(".qx-chevron", h.row("a"))!);
      await h.click(h.button("Batch", h.header));
      for (const t of ["s", "t"]) await h.click(line(h.row(t)));
      await h.drag(h.row("s"), contextItem(h, "Work"));
      expect(h.lines("Inbox")).toEqual(["- [ ] a", "  - [ ] s #work", "  - [ ] t #work"]);
    });

    // @tg: verifies:: [[openspec:contexts#Dropping tasks on a context#Contexts that refuse a task]]
    it("refuses tasks on a context without tags and on Unassigned", async () => {
      const h = await setup({ files: { Inbox: "- [ ] a" }, settings: { defaultSection: "all", contexts: [{ ...WORK, name: "Empty", tags: [] }] } });
      for (const target of [contextItem(h, "Empty"), unassigned(h)!]) {
        const drag = await h.dragAcross(h.row("a"), target);
        expect(target.classList).not.toContain("is-drag-over");
        await drag.drop();
      }
      expect(h.lines("Inbox")).toEqual(["- [ ] a"]);
    });
  });

  describe("context sort order", () => {
    const ctxs: TaskContext[] = [WORK, { ...HOME, name: "errands", tags: [{ tag: "errands", includeSubtags: true }] }, { ...HOME }];
    const FILES = { Inbox: "- [ ] a #work\n- [ ] b #home\n- [ ] c #home" };

    // @tg: verifies:: [[openspec:contexts#Context sort order#Cycle through the orders]]
    it("cycles manual → by name → by task count → manual", async () => {
      const h = await setup({ files: FILES, settings: { contexts: ctxs } });
      expect(contextLabels(h)).toEqual(["Work", "errands", "Home"]);
      await h.click(sortButton(h)!);
      expect(h.saved.contextSort).toBe("name");
      expect(contextLabels(h)).toEqual(["errands", "Home", "Work"]);
      await h.click(sortButton(h)!);
      expect(h.saved.contextSort).toBe("count");
      expect(contextLabels(h)).toEqual(["Home", "Work", "errands"]);
      await h.click(sortButton(h)!);
      expect(h.saved.contextSort).toBe("manual");
      expect(contextLabels(h)).toEqual(["Work", "errands", "Home"]);
      expect(h.saved.contexts.map((c: TaskContext) => c.name)).toEqual(["Work", "errands", "Home"]);
      expect(h.$$(".qx-rail-contexts .qx-rail-item").at(-1)).toBe(unassigned(h));
    });

    // @tg: verifies:: [[openspec:contexts#Context sort order#Sort button shows the order]]
    it("shows the current order on the button, right before the +", async () => {
      const h = await setup({ files: FILES, settings: { contexts: ctxs } });
      const buttons = [...heading(h).querySelectorAll(".qx-rail-group-actions button")];
      expect(buttons.indexOf(sortButton(h)!)).toBe(buttons.indexOf(plusButton(h)!) - 1);
      const state = () => [sortButton(h)!.querySelector("[data-icon]")?.getAttribute("data-icon") ?? sortButton(h)!.dataset.icon, sortButton(h)!.getAttribute("aria-label")];
      expect(state()).toEqual(["arrow-down-m", "Order: manual. Click to sort by name"]);
      await h.click(sortButton(h)!);
      expect(state()).toEqual(["arrow-down-a-z", "Order: by name. Click to sort by task count"]);
      await h.click(sortButton(h)!);
      expect(state()).toEqual(["arrow-down-1-0", "Order: by task count. Click for the manual order"]);
    });

    // @tg: verifies:: [[openspec:contexts#Context sort order#Order kept after a restart and used by the pills]]
    it("keeps the order after a restart and uses it for the pills in All", async () => {
      const h = await setup({ files: FILES, settings: { contexts: ctxs, defaultSection: "all" } });
      await h.click(sortButton(h)!);
      await h.restart();
      expect(contextLabels(h)).toEqual(["errands", "Home", "Work"]);
      expect(h.$$(".qx-filterbar .qx-filter-context").map(text)).toEqual(["errands", "Home", "Work", "Unassigned"]);
    });

    // @tg: verifies:: [[openspec:contexts#Context sort order#No dragging in a sorted order]]
    it("does not drag contexts in a sorted order", async () => {
      const h = await setup({ files: FILES, settings: { contexts: ctxs, contextSort: "count" } });
      expect(contextItem(h, "Home").getAttribute("draggable")).toBeNull();
      await h.drag(contextItem(h, "errands"), contextItem(h, "Home"));
      expect(contextLabels(h)).toEqual(["Home", "Work", "errands"]);
      expect(h.saved.contexts?.map((c: TaskContext) => c.name) ?? ["Work", "errands", "Home"]).toEqual(["Work", "errands", "Home"]);
    });

    // @tg: verifies:: [[openspec:contexts#Context sort order#No sort button without contexts]]
    it("shows no sort button without contexts", async () => {
      const h = await setup();
      expect(sortButton(h)).toBeNull();
      expect(plusButton(h)).not.toBeNull();
    });
  });

  describe("context menu", () => {
    // @tg: verifies:: [[openspec:contexts#Context menu#Move with the menu]]
    it("moves a context with Move up and Move down", async () => {
      const ERRANDS: TaskContext = { name: "Errands", tags: [], color: "purple", icon: "layers" };
      const h = await setup({ settings: { contexts: [WORK, HOME, ERRANDS] } });
      const choose = async (name: string, item: string) => {
        await h.click(contextItem(h, name).querySelector(".qx-rail-more")!);
        await h.chooseMenu(item);
      };
      await choose("Errands", "Move up");
      expect(contextLabels(h)).toEqual(["Work", "Errands", "Home"]);
      await choose("Work", "Move down");
      await choose("Work", "Move down");
      expect(contextLabels(h)).toEqual(["Errands", "Home", "Work"]);
      expect(h.saved.contexts.map((c: TaskContext) => c.name)).toEqual(["Errands", "Home", "Work"]);
      await choose("Work", "Move down");
      expect(contextLabels(h)).toEqual(["Errands", "Home", "Work"]);
    });

    // @tg: verifies:: [[openspec:contexts#Context menu#No move entries in a sorted order]]
    it("offers no move entries while the contexts are sorted", async () => {
      const h = await setup({ settings: { contexts: [WORK, HOME], contextSort: "name" } });
      await h.click(contextItem(h, "Work").querySelector(".qx-rail-more")!);
      expect(h.menu.items.filter((i) => !i.isSeparator).map((i) => i.title)).toEqual(["New task", "Edit context", "Delete context"]);
    });

    // @tg: verifies:: [[openspec:contexts#Context menu#Edit from the menu]]
    it("opens the Edit context dialog with the name and tags", async () => {
      const h = await setup({ settings: { contexts: [{ ...WORK, tags: [{ tag: "work", includeSubtags: false }] }] } });
      await h.click(contextItem(h, "Work").querySelector(".qx-rail-more")!);
      expect(h.menu.items.filter((i) => !i.isSeparator).map((i) => i.title)).toEqual(["New task", "Edit context", "Move up", "Move down", "Delete context"]);
      await h.chooseMenu("Edit context");
      expect(h.modal.titleEl.textContent).toBe("Edit context");
      expect(nameField(h).value).toBe("Work");
      expect(tagLabels(h)).toEqual(["#work"]);
      expect(subtagsOn(h, 0)).toBe(false);
    });

    // @tg: verifies:: [[openspec:contexts#Context menu#Delete the chosen context]]
    it("deletes the chosen context after confirmation and leaves the tasks alone", async () => {
      const h = await setup({ files: { Inbox: "- [ ] a #work" }, settings: { contexts: [WORK], activeContext: "Work" } });
      await contextMenu(h, "Work", "Delete context");
      await h.click(h.button("Delete", h.modal.contentEl));
      expect(contextItems(h)).toHaveLength(0);
      expect(h.saved.activeContext).toBeNull();
      expect(h.lines("Inbox")).toEqual(["- [ ] a #work"]);
    });
  });

  describe("several and excluded contexts", () => {
    const FILES = { Inbox: "- [ ] a #work\n- [ ] b #home\n- [ ] c" };
    const SHIFT = { shiftKey: true };
    const CTRL = { ctrlKey: true };
    const on = (h: Harness) => h.$$(".qx-rail-contexts .qx-rail-item.is-active").map((el) => text(el.querySelector(".qx-rail-label")));
    const hidden = (h: Harness) => h.$$(".qx-rail-contexts .qx-rail-item.is-negated").map((el) => text(el.querySelector(".qx-rail-label")));
    const open = (settings = {}) => setup({ files: FILES, settings: { contexts: [WORK, HOME], defaultSection: "all", ...settings } });
    const both = { activeContext: [{ kind: "context" as const, name: "Work", negated: false }, { kind: "context" as const, name: "Home", negated: true }] };

    // @tg: verifies:: [[openspec:contexts#Several and excluded contexts#Add a context with Shift]]
    it("adds a context with Shift+click and takes it out with another", async () => {
      const h = await open({ activeContext: "Work" });
      await h.click(contextItem(h, "Home"), SHIFT);
      expect(on(h)).toEqual(["Work", "Home"]);
      expect(h.titles()).toEqual(["a", "b"]);
      expect(badge(h.railItem("All"))).toBe("2");
      await h.click(contextItem(h, "Work"), SHIFT);
      expect(on(h)).toEqual(["Home"]);
      // A single one is saved as before
      expect(h.saved.activeContext).toEqual({ kind: "context", name: "Home" });
    });

    // @tg: verifies:: [[openspec:contexts#Several and excluded contexts#Hide a context with Ctrl]]
    it("hides contexts with Ctrl+click, one after the other", async () => {
      const h = await open();
      await h.click(contextItem(h, "Work"), CTRL);
      expect(hidden(h)).toEqual(["-Work"]);
      expect(h.titles()).toEqual(["b", "c"]);
      await h.click(contextItem(h, "Home"), { metaKey: true, shiftKey: true });
      expect(hidden(h)).toEqual(["-Work", "-Home"]);
      expect(h.titles()).toEqual(["c"]);
      await h.click(unassigned(h)!, CTRL);
      expect(hidden(h)).toEqual(["-Work", "-Home", "-Unassigned"]);
      expect(h.titles()).toEqual([]);
    });

    // @tg: verifies:: [[openspec:contexts#Several and excluded contexts#Opposite replaced]]
    it("replaces the chosen context by its opposite", async () => {
      const h = await open({ activeContext: "Work" });
      await h.click(contextItem(h, "Work"), CTRL);
      expect(on(h)).toEqual([]);
      expect(hidden(h)).toEqual(["-Work"]);
    });

    // @tg: verifies:: [[openspec:contexts#Several and excluded contexts#A plain click leaves one context]]
    it("chooses only the clicked context without a modifier", async () => {
      const h = await open(both);
      await h.click(contextItem(h, "Work"));
      expect(on(h)).toEqual(["Work"]);
      expect(hidden(h)).toEqual([]);
    });

    // @tg: verifies:: [[openspec:contexts#Several and excluded contexts#Subtask in a hidden context]]
    it("keeps a task with only a subtask in the hidden context", async () => {
      const h = await setup({ files: { Inbox: "- [ ] project\n  - [ ] step #work\n- [ ] a #work" }, settings: { contexts: [WORK], defaultSection: "all" } });
      await h.click(contextItem(h, "Work"), CTRL);
      expect(h.titles().filter((t) => t !== "step")).toEqual(["project"]);
    });

    // @tg: verifies:: [[openspec:contexts#Several and excluded contexts#Several contexts kept after a restart]]
    it("keeps the whole choice after a restart", async () => {
      const h = await open({ activeContext: "Work" });
      await h.click(unassigned(h)!, CTRL);
      await h.restart();
      expect(on(h)).toEqual(["Work"]);
      expect(hidden(h)).toEqual(["-Unassigned"]);
    });

    // @tg: verifies:: [[openspec:contexts#Several and excluded contexts#Rename and delete with several contexts]]
    it("follows a renamed context and drops a deleted one", async () => {
      const h = await open(both);
      await contextMenu(h, "Work", "Edit context");
      await h.type(nameField(h), "Job");
      await h.click(h.button("Save", h.modal.contentEl));
      await contextMenu(h, "Home", "Delete context");
      await h.click(h.button("Delete", h.modal.contentEl));
      expect(h.saved.activeContext).toEqual({ kind: "context", name: "Job" });
    });

    // @tg: verifies:: [[openspec:contexts#Context pills in All#Pills of several contexts]]
    it("takes one context out with its pill in All", async () => {
      const h = await open(both);
      const pill = h.byText(".qx-filterbar .qx-filter-context", "-Home");
      expect(pill.classList).toContain("is-negated");
      await h.click(pill);
      expect(h.saved.activeContext).toEqual({ kind: "context", name: "Work" });
    });

    // @tg: verifies:: [[openspec:contexts#Pill of the chosen context#Pill per context]]
    it("shows a removable pill per context on My day", async () => {
      const h = await open({ ...both, defaultSection: "day" });
      const pills = () => h.$$(".qx-filterbar .qx-filter-context").map(text);
      expect(pills()).toEqual(["Work ×", "-Home ×"]);
      const work = h.byText(".qx-filterbar .qx-filter-context", "Work ×");
      expect(work.getAttribute("aria-label")).toBe("Remove 'Work' filter");
      await h.click(work);
      expect(pills()).toEqual(["-Home ×"]);
      expect(h.$(".qx-filterbar .qx-filter-context")!.getAttribute("aria-label")).toBe("Show all tasks (clear context)");
    });
  });
});
