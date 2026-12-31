// @vitest-environment jsdom
// UI tests for openspec/specs/task-detail/spec.md
import { Platform } from "obsidian";
import { describe, expect, it } from "vitest";
import type { Harness } from "./harness";
import { css, settle, setup, text } from "./harness";
import { line } from "./helpers";
import { dragRow } from "../view/sortable";
import { parseSmartInput } from "@quiet-tasks/task-parser/quickAdd/quickAdd";

const ALL = { defaultSection: "all" as const };

async function open(h: Harness, title: string) {
  await h.click(line(h.row(title)));
  expect(h.detail).not.toBeNull();
  return h.detail!;
}
const d = (h: Harness) => h.detail!;
/** Expand the "Subtasks" section, which starts collapsed for a task without subtasks */
async function expandSubs(h: Harness) {
  const toggle = h.$(".qx-collapse-toggle", d(h))!;
  if (toggle.getAttribute("aria-expanded") === "false") await h.click(toggle);
}
const suggestions = () => [...document.querySelectorAll(".suggestion-container .suggestion-item")].map((e) => text(e));
const field = <T extends HTMLElement = HTMLInputElement>(h: Harness, key: string) => h.$(`[data-focus-key="${key}"]`, d(h)) as unknown as T;

describe("task detail", () => {
  describe("opening and closing", () => {
    // @tg: verifies:: [[openspec:task-detail#Opening and closing#Close with the backdrop]]
    it("saves the note and closes when the backdrop is clicked", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: ALL });
      await open(h, "a");
      const note = field<HTMLTextAreaElement>(h, "note");
      await h.type(note, "remember");
      await h.click(h.$(".qx-drawer-backdrop")!);
      expect(h.detail).toBeNull();
      expect(h.lines("Home")).toEqual(["- [ ] a", "  > remember"]);
    });

    // @tg: verifies:: [[openspec:task-detail#Opening and closing]]
    it("opens over the board and closes with the close button, Escape, Back and a swipe to the right", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b" }, settings: ALL });
      await open(h, "a");
      expect(h.$(".qx-board")).not.toBeNull();
      await h.click(h.$("button[data-focus-key=close]", d(h))!);
      expect(h.detail).toBeNull();

      await open(h, "a");
      const title = field<HTMLTextAreaElement>(h, "title");
      title.focus();
      await h.press("Escape", {}, title); // first leaves the text field (main-view "Escape key")
      expect(h.detail).not.toBeNull();
      await h.press("Escape", {}, document.body);
      expect(h.detail).toBeNull();

      await open(h, "a");
      await h.click(h.$(".qx-mobile-back-btn", d(h))!);
      expect(h.detail).toBeNull();

      await open(h, "a");
      await h.touch(d(h), { x: 50, y: 100 }, { x: 200, y: 110 });
      expect(h.detail).toBeNull();
      await open(h, "a");
      await h.touch(d(h), { x: 50, y: 100 }, { x: 80, y: 300 }); // vertical scroll: stays open
      expect(h.detail).not.toBeNull();
    });

    // @tg: verifies:: [[openspec:task-detail#Opening and closing]]
    it("does not open in batch mode, and closes when the task disappears", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b" }, settings: ALL });
      await h.click(h.button("Batch"));
      await h.click(line(h.row("a")));
      expect(h.detail).toBeNull();
      await h.click(h.button("Exit batch"));

      await open(h, "a");
      await h.vault.externalModify("Projects/Tasks/Home.md", "# Home\n\n- [ ] b\n");
      await h.advance(300);
      expect(h.detail).toBeNull();
    });

    // @tg: verifies:: [[openspec:task-detail#Opening and closing#Open by clicking a row]]
    it("opens the drawer over the board, which keeps its width, when a row is clicked in All", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: ALL, width: 1200 });
      const style = (el: HTMLElement) => ({ flex: css(el).flex, width: css(el).width, position: css(el).position });
      const before = style(h.$(".qx-board")!);
      await open(h, "a");
      expect(field<HTMLTextAreaElement>(h, "title").value).toBe("a");
      // The drawer floats above the board instead of taking a share of the row
      const board = h.$(".qx-board")!;
      expect(d(h).parentElement).toBe(board.parentElement);
      expect(css(d(h)).position).toBe("absolute");
      expect(style(board)).toEqual(before);
    });

    // @tg: verifies:: [[openspec:task-detail#Opening and closing#Open from the task menu]]
    it("opens the drawer for the task whose menu offered Edit details", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b" }, settings: ALL });
      await h.contextmenu(line(h.row("b")));
      await h.chooseMenu("Edit details");
      expect(h.detail).not.toBeNull();
      expect(field<HTMLTextAreaElement>(h, "title").value).toBe("b");
    });

    // @tg: verifies:: [[openspec:task-detail#Opening and closing#Not in Memos, Statistics or batch mode]]
    it("opens no drawer when a row is clicked in batch mode", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: ALL });
      await h.click(h.button("Batch"));
      await h.click(line(h.row("a")));
      expect(h.detail).toBeNull();
      expect(h.$(".qx-drawer-backdrop")).toBeNull();
    });

    // @tg: verifies:: [[openspec:task-detail#Opening and closing#Batch mode closes the drawer]]
    it("saves pending edits and stays closed after batch mode, entered with the drawer open, ends", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b" }, settings: ALL });
      await open(h, "a");
      await h.type(field<HTMLTextAreaElement>(h, "note"), "remember");
      await h.click(h.button("Batch"));
      expect(h.detail).toBeNull();
      expect(h.lines("Home")).toEqual(["- [ ] a", "  > remember", "- [ ] b"]);
      await h.press("Escape", {}, document.body);
      expect(h.ctx.batchMode).toBe(false);
      expect(h.detail).toBeNull();
      expect(h.ctx.selectedId).toBeNull();

      // Leaving batch mode with its button doesn't bring the drawer back either
      await open(h, "a");
      await h.click(h.button("Batch"));
      await h.click(h.button("Exit batch"));
      expect(h.detail).toBeNull();
    });

    // @tg: verifies:: [[openspec:task-detail#Opening and closing#Memos and Statistics close the drawer]]
    it("stays closed after switching to Statistics or Memos and back", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: ALL });
      for (const sec of ["stats", "memos"] as const) {
        await open(h, "a");
        h.ctx.setSection(sec);
        await settle();
        expect(h.detail).toBeNull();
        h.ctx.setSection("all");
        await settle();
        expect(h.detail).toBeNull();
      }
    });

    // @tg: verifies:: [[openspec:task-detail#Opening and closing#Close button]]
    it("saves the typed title and closes with the close button", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: ALL });
      await open(h, "a");
      await h.type(field<HTMLTextAreaElement>(h, "title"), "edited");
      await h.click(h.$("button[data-focus-key=close]", d(h))!);
      expect(h.detail).toBeNull();
      expect(h.lines("Home")).toEqual(["- [ ] edited"]);
    });

    // @tg: verifies:: [[openspec:task-detail#Opening and closing#Close with Escape]]
    it("closes with Escape when no field of the drawer has focus", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: ALL });
      await open(h, "a");
      (document.activeElement as HTMLElement | null)?.blur();
      expect(d(h).contains(document.activeElement)).toBe(false);
      await h.press("Escape", {}, document.body);
      expect(h.detail).toBeNull();
    });

    // @tg: verifies:: [[openspec:task-detail#Opening and closing#Task deleted elsewhere]]
    it("closes when the task's line is removed from the list file in another editor", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b" }, settings: ALL });
      await open(h, "a");
      await h.vault.externalModify("Projects/Tasks/Home.md", "# Home\n\n- [ ] b\n");
      await h.advance(300);
      expect(h.detail).toBeNull();
      expect(h.titles()).toEqual(["b"]);
    });
  });

  describe("list selector", () => {
    // @tg: verifies:: [[openspec:task-detail#List selector#Move from the drawer]]
    it("moves the task and keeps it open in the drawer", async () => {
      const h = await setup({ files: { Work: "- [ ] report", Home: "" }, settings: ALL });
      await open(h, "report");
      const sel = field(h, "list");
      expect(sel.value).toBe("Work");
      await h.type(field<HTMLTextAreaElement>(h, "note"), "pending note");
      await h.change(field(h, "list"), "Home");
      expect(h.lines("Work")).toEqual([]);
      expect(h.lines("Home")).toEqual(["- [ ] report", "  > pending note"]);
      expect(h.detail).not.toBeNull();
      expect(field(h, "list").value).toBe("Home");
      expect((field<HTMLTextAreaElement>(h, "title")).value).toBe("report");
      expect(h.notices.at(-1)).toContain("Home");
    });

    // @tg: verifies:: [[openspec:task-detail#List selector]]
    it("shows the list pill in the list's color with its icon", async () => {
      const h = await setup({ files: { Work: "- [ ] report" }, settings: { ...ALL, listColors: { Work: "red" }, listIcons: { Work: "briefcase" } } });
      await open(h, "report");
      const pill = h.$(".qx-detail-listpill", d(h))!;
      expect(pill.classList).toContain("c-red");
      expect(h.$(".qx-list-ic", pill)!.getAttribute("data-icon")).toBe("briefcase");
    });

    // @tg: verifies:: [[openspec:task-detail#List selector#List pill]]
    it("shows a red pill with the icon and name of the red list Work at the top left", async () => {
      const h = await setup({ files: { Work: "- [ ] report" }, settings: { ...ALL, listColors: { Work: "red" } } });
      await open(h, "report");
      const head = h.$(".qx-detail-head", d(h))!;
      const pill = h.$(".qx-detail-listpill", head)!;
      // Only the mobile Back button (hidden on desktop) comes before the pill
      expect([...head.children].slice(0, 2).map((c) => c.className.split(" ")[0])).toEqual(["qx-mobile-back-btn", "qx-detail-listpill"]);
      expect(pill.classList).toContain("c-red");
      expect(h.$(".qx-list-ic", pill)!.getAttribute("data-icon")).toBe(h.store.iconOf("Work"));
      expect(h.$(".qx-list-ic", pill)!.getAttribute("data-icon")).toBeTruthy();
      expect((h.$("input", pill) as HTMLInputElement).value).toBe("Work");
    });

    // @tg: verifies:: [[openspec:task-detail#List selector#Lists matched word by word]]
    it("matches the lists word by word, exact and in-order matches first", async () => {
      const h = await setup({
        files: { Work: "- [ ] report", "Home office": "", "Office at home": "", "Home garden office": "", Garden: "" },
        settings: ALL,
      });
      await open(h, "report");
      await h.type(field(h, "list"), "home office");
      expect(suggestions()).toEqual(["Home office", "Home garden office", "Office at home", "New list"]);
    });

    // @tg: verifies:: [[openspec:task-detail#List selector#Suggest matching lists]]
    it("suggests the lists matching the typed text, prefix matches first, then New list", async () => {
      const h = await setup({ files: { Work: "- [ ] report", Homework: "", Wishlist: "" }, settings: ALL });
      await open(h, "report");
      const inp = field(h, "list");
      inp.focus();
      await settle();
      expect(suggestions()).toEqual(["Homework", "Wishlist", "Work", "New list"]);
      await h.type(inp, "w");
      expect(suggestions()).toEqual(["Wishlist", "Work", "Homework", "New listw"]);
      // Escape closes the suggestions only, Enter picks the highlighted list
      await h.press("Escape", {}, inp);
      expect(h.detail).not.toBeNull();
      expect(suggestions()).toEqual([]);
      // Arrow down opens them again
      await h.press("ArrowDown", {}, inp);
      expect(suggestions()).toEqual(["Wishlist", "Work", "Homework", "New listw"]);
      await h.type(inp, "wi");
      await h.press("Enter", {}, inp);
      expect(h.lines("Wishlist")).toEqual(["- [ ] report"]);
      expect(h.detail).not.toBeNull();
    });

    // @tg: verifies:: [[openspec:task-detail#List selector#Unknown name reverted]]
    it("reverts a name that is no list", async () => {
      const h = await setup({ files: { Work: "- [ ] report", Home: "" }, settings: ALL });
      await open(h, "report");
      await h.change(field(h, "list"), "Gardn");
      expect(field<HTMLInputElement>(h, "list").value).toBe("Work");
      expect(h.lines("Work")).toEqual(["- [ ] report"]);
    });

    // @tg: verifies:: [[openspec:task-detail#List selector#New list from the drawer]]
    it("creates the typed list from New list and moves the task there", async () => {
      const h = await setup({ files: { Work: "- [ ] report" }, settings: ALL });
      await open(h, "report");
      await h.type(field(h, "list"), "Garden");
      const item = [...document.querySelectorAll<HTMLElement>(".suggestion-container .suggestion-item")].find((e) => text(e) === "New listGarden")!;
      await h.click(item);
      expect(h.lines("Work")).toEqual([]);
      expect(h.lines("Garden")).toEqual(["- [ ] report"]);
      expect(field<HTMLInputElement>(h, "list").value).toBe("Garden");
      expect(h.detail).not.toBeNull();
    });

    // @tg: verifies:: [[openspec:task-detail#List selector#Notice and pending edits]]
    it("saves the typed note before moving the task and shows the notice", async () => {
      const h = await setup({ files: { Work: "- [ ] report", Home: "" }, settings: ALL });
      await open(h, "report");
      await h.type(field<HTMLTextAreaElement>(h, "note"), "new note");
      await h.change(field(h, "list"), "Home");
      expect(h.lines("Work")).toEqual([]);
      expect(h.lines("Home")).toEqual(["- [ ] report", "  > new note"]);
      expect(h.notices.at(-1)).toBe('Moved to "Home"');
    });
  });

  describe("title and note", () => {
    // @tg: verifies:: [[openspec:task-detail#Title and note#Note lines]]
    it("saves each line as one note line and keeps one empty line between blocks", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: ALL });
      await open(h, "a");
      await h.type(field<HTMLTextAreaElement>(h, "note"), "\nfirst\n\n  \n\nsecond\n\n");
      await h.advance(600);
      expect(h.file("Home")).toContain(["- [ ] a", "  > first", "", "  > second"].join("\n") + "\n");
    });

    // @tg: verifies:: [[openspec:task-detail#Title and note#Note blocks kept apart]]
    it("keeps the empty lines between a note's paragraphs, code block and callout when the note is edited", async () => {
      const file = ["- [ ] a", "  > one", "", "  > ```", "  > x", "  >", "  > y", "  > ```", "", "  > [!TIP]", "  > tip"].join("\n");
      const h = await setup({ files: { Home: file }, settings: ALL });
      await open(h, "a");
      const note = field<HTMLTextAreaElement>(h, "note");
      expect(note.value).toBe(["one", "", "```", "x", "", "y", "```", "", "[!TIP]", "tip"].join("\n"));
      await h.type(note, note.value.replace("one", "one!"));
      await h.advance(600);
      expect(h.file("Home")).toContain(file.replace("one", "one!") + "\n");
    });

    // @tg: verifies:: [[openspec:task-detail#Title and note]]
    it("turns line breaks in the title into spaces, saves it on leaving and reverts an empty title", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: ALL });
      await open(h, "a");
      const title = field<HTMLTextAreaElement>(h, "title");
      await h.type(title, "two\nlines");
      expect(title.value).toBe("two lines");
      expect(h.lines("Home")).toEqual(["- [ ] a"]);
      title.dispatchEvent(new Event("change", { bubbles: true }));
      await h.blur(title);
      expect(h.lines("Home")).toEqual(["- [ ] two lines"]);

      const t2 = field<HTMLTextAreaElement>(h, "title");
      await h.change(t2, "   ");
      expect(field<HTMLTextAreaElement>(h, "title").value).toBe("two lines");
      expect(h.lines("Home")).toEqual(["- [ ] two lines"]);
    });

    // @tg: verifies:: [[openspec:task-detail#Title and note]]
    it("saves the note 600 ms after typing stops, or when leaving it", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b" }, settings: ALL });
      await open(h, "a");
      await h.type(field<HTMLTextAreaElement>(h, "note"), "x");
      await h.advance(500);
      expect(h.lines("Home")).toEqual(["- [ ] a", "- [ ] b"]);
      await h.advance(100);
      expect(h.lines("Home")).toEqual(["- [ ] a", "  > x", "- [ ] b"]);

      await open(h, "b");
      const note = field<HTMLTextAreaElement>(h, "note");
      await h.type(note, "y");
      await h.blur(note);
      expect(h.lines("Home")).toEqual(["- [ ] a", "  > x", "- [ ] b", "  > y"]);
    });

    // @tg: verifies:: [[openspec:task-detail#Title and note#No line breaks in the title]]
    it("joins a title pasted on two lines with a space", async () => {
      const h = await setup({ files: { Home: "- [ ] milk" }, settings: ALL });
      await open(h, "milk");
      const title = field<HTMLTextAreaElement>(h, "title");
      await h.type(title, "Buy\nmilk");
      expect(title.value).toBe("Buy milk");
      await h.blur(title);
      expect(h.lines("Home")).toEqual(["- [ ] Buy milk"]);
    });

    // @tg: verifies:: [[openspec:task-detail#Title and note#Title saved when leaving]]
    it("saves the title when the focus moves to the note", async () => {
      const h = await setup({ files: { Home: "- [ ] Buy milk" }, settings: ALL });
      await open(h, "Buy milk");
      await h.type(field<HTMLTextAreaElement>(h, "title"), "Buy oat milk");
      expect(h.lines("Home")).toEqual(["- [ ] Buy milk"]);
      await h.click(field<HTMLTextAreaElement>(h, "note"));
      expect(h.lines("Home")).toEqual(["- [ ] Buy oat milk"]);
      expect(h.detail).not.toBeNull();
    });

    // @tg: verifies:: [[openspec:task-detail#Title and note#Empty title reverted]]
    it("restores the title when it is cleared and left", async () => {
      const h = await setup({ files: { Home: "- [ ] Buy milk" }, settings: ALL });
      await open(h, "Buy milk");
      const title = field<HTMLTextAreaElement>(h, "title");
      await h.type(title, "");
      await h.blur(title);
      expect(field<HTMLTextAreaElement>(h, "title").value).toBe("Buy milk");
      expect(h.lines("Home")).toEqual(["- [ ] Buy milk"]);
    });

    // @tg: verifies:: [[openspec:task-detail#Title and note#Note autosave]]
    it("saves the note 600 ms after typing stops while it keeps the focus", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: ALL });
      await open(h, "a");
      await h.type(field<HTMLTextAreaElement>(h, "note"), "remember");
      await h.advance(599);
      expect(h.lines("Home")).toEqual(["- [ ] a"]);
      await h.advance(1);
      expect(h.lines("Home")).toEqual(["- [ ] a", "  > remember"]);
      expect(document.activeElement).toBe(field<HTMLTextAreaElement>(h, "note"));
    });

    // jsdom has no layout: the content height is faked, so only the height the drawer asks for is checked
    // (see "Limits of the UI tests" in bugs-to-fix.md).
    // @tg: verifies:: [[openspec:task-detail#Title and note#Growing fields]]
    it("grows the title and note fields with their content", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: ALL });
      await open(h, "a");
      const title = field<HTMLTextAreaElement>(h, "title");
      const note = field<HTMLTextAreaElement>(h, "note");
      Object.defineProperty(title, "scrollHeight", { configurable: true, get: () => Math.ceil(title.value.length / 30) * 24 });
      Object.defineProperty(note, "scrollHeight", { configurable: true, get: () => note.value.split("\n").length * 22 });
      await h.type(title, "short");
      expect(title.style.getPropertyValue("--qx-ta-h")).toBe("36px");
      await h.type(title, "a long title ".repeat(8));
      expect(title.style.getPropertyValue("--qx-ta-h")).toBe("96px");
      await h.type(note, "one");
      expect(note.style.getPropertyValue("--qx-ta-h")).toBe("38px");
      await h.type(note, "one\ntwo\nthree\nfour\nfive");
      expect(note.style.getPropertyValue("--qx-ta-h")).toBe("110px");
    });
  });

  describe("subtasks", () => {
    // @tg: verifies:: [[openspec:task-detail#Subtasks in the drawer#Add several subtasks]]
    it("adds subtasks on Enter and keeps the focus in the input", async () => {
      const h = await setup({ files: { Home: "- [ ] Paint room" }, settings: ALL });
      await open(h, "Paint room");
      await expandSubs(h);
      let inp = field(h, "sub-add");
      await h.type(inp, "Buy paint");
      await h.press("Enter", {}, inp);
      inp = field(h, "sub-add");
      expect(document.activeElement).toBe(inp);
      await h.type(inp, "Paint wall");
      await h.press("Enter", {}, inp);
      expect(h.lines("Home")).toEqual(["- [ ] Paint room", "  - [ ] Buy paint", "  - [ ] Paint wall"]);
      expect(document.activeElement).toBe(field(h, "sub-add"));
      expect(field(h, "sub-add").value).toBe("");
    });

    // @tg: verifies:: [[openspec:task-detail#Subtasks in the drawer]]
    it("completes, renames and deletes subtasks, hides completed ones behind a toggle and counts them", async () => {
      const h = await setup({ files: { Home: "- [ ] p\n  - [ ] s1\n  - [x] s2 ✅ 2026-12-01\n  - [ ] s3" }, settings: ALL });
      await open(h, "p");
      expect(text(h.$(".qx-detail-subhead", d(h)))).toContain("1/3");
      const subTitles = () => h.$$(".qx-subtask input[type=text]", d(h)).map((i) => (i as HTMLInputElement).value);
      expect(subTitles()).toEqual(["s1", "s3"]);
      expect(text(h.$(".qx-sub-done-toggle", d(h)))).toBe("Completed subtasks (1)");
      await h.click(h.$(".qx-sub-done-toggle", d(h))!);
      expect(subTitles()).toEqual(["s1", "s3", "s2"]);

      await h.toggle(h.$$(".qx-subtask input[type=checkbox]", d(h))[0] as HTMLInputElement);
      expect(h.lines("Home")[1]).toBe("  - [x] s1 ✅ 2026-12-05");

      const s3 = h.$$(".qx-subtask input[type=text]", d(h)).find((i) => (i as HTMLInputElement).value === "s3") as HTMLInputElement;
      await h.change(s3, "renamed");
      const renamed = h.$$(".qx-subtask input[type=text]", d(h)).find((i) => (i as HTMLInputElement).value === "renamed") as HTMLInputElement;
      await h.change(renamed, "");
      expect(h.lines("Home")).toContain("  - [ ] renamed");

      const row = h.$$(".qx-subtask", d(h)).find((r) => (r.querySelector("input[type=text]") as HTMLInputElement).value === "renamed")!;
      await h.click(h.byText("button", "×", row));
      expect(h.lines("Home").some((l) => l.includes("renamed"))).toBe(false);
    });

    const subTitles = (h: Harness) => h.$$(".qx-subtask input[type=text]", d(h)).map((i) => (i as HTMLInputElement).value);
    const sub = (h: Harness, title: string) => {
      const row = h.$$(".qx-subtask", d(h)).find((r) => (r.querySelector("input[type=text]") as HTMLInputElement).value === title);
      if (!row) throw new Error(`No subtask "${title}" (have: ${subTitles(h).join(", ")})`);
      return {
        row,
        checkbox: row.querySelector("input[type=checkbox]") as HTMLInputElement,
        title: row.querySelector("input[type=text]") as HTMLInputElement,
      };
    };
    const doneToggle = (h: Harness) => h.$(".qx-sub-done-toggle", d(h))!;

    // @tg: verifies:: [[openspec:task-detail#Subtasks in the drawer#Completed subtasks toggle]]
    it("counts done/total in the heading and hides completed subtasks behind a toggle", async () => {
      const h = await setup({ files: { Home: "- [ ] p\n  - [ ] A\n  - [x] B ✅ 2026-12-01\n  - [x] C ✅ 2026-12-01" }, settings: ALL });
      await open(h, "p");
      expect(text(h.$(".qx-detail-subhead", d(h)))).toContain("2/3");
      expect(subTitles(h)).toEqual(["A"]);
      expect(text(doneToggle(h))).toBe("Completed subtasks (2)");
      await h.click(doneToggle(h));
      expect(subTitles(h)).toEqual(["A", "B", "C"]);
    });

    // @tg: verifies:: [[openspec:task-detail#Subtasks in the drawer#Complete a subtask]]
    it("completes a subtask with its checkbox and reopens it when ticked again", async () => {
      const h = await setup({ files: { Home: "- [ ] p\n  - [ ] A" }, settings: ALL });
      await open(h, "p");
      await h.toggle(sub(h, "A").checkbox);
      expect(h.lines("Home")).toEqual(["- [ ] p", "  - [x] A ✅ 2026-12-05"]);
      await h.click(doneToggle(h));
      expect(sub(h, "A").checkbox.checked).toBe(true);
      await h.toggle(sub(h, "A").checkbox);
      expect(h.lines("Home")).toEqual(["- [ ] p", "  - [ ] A"]);
    });

    // @tg: verifies:: [[openspec:task-detail#Subtasks in the drawer#Rename and revert a subtask]]
    it("renames a subtask when its title is left, and restores a cleared title", async () => {
      const h = await setup({ files: { Home: "- [ ] p\n  - [ ] A" }, settings: ALL });
      await open(h, "p");
      await h.change(sub(h, "A").title, "A2");
      expect(h.lines("Home")).toEqual(["- [ ] p", "  - [ ] A2"]);
      const t = sub(h, "A2").title;
      await h.change(t, "");
      expect(subTitles(h)).toEqual(["A2"]);
      expect(h.lines("Home")).toEqual(["- [ ] p", "  - [ ] A2"]);
    });

    // @tg: verifies:: [[openspec:task-detail#Subtasks in the drawer#Delete a subtask]]
    it("deletes a subtask with ×", async () => {
      const h = await setup({ files: { Home: "- [ ] p\n  - [ ] A\n  - [ ] B" }, settings: ALL });
      await open(h, "p");
      await h.click(h.byText("button", "×", sub(h, "A").row));
      expect(h.lines("Home")).toEqual(["- [ ] p", "  - [ ] B"]);
      expect(subTitles(h)).toEqual(["B"]);
    });

    // @tg: verifies:: [[openspec:task-detail#Subtasks in the drawer#Quick-add parsing in subtasks]]
    it("parses dates in a new subtask like quick add", async () => {
      const h = await setup({ files: { Home: "- [ ] p" }, settings: ALL });
      await open(h, "p");
      await expandSubs(h);
      const inp = field(h, "sub-add");
      await h.type(inp, "Call shop tomorrow");
      await h.press("Enter", {}, inp);
      expect(h.lines("Home")).toEqual(["- [ ] p", "  - [ ] Call shop 📅 2026-12-06"]);
      expect(subTitles(h)).toEqual(["Call shop"]);
    });
  });

  describe("reordering subtasks", () => {
    const subTitles = (h: Harness) => h.$$(".qx-subtask input[type=text]", d(h)).map((i) => (i as HTMLInputElement).value);
    const sub = (h: Harness, title: string) => h.$$(".qx-subtask", d(h)).find((r) => (r.querySelector("input[type=text]") as HTMLInputElement).value === title)!;
    const ABC = { files: { Home: "- [ ] p\n  - [ ] A\n  - [ ] B\n  - [ ] C" }, settings: ALL };

    // @tg: verifies:: [[openspec:task-detail#Reordering subtasks#Drag a subtask]]
    it("moves a subtask to where its grip is dropped", async () => {
      const h = await setup(ABC);
      await open(h, "p");
      // A and B slide down one row to open a gap at the top
      expect(dragRow(sub(h, "C"), sub(h, "A")).slid).toEqual({ A: "translateY(30px)", B: "translateY(30px)" });
      await settle();
      expect(h.$$(".qx-subtask", d(h)).map((r) => r.style.transform)).toEqual(["", "", ""]);
      expect(h.lines("Home")).toEqual(["- [ ] p", "  - [ ] C", "  - [ ] A", "  - [ ] B"]);
      expect(subTitles(h)).toEqual(["C", "A", "B"]);
      dragRow(sub(h, "C"), sub(h, "B"), { after: true });
      await settle();
      expect(h.lines("Home")).toEqual(["- [ ] p", "  - [ ] A", "  - [ ] B", "  - [ ] C"]);
    });

    // @tg: verifies:: [[openspec:task-detail#Reordering subtasks#Move with the keyboard]]
    it("moves a subtask with Alt+Up and Alt+Down and keeps focus on it", async () => {
      const h = await setup(ABC);
      await open(h, "p");
      const a = sub(h, "A").querySelector<HTMLInputElement>("input[type=text]")!;
      a.focus();
      await h.press("ArrowDown", { alt: true }, a);
      expect(h.lines("Home")).toEqual(["- [ ] p", "  - [ ] B", "  - [ ] A", "  - [ ] C"]);
      expect(document.activeElement).toBe(a);
      await h.press("ArrowUp", { alt: true }, a);
      await h.press("ArrowUp", { alt: true }, a);
      expect(h.lines("Home")).toEqual(["- [ ] p", "  - [ ] A", "  - [ ] B", "  - [ ] C"]);
      expect(h.detail).not.toBeNull();
    });

    // @tg: verifies:: [[openspec:task-detail#Reordering subtasks#Completed subtasks in between]]
    it("reorders open subtasks around completed ones, keeping their notes and subtasks", async () => {
      const h = await setup({ files: { Home: "- [ ] p\n  - [ ] A\n  - [x] B ✅ 2026-12-01\n  - [ ] C\n    > n\n    - [ ] c1" }, settings: ALL });
      await open(h, "p");
      dragRow(sub(h, "C"), sub(h, "A"));
      await settle();
      expect(h.lines("Home")).toEqual(["- [ ] p", "  - [ ] C", "    > n", "    - [ ] c1", "  - [ ] A", "  - [x] B ✅ 2026-12-01"]);
    });

    // @tg: verifies:: [[openspec:task-detail#Reordering subtasks#Cancel a drag]]
    it("leaves the order unchanged when the drag is cancelled with Escape", async () => {
      const h = await setup(ABC);
      await open(h, "p");
      expect(dragRow(sub(h, "C"), sub(h, "A"), { cancel: true }).slid).toEqual({ A: "translateY(30px)", B: "translateY(30px)" });
      await settle();
      expect(h.lines("Home")).toEqual(["- [ ] p", "  - [ ] A", "  - [ ] B", "  - [ ] C"]);
      expect(h.detail).not.toBeNull();
      expect(h.$$(".qx-subtask", d(h)).map((r) => r.style.transform)).toEqual(["", "", ""]);
    });

    // @tg: verifies:: [[openspec:task-detail#Reordering subtasks#Undo a reorder]]
    it("undoes a reorder in one step", async () => {
      const h = await setup(ABC);
      await open(h, "p");
      dragRow(sub(h, "A"), sub(h, "C"), { after: true });
      await settle();
      expect(h.lines("Home")).toEqual(["- [ ] p", "  - [ ] B", "  - [ ] C", "  - [ ] A"]);
      expect(h.store.lastUndoLabel).toBe('reorder "A"');
      await h.click(h.$(".qx-undo-btn")!);
      expect(h.lines("Home")).toEqual(["- [ ] p", "  - [ ] A", "  - [ ] B", "  - [ ] C"]);
    });
  });

  describe("dates, time and repeat", () => {
    // @tg: verifies:: [[openspec:task-detail#Dates, time and repeat#Start date on an undated task]]
    it("sets the date to the start date on an undated task", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: ALL });
      await open(h, "a");
      await h.change(field(h, "start"), "2026-12-08");
      expect(h.lines("Home")).toEqual(["- [ ] a 🛫 2026-12-08 📅 2026-12-08"]);
    });

    // @tg: verifies:: [[openspec:task-detail#Dates, time and repeat]]
    it("shows the inputs with captions and N days for multi-day tasks", async () => {
      const h = await setup({ files: { Home: "- [ ] trip 🛫 2026-12-06 📅 2026-12-08 ⏰ 07:30 🔁 every month" }, settings: ALL });
      await open(h, "trip");
      // The caption reads "Start date (optional, multi-day)" rather than the spec's "(optional, for multi-day)"
      expect(text(d(h))).toContain("Start date (optional, multi-day)");
      expect(field(h, "start").getAttribute("aria-label")).toBe("Start date (optional, for multi-day tasks)");
      expect(field(h, "start").value).toBe("2026-12-06");
      expect(field(h, "due").value).toBe("2026-12-08");
      expect(field(h, "time").value).toBe("07:30");
      expect(field<HTMLSelectElement>(h, "repeat").value).toBe("every month");
      expect(text(h.$(".qx-add-span-badge", d(h)))).toBe("3 days");
    });

    // @tg: verifies:: [[openspec:task-detail#Dates, time and repeat#Inputs]]
    it("shows the start date, date and time inputs and the repeat selector", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: ALL });
      await open(h, "a");
      const card = h.$(".qx-prop-date", d(h))!;
      // The caption reads "Start date (optional, multi-day)"; the spec's wording is the input's tooltip
      expect(h.$$(".qx-add-field-cap", card).map(text)).toEqual(["Start date (optional, multi-day)", "Date", "Deadline", "Time", "Repeat"]);
      expect(field(h, "start").getAttribute("aria-label")).toBe("Start date (optional, for multi-day tasks)");
      expect([field(h, "start").type, field(h, "due").type, field(h, "time").type]).toEqual(["date", "date", "time"]);
      const rep = field<HTMLSelectElement>(h, "repeat");
      expect(rep.tagName).toBe("SELECT");
      expect([...rep.options].map((o) => o.value)).toEqual(["", "every day", "every weekday", "every week", "every month", "every year"]);
      expect([field(h, "start").value, field(h, "due").value, field(h, "time").value, rep.value]).toEqual(["", "", "", ""]);
    });

    // @tg: verifies:: [[openspec:task-detail#Dates, time and repeat#Range badge]]
    it("shows 3 days for a task from 2026-12-08 to 2026-12-10", async () => {
      const h = await setup({ files: { Home: "- [ ] trip 🛫 2026-12-08 📅 2026-12-10" }, settings: ALL });
      await open(h, "trip");
      expect(text(h.$(".qx-add-span-badge", d(h)))).toBe("3 days");
    });
  });

  describe("saving date and time inputs", () => {
    // @tg: verifies:: [[openspec:task-detail#Saving date and time inputs#Typing a date]]
    it("saves only the complete date, once, when the input is left", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: ALL });
      await open(h, "a");
      const due = field(h, "due");
      due.focus();
      const writes = h.vault.writes.length;
      for (const partial of ["0002-01-01", "0020-01-01", "0202-01-01", "2026-01-01", "2026-12-01", "2026-12-09"]) {
        await h.change(due, partial);
      }
      expect(h.vault.writes.length).toBe(writes);
      await h.press("Tab", {}, due);
      await h.blur(due);
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-09"]);
      expect(h.vault.writes.length).toBe(writes + 1);
    });

    // @tg: verifies:: [[openspec:task-detail#Saving date and time inputs]]
    it("saves the repeat selector immediately and a focused time input when the drawer closes", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, settings: ALL });
      await open(h, "a");
      await h.change(field<HTMLSelectElement>(h, "repeat"), "every week");
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-05 🔁 every week"]);
      const time = field(h, "time");
      time.focus();
      await h.change(time, "18:00");
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-05 🔁 every week"]);
      await h.click(h.$(".qx-drawer-backdrop")!);
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-05 ⏰ 18:00 🔁 every week"]);
    });

    // jsdom can't tell a date picked in a picker from one typed in: the pick is a change while the input has no
    // focus, as with a touch picker (see "Limits of the UI tests" in bugs-to-fix.md).
    // @tg: verifies:: [[openspec:task-detail#Saving date and time inputs#Picker saves immediately]]
    it("saves a date picked in the date picker right away", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: ALL });
      await open(h, "a");
      const due = field(h, "due");
      expect(document.activeElement).not.toBe(due);
      await h.change(due, "2026-12-20");
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-20"]);
      expect(h.detail).not.toBeNull();
      expect(field(h, "due").value).toBe("2026-12-20");
    });

    // @tg: verifies:: [[openspec:task-detail#Saving date and time inputs#Start date sets the date]]
    it("saves the start date as start date and date when the input is left", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: ALL });
      await open(h, "a");
      const start = field(h, "start");
      start.focus();
      await h.change(start, "2026-12-08");
      expect(h.lines("Home")).toEqual(["- [ ] a"]);
      await h.blur(start);
      expect(h.lines("Home")).toEqual(["- [ ] a 🛫 2026-12-08 📅 2026-12-08"]);
      expect(field(h, "due").value).toBe("2026-12-08");
    });

    // @tg: verifies:: [[openspec:task-detail#Saving date and time inputs#Repeat saves immediately]]
    it("saves Weekly as soon as it is picked in the repeat selector", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: ALL });
      await open(h, "a");
      const rep = field<HTMLSelectElement>(h, "repeat");
      rep.focus();
      const opt = [...rep.options].find((o) => text(o) === "Weekly")!;
      await h.change(rep, opt.value);
      expect(h.lines("Home")).toEqual(["- [ ] a 🔁 every week"]);
    });

    // @tg: verifies:: [[openspec:task-detail#Saving date and time inputs#Time saved when leaving]]
    it("saves a typed time when Tab leaves the input", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, settings: ALL });
      await open(h, "a");
      const time = field(h, "time");
      time.focus();
      // Typing 0930 fills the hour and then the minute segment, one change each
      await h.change(time, "09:00");
      await h.change(time, "09:30");
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-05"]);
      await h.press("Tab", {}, time);
      await h.blur(time);
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-05 ⏰ 09:30"]);
    });
  });

  describe("quick date buttons", () => {
    const quick = (h: Harness) => h.$$(".qx-detail-quick button", d(h));

    // @tg: verifies:: [[openspec:task-detail#Quick date buttons#Clear dates]]
    it("removes start date and date with Clear", async () => {
      const h = await setup({ files: { Home: "- [ ] trip 🛫 2026-12-06 📅 2026-12-08" }, settings: ALL });
      await open(h, "trip");
      await h.click(h.byText(".qx-detail-quick button", "Clear", d(h)));
      expect(h.lines("Home")).toEqual(["- [ ] trip"]);
      expect(h.queryByText(".qx-detail-quick button", "Clear", d(h))).toBeNull();
    });

    // @tg: verifies:: [[openspec:task-detail#Quick date buttons]]
    it("offers Today, Tomorrow, Weekend, Next week, Next month and Clear for open tasks only", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2027-01-31\n- [ ] b\n- [x] c ✅ 2026-12-01" }, settings: { ...ALL, hideDoneByView: { tasks: false, plan: true, month: false } } });
      await open(h, "b");
      expect(quick(h).map(text)).toEqual(["Today", "Tomorrow", "Weekend", "Next week", "Next month"]);
      await h.click(h.byText(".qx-detail-quick button", "Next week", d(h)));
      expect(h.lines("Home")[1]).toBe("- [ ] b 📅 2026-12-12");
      await h.click(h.byText(".qx-detail-quick button", "Tomorrow", d(h)));
      expect(h.lines("Home")[1]).toBe("- [ ] b 📅 2026-12-06");
      await open(h, "a");
      expect(quick(h).map(text)).toEqual(["Today", "Tomorrow", "Weekend", "Next week", "Next month", "Clear"]);
      await h.click(h.byText(".qx-detail-quick button", "Today", d(h)));
      expect(h.lines("Home")[0]).toBe("- [ ] a 📅 2026-12-05");
      await h.click(h.$(".qx-done-head")!);
      await open(h, "c");
      expect(quick(h)).toHaveLength(0);
    });

    // @tg: verifies:: [[openspec:task-detail#Quick date buttons]]
    it("moves to the coming Saturday with Weekend", async () => {
      const h = await setup({ files: { Home: "- [ ] fri\n- [ ] sat" }, settings: ALL, now: "2026-12-04T10:00" });
      await open(h, "fri");
      await h.click(h.byText(".qx-detail-quick button", "Weekend", d(h)));
      expect(h.lines("Home")[0]).toBe("- [ ] fri 📅 2026-12-05");
    });

    // @tg: verifies:: [[openspec:task-detail#Quick date buttons#Weekend on a Saturday]]
    it("keeps today with Weekend when today is Saturday 2026-12-05", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: ALL, now: "2026-12-05T10:00" });
      await open(h, "a");
      await h.click(h.byText(".qx-detail-quick button", "Weekend", d(h)));
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-05"]);
    });

    // @tg: verifies:: [[openspec:task-detail#Quick date buttons#Weekend on a Sunday]]
    it("moves to the next Saturday with Weekend when today is Sunday 2026-12-06", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: ALL, now: "2026-12-06T10:00" });
      await open(h, "a");
      await h.click(h.byText(".qx-detail-quick button", "Weekend", d(h)));
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-12"]);
    });

    // @tg: verifies:: [[openspec:task-detail#Quick date buttons]]
    it.each([
      ["Saturday", "2026-12-05", "2026-12-05"],
      ["Sunday", "2026-12-06", "2026-12-12"],
      ["Monday", "2026-12-07", "2026-12-12"],
      ["Friday", "2026-12-11", "2026-12-12"],
    ])("agrees with the quick-add word weekend on a %s (%s → %s)", async (_name, day, sat) => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: ALL, now: `${day}T10:00` });
      await open(h, "a");
      await h.click(h.byText(".qx-detail-quick button", "Weekend", d(h)));
      expect(h.lines("Home")).toEqual([`- [ ] a 📅 ${sat}`]);
      expect(parseSmartInput("a weekend", day).due).toBe(sat);
    });

    // @tg: verifies:: [[openspec:task-detail#Quick date buttons]]
    it("moves to the same day next month, clamped to the month's last day", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: ALL, now: "2027-01-31T10:00" });
      await open(h, "a");
      await h.click(h.byText(".qx-detail-quick button", "Next month", d(h)));
      expect(h.lines("Home")[0]).toBe("- [ ] a 📅 2027-02-28");
    });

    // Fails on the current implementation: TaskDetail never adds the quick buttons to the array it
    // passes to ToolbarGroup.init, so every button is its own Tab stop and the arrow keys do nothing.
    // @tg: verifies:: [[openspec:task-detail#Quick date buttons]]
    it("forms one Tab stop navigable with the arrow keys, Home and End", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-09" }, settings: ALL });
      await open(h, "a");
      expect(quick(h).filter((b) => b.tabIndex === 0)).toHaveLength(1);
      quick(h)[0].focus();
      await h.press("ArrowRight", {}, quick(h)[0]);
      expect(document.activeElement).toBe(quick(h)[1]);
      await h.press("End", {}, quick(h)[1]);
      expect(document.activeElement).toBe(quick(h)[5]);
      await h.press("Home", {}, quick(h)[5]);
      expect(document.activeElement).toBe(quick(h)[0]);
    });

    // @tg: verifies:: [[openspec:task-detail#Quick date buttons#Reschedule buttons]]
    it.each([
      ["Today", "2026-12-09"],
      ["Tomorrow", "2026-12-10"],
      ["Weekend", "2026-12-12"],
      ["Next week", "2026-12-16"],
      ["Next month", "2027-01-09"],
    ])("moves the task to the right date with %s on Wednesday 2026-12-09", async (label, date) => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: ALL, now: "2026-12-09T10:00" });
      await open(h, "a");
      await h.click(h.byText(".qx-detail-quick button", label, d(h)));
      expect(h.lines("Home")).toEqual([`- [ ] a 📅 ${date}`]);
    });

    // @tg: verifies:: [[openspec:task-detail#Quick date buttons#Next month at the month end]]
    it("moves the task to 2027-02-28 with Next month on 2027-01-31", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: ALL, now: "2027-01-31T10:00" });
      await open(h, "a");
      await h.click(h.byText(".qx-detail-quick button", "Next month", d(h)));
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2027-02-28"]);
    });

    // @tg: verifies:: [[openspec:task-detail#Quick date buttons#No Clear without a date]]
    it("offers no Clear for an open task without a date or start date", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: ALL });
      await open(h, "a");
      expect(quick(h).map(text)).not.toContain("Clear");
      expect(quick(h)).toHaveLength(5);
    });

    // @tg: verifies:: [[openspec:task-detail#Quick date buttons#Not for completed tasks]]
    it("shows no quick date buttons for a completed task", async () => {
      const h = await setup({ files: { Home: "- [x] c 📅 2026-12-01 ✅ 2026-12-01" }, settings: { ...ALL, hideDoneByView: { tasks: false, plan: true, month: false } } });
      await h.click(h.$(".qx-done-head")!);
      await open(h, "c");
      expect(h.$(".qx-detail-quick", d(h))).toBeNull();
      expect(quick(h)).toHaveLength(0);
    });

    // @tg: verifies:: [[openspec:task-detail#Quick date buttons#Reschedule like the task menu]]
    it.each([
      ["Tomorrow", "Move to tomorrow"],
      ["Today", "Move to today"],
      ["Next week", "Postpone one week"],
    ])("reschedules a multi-day task with %s exactly like %s in the task menu", async (button, menuItem) => {
      const h = await setup({ files: { Home: "- [ ] a 🛫 2026-12-08 📅 2026-12-10\n- [ ] b 🛫 2026-12-08 📅 2026-12-10" }, settings: ALL, now: "2026-12-09T10:00" });
      await open(h, "a");
      await h.click(h.byText(".qx-detail-quick button", button, d(h)));
      await h.click(h.$(".qx-drawer-backdrop")!);
      await h.contextmenu(line(h.row("b")));
      await h.chooseMenu(menuItem);
      const [a, b] = h.lines("Home");
      expect(a.replace("- [ ] a", "- [ ] b")).toBe(b);
    });

    // Fails on the current implementation: TaskDetail never adds the quick buttons to the array it
    // passes to ToolbarGroup.init, so every button is its own Tab stop and the arrow keys do nothing.
    // jsdom does not move the focus on Tab, so Tab leaving the group is checked through the roving tabindex
    // (see "Limits of the UI tests" in bugs-to-fix.md).
    // @tg: verifies:: [[openspec:task-detail#Quick date buttons#One Tab stop]]
    it("moves the focus with →, End and Home and keeps only one quick date button in the Tab order", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-09" }, settings: ALL });
      await open(h, "a");
      const today = h.byText(".qx-detail-quick button", "Today", d(h));
      today.focus();
      await h.press("ArrowRight", {}, today);
      expect(text(document.activeElement)).toBe("Tomorrow");
      await h.press("End", {}, document.activeElement);
      expect(document.activeElement).toBe(quick(h).at(-1));
      await h.press("Home", {}, document.activeElement);
      expect(text(document.activeElement)).toBe("Today");
      expect(quick(h).filter((b) => b.tabIndex >= 0)).toEqual([document.activeElement]);
    });
  });

  describe("priority and postponed badge", () => {
    // @tg: verifies:: [[openspec:task-detail#Priority and postponed badge#Keyboard choice]]
    it("makes the task important and not urgent with the key 2", async () => {
      const h = await setup({ files: { Home: "- [ ] a [urgent::yes]" }, settings: ALL });
      await open(h, "a");
      const pills = h.$$(".qx-pri-pill", d(h));
      pills[2].focus();
      await h.press("2", {}, pills[2]);
      expect(h.lines("Home")).toEqual(["- [ ] a [important::yes]"]);
      expect(h.$(".qx-pri-pill.is-active, .qx-pri-pill[aria-checked=true]", d(h))!.textContent).toContain("Important");
    });

    // @tg: verifies:: [[openspec:task-detail#Priority and postponed badge]]
    it("shows four pills with the current one selected, saves a click, selects Normal with 0 and shows the postponed badge", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05 [important::yes] [urgent::yes] [postponed::3]" }, settings: ALL });
      await open(h, "a");
      const labels = h.$$(".qx-pri-pill .qx-pill-label", d(h)).map(text);
      expect(labels).toEqual(["Important & urgent", "Important", "Urgent", "Normal"]);
      expect(h.$$(".qx-pri-pill", d(h))[0].getAttribute("aria-checked")).toBe("true");
      expect(text(h.$(".qx-detail-od-badge", d(h)))).toBe("Postponed 3 days");
      await h.click(h.$$(".qx-pri-pill", d(h))[2]);
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-05 [urgent::yes] [postponed::3]"]);
      const p = h.$$(".qx-pri-pill", d(h))[2];
      p.focus();
      await h.press("0", {}, p);
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-05 [postponed::3]"]);
    });

    const pills = (h: Harness) => h.$$(".qx-pri-pill", d(h));
    const selected = (h: Harness) => pills(h).filter((p) => p.getAttribute("aria-checked") === "true").map((p) => text(p.querySelector(".qx-pill-label")));
    const pill = (h: Harness, label: string) => pills(h).find((p) => text(p.querySelector(".qx-pill-label")) === label)!;

    // @tg: verifies:: [[openspec:task-detail#Priority and postponed badge#Current priority selected]]
    it("selects Urgent for an urgent task that is not important", async () => {
      const h = await setup({ files: { Home: "- [ ] a [urgent::yes]" }, settings: ALL });
      await open(h, "a");
      expect(selected(h)).toEqual(["Urgent"]);
      expect(pill(h, "Urgent").classList).toContain("is-on");
    });

    // @tg: verifies:: [[openspec:task-detail#Priority and postponed badge#Click a pill]]
    it("saves the task as important and urgent when Important & urgent is clicked", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: ALL });
      await open(h, "a");
      await h.click(pill(h, "Important & urgent"));
      expect(h.lines("Home")).toEqual(["- [ ] a [important::yes] [urgent::yes]"]);
      expect(selected(h)).toEqual(["Important & urgent"]);
    });

    // @tg: verifies:: [[openspec:task-detail#Priority and postponed badge#Arrow keys and zero]]
    it("selects and saves the next pill with → and Normal with 0", async () => {
      const h = await setup({ files: { Home: "- [ ] a [important::yes]" }, settings: ALL });
      await open(h, "a");
      pill(h, "Important").focus();
      await h.press("ArrowRight");
      expect(selected(h)).toEqual(["Urgent"]);
      expect(h.lines("Home")).toEqual(["- [ ] a [urgent::yes]"]);
      expect(document.activeElement).toBe(pill(h, "Urgent"));
      await h.press("0");
      expect(selected(h)).toEqual(["Normal"]);
      expect(h.lines("Home")).toEqual(["- [ ] a"]);
    });

    // @tg: verifies:: [[openspec:task-detail#Priority and postponed badge#Home and End]]
    it("selects Normal with End and Important & urgent with Home", async () => {
      const h = await setup({ files: { Home: "- [ ] a [important::yes]" }, settings: ALL });
      await open(h, "a");
      pill(h, "Important").focus();
      await h.press("End");
      expect(selected(h)).toEqual(["Normal"]);
      expect(h.lines("Home")).toEqual(["- [ ] a"]);
      await h.press("Home");
      expect(selected(h)).toEqual(["Important & urgent"]);
      expect(h.lines("Home")).toEqual(["- [ ] a [important::yes] [urgent::yes]"]);
    });

    // @tg: verifies:: [[openspec:task-detail#Priority and postponed badge#Postponed badge]]
    it("shows Postponed 3 days for a task postponed three times", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-18 [postponed::3]" }, settings: ALL });
      await open(h, "a");
      expect(text(h.$(".qx-detail-od-badge", d(h)))).toBe("Postponed 3 days");
    });

    // @tg: verifies:: [[openspec:task-detail#Priority and postponed badge#No badge without postponing]]
    it("shows no postponed badge for a task that was never postponed", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-18" }, settings: ALL });
      await open(h, "a");
      expect(h.$(".qx-detail-od-badge", d(h))).toBeNull();
    });
  });

  describe("tags", () => {
    // @tg: verifies:: [[openspec:task-detail#Tags in the drawer#Invalid tag]]
    it("shows a notice for an invalid tag and does not add it", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: ALL });
      await open(h, "a");
      const inp = field(h, "tag-input");
      inp.value = "123";
      await h.press("Enter", {}, inp);
      expect(h.notices.at(-1)).toMatch(/^A tag cannot consist of digits only or contain punctuation/);
      expect(h.lines("Home")).toEqual(["- [ ] a"]);
    });

    // @tg: verifies:: [[openspec:task-detail#Tags in the drawer]]
    it("adds a tag without # and whitespace, ignores duplicates and removes tags with ×", async () => {
      const h = await setup({ files: { Home: "- [ ] a #old" }, settings: ALL });
      await open(h, "a");
      let inp = field(h, "tag-input");
      inp.value = " #new ";
      await h.press("Enter", {}, inp);
      expect(h.lines("Home")).toEqual(["- [ ] a #old #new"]);
      inp = field(h, "tag-input");
      inp.value = "old";
      await h.press("Enter", {}, inp);
      expect(h.lines("Home")).toEqual(["- [ ] a #old #new"]);
      expect(h.$$(".qx-detail-tag-pill", d(h)).map((p) => text(p.querySelector("span")))).toEqual(["#old", "#new"]);
      await h.click(h.$(".qx-detail-tag-pill .qx-tag-rm", d(h))!);
      expect(h.lines("Home")).toEqual(["- [ ] a #new"]);
    });

    const tagPills = (h: Harness) => h.$$(".qx-detail-tag-pill", d(h)).map((p) => text(p.querySelector("span")));
    const enterTag = async (h: Harness, value: string) => {
      const inp = field(h, "tag-input");
      await h.type(inp, value);
      await h.press("Enter", {}, inp);
    };

    // @tg: verifies:: [[openspec:task-detail#Tags in the drawer#Add a tag]]
    it("adds #home office as the tag #homeoffice and shows it as a pill", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: ALL });
      await open(h, "a");
      await enterTag(h, "#home office");
      expect(h.lines("Home")).toEqual(["- [ ] a #homeoffice"]);
      expect(tagPills(h)).toEqual(["#homeoffice"]);
    });

    // @tg: verifies:: [[openspec:task-detail#Tags in the drawer#Remove a tag]]
    it("removes the tag whose × is clicked", async () => {
      const h = await setup({ files: { Home: "- [ ] a #work #home" }, settings: ALL });
      await open(h, "a");
      const work = h.$$(".qx-detail-tag-pill", d(h)).find((p) => text(p.querySelector("span")) === "#work")!;
      await h.click(h.$(".qx-tag-rm", work)!);
      expect(h.lines("Home")).toEqual(["- [ ] a #home"]);
      expect(tagPills(h)).toEqual(["#home"]);
    });

    // @tg: verifies:: [[openspec:task-detail#Tags in the drawer#Tag with punctuation]]
    it("shows a notice for a tag with punctuation and does not add it", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: ALL });
      await open(h, "a");
      await enterTag(h, "a,b");
      expect(h.notices.at(-1)).toBe("A tag cannot consist of digits only or contain punctuation (such as , . : ; ! ? #)");
      expect(h.lines("Home")).toEqual(["- [ ] a"]);
      expect(tagPills(h)).toEqual([]);
    });

    // @tg: verifies:: [[openspec:task-detail#Tags in the drawer#Existing tag ignored]]
    it("keeps a tag the task already has only once", async () => {
      const h = await setup({ files: { Home: "- [ ] a #work" }, settings: ALL });
      await open(h, "a");
      await enterTag(h, "work");
      expect(h.lines("Home")).toEqual(["- [ ] a #work"]);
      expect(tagPills(h)).toEqual(["#work"]);
    });

    // @tg: verifies:: [[openspec:task-detail#Tags in the drawer#Existing tag in another case]]
    it("ignores a tag the task already has in another case", async () => {
      const h = await setup({ files: { Home: "- [ ] a #Work" }, settings: ALL });
      await open(h, "a");
      await enterTag(h, "work");
      expect(h.lines("Home")).toEqual(["- [ ] a #Work"]);
    });
  });

  describe("tag suggestions", () => {
    // @tg: verifies:: [[openspec:task-detail#Tag suggestions#Suggest by prefix]]
    it("suggests prefix matches before other matches", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] x #homework #walk #work" }, settings: ALL });
      await open(h, "a");
      await h.type(field(h, "tag-input"), "w");
      const s = suggestions();
      expect(s.indexOf("#homework")).toBeGreaterThan(Math.max(s.indexOf("#work"), s.indexOf("#walk")));
      expect(s).toHaveLength(4);
      expect(s[3]).toBe("Add tag#w");
    });

    // @tg: verifies:: [[openspec:task-detail#Tag suggestions]]
    it("lists all other tags for #, adds a picked suggestion and keeps Enter and Escape in the list", async () => {
      const h = await setup({ files: { Home: "- [ ] a #mine\n- [ ] x #mine #one #two" }, settings: ALL });
      await open(h, "a");
      const inp = field(h, "tag-input");
      await h.type(inp, "#");
      expect(suggestions().sort()).toEqual(["#one", "#two"]);
      await h.press("Escape", {}, inp);
      expect(h.detail).not.toBeNull();
      expect(document.querySelector(".suggestion-container")).toBeNull();

      await h.type(field(h, "tag-input"), "tw");
      await h.press("Enter", {}, field(h, "tag-input"));
      expect(h.lines("Home")[0]).toBe("- [ ] a #mine #two");
      expect(h.detail).not.toBeNull();
    });

    // @tg: verifies:: [[openspec:task-detail#Tag suggestions#Own tags not suggested]]
    it("does not suggest the task's own tags", async () => {
      const h = await setup({ files: { Home: "- [ ] a #work\n- [ ] x #walk #work" }, settings: ALL });
      await open(h, "a");
      await h.type(field(h, "tag-input"), "w");
      expect(suggestions()).toEqual(["#walk", "Add tag#w"]);
    });

    // @tg: verifies:: [[openspec:task-detail#Tag suggestions#Lone hash]]
    it("suggests all existing tags, at most 20, for a lone #", async () => {
      const tags = Array.from({ length: 25 }, (_, i) => `#t${String(i + 1).padStart(2, "0")}`);
      const h = await setup({ files: { Home: `- [ ] a\n- [ ] x ${tags.join(" ")}` }, settings: ALL });
      await open(h, "a");
      await h.type(field(h, "tag-input"), "#");
      const s = suggestions();
      expect(s).toHaveLength(20);
      expect(new Set(s).size).toBe(20);
      expect(s.every((t) => tags.includes(t))).toBe(true);

      const few = await setup({ files: { Home: "- [ ] a\n- [ ] x #one #two #three" }, settings: ALL });
      await open(few, "a");
      await few.type(field(few, "tag-input"), "#");
      expect(suggestions().sort()).toEqual(["#one", "#three", "#two"]);
    });

    // @tg: verifies:: [[openspec:task-detail#Tag suggestions#Pick a suggestion]]
    it("adds the tag whose suggestion is clicked", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] x #walk #work" }, settings: ALL });
      await open(h, "a");
      await h.type(field(h, "tag-input"), "wa");
      const item = [...document.querySelectorAll<HTMLElement>(".suggestion-container .suggestion-item")].find((e) => text(e) === "#walk")!;
      await h.click(item);
      expect(h.lines("Home")[0]).toBe("- [ ] a #walk");
      expect(h.detail).not.toBeNull();
    });

    // @tg: verifies:: [[openspec:task-detail#Tag suggestions#Add a new tag]]
    it("offers Add tag with the typed tag after the suggestions and adds it", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] x #workshop" }, settings: ALL });
      await open(h, "a");
      await h.type(field(h, "tag-input"), "#work");
      expect(suggestions()).toEqual(["#workshop", "Add tag#work"]);
      const item = document.querySelector<HTMLElement>(".suggestion-container .qx-list-suggestion-new")!;
      expect(item.querySelector("[data-icon='plus']")).not.toBeNull();
      await h.click(item);
      expect(h.lines("Home")[0]).toBe("- [ ] a #work");
      expect(field(h, "tag-input").value).toBe("");
      expect(h.detail).not.toBeNull();

      // alone in the list it is highlighted, so Enter adds the tag as before
      await h.type(field(h, "tag-input"), "Garden");
      expect(suggestions()).toEqual(["Add tag#Garden"]);
      await h.press("Enter", {}, field(h, "tag-input"));
      expect(h.lines("Home")[0]).toBe("- [ ] a #work #Garden");
    });

    // @tg: verifies:: [[openspec:task-detail#Tag suggestions#Nothing new to add]]
    it.each([
      ["Walk", ["#walk"]],
      ["mine", []],
      ["123", []],
      ["#", ["#walk"]],
    ])("does not offer Add tag for %s", async (typed, expected) => {
      const h = await setup({ files: { Home: "- [ ] a #mine\n- [ ] x #walk" }, settings: ALL });
      await open(h, "a");
      await h.type(field(h, "tag-input"), typed);
      expect(suggestions()).toEqual(expected);
    });

    // @tg: verifies:: [[openspec:task-detail#Tag suggestions]]
    it("offers Add tag after 20 suggestions", async () => {
      const tags = Array.from({ length: 25 }, (_, i) => `#t${i + 1}x`);
      const h = await setup({ files: { Home: `- [ ] a\n- [ ] x ${tags.join(" ")}` }, settings: ALL });
      await open(h, "a");
      await h.type(field(h, "tag-input"), "t");
      expect(suggestions()).toHaveLength(21);
      expect(suggestions()[20]).toBe("Add tag#t");
    });

    // @tg: verifies:: [[openspec:task-detail#Tag suggestions#Escape closes the suggestions only]]
    it("closes only the suggestions with Escape and keeps the drawer open", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] x #walk" }, settings: ALL });
      await open(h, "a");
      const inp = field(h, "tag-input");
      await h.type(inp, "w");
      expect(suggestions()).toEqual(["#walk", "Add tag#w"]);
      await h.press("Escape", {}, inp);
      expect(document.querySelector(".suggestion-container")).toBeNull();
      expect(h.detail).not.toBeNull();
      expect(document.activeElement).toBe(field(h, "tag-input"));
      expect(h.lines("Home")[0]).toBe("- [ ] a");
    });
  });

  describe("keyboard saving", () => {
    // @tg: verifies:: [[openspec:task-detail#Keyboard saving#Save and complete]]
    it("saves the title, completes the task and closes with Ctrl+Shift+Enter", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: ALL });
      await open(h, "a");
      const title = field<HTMLTextAreaElement>(h, "title");
      await h.type(title, "edited");
      await h.press("Enter", { ctrl: true, shift: true }, title);
      expect(h.lines("Home")).toEqual(["- [x] edited ✅ 2026-12-05"]);
      expect(h.detail).toBeNull();
    });

    // @tg: verifies:: [[openspec:task-detail#Keyboard saving]]
    it("saves and closes on Enter in the title or a date input, but not in the subtask or tag input, and with Ctrl+Enter in the note", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b #t1\n- [ ] c" }, settings: ALL });
      await open(h, "a");
      let title = field<HTMLTextAreaElement>(h, "title");
      await h.type(title, "a2");
      await h.press("Enter", {}, title);
      expect(h.detail).toBeNull();
      expect(h.lines("Home")[0]).toBe("- [ ] a2");

      await open(h, "c");
      const due = field(h, "due");
      due.focus();
      await h.change(due, "2026-12-09");
      await h.press("Enter", {}, due);
      expect(h.detail).toBeNull();
      expect(h.lines("Home")[2]).toBe("- [ ] c 📅 2026-12-09");

      await open(h, "c");
      await expandSubs(h);
      await h.type(field(h, "sub-add"), "sub");
      await h.press("Enter", {}, field(h, "sub-add"));
      expect(h.detail).not.toBeNull();
      const tag = field(h, "tag-input");
      tag.value = "zz";
      await h.press("Enter", {}, tag);
      expect(h.detail).not.toBeNull();

      const note = field<HTMLTextAreaElement>(h, "note");
      await h.type(note, "n");
      await h.press("Enter", { ctrl: true }, note);
      expect(h.detail).toBeNull();
      expect(h.lines("Home").slice(2)).toEqual(["- [ ] c #zz 📅 2026-12-09", "  > n", "  - [ ] sub"]);

      // also while the tag suggestions are open
      await open(h, "a2");
      title = field<HTMLTextAreaElement>(h, "title");
      await h.type(field(h, "tag-input"), "t");
      expect(document.querySelector(".suggestion-container")).not.toBeNull();
      await h.press("Enter", { ctrl: true, shift: true }, field(h, "tag-input"));
      expect(h.detail).toBeNull();
      expect(h.lines("Home")[0]).toBe("- [x] a2 ✅ 2026-12-05");
    });

    // @tg: verifies:: [[openspec:task-detail#Keyboard saving#Enter in the title]]
    it("saves the title and closes on Enter in the title", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: ALL });
      await open(h, "a");
      const title = field<HTMLTextAreaElement>(h, "title");
      await h.type(title, "edited");
      await h.press("Enter", {}, title);
      expect(h.detail).toBeNull();
      expect(h.lines("Home")).toEqual(["- [ ] edited"]);
    });

    // @tg: verifies:: [[openspec:task-detail#Keyboard saving#Enter in a date input]]
    it("saves a typed date and closes on Enter in the date input", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: ALL });
      await open(h, "a");
      const due = field(h, "due");
      due.focus();
      await h.change(due, "2026-12-09");
      expect(h.lines("Home")).toEqual(["- [ ] a"]);
      await h.press("Enter", {}, due);
      expect(h.detail).toBeNull();
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-09"]);
    });

    // @tg: verifies:: [[openspec:task-detail#Keyboard saving#Enter in the subtask input]]
    it("adds the subtask and keeps the drawer open on Enter in the subtask input", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: ALL });
      await open(h, "a");
      await expandSubs(h);
      const inp = field(h, "sub-add");
      await h.type(inp, "sub");
      await h.press("Enter", {}, inp);
      expect(h.detail).not.toBeNull();
      expect(h.lines("Home")).toEqual(["- [ ] a", "  - [ ] sub"]);
    });

    // @tg: verifies:: [[openspec:task-detail#Keyboard saving#Ctrl+Enter in the note]]
    it.each([
      ["Ctrl+Enter", { ctrl: true }],
      ["Cmd+Enter", { meta: true }],
    ])("saves the note and closes with %s in the note, without running Obsidian's command", async (_, mods) => {
      // Cmd is the modifier of the shortcuts on a Mac only
      const isMacOS = "meta" in mods;
      Object.assign(Platform, { isMacOS });
      const h = await setup({ files: { Home: "- [ ] a" }, settings: ALL });
      await open(h, "a");
      // Obsidian's global hotkeys run after the active view's Scope (see the keymap in harness.ts) declined the key
      const commands: string[] = [];
      const globalHotkeys = (ev: KeyboardEvent) => {
        if (ev.key === "Enter" && (ev.ctrlKey || ev.metaKey)) commands.push("open link in new tab");
      };
      document.addEventListener("keydown", globalHotkeys, true);
      try {
        const note = field<HTMLTextAreaElement>(h, "note");
        await h.type(note, "remember");
        await h.press("Enter", mods, note);
      } finally {
        Object.assign(Platform, { isMacOS: false });
        document.removeEventListener("keydown", globalHotkeys, true);
      }
      expect(h.detail).toBeNull();
      expect(h.lines("Home")).toEqual(["- [ ] a", "  > remember"]);
      expect(commands).toEqual([]);
    });

    // @tg: verifies:: [[openspec:task-detail#Keyboard saving#Ctrl+Shift+Enter with suggestions open]]
    it("saves pending edits, completes the task and closes with Ctrl+Shift+Enter while the tag suggestions are open", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] x #todo" }, settings: ALL });
      await open(h, "a");
      await h.type(field<HTMLTextAreaElement>(h, "note"), "pending");
      // Moving to the tag input saves the note and redraws the drawer
      await h.click(field(h, "tag-input"));
      const tag = field(h, "tag-input");
      await h.type(tag, "t");
      expect(suggestions()).toEqual(["#todo", "Add tag#t"]);
      await h.press("Enter", { ctrl: true, shift: true }, tag);
      expect(h.detail).toBeNull();
      expect(document.querySelector(".suggestion-container")).toBeNull();
      expect(h.lines("Home").slice(0, 2)).toEqual(["- [x] a ✅ 2026-12-05", "  > pending"]);
    });
  });

  describe("drawer footer", () => {
    // @tg: verifies:: [[openspec:task-detail#Drawer footer#Mark failed]]
    it("saves the task as failed and shows Reopen", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: { ...ALL, hideDoneByView: { tasks: false, plan: true, month: false } } });
      await open(h, "a");
      await h.click(h.button("Failed", d(h)));
      expect(h.lines("Home")).toEqual(["- [-] a ❌ 2026-12-05"]);
      expect(h.$$(".qx-detail-btns button", d(h)).map(text)).toEqual(["Reopen", "Open file", "Delete"]);
    });

    // @tg: verifies:: [[openspec:task-detail#Drawer footer]]
    it("completes, opens the file after saving and deletes without confirmation", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b" }, settings: ALL });
      await open(h, "a");
      expect(h.$$(".qx-detail-btns button", d(h)).map(text)).toEqual(["Complete", "Failed", "Open file", "Delete"]);
      await h.type(field<HTMLTextAreaElement>(h, "note"), "saved first");
      await h.click(h.button("Open file", d(h)));
      expect(h.lines("Home")).toEqual(["- [ ] a", "  > saved first", "- [ ] b"]);
      expect((h.app.workspace.activeLeaf!.view as unknown as { file: { path: string } }).file.path).toBe("Projects/Tasks/Home.md");

      await h.openView();
      await open(h, "b");
      await h.click(h.button("Delete", d(h)));
      expect(h.modals).toHaveLength(0);
      expect(h.detail).toBeNull();
      expect(h.lines("Home")).toEqual(["- [ ] a", "  > saved first"]);
    });

    const footer = (h: Harness) => h.$$(".qx-detail-btns button", d(h)).map(text);
    const SHOW_DONE = { ...ALL, hideDoneByView: { tasks: false, plan: true, month: false } };

    // @tg: verifies:: [[openspec:task-detail#Drawer footer#Complete and reopen]]
    it("completes the task with Complete, which then reads Reopen and opens it again", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: SHOW_DONE });
      await open(h, "a");
      await h.click(h.button("Complete", d(h)));
      expect(h.lines("Home")).toEqual(["- [x] a ✅ 2026-12-05"]);
      expect(footer(h)[0]).toBe("Reopen");
      await h.click(h.button("Reopen", d(h)));
      expect(h.lines("Home")).toEqual(["- [ ] a"]);
      expect(footer(h)[0]).toBe("Complete");
    });

    // @tg: verifies:: [[openspec:task-detail#Drawer footer#No Failed for closed tasks]]
    it("offers no Failed for a completed task", async () => {
      const h = await setup({ files: { Home: "- [x] a ✅ 2026-12-01" }, settings: SHOW_DONE });
      await h.click(h.$(".qx-done-head")!);
      await open(h, "a");
      expect(footer(h)).toEqual(["Reopen", "Open file", "Delete"]);
    });

    // @tg: verifies:: [[openspec:task-detail#Drawer footer#Open file]]
    it("saves the typed note and opens the list file with the cursor on the task's line", async () => {
      const h = await setup({ files: { Home: "- [ ] x\n- [ ] a" }, settings: ALL });
      await open(h, "a");
      await h.type(field<HTMLTextAreaElement>(h, "note"), "saved first");
      await h.click(h.button("Open file", d(h)));
      expect(h.lines("Home")).toEqual(["- [ ] x", "- [ ] a", "  > saved first"]);
      const leaf = h.app.workspace.activeLeaf!;
      const view = leaf.view as unknown as { file: { path: string }; editor: { cursor: { line: number; ch: number } | null } };
      expect(view.file.path).toBe("Projects/Tasks/Home.md");
      // "# Home", an empty line, "- [ ] x", "- [ ] a": the task is on line 3 (counted from 0)
      expect(h.file("Home")!.split("\n")[3]).toBe("- [ ] a");
      expect(view.editor.cursor).toEqual({ line: 3, ch: 0 });
    });

    // @tg: verifies:: [[openspec:task-detail#Drawer footer#Delete]]
    it("deletes the task without a confirmation and closes the drawer", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b" }, settings: ALL });
      await open(h, "a");
      await h.click(h.button("Delete", d(h)));
      expect(h.modals).toHaveLength(0);
      expect(h.detail).toBeNull();
      expect(h.lines("Home")).toEqual(["- [ ] b"]);
    });

    // jsdom has no layout: the test checks that the footer sits outside the scrolling body of the drawer,
    // not that it stays on screen (see "Limits of the UI tests" in bugs-to-fix.md).
    // @tg: verifies:: [[openspec:task-detail#Drawer footer#Footer stays visible]]
    it("keeps the footer outside the drawer's scrolling body", async () => {
      const subs = Array.from({ length: 30 }, (_, i) => `  - [ ] sub ${i + 1}`).join("\n");
      const note = Array.from({ length: 30 }, (_, i) => `  > note line ${i + 1}`).join("\n");
      const h = await setup({ files: { Home: `- [ ] a\n${note}\n${subs}` }, settings: ALL, width: 1200 });
      await open(h, "a");
      const body = h.$(".qx-detail-body", d(h))!;
      const btns = h.$(".qx-detail-btns", d(h))!;
      expect(btns.parentElement).toBe(d(h));
      expect(body.contains(btns)).toBe(false);
      expect(css(d(h)).display).toBe("flex");
      expect(css(d(h)).flexDirection).toBe("column");
      expect(css(body).overflowY).toBe("auto");
      expect(css(btns).flexShrink).toBe("0");
      expect(footer(h)).toEqual(["Complete", "Failed", "Open file", "Delete"]);
    });
  });

  describe("completing on another day", () => {
    const SHOW_DONE = { ...ALL, hideDoneByView: { tasks: false, plan: true, month: false } };
    const footer = (h: Harness) => h.$$(".qx-detail-btns button", d(h)).map(text);
    const popover = () => document.querySelector<HTMLElement>(".qx-completed-on");
    const openPopover = async (h: Harness) => {
      await h.contextmenu(h.button("Complete", d(h)));
      await h.chooseMenu("Completed on…");
      expect(popover()).not.toBeNull();
      return popover()!.querySelector<HTMLInputElement>("input[type=date]")!;
    };

    // @tg: verifies:: [[openspec:task-detail#Completing on another day#Completed yesterday]]
    it("completes the task with yesterday's date from the right-click menu of Complete", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: SHOW_DONE });
      await open(h, "a");
      await h.contextmenu(h.button("Complete", d(h)));
      expect(h.menu.titles()).toEqual(["Completed yesterday", "Completed on…", "Complete with note"]);
      expect(h.menu.items.map((i) => i.isSeparator)).toEqual([false, false, true, false]);
      await h.chooseMenu("Completed yesterday");
      expect(h.lines("Home")).toEqual(["- [x] a ✅ 2026-12-04"]);
      expect(footer(h)[0]).toBe("Reopen");
    });

    // @tg: verifies:: [[openspec:task-detail#Completing on another day#Completed on planned date]]
    it("completes the task on its planned date", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-01" }, settings: { ...SHOW_DONE, autoPostpone: false } });
      await open(h, "a");
      await h.contextmenu(h.button("Complete", d(h)));
      expect(h.menu.titles()).toEqual(["Completed yesterday", "Completed on planned date", "Completed on…", "Complete with note"]);
      await h.chooseMenu("Completed on planned date");
      expect(h.lines("Home")).toEqual(["- [x] a 📅 2026-12-01 ✅ 2026-12-01"]);
    });

    // @tg: verifies:: [[openspec:task-detail#Completing on another day#Planned date of a postponed task]]
    it("takes the date an overdue task was postponed to", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-01" }, settings: { ...SHOW_DONE, autoPostpone: true } });
      await open(h, "a");
      await h.contextmenu(h.button("Complete", d(h)));
      await h.chooseMenu("Completed on planned date");
      expect(h.lines("Home")).toEqual(["- [x] a 📅 2026-12-05 [postponed::4] ✅ 2026-12-05"]);
    });

    // @tg: verifies:: [[openspec:task-detail#Completing on another day#No planned date in the past]]
    it.each([
      ["- [ ] a", false],
      ["- [ ] a 📅 2026-12-06", false],
      ["- [ ] a 📅 2026-12-05", true],
    ])("offers the planned date only if it is not after today: %s", async (line, offered) => {
      const h = await setup({ files: { Home: line }, settings: SHOW_DONE });
      await open(h, "a");
      await h.contextmenu(h.button("Complete", d(h)));
      expect(h.menu.titles().includes("Completed on planned date")).toBe(offered);
      await h.contextmenu(h.button("Failed", d(h)));
      expect(h.menu.titles().includes("Failed on planned date")).toBe(offered);
    });

    // @tg: verifies:: [[openspec:task-detail#Completing on another day#Completed on a picked date]]
    it("completes the task with the date entered in the popover, defaulting to yesterday", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: SHOW_DONE });
      await open(h, "a");
      const input = await openPopover(h);
      expect(input.value).toBe("2026-12-04");
      expect(input.max).toBe("2026-12-05");
      expect(document.activeElement).toBe(input);
      await h.change(input, "2026-11-28");
      await h.press("Enter", {}, input);
      expect(h.lines("Home")).toEqual(["- [x] a ✅ 2026-11-28"]);
      expect(popover()).toBeNull();
      expect(h.detail).not.toBeNull();
    });

    it("commits with the popover's Complete button and spawns the next occurrence of a repeating task", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05 🔁 every week" }, settings: SHOW_DONE });
      await open(h, "a");
      await openPopover(h);
      await h.click(h.button("Complete", popover()!));
      expect(h.lines("Home")).toEqual(["- [x] a 📅 2026-12-05 🔁 every week ✅ 2026-12-04", "- [ ] a 📅 2026-12-12 🔁 every week"]);
    });

    // @tg: verifies:: [[openspec:task-detail#Completing on another day#Cancel the popover]]
    it("closes the popover without changes on Escape, Cancel and a click outside", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: SHOW_DONE });
      await open(h, "a");
      const input = await openPopover(h);
      await h.press("Escape", {}, input);
      expect(popover()).toBeNull();
      expect(h.detail).not.toBeNull();
      expect(document.activeElement).toBe(h.button("Complete", d(h)));

      await openPopover(h);
      await h.click(h.button("Cancel", popover()!));
      expect(popover()).toBeNull();

      await openPopover(h);
      const title = field<HTMLTextAreaElement>(h, "title");
      title.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
      await settle();
      expect(popover()).toBeNull();
      expect(h.lines("Home")).toEqual(["- [ ] a"]);
      expect(h.detail).not.toBeNull();
    });

    // @tg: verifies:: [[openspec:task-detail#Completing on another day#No future completion date]]
    it("disables the popover's Complete for a date after today", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: SHOW_DONE });
      await open(h, "a");
      const input = await openPopover(h);
      await h.change(input, "2026-12-06");
      expect(h.button("Complete", popover()!).disabled).toBe(true);
      await h.press("Enter", {}, input);
      expect(h.lines("Home")).toEqual(["- [ ] a"]);
    });

    // @tg: verifies:: [[openspec:task-detail#Completing on another day]]
    it("has no menu on Reopen", async () => {
      const h = await setup({ files: { Home: "- [x] a ✅ 2026-12-01" }, settings: SHOW_DONE });
      await h.click(h.$(".qx-done-head")!);
      await open(h, "a");
      await h.contextmenu(h.button("Reopen", d(h)));
      expect(() => h.menu).toThrow();
    });
  });

  describe("failing on another day or with a note", () => {
    const SHOW_DONE = { ...ALL, hideDoneByView: { tasks: false, plan: true, month: false } };
    const popover = () => document.querySelector<HTMLElement>(".qx-completed-on");
    /** Open the drawer of the only task and choose `entry` from the menu of "Failed" */
    const choose = async (line: string, title: string, entry: string) => {
      const h = await setup({ files: { Home: line }, settings: { ...SHOW_DONE, autoPostpone: false } });
      await open(h, title);
      await h.contextmenu(h.button("Failed", d(h)));
      await h.chooseMenu(entry);
      return h;
    };

    // @tg: verifies:: [[openspec:task-detail#Failing on another day or with a note#Failed yesterday]]
    it("fails the task with yesterday's date from the right-click menu of Failed", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: SHOW_DONE });
      await open(h, "a");
      await h.contextmenu(h.button("Failed", d(h)));
      expect(h.menu.titles()).toEqual(["Failed yesterday", "Failed on…", "Fail with note"]);
      expect(h.menu.items.map((i) => i.isSeparator)).toEqual([false, false, true, false]);
      await h.chooseMenu("Failed yesterday");
      expect(h.lines("Home")).toEqual(["- [-] a ❌ 2026-12-04"]);
      expect(text(h.$(".qx-detail-btns button", d(h))!)).toBe("Reopen");
    });

    // @tg: verifies:: [[openspec:task-detail#Failing on another day or with a note#Failed on planned date]]
    it("fails the task on its planned date without a next occurrence", async () => {
      const h = await choose("- [ ] a 📅 2026-12-01 🔁 every week", "a", "Failed on planned date");
      expect(h.lines("Home")).toEqual(["- [-] a 📅 2026-12-01 🔁 every week ❌ 2026-12-01"]);
    });

    // @tg: verifies:: [[openspec:task-detail#Failing on another day or with a note#Failed on a picked date]]
    it("fails the task with the date entered in the popover", async () => {
      const h = await choose("- [ ] a", "a", "Failed on…");
      expect(text(popover()!.querySelector(".qx-popover-label span")!)).toBe("Failed on");
      expect(h.button("Mark failed", popover()!).disabled).toBe(false);
      const input = popover()!.querySelector<HTMLInputElement>("input[type=date]")!;
      await h.press("Escape", {}, input);
      expect(popover()).toBeNull();
      expect(document.activeElement).toBe(h.button("Failed", d(h)));
      await h.contextmenu(h.button("Failed", d(h)));
      await h.chooseMenu("Failed on…");
      const again = popover()!.querySelector<HTMLInputElement>("input[type=date]")!;
      await h.change(again, "2026-11-28");
      await h.press("Enter", {}, again);
      expect(h.lines("Home")).toEqual(["- [-] a ❌ 2026-11-28"]);
      expect(popover()).toBeNull();
    });

    // @tg: verifies:: [[openspec:task-detail#Failing on another day or with a note#Fail with a note]]
    it.each(["Enter", "Ctrl+Enter", "Mark failed"])("fails the task with a note, committed with %s", async (how) => {
      const h = await choose("- [ ] Call Anna", "Call Anna", "Fail with note");
      const input = popover()!.querySelector("textarea")!;
      await h.type(input, "no answer");
      if (how === "Mark failed") await h.click(h.button("Mark failed", popover()!));
      else await h.press("Enter", { ctrl: how === "Ctrl+Enter" }, input);
      expect(h.lines("Home")).toEqual(["- [-] Call Anna -> no answer ❌ 2026-12-05"]);
      expect(popover()).toBeNull();
      expect(h.detail).not.toBeNull();
    });
  });

  describe("completing with a note", () => {
    const SHOW_DONE = { ...ALL, hideDoneByView: { tasks: false, plan: true, month: false } };
    const popover = () => document.querySelector<HTMLElement>(".qx-complete-note");
    const pills = () => [...popover()!.querySelectorAll<HTMLElement>(".qx-add-pill")];
    const selected = () => pills().filter((p) => p.getAttribute("aria-checked") === "true").map((p) => text(p));
    /** Open the drawer of the task `title` and the popover; returns its text field */
    const openPopover = async (h: Harness, title = "Call Anna") => {
      if (!h.detail) await open(h, title);
      await h.contextmenu(h.button("Complete", d(h)));
      await h.chooseMenu("Complete with note");
      expect(popover()).not.toBeNull();
      return popover()!.querySelector("textarea")!;
    };
    const start = () => setup({ files: { Home: "- [ ] Call Anna" }, settings: SHOW_DONE });

    // @tg: verifies:: [[openspec:task-detail#Completing with a note#Complete with a one-line note]]
    it("appends a single line to the title on Enter", async () => {
      const h = await start();
      const input = await openPopover(h);
      expect(document.activeElement).toBe(input);
      expect(pills().map((p) => text(p))).toEqual(["Today", "Yesterday", "Date…"]);
      expect(selected()).toEqual(["Today"]);
      await h.type(input, "no answer");
      await h.press("Enter", { shift: true }, input);
      expect(popover()).not.toBeNull();
      await h.press("Enter", {}, input);
      expect(h.lines("Home")).toEqual(["- [x] Call Anna -> no answer ✅ 2026-12-05"]);
      expect(popover()).toBeNull();
      expect(h.detail).not.toBeNull();
    });

    // @tg: verifies:: [[openspec:task-detail#Completing with a note#Completed yesterday with a note]]
    it("completes with yesterday's date from the pill", async () => {
      const h = await start();
      await h.type(await openPopover(h), "no answer");
      await h.click(pills()[1]);
      expect(selected()).toEqual(["Yesterday"]);
      await h.click(h.button("Complete", popover()!));
      expect(h.lines("Home")).toEqual(["- [x] Call Anna -> no answer ✅ 2026-12-04"]);
    });

    // @tg: verifies:: [[openspec:task-detail#Completing with a note#Picked date with a note]]
    it("opens the date picker with Date… and completes on the picked date", async () => {
      const h = await start();
      await openPopover(h);
      const picker = popover()!.querySelector<HTMLInputElement>("input[type=date]")!;
      let opened = 0;
      picker.showPicker = () => void opened++;
      expect(picker.max).toBe("2026-12-05");
      await h.click(pills()[2]);
      expect(opened).toBe(1);
      expect(selected()).toEqual(["Today"]); // until a date is picked
      await h.change(picker, "2026-12-06"); // after today: ignored
      expect(selected()).toEqual(["Today"]);
      await h.change(picker, "2026-11-28");
      expect(selected()).toEqual(["11/28 Sat"]);
      await h.click(h.button("Complete", popover()!));
      expect(h.lines("Home")).toEqual(["- [x] Call Anna ✅ 2026-11-28"]);
    });

    // @tg: verifies:: [[openspec:task-detail#Completing with a note#Pending edits are kept]]
    it("saves the note being typed before it adds a completion note of several lines", async () => {
      const h = await start();
      await open(h, "Call Anna");
      await h.type(field<HTMLTextAreaElement>(h, "note"), "agenda");
      await h.type(await openPopover(h), "no answer\ntry again on Monday");
      await h.click(h.button("Complete", popover()!));
      expect(h.store.lists[0].tasks[0]).toMatchObject({ title: "Call Anna", status: "x", note: ["agenda", "", "✅ no answer", "try again on Monday"] });
      expect(field<HTMLTextAreaElement>(h, "note").value).toBe("agenda\n\n✅ no answer\ntry again on Monday");
    });

    // @tg: verifies:: [[openspec:task-detail#Completing with a note]]
    it("completes with Ctrl+Enter instead of closing the drawer without the note", async () => {
      const h = await start();
      const input = await openPopover(h);
      await h.type(input, "no answer");
      await h.press("Enter", { ctrl: true }, input);
      expect(h.lines("Home")).toEqual(["- [x] Call Anna -> no answer ✅ 2026-12-05"]);
    });

    // @tg: verifies:: [[openspec:task-detail#Completing with a note]]
    it("starts a new line with Enter on mobile", async () => {
      const h = await start();
      const input = await openPopover(h);
      Platform.isMobile = true;
      try {
        await h.press("Enter", {}, input);
      } finally {
        Platform.isMobile = false;
      }
      expect(popover()).not.toBeNull();
      expect(h.lines("Home")).toEqual(["- [ ] Call Anna"]);
    });

    // @tg: verifies:: [[openspec:task-detail#Completing with a note#Cancel the note popover]]
    it("closes without changes on Escape, Cancel and a click outside", async () => {
      const h = await start();
      const input = await openPopover(h);
      await h.type(input, "no answer");
      await h.press("Escape", {}, input);
      expect(popover()).toBeNull();
      expect(document.activeElement).toBe(h.button("Complete", d(h)));
      await openPopover(h);
      await h.click(h.button("Cancel", popover()!));
      expect(popover()).toBeNull();
      await openPopover(h);
      field(h, "title").dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
      await settle();
      expect(popover()).toBeNull();
      expect(h.lines("Home")).toEqual(["- [ ] Call Anna"]);
      expect(h.detail).not.toBeNull();
    });
  });

  describe("shortcuts in tooltips", () => {
    // @tg: verifies:: [[openspec:task-detail#Shortcuts in tooltips#Close and Complete tooltips]]
    it("names Escape on the close button and Ctrl+Shift+Enter on Complete", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: ALL });
      await open(h, "a");
      expect(field(h, "close").getAttribute("aria-label")).toBe("Close (Esc)");
      expect(field(h, "btn:done").getAttribute("aria-label")).toBe("Complete (Ctrl+Shift+Enter)");
    });

    // @tg: verifies:: [[openspec:task-detail#Shortcuts in tooltips#No shortcut for Reopen]]
    it("names no shortcut on Reopen", async () => {
      const h = await setup({ files: { Home: "- [x] a ✅ 2026-12-01" }, settings: { ...ALL, hideDoneByView: { tasks: false, plan: true, month: false } } });
      await h.click(h.$(".qx-done-head")!);
      await open(h, "a");
      expect(text(field(h, "btn:done"))).toBe("Reopen");
      expect(field(h, "btn:done").title).toBe("");
    });

    // @tg: verifies:: [[openspec:task-detail#Shortcuts in tooltips#Priority pill tooltips]]
    it("names the number key of every priority pill", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: ALL });
      await open(h, "a");
      expect(h.$$(".qx-pri-pill", d(h)).map((p) => p.getAttribute("aria-label"))).toEqual(["Important & urgent (1)", "Important (2)", "Urgent (3)", "Normal (0)"]);
    });
  });
});

