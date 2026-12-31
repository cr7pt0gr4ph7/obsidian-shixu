// @vitest-environment jsdom
// UI tests for openspec/specs/task-capture/spec.md: "Add to Quiet Tasks" and "Add task about this note"
import { Platform } from "obsidian";
import { EMOJIS } from "../emojiFields";
import { describe, expect, it } from "vitest";
import type { Harness, SetupOptions } from "./harness";
import { setup, text } from "./harness";

const BLOCK = "\\^qx-[a-z0-9]{6}";

const boot = (opts: SetupOptions = {}) => setup({ open: false, ...opts, files: { Inbox: "", ...(opts.files ?? {}) } });
const m = (h: Harness) => h.modal.contentEl;
const title = (h: Harness) => m(h).querySelector(".qx-add-title-inp") as HTMLInputElement;
const note = (h: Harness) => m(h).querySelector(".qx-add-note-inp") as HTMLTextAreaElement;
/** The links shown below the title of the "New task" dialog, as written */
const dialogLinks = (h: Harness) => [...m(h).querySelectorAll<HTMLElement>(".qx-add-link")].map((el) => el.dataset.target);
const replaceBox = (h: Harness) => m(h).querySelector<HTMLInputElement>(".qx-add-replace-inp");
const list = (h: Harness) => m(h).querySelector(".qx-field-list") as HTMLInputElement;

/** Choose "Add to Quiet Tasks" in the editor's context menu of the active note */
async function addToQuietTasks(h: Harness) {
  h.editorMenu();
  await h.chooseMenu("Add to Quiet Tasks");
  await h.advance(30);
}

async function create(h: Harness) {
  await h.click(h.button("Create task", m(h)));
}

/** Pick a list in the open list picker */
async function pick(h: Harness, name: string) {
  const item = [...h.modal.containerEl.querySelectorAll<HTMLElement>(".suggestion-item")].find((el) => el.textContent === name);
  if (!item) throw new Error(`No list ${name} in the picker`);
  await h.click(item);
}

