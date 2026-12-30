// @vitest-environment jsdom
// UI tests for openspec/specs/obsidian-links/spec.md: `obsidian://quiet-tasks` links
import { describe, expect, it } from "vitest";
import type { Harness, SetupOptions } from "./harness";
import { setup, text } from "./harness";

/** Settings of a user who answered the first adding link with "Always ask" */
const ASKS = { dialogs: { addingFromLinks: "ask" }, addFromLinksWithoutAsking: false };
/** Settings of a user who answered it with "Add without asking" */
const SILENT = { dialogs: { addingFromLinks: "add" }, addFromLinksWithoutAsking: true };

const boot = (opts: SetupOptions = {}) =>
  setup({ open: false, ...opts, files: { Inbox: "", Home: "", Work: "", ...(opts.files ?? {}) }, settings: { listOrder: ["Inbox", "Home", "Work"], ...(opts.settings ?? {}) } });
const m = (h: Harness) => h.modal.contentEl;
const title = (h: Harness) => m(h).querySelector(".qx-add-title-inp") as HTMLInputElement;
const list = (h: Harness) => m(h).querySelector(".qx-field-list") as HTMLInputElement;
const dialogLinks = (h: Harness) => [...m(h).querySelectorAll<HTMLElement>(".qx-add-link")].map((el) => el.dataset.target);
const isNewTask = (h: Harness) => h.modals.length > 0 && h.modal.titleEl.textContent === "New task";
const create = (h: Harness) => h.click(h.button("Create task", m(h)));