describe("deadline input", () => {
  const boot = (content: string, now = "2026-12-05") => setup({ files: { Home: content }, now: `${now}T10:00`, settings: { ...ALL, autoPostpone: false } });

  // @tg: verifies:: [[openspec:task-detail#Deadline input#Set a deadline]]
  it("saves a deadline entered in Deadline", async () => {
    const h = await boot("- [ ] Report 📅 2026-12-08");
    await open(h, "Report");
    await h.change(field(h, "deadline"), "2026-12-11");
    expect(h.lines("Home")).toEqual(["- [ ] Report 📅 2026-12-08 🗓️ 2026-12-11"]);
  });

  // @tg: verifies:: [[openspec:task-detail#Deadline input#Labels in Chinese]]
  it("labels the date and the deadline differently in Chinese", async () => {
    const h = await setup({ files: { Home: "- [ ] a" }, settings: ALL, lang: "zh" });
    await open(h, "a");
    expect(h.$$(".qx-add-field-cap", h.$(".qx-prop-date", d(h))!).map(text).slice(1, 3)).toEqual(["日期", "截止日期"]);
  });

  // @tg: verifies:: [[openspec:task-detail#Deadline input#Deadline on an undated task]]
  it("gives an undated task only a deadline", async () => {
    const h = await boot("- [ ] Tax return");
    await open(h, "Tax return");
    await h.change(field(h, "deadline"), "2026-12-31");
    expect(h.lines("Home")).toEqual(["- [ ] Tax return 🗓️ 2026-12-31"]);
  });

  // @tg: verifies:: [[openspec:task-detail#Deadline input#Remove the deadline]]
  it("removes the deadline when the input is emptied", async () => {
    const h = await boot("- [ ] Report 📅 2026-12-08 🗓️ 2026-12-11");
    await open(h, "Report");
    expect(field(h, "deadline").value).toBe("2026-12-11");
    await h.change(field(h, "deadline"), "");
    expect(h.lines("Home")).toEqual(["- [ ] Report 📅 2026-12-08"]);
  });

  // @tg: verifies:: [[openspec:task-detail#Deadline input#Clear keeps the deadline]]
  it("keeps the deadline when the dates are cleared", async () => {
    const h = await boot("- [ ] Report 🛫 2026-12-07 📅 2026-12-08 🗓️ 2026-12-11");
    await open(h, "Report");
    await h.click(h.button("Clear", d(h)));
    expect(h.lines("Home")).toEqual(["- [ ] Report 🗓️ 2026-12-11"]);
    expect(h.queryByText(".qx-detail-quick button", "Clear", d(h))).toBeNull();
  });

  // @tg: verifies:: [[openspec:task-detail#Deadline input#Quick date button on a deadline-only task]]
  it("gives a deadline-only task a date from a quick date button", async () => {
    const h = await boot("- [ ] Tax return 🗓️ 2026-12-31");
    await open(h, "Tax return");
    expect(h.queryByText(".qx-detail-quick button", "Clear", d(h))).toBeNull();
    await h.click(h.button("Tomorrow", d(h)));
    expect(h.lines("Home")).toEqual(["- [ ] Tax return 📅 2026-12-06 🗓️ 2026-12-31"]);
  });
});