describe("task capture", () => {
  describe("Add to Quiet Tasks", () => {
    // @tg: verifies:: [[openspec:task-capture#Add to Quiet Tasks#Selected text]]
    it("opens the dialog with the selected text and a source link to the note", async () => {
      const h = await boot();
      await h.openNote("Meeting notes.md", "Notes\nPlease: Send the slides to Anna\n", { select: "Send the slides to Anna" });
      const menu = h.editorMenu();
      expect(h.menuItem("Add to Quiet Tasks", menu).icon).toBe("calendar-check");
      await h.chooseMenu("Add to Quiet Tasks");
      expect(h.modal.titleEl.textContent).toBe("New task from selection");
      expect(title(h).value).toBe("Send the slides to Anna");
      expect(dialogLinks(h)).toEqual(["[[Meeting notes]]"]);
    });

    // @tg: verifies:: [[openspec:task-capture#Add to Quiet Tasks#Current line]]
    it("takes the current line when nothing is selected, parsed with quick add", async () => {
      const h = await boot();
      await h.openNote("Chores.md", "# Chores\n\nCall the plumber tomorrow\n", { cursor: "plumber" });
      await h.runCommand("Add to Quiet Tasks");
      expect(title(h).value).toBe("Call the plumber tomorrow");
      expect(text(m(h).querySelector(".qx-smart-preview"))).toContain("Tomorrow");
    });

    // @tg: verifies:: [[openspec:task-capture#Add to Quiet Tasks#Empty line]]
    it("opens with an empty title on an empty line", async () => {
      const h = await boot();
      await h.openNote("Project X.md", "Plan\n\nMore\n", { cursor: 5 });
      await h.runCommand("Add to Quiet Tasks");
      expect(title(h).value).toBe("");
      expect(dialogLinks(h)).toEqual(["[[Project X]]"]);
    });

    // @tg: verifies:: [[openspec:task-capture#Add to Quiet Tasks#View not open]]
    it("works without the Quiet Tasks view and does not open it", async () => {
      const h = await boot({ files: { Work: "" } });
      await h.openNote("Meeting notes.md", "Send the slides\n", { cursor: 0 });
      await h.runCommand("Add to Quiet Tasks");
      await h.change(list(h), "Work");
      await create(h);
      expect(h.lines("Work")).toEqual(["- [ ] Send the slides [source::[[Meeting notes]]]"]);
      expect(h.leaf).toBeNull();
      expect(h.modals).toHaveLength(0);
    });
  });

  describe("text taken from the note", () => {
    // @tg: verifies:: [[openspec:task-capture#Text taken from the note#Checkbox line with attributes]]
    it("fills the fields from a checkbox line", async () => {
      const h = await boot();
      await h.openNote("Home notes.md", "- [ ] Pay rent 📅 2026-12-28 ⏫ #home\n", { cursor: 0 });
      await h.runCommand("Add to Quiet Tasks");
      expect(title(h).value).toBe("Pay rent");
      expect(m(h).querySelectorAll<HTMLInputElement>("input[type=date]")[1].value).toBe("2026-12-28");
      const pri = [...m(h).querySelectorAll<HTMLElement>(".qx-pri-pill")].filter((p) => p.getAttribute("aria-checked") === "true");
      expect(pri.map((p) => text(p.querySelector(".qx-pill-label")))).toEqual(["Important"]);
      expect((m(h).querySelector(".qx-add-tag-inp") as HTMLInputElement).value).toBe("#home");
    });

    // @tg: verifies:: [[openspec:task-capture#Text taken from the note#Checked line]]
    it("presets Create as done for a checked line and completes on its date with Enter", async () => {
      const h = await boot({ settings: { emojiFields: EMOJIS } });
      await h.openNote("Bank.md", "- [x] Called the bank ✅ 2026-12-21\n", { cursor: 0 });
      await h.runCommand("Add to Quiet Tasks");
      expect(title(h).value).toBe("Called the bank");
      expect(text(m(h).querySelector(".qx-btn-primary"))).toContain("Create as done");
      await h.press("Enter", {}, title(h));
      expect(h.lines("Inbox")).toEqual(["- [x] Called the bank 📅 2026-12-21 ↪️[[Bank]] ✅ 2026-12-21"]);
    });

    // @tg: verifies:: [[openspec:task-capture#Text taken from the note#Block id dropped]]
    it("drops the block id of a checkbox line", async () => {
      const h = await boot();
      await h.openNote("Plan.md", "- [ ] Review the plan ^review\n", { cursor: 0 });
      await h.runCommand("Add to Quiet Tasks");
      expect(title(h).value).toBe("Review the plan");
    });

    // @tg: verifies:: [[openspec:task-capture#Text taken from the note#Bullet and quote markers]]
    it("removes quote and list markers", async () => {
      const h = await boot();
      await h.openNote("Office.md", "> - Order new toner\n", { cursor: 0 });
      await h.runCommand("Add to Quiet Tasks");
      expect(title(h).value).toBe("Order new toner");
    });

    // @tg: verifies:: [[openspec:task-capture#Text taken from the note#Paragraph]]
    it("takes the first line of a paragraph as the title and the others as the note", async () => {
      const h = await boot();
      const content = "Ask IT about the VPN\nIt drops every hour.\nSince Monday.\n";
      await h.openNote("IT.md", content, { select: content.trimEnd() });
      await h.runCommand("Add to Quiet Tasks");
      expect(title(h).value).toBe("Ask IT about the VPN");
      expect(note(h).value).toBe("It drops every hour.\nSince Monday.");
    });
  });

  describe("several list items", () => {
    // @tg: verifies:: [[openspec:task-capture#Several list items#Plain list]]
    it("adds one task per item to the picked list, with quick add and source links", async () => {
      const h = await boot({ now: "2026-12-22T10:00", files: { Home: "" } });
      const items = "- Buy balloons\n- Order cake friday\n- Invite neighbours";
      await h.openNote("Party.md", `${items}\n`, { select: items });
      await h.runCommand("Add to Quiet Tasks");
      expect((h.modal as unknown as { inputEl: HTMLInputElement }).inputEl.placeholder).toBe("Add 3 tasks to list…");
      expect((h.modal as unknown as { shownTexts: string[] }).shownTexts).toEqual(["Home", "Inbox"]);
      await pick(h, "Home");
      expect(h.lines("Home")).toEqual([
        "- [ ] Buy balloons [source::[[Party]]]",
        "- [ ] Order cake 📅 2026-12-25 [source::[[Party]]]",
        "- [ ] Invite neighbours [source::[[Party]]]",
      ]);
      expect(h.notices).toContain('Added 3 tasks to "Home"');
    });

    // @tg: verifies:: [[openspec:quick-add-parsing#Blockers by title#Captured list items]]
    it("reads estimates, people and blockers of the items, in the same undo step", async () => {
      const h = await boot({ files: { Home: "", Work: "- [ ] Book room" }, settings: { defaultSection: "all" } });
      const items = "- Send invites blocked by [[Book room]]\n- Order cake est 30m waiting for Alice";
      await h.openNote("Party.md", `${items}\n`, { select: items });
      await h.runCommand("Add to Quiet Tasks");
      await pick(h, "Home");
      const [invites, cake] = h.store.list("Home")!.tasks;
      expect(h.store.deps.blockers(invites)).toMatchObject([{ label: "Book room" }]);
      expect(cake).toMatchObject({ title: "Order cake", estimate: 30, waiting: ["Alice"] });
      expect(h.lines("Work")[0]).toMatch(/^- \[ \] Book room \^\w+$/);
      await h.store.undo();
      expect(h.lines("Work")).toEqual(["- [ ] Book room"]);
    });

    // @tg: verifies:: [[openspec:task-capture#Several list items#Nested items and checked items]]
    it("makes nested items subtasks and completes checked items", async () => {
      const h = await boot({ now: "2026-12-22T10:00", files: { Travel: "" } });
      const items = "- [ ] Pack\n  - [ ] Charger\n  - [x] Passport\n- [x] Book hotel ✅ 2026-12-20";
      await h.openNote("Trip.md", `${items}\n`, { select: items });
      await h.runCommand("Add to Quiet Tasks");
      await pick(h, "Travel");
      expect(h.lines("Travel")).toEqual([
        "- [ ] Pack [source::[[Trip]]]",
        "  - [ ] Charger",
        "  - [x] Passport ✅ 2026-12-22",
        "- [x] Book hotel [source::[[Trip]]] ✅ 2026-12-20",
      ]);
    });

    // @tg: verifies:: [[openspec:task-capture#Several list items#One undo step]]
    it("removes all added tasks with one Ctrl+Z in the view", async () => {
      const h = await boot({ files: { Home: "" }, settings: { defaultSection: "all" } });
      const items = "- a\n- b\n- c";
      await h.openNote("Party.md", `${items}\n`, { select: items });
      await h.runCommand("Add to Quiet Tasks");
      await pick(h, "Home");
      expect(h.lines("Home")).toHaveLength(3);
      await h.openView();
      await h.press("z", { ctrl: true }, h.root);
      expect(h.lines("Home")).toEqual([]);
    });

    // @tg: verifies:: [[openspec:task-capture#Several list items#Cancel the picker]]
    it("adds nothing when the picker is closed with Escape", async () => {
      const h = await boot({ files: { Home: "" } });
      const content = "- a\n- b\n";
      const { editor } = await h.openNote("Party.md", content, { select: "- a\n- b" });
      await h.runCommand("Add to Quiet Tasks");
      await h.press("Escape", {}, (h.modal as unknown as { inputEl: HTMLInputElement }).inputEl);
      expect(h.modals).toHaveLength(0);
      expect(h.lines("Home")).toEqual([]);
      expect(editor.getValue()).toBe(content);
    });

    // @tg: verifies:: [[openspec:task-capture#Several list items#One item]]
    it("opens the dialog for a single item", async () => {
      const h = await boot();
      await h.openNote("Party.md", "- Buy balloons\n", { select: "- Buy balloons" });
      await h.runCommand("Add to Quiet Tasks");
      expect(h.modal.titleEl.textContent).toBe("New task from selection");
      expect(title(h).value).toBe("Buy balloons");
    });
  });

  describe("source link", () => {
    // @tg: verifies:: [[openspec:task-capture#Source link#Nearest heading]]
    it("links to the nearest heading above and leaves the note unchanged", async () => {
      const h = await boot({ settings: { emojiFields: EMOJIS } });
      const content = "# Meeting\n\n## Agenda\n\nSend the slides\n\n## Other\n";
      const { editor } = await h.openNote("Meeting notes.md", content, { cursor: "Send the slides" });
      await addToQuietTasks(h);
      await create(h);
      expect(h.lines("Inbox")).toEqual(["- [ ] Send the slides ↪️[[Meeting notes#Agenda]]"]);
      expect(h.vault.text("Meeting notes.md")).toBe(content);
      expect(editor.getValue()).toBe(content);
    });

    // @tg: verifies:: [[openspec:task-capture#Source link#Ambiguous note name]]
    it("uses the path when another note has the same name", async () => {
      const h = await boot();
      h.vault.seed("Home/Plan.md", "Home plan\n");
      await h.openNote("Work/Plan.md", "Ship it\n", { cursor: 0 });
      await h.runCommand("Add to Quiet Tasks");
      expect(dialogLinks(h)).toEqual(["[[Work/Plan]]"]);
    });

    // @tg: verifies:: [[openspec:task-capture#Source link#Leave the source link out]]
    it("leaves the source link out after its x is clicked", async () => {
      const h = await boot();
      await h.openNote("Meeting notes.md", "Send the slides\n", { cursor: 0 });
      await h.runCommand("Add to Quiet Tasks");
      await h.click(m(h).querySelector(".qx-add-link-remove")!);
      expect(dialogLinks(h)).toEqual([]);
      await create(h);
      expect(h.lines("Inbox")).toEqual(["- [ ] Send the slides"]);
    });

    // @tg: verifies:: [[openspec:task-capture#Source link#Heading that can't be linked]]
    it("links to the note when the heading can't be linked", async () => {
      const h = await boot();
      await h.openNote("Plan.md", "## Q1 [draft]\n\nHire two people\n", { cursor: "Hire" });
      await h.runCommand("Add to Quiet Tasks");
      expect(dialogLinks(h)).toEqual(["[[Plan]]"]);
    });

    it("ignores headings in code blocks and frontmatter", async () => {
      const h = await boot();
      await h.openNote("Plan.md", "---\ntags: x\n---\n## Real\n```\n## Fake\n```\nDo it\n", { cursor: "Do it" });
      await h.runCommand("Add to Quiet Tasks");
      expect(dialogLinks(h)).toEqual(["[[Plan#Real]]"]);
    });
  });

  describe("replace selection with link", () => {
    // @tg: verifies:: [[openspec:task-capture#Replace selection with link#Replace a sentence]]
    it("gives the task a block id and replaces the selection with a link to it", async () => {
      const h = await boot({ files: { Work: "" }, settings: { replaceSelectionWithLink: true, emojiFields: EMOJIS } });
      const { editor } = await h.openNote("Meeting notes.md", "Todo: Send the slides today\n", { select: "Send the slides" });
      await h.runCommand("Add to Quiet Tasks");
      expect(replaceBox(h)!.checked).toBe(true);
      await h.change(list(h), "Work");
      await create(h);
      const [line] = h.lines("Work");
      expect(line).toMatch(new RegExp(`^- \\[ \\] Send the slides ↪️\\[\\[Meeting notes\\]\\] ${BLOCK}$`));
      const id = line.slice(line.lastIndexOf("^") + 1);
      expect(editor.getValue()).toBe(`Todo: [[Work#^${id}|Send the slides]] today\n`);
    });

    // @tg: verifies:: [[openspec:task-capture#Replace selection with link#Replace a checkbox line]]
    it("keeps the indentation and marker of a list item and drops its checkbox", async () => {
      const h = await boot({ files: { Home: "" }, settings: { replaceSelectionWithLink: true } });
      const { editor } = await h.openNote("Bills.md", "- Bills\n  - [ ] Pay rent 📅 2026-12-28\n", { cursor: "Pay rent" });
      await h.runCommand("Add to Quiet Tasks");
      await h.change(list(h), "Home");
      await create(h);
      const id = /\^(qx-[a-z0-9]{6})$/.exec(h.lines("Home")[0])![1];
      expect(editor.getValue()).toBe(`- Bills\n  - [[Home#^${id}|Pay rent]]\n`);
    });

    // @tg: verifies:: [[openspec:task-capture#Replace selection with link#Remembered]]
    it("remembers a toggle turned off for the next capture", async () => {
      const h = await boot({ settings: { replaceSelectionWithLink: true } });
      const { editor } = await h.openNote("Notes.md", "One\nTwo\n", { cursor: "One" });
      await h.runCommand("Add to Quiet Tasks");
      expect(replaceBox(h)!.getAttribute("role")).toBe("switch");
      expect(replaceBox(h)!.closest(".qx-toggle")).not.toBeNull();
      await h.toggle(replaceBox(h)!);
      await create(h);
      expect(editor.getValue()).toBe("One\nTwo\n");
      expect(h.lines("Inbox")).toEqual(["- [ ] One [source::[[Notes]]]"]);
      expect(h.saved.replaceSelectionWithLink).toBe(false);
      editor.setCursor({ line: 1, ch: 0 });
      await h.runCommand("Add to Quiet Tasks");
      expect(replaceBox(h)!.checked).toBe(false);
    });

    // @tg: verifies:: [[openspec:task-capture#Replace selection with link#Undo in the note]]
    it("is one edit of the note that the note's undo takes back, keeping the task", async () => {
      const h = await boot({ settings: { replaceSelectionWithLink: true } });
      const content = "Send the slides\n";
      const { editor } = await h.openNote("Meeting notes.md", content, { cursor: 0 });
      await h.runCommand("Add to Quiet Tasks");
      await create(h);
      expect(editor.changes).toHaveLength(1);
      expect(editor.getValue()).not.toBe(content);
      editor.undo();
      expect(editor.getValue()).toBe(content);
      expect(h.lines("Inbox")).toHaveLength(1);
      expect(h.store.canUndo).toBe(true);
    });

    // @tg: verifies:: [[openspec:task-capture#Replace selection with link#Not without text]]
    it("shows no toggle on an empty line or for the whole note", async () => {
      const h = await boot({ settings: { replaceSelectionWithLink: true } });
      await h.openNote("Project X.md", "a\n\nb\n", { cursor: 2 });
      await h.runCommand("Add to Quiet Tasks");
      expect(h.modal.titleEl.textContent).toBe("New task");
      expect(replaceBox(h)).toBeNull();
      h.modal.close();
      await h.runCommand("Add task about this note");
      expect(replaceBox(h)).toBeNull();
    });

    it("replaces each item of several list items with a link and removes their nested lines", async () => {
      const h = await boot({ files: { Home: "" }, settings: { replaceSelectionWithLink: true } });
      const items = "- [ ] Pack\n  - [ ] Charger\n- Book hotel";
      const { editor } = await h.openNote("Trip.md", `Intro\n${items}\nOutro\n`, { select: items });
      await h.runCommand("Add to Quiet Tasks");
      await pick(h, "Home");
      const ids = h.lines("Home").flatMap((l) => /\^(qx-[a-z0-9]{6})$/.exec(l)?.[1] ?? []);
      expect(ids).toHaveLength(2);
      expect(new Set(ids).size).toBe(2);
      expect(editor.getValue()).toBe(`Intro\n- [[Home#^${ids[0]}|Pack]]\n- [[Home#^${ids[1]}|Book hotel]]\nOutro\n`);
      expect(editor.changes).toHaveLength(1);
    });
  });

  describe("Add task about this note", () => {
    // @tg: verifies:: [[openspec:task-capture#Add task about this note#From the file explorer]]
    it("opens the dialog from the file menu with an empty title and a source link to the note", async () => {
      const h = await boot();
      h.vault.seed("Project X.md", "# Project X\n");
      const menu = h.fileMenu("Project X.md");
      expect(h.menuItem("Add task about this note", menu).icon).toBe("calendar-check");
      await h.chooseMenu("Add task about this note");
      await h.advance(30);
      expect(title(h).value).toBe("");
      expect(document.activeElement).toBe(title(h));
      expect(dialogLinks(h)).toEqual(["[[Project X]]"]);
    });

    // @tg: verifies:: [[openspec:task-capture#Add task about this note#Not for other files]]
    it("has no entry for PDFs and folders", async () => {
      const h = await boot();
      h.vault.seed("Docs/Paper.pdf", "%PDF");
      expect(h.fileMenu("Docs/Paper.pdf").titles()).not.toContain("Add task about this note");
      expect(h.fileMenu("Docs").titles()).not.toContain("Add task about this note");
    });
  });

  describe("not offered in list files", () => {
    // @tg: verifies:: [[openspec:task-capture#Not offered in list files#List file in the editor]]
    it("offers neither entry nor command for a list file", async () => {
      const h = await boot({ files: { Work: "- [ ] Pay rent" } });
      await h.openNote("Projects/Tasks/Work.md", undefined, { cursor: "Pay rent" });
      expect(h.editorMenu().titles()).not.toContain("Add to Quiet Tasks");
      expect(h.commandOffered("Add to Quiet Tasks")).toBe(false);
      expect(h.commandOffered("Add task about this note")).toBe(false);
      expect(h.fileMenu("Projects/Tasks/Work.md").titles()).not.toContain("Add task about this note");
    });
  });

  describe("capture on phones", () => {
    // @tg: verifies:: [[openspec:task-capture#Capture on phones#Command from the mobile toolbar]]
    it("opens the prefilled dialog from the command on a phone", async () => {
      const was = Platform.isMobile;
      Platform.isMobile = true;
      try {
        const h = await boot({ coarse: true, width: 390 });
        await h.openNote("Errands.md", "Buy stamps\n", { cursor: 0 });
        await h.runCommand("capture-selection");
        expect(title(h).value).toBe("Buy stamps");
        expect(dialogLinks(h)).toEqual(["[[Errands]]"]);
      } finally {
        Platform.isMobile = was;
      }
    });
  });
});