describe("obsidian://quiet-tasks links", () => {
  describe("link action", () => {
    // @tg: verifies:: [[openspec:obsidian-links#Link action#Link from a launcher]]
    it("opens the view on My day from a launcher", async () => {
      const h = await boot();
      await h.openLink("obsidian://quiet-tasks?vault=Notes&section=day");
      expect(h.ctx.section).toBe("day");
      expect(h.app.workspace.activeLeaf).toBe(h.leaf);
    });

    // @tg: verifies:: [[openspec:obsidian-links#Link action#Unknown parameter]]
    it("ignores unknown parameters", async () => {
      const h = await boot();
      await h.openLink("obsidian://quiet-tasks?section=day&utm_source=x");
      expect(h.ctx.section).toBe("day");
      expect(h.notices).toEqual([]);
    });
  });

  describe("opening from a link", () => {
    // @tg: verifies:: [[openspec:obsidian-links#Opening from a link#Open a list]]
    it("opens the section of a list", async () => {
      const h = await boot();
      await h.openLink("obsidian://quiet-tasks?list=Work");
      expect(h.ctx.section).toBe("single-list");
      expect(h.ctx.activeListName).toBe("Work");
    });

    // @tg: verifies:: [[openspec:obsidian-links#Opening from a link#Open a task]]
    it("shows a task in the detail drawer", async () => {
      const h = await boot({ files: { Work: "- [ ] Review the plan ^review" } });
      await h.openLink("obsidian://quiet-tasks?task=Work%23%5Ereview");
      expect(h.ctx.activeListName).toBe("Work");
      expect(h.ctx.selectedId).toBe(h.store.list("Work")!.tasks[0].id);
      expect(h.detail).not.toBeNull();
    });

    // @tg: verifies:: [[openspec:obsidian-links#Opening from a link#Section with a tag filter]]
    it("opens a section with a tag filter", async () => {
      const h = await boot({ files: { Home: "- [ ] Buy milk #errand" } });
      await h.openLink("obsidian://quiet-tasks?section=matrix&tag=errand");
      expect(h.ctx.section).toBe("matrix");
      expect(h.ctx.activeTag).toBe("errand");
    });

    // @tg: verifies:: [[openspec:obsidian-links#Opening from a link#Unknown section]]
    it("shows a notice for an unknown section and leaves the view as it is", async () => {
      const h = await boot({ open: true, settings: { defaultSection: "all" } });
      await h.openLink("obsidian://quiet-tasks?section=quadrant");
      expect(h.notices).toContain('Quiet Tasks can\'t open this link: unknown section "quadrant"');
      expect(h.ctx.section).toBe("all");
    });

    it("shows a notice for an unknown list, task or tag", async () => {
      const h = await boot();
      await h.openLink("obsidian://quiet-tasks?list=Wrok");
      await h.openLink("obsidian://quiet-tasks?task=Work%23Nothing");
      await h.openLink("obsidian://quiet-tasks?tag=nope");
      expect(h.notices).toEqual([
        'Quiet Tasks can\'t open this link: unknown list "Wrok"',
        'Quiet Tasks can\'t open this link: unknown task "Work#Nothing"',
        'Quiet Tasks can\'t open this link: unknown tag "nope"',
      ]);
      expect(h.leaf).toBeNull();
    });
  });

  describe("adding from a link", () => {
    // @tg: verifies:: [[openspec:obsidian-links#Adding from a link#Prefilled dialog]]
    it("opens the prefilled dialog without opening the view", async () => {
      const h = await boot({ now: "2026-12-22T10:00", settings: ASKS });
      await h.openLink("obsidian://quiet-tasks?add=Buy%20milk%20tomorrow%20%23errand&list=Home");
      expect(isNewTask(h)).toBe(true);
      expect(title(h).value).toBe("Buy milk tomorrow #errand");
      expect(list(h).value).toBe("Home");
      const chips = text(m(h).querySelector(".qx-smart-preview"));
      expect(chips).toContain("Tomorrow");
      expect(chips).toContain("#errand");
      expect(h.leaf).toBeNull();
      await create(h);
      expect(h.lines("Home")).toEqual(["- [ ] Buy milk #errand 📅 2026-12-23"]);
    });

    // @tg: verifies:: [[openspec:obsidian-links#Adding from a link#Bookmarklet with the page address]]
    it("adds the page address as a link", async () => {
      const h = await boot({ settings: ASKS });
      await h.openLink("obsidian://quiet-tasks?add=Read%20this&link=https%3A%2F%2Fexample.com%2Fpost");
      expect(dialogLinks(h)).toEqual(["https://example.com/post"]);
      await create(h);
      expect(h.lines("Inbox")).toEqual(["- [ ] Read this [link::https://example.com/post]"]);
    });

    // @tg: verifies:: [[openspec:obsidian-links#Adding from a link#Unknown list]]
    it("selects the list for tasks from outside and says so for an unknown list", async () => {
      const h = await boot({ settings: ASKS });
      h.store.lastAddList = "Work";
      await h.openLink("obsidian://quiet-tasks?add=x&list=Wrok");
      expect(list(h).value).toBe("Inbox");
      expect(h.notices).toContain('No list "Wrok"');
    });

    // @tg: verifies:: [[openspec:task-lists#Default list for incoming tasks#Dialog cancelled]]
    it("selects a list that does not exist yet and creates it only with the task", async () => {
      const h = await boot({ settings: { ...ASKS, incomingTaskList: "Errands" } });
      await h.openLink("obsidian://quiet-tasks?add=x");
      expect(list(h).value).toBe("Errands");
      expect(h.notices).toEqual([]);
      h.modal.close();
      expect(h.file("Errands")).toBeUndefined();
      await h.openLink("obsidian://quiet-tasks?add=x");
      await create(h);
      expect(h.lines("Errands")).toEqual(["- [ ] x"]);
    });

    it("fills the note from the note parameter", async () => {
      const h = await boot({ settings: ASKS });
      await h.openLink("obsidian://quiet-tasks?add=Call%20Anna&note=About%20the%20trip%0A%0ABring%20maps");
      expect((m(h).querySelector(".qx-add-note-inp") as HTMLTextAreaElement).value).toBe("About the trip\nBring maps");
    });
  });

  describe("adding without asking", () => {
    // @tg: verifies:: [[openspec:obsidian-links#Adding without asking#Silent add]]
    it("adds the task right away to the list for tasks from outside", async () => {
      const h = await boot({ settings: SILENT });
      h.store.lastAddList = "Work";
      await h.openLink("obsidian://quiet-tasks?add=Call%20Anna%20%23phone");
      expect(h.lines("Inbox")).toEqual(["- [ ] Call Anna #phone"]);
      expect(h.notices).toContain('Added to "Inbox"');
      expect(h.modals).toHaveLength(0);
      expect(h.leaf).toBeNull();
      expect(h.store.lastAddList).toBe("Work");
    });

    // @tg: verifies:: [[openspec:task-lists#Default list for incoming tasks#Created with the first task]]
    it("creates the list for tasks from outside with its first task, also when the link names it", async () => {
      const h = await boot({ files: { Work: "" }, settings: SILENT });
      await h.openLink("obsidian://quiet-tasks?add=Call%20Anna");
      expect(h.lines("Inbox")).toEqual(["- [ ] Call Anna"]);
      h.plugin.settings.incomingTaskList = "Errands";
      await h.openLink("obsidian://quiet-tasks?add=Buy%20milk&list=Errands");
      expect(h.lines("Errands")).toEqual(["- [ ] Buy milk"]);
      expect(h.modals).toHaveLength(0);
    });

    // @tg: verifies:: [[openspec:obsidian-links#Adding without asking#Unknown list opens the dialog]]
    it("opens the dialog instead for an unknown list", async () => {
      const h = await boot({ settings: SILENT });
      await h.openLink("obsidian://quiet-tasks?add=x&list=Wrok");
      expect(isNewTask(h)).toBe(true);
      expect(["Inbox", "Home", "Work"].flatMap((l) => h.lines(l))).toEqual([]);
    });

    // @tg: verifies:: [[openspec:obsidian-links#Adding without asking#Undo]]
    it("is one undo step in the view", async () => {
      const h = await boot({ open: true, settings: { ...SILENT, defaultSection: "all" } });
      await h.openLink("obsidian://quiet-tasks?add=Call%20Anna&list=Home");
      expect(h.lines("Home")).toEqual(["- [ ] Call Anna"]);
      await h.openView();
      await h.press("z", { ctrl: true }, h.root);
      expect(h.lines("Home")).toEqual([]);
    });

    it("opens the dialog for an empty text", async () => {
      const h = await boot({ settings: SILENT });
      await h.openLink("obsidian://quiet-tasks?add=%20%0A");
      expect(isNewTask(h)).toBe(true);
      expect(title(h).value).toBe("");
    });
  });

  describe("first link that adds a task", () => {
    const confirm = (h: Harness) => h.modal;

    // @tg: verifies:: [[openspec:obsidian-links#First link that adds a task#Answer add without asking]]
    it("adds without the dialog after Add without asking, and doesn't ask again", async () => {
      const h = await boot();
      await h.openLink("obsidian://quiet-tasks?add=Call%20Anna");
      expect(confirm(h).titleEl.textContent).toBe("Add tasks from links without asking?");
      expect(text(confirm(h).contentEl.querySelector(".qx-modal-msg"))).toBe(
        'A link asks to add "Call Anna". Links can come from any app or web page. Add tasks from links right away from now on, or always show the "New task" dialog first?'
      );
      await h.click(h.button("Add without asking", confirm(h).contentEl));
      expect(h.lines("Inbox")).toEqual(["- [ ] Call Anna"]);
      expect(h.modals).toHaveLength(0);
      expect(h.saved.addFromLinksWithoutAsking).toBe(true);
      expect(h.saved.dialogs).toEqual({ addingFromLinks: "add" });
      await h.openLink("obsidian://quiet-tasks?add=Second");
      expect(h.modals).toHaveLength(0);
      expect(h.lines("Inbox")).toEqual(["- [ ] Call Anna", "- [ ] Second"]);
    });

    // @tg: verifies:: [[openspec:obsidian-links#First link that adds a task#Answer always ask]]
    it("opens the dialog after Always ask, and next time without the confirmation", async () => {
      const h = await boot();
      await h.openLink("obsidian://quiet-tasks?add=Call%20Anna");
      await h.click(h.button("Always ask", confirm(h).contentEl));
      expect(isNewTask(h)).toBe(true);
      expect(title(h).value).toBe("Call Anna");
      expect(h.saved.addFromLinksWithoutAsking).toBe(false);
      h.modal.close();
      await h.openLink("obsidian://quiet-tasks?add=Second");
      expect(h.modals).toHaveLength(1);
      expect(isNewTask(h)).toBe(true);
    });

    // @tg: verifies:: [[openspec:obsidian-links#First link that adds a task#Closed without an answer]]
    it("adds and records nothing when the confirmation is closed with Escape", async () => {
      const h = await boot();
      const saves = h.data.saves;
      await h.openLink("obsidian://quiet-tasks?add=Call%20Anna");
      confirm(h).close();
      expect(h.modals).toHaveLength(0);
      expect(h.lines("Inbox")).toEqual([]);
      expect(h.data.saves).toBe(saves);
      await h.openLink("obsidian://quiet-tasks?add=Call%20Anna");
      expect(confirm(h).titleEl.textContent).toBe("Add tasks from links without asking?");
    });

    // @tg: verifies:: [[openspec:obsidian-links#First link that adds a task#Opening links don't ask]]
    it("doesn't ask for links that only open the view", async () => {
      const h = await boot();
      await h.openLink("obsidian://quiet-tasks?section=day");
      expect(h.ctx.section).toBe("day");
      expect(h.modals).toHaveLength(0);
    });
  });

  describe("text from links", () => {
    // @tg: verifies:: [[openspec:obsidian-links#Text from links#Line breaks in the text]]
    it("makes the text one line", async () => {
      const h = await boot({ settings: ASKS });
      await h.openLink("obsidian://quiet-tasks?add=Line%20one%0A-%20%5B%20%5D%20Line%20two");
      expect(title(h).value).toBe("Line one - [ ] Line two");
      await create(h);
      expect(h.lines("Inbox")).toEqual(["- [ ] Line one - [ ] Line two"]);
    });

    // @tg: verifies:: [[openspec:obsidian-links#Text from links#Trailing block id]]
    it("removes a block id at the end", async () => {
      const h = await boot({ settings: ASKS });
      await h.openLink("obsidian://quiet-tasks?add=Pay%20rent%20%5Erent");
      expect(title(h).value).toBe("Pay rent");
    });

    // @tg: verifies:: [[openspec:obsidian-links#Text from links#Script link ignored]]
    it("ignores a link that is no web address or wikilink", async () => {
      const h = await boot({ settings: ASKS });
      await h.openLink("obsidian://quiet-tasks?add=x&link=javascript%3Aalert(1)");
      expect(dialogLinks(h)).toEqual([]);
      await create(h);
      expect(h.lines("Inbox")).toEqual(["- [ ] x"]);
    });

    it("cuts the text after 500 characters", async () => {
      const h = await boot({ settings: ASKS });
      await h.openLink(`obsidian://quiet-tasks?add=${"a".repeat(600)}`);
      expect(title(h).value).toHaveLength(500);
    });
  });
});