describe("completion date input", () => {
  const boot = async (content: string) => {
    const h = await setup({ files: { Home: content }, settings: { ...ALL, autoPostpone: false } });
    h.ctx.selectedId = h.store.lists[0].tasks[0].id;
    await settle();
    return h;
  };
  const input = (h: Harness) => field<HTMLInputElement | null>(h, "completed");
  const label = (h: Harness) => input(h)!.previousElementSibling!.textContent;

  // @tg: verifies:: [[openspec:task-detail#Completion date in the drawer#Completed task]]
  it("shows the completion date of a completed task", async () => {
    const h = await boot("- [x] Report ✅ 2026-12-01");
    expect([label(h), input(h)!.value]).toEqual(["Completed on", "2026-12-01"]);
  });

  // @tg: verifies:: [[openspec:task-detail#Completion date in the drawer#Failed task]]
  it("edits the day a task failed on", async () => {
    const h = await boot("- [-] Report ❌ 2026-12-01");
    expect(label(h)).toBe("Failed on");
    await h.change(input(h)!, "2026-12-03");
    expect(h.lines("Home")).toEqual(["- [-] Report ❌ 2026-12-03"]);
  });

  // @tg: verifies:: [[openspec:task-detail#Completion date in the drawer#Change the completion date]]
  it("saves a changed completion date, which can be undone", async () => {
    const h = await boot("- [x] Report 📅 2026-12-01 ✅ 2026-12-04");
    await h.change(input(h)!, "2026-12-02");
    expect(h.lines("Home")).toEqual(["- [x] Report 📅 2026-12-01 ✅ 2026-12-02"]);
    await h.store.undo();
    await settle();
    expect(h.lines("Home")).toEqual(["- [x] Report 📅 2026-12-01 ✅ 2026-12-04"]);
  });

  // @tg: verifies:: [[openspec:task-detail#Completion date in the drawer#Completing and reopening]]
  it("appears once the task is completed, until it is reopened", async () => {
    const h = await boot("- [ ] a");
    expect(input(h)).toBeNull();
    await h.click(h.button("Complete", d(h)));
    expect(input(h)!.value).toBe("2026-12-05");
    await h.click(h.button("Reopen", d(h)));
    expect(input(h)).toBeNull();
  });

  // @tg: verifies:: [[openspec:task-detail#Completion date in the drawer#Task without a completion date]]
  it("gives a completed task without a completion date one", async () => {
    const h = await boot("- [x] Report");
    expect(input(h)!.value).toBe("");
    await h.change(input(h)!, "2026-12-02");
    expect(h.lines("Home")).toEqual(["- [x] Report ✅ 2026-12-02"]);
  });

  // @tg: verifies:: [[openspec:task-detail#Completion date in the drawer#Date after today]]
  it("refuses a date after today with a notice", async () => {
    const h = await boot("- [x] Report ✅ 2026-12-04");
    await h.change(input(h)!, "2026-12-06");
    expect(h.notices).toContain("The completion date can't be after today");
    expect(input(h)!.value).toBe("2026-12-04");
    expect(h.lines("Home")).toEqual(["- [x] Report ✅ 2026-12-04"]);
  });

  // @tg: verifies:: [[openspec:task-detail#Completion date in the drawer#Emptied input]]
  it("brings the date back when the input is emptied", async () => {
    const h = await boot("- [x] Report ✅ 2026-12-04");
    await h.change(input(h)!, "");
    expect(input(h)!.value).toBe("2026-12-04");
    expect(h.lines("Home")).toEqual(["- [x] Report ✅ 2026-12-04"]);
  });
});
