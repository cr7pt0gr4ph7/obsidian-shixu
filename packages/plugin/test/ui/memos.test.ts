// @vitest-environment jsdom
// UI tests for openspec/specs/memos/spec.md
import { describe, expect, it, vi } from "vitest";
import type { Harness, SetupOptions } from "./harness";
import { css, MEMOS, setup, text } from "./harness";
import { deletedFile } from "./history";

const M = (p: string) => `${MEMOS}/${p}`;
const MEMO = { defaultSection: "memos" as const };

async function memos(files: Record<string, string>, opts: Partial<SetupOptions> = {}) {
  const all: Record<string, string> = { Home: "" };
  for (const [p, c] of Object.entries(files)) all[M(p)] = c;
  return setup({ ...opts, files: all, settings: { ...MEMO, ...(opts.settings ?? {}) } });
}
const cats = (h: Harness) => h.$$(".qx-memo-side .qx-rail-item:not(.qx-rail-add)").map((i) => `${text(i.querySelector("span"))} ${text(i.querySelector(".qx-col-count"))}`);
const cat = (h: Harness, label: string) => h.$$(".qx-memo-side .qx-rail-item").find((i) => text(i.querySelector("span")) === label)!;
const items = (h: Harness) => h.$$(".qx-memo-item .qx-memo-title").map(text);
const item = (h: Harness, name: string) => h.$$(".qx-memo-item").find((i) => text(i.querySelector(".qx-memo-title")) === name)!;
const editor = (h: Harness) => h.$(".qx-memo-content") as HTMLTextAreaElement;
const titleInput = (h: Harness) => h.$(".qx-memo-head .qx-detail-title") as HTMLInputElement;
const status = (h: Harness) => text(h.$(".qx-memo-status"));
const DAY = 86400000;
async function prompt(h: Harness, value: string) {
  const inp = h.modal.contentEl.querySelector("input") as HTMLInputElement;
  await h.type(inp, value);
  await h.click(h.button("OK", h.modal.contentEl));
}

describe("memos", () => {
  describe("files and categories", () => {
    // @tg: verifies:: [[openspec:memos#Memo files and categories#Nested memo]]
    it("treats a nested file as a memo", async () => {
      const h = await memos({ "Ideas/2026/plan.md": "x" });
      expect(items(h)).toEqual(["plan"]);
    });

    // @tg: verifies:: [[openspec:memos#Memo files and categories]]
    it("skips files of the task folder inside the memo folder and uses Projects/Memos by default", async () => {
      const h = await setup({
        files: { "Notes/a.md": "a", "Notes/Tasks/Home.md": "# Home\n\n- [ ] x\n", "Projects/Memos/elsewhere.md": "" },
        settings: { ...MEMO, memoFolder: "Notes", folder: "Notes/Tasks" },
      });
      expect(items(h)).toEqual(["a"]);
      expect(cats(h)).not.toContain("Tasks 0");

      const d = await setup({ files: { [M("default.md")]: "" }, settings: MEMO, rawData: { defaultSection: "memos" } });
      expect(d.store.memoFolder).toBe("Projects/Memos");
      expect(items(d)).toEqual(["default"]);
    });

    // @tg: verifies:: [[openspec:memos#Memo files and categories#Default memo folder]]
    it("reads the memos from Projects/Memos when the memo folder was never changed in English", async () => {
      const h = await setup({ files: { "Projects/Memos/idea.md": "", "Memos/other.md": "" }, rawData: { defaultSection: "memos" } });
      expect(h.saved.memoFolder).toBe("Projects/Memos");
      expect(items(h)).toEqual(["idea"]);
    });

    // @tg: verifies:: [[openspec:memos#Memo files and categories#Chinese default memo folder]]
    it("reads the memos from 项目/备忘录 when the memo folder was never changed in Chinese", async () => {
      // The defaults are fixed when the settings module loads, so load the plugin anew with Obsidian set to Chinese.
      localStorage.setItem("language", "zh");
      vi.resetModules();
      try {
        const fresh: typeof import("./harness") = await import("./harness");
        const h = await fresh.setup({ files: { "项目/备忘录/想法.md": "", "Projects/Memos/other.md": "" }, rawData: { defaultSection: "memos" }, lang: "zh" });
        try {
          expect(h.saved.memoFolder).toBe("项目/备忘录");
          expect(items(h)).toEqual(["想法"]);
        } finally {
          for (const leaf of [...h.app.workspace.leaves]) await leaf.detach();
          h.plugin.onunload();
        }
      } finally {
        localStorage.removeItem("language");
        vi.resetModules();
      }
    });

    // @tg: verifies:: [[openspec:memos#Memo files and categories#Task folder inside the memo folder]]
    it("does not treat lists in a task folder inside the memo folder as memos", async () => {
      const h = await setup({
        files: { "Notes/idea.md": "", "Notes/Tasks/Work.md": "# Work\n\n- [ ] x\n" },
        settings: { ...MEMO, memoFolder: "Notes", folder: "Notes/Tasks" },
      });
      expect(items(h)).toEqual(["idea"]);
      expect(h.railLabels()).toContain("Work");
    });
  });

  describe("categories", () => {
    // @tg: verifies:: [[openspec:memos#Memo categories#Categories from folders]]
    it("lists Ideas (1) and Uncategorized (1), with All showing 2", async () => {
      const h = await memos({ "a.md": "", "Ideas/b.md": "" });
      expect(cats(h)).toEqual(["All 2", "Ideas 1", "Uncategorized 1"]);
    });

    // @tg: verifies:: [[openspec:memos#Memo categories#Empty subfolder is a category]]
    it("lists an empty subfolder as a category with 0 memos", async () => {
      const h = await memos({ "a.md": "" }, { folders: [M("Drafts")] });
      expect(cats(h)).toContain("Drafts 0");
      await h.click(cat(h, "Drafts"));
      expect(items(h)).toEqual([]);
    });

    // @tg: verifies:: [[openspec:memos#Memo categories#Category order]]
    it("lists All first, the folders by name and Uncategorized last", async () => {
      const h = await memos({ "Work/w.md": "", "Ideas/i.md": "", "u.md": "" });
      expect(cats(h).map((c) => c.replace(/ \d+$/, ""))).toEqual(["All", "Ideas", "Work", "Uncategorized"]);
    });

    // @tg: verifies:: [[openspec:memos#Memo categories#Nested memo category]]
    it("uses the name of a nested memo's own folder as its category", async () => {
      const h = await memos({ "Ideas/2026/plan.md": "" });
      expect(text(item(h, "plan").querySelector(".qx-memo-meta"))).toMatch(/^2026 · /);
      expect(cats(h)).toContain("2026 1");
      await h.click(cat(h, "2026"));
      expect(items(h)).toEqual(["plan"]);
    });

    // @tg: verifies:: [[openspec:memos#Memo categories]]
    it("includes empty subfolders, sorts by name with Uncategorized last and uses the folder name of nested memos", async () => {
      const h = await memos({ "z.md": "", "Work/w.md": "", "Ideas/2026/plan.md": "" }, { folders: [M("Archive")] });
      expect(cats(h)).toEqual(["All 3", "2026 1", "Archive 0", "Ideas 0", "Work 1", "Uncategorized 1"]);
      await h.click(cat(h, "2026"));
      expect(items(h)).toEqual(["plan"]);
    });
  });

  describe("list", () => {
    // @tg: verifies:: [[openspec:memos#Memo list#Search memos]]
    it("lists only memos whose name contains the search text", async () => {
      const h = await memos({ "Team meeting.md": "", "Meetup.md": "", "Groceries.md": "" });
      await h.type(h.$(".qx-search") as HTMLInputElement, "meet");
      expect(items(h).sort()).toEqual(["Meetup", "Team meeting"]);
    });

    // @tg: verifies:: [[openspec:memos#Memo list#Newest first]]
    it("lists the newest memo first with its name, category and relative date", async () => {
      const h = await memos({});
      h.vault.seed(M("a.md"), "", Date.now() - DAY);
      h.vault.seed(M("b.md"), "", Date.now());
      await h.click(cat(h, "All"));
      expect(items(h)).toEqual(["b", "a"]);
      expect(text(item(h, "b").querySelector(".qx-memo-meta"))).toBe("Uncategorized · Today");
      expect(text(item(h, "a").querySelector(".qx-memo-meta"))).toBe("Uncategorized · Yesterday");
    });

    // @tg: verifies:: [[openspec:memos#Memo list#Selected category]]
    it("lists only the memos of the selected category", async () => {
      const h = await memos({ "a.md": "", "Ideas/b.md": "" });
      await h.click(cat(h, "Ideas"));
      expect(items(h)).toEqual(["b"]);
      expect(cat(h, "Ideas").classList).toContain("is-active");
    });

    // @tg: verifies:: [[openspec:memos#Memo list#First memo opened]]
    it("opens the first memo of the list when none is selected", async () => {
      const h = await memos({});
      h.vault.seed(M("first.md"), "first text", Date.now());
      h.vault.seed(M("second.md"), "second text", Date.now() - DAY);
      await h.click(h.railItem("My day"));
      await h.click(h.railItem("Memos"));
      expect(items(h)).toEqual(["first", "second"]);
      expect(titleInput(h).value).toBe("first");
      expect(editor(h).value).toBe("first text");
    });

    // @tg: verifies:: [[openspec:memos#Memo list]]
    it("lists the category's memos newest first with category and date, and opens the first one", async () => {
      const h = await memos({});
      const day = 86400000;
      h.vault.seed(M("old.md"), "old text", Date.now() - 3 * day);
      h.vault.seed(M("Ideas/new.md"), "new text", Date.now());
      h.vault.seed(M("Ideas/mid.md"), "mid text", Date.now() - day);
      await h.click(cat(h, "All"));
      expect(items(h)).toEqual(["new", "mid", "old"]);
      expect(text(item(h, "mid").querySelector(".qx-memo-meta"))).toBe("Ideas · Yesterday");
      expect(editor(h).value).toBe("new text");
      await h.click(cat(h, "Uncategorized"));
      expect(items(h)).toEqual(["old"]);
      expect(editor(h).value).toBe("old text");
    });
  });

  describe("creating memos and categories", () => {
    // @tg: verifies:: [[openspec:memos#Creating memos and categories#New memo]]
    it("creates the memo in the selected category and opens it", async () => {
      const h = await memos({ "Ideas/x.md": "" });
      await h.click(cat(h, "Ideas"));
      await h.click(h.$(".qx-memo-add")!);
      await prompt(h, "Book list");
      expect(h.vault.text(M("Ideas/Book list.md"))).toBe("");
      expect(titleInput(h).value).toBe("Book list");
      expect(item(h, "Book list").classList).toContain("is-selected");
    });

    // @tg: verifies:: [[openspec:memos#Creating memos and categories#Name is cleaned]]
    it("replaces forbidden characters in the name by underscores", async () => {
      const h = await memos({});
      await h.click(h.$(".qx-memo-add")!);
      await prompt(h, "a/b: c?");
      expect(h.vault.has(M("a_b_ c_.md"))).toBe(true);
    });

    // @tg: verifies:: [[openspec:memos#Creating memos and categories#Name limited to 80 characters]]
    it("keeps the first 80 characters of a longer name", async () => {
      const h = await memos({});
      const name = "abcdefghij".repeat(10);
      await h.click(h.$(".qx-memo-add")!);
      await prompt(h, name);
      expect(h.vault.has(M(`${name.slice(0, 80)}.md`))).toBe(true);
      expect(h.vault.has(M(`${name}.md`))).toBe(false);
    });

    // @tg: verifies:: [[openspec:memos#Creating memos and categories#New memo in All]]
    it.each(["All", "Uncategorized"])("creates the memo directly in the memo folder when %s is selected", async (label) => {
      const h = await memos({ "u.md": "", "Ideas/x.md": "" });
      await h.click(cat(h, label));
      await h.click(h.$(".qx-memo-add")!);
      await prompt(h, "Book list");
      expect(h.vault.text(M("Book list.md"))).toBe("");
      expect(h.vault.has(M("Ideas/Book list.md"))).toBe(false);
    });

    // @tg: verifies:: [[openspec:memos#Creating memos and categories#Existing name]]
    it("refuses a name that exists in the selected category with a notice", async () => {
      const h = await memos({ "Ideas/Book list.md": "keep" });
      await h.click(cat(h, "Ideas"));
      await h.click(h.$(".qx-memo-add")!);
      await prompt(h, "Book list");
      expect(h.notices.at(-1)).toBe("A memo with this name already exists");
      expect(h.vault.text(M("Ideas/Book list.md"))).toBe("keep");
      expect(items(h)).toEqual(["Book list"]);
    });

    // @tg: verifies:: [[openspec:memos#Creating memos and categories#New category]]
    it("creates the folder of a new category and selects it", async () => {
      const h = await memos({ "a.md": "" });
      const add = h.$(".qx-memo-side .qx-rail-add")!;
      expect(text(add)).toBe("+ New category");
      await h.click(add);
      await prompt(h, "Recipes");
      expect(h.vault.has(M("Recipes"))).toBe(true);
      expect(cat(h, "Recipes").classList).toContain("is-active");
      expect(items(h)).toEqual([]);
    });

    // @tg: verifies:: [[openspec:memos#Creating memos and categories]]
    it("replaces forbidden characters, limits the name to 80 characters, refuses an existing name and creates categories", async () => {
      const h = await memos({ "taken.md": "keep" });
      await h.click(h.$(".qx-memo-add")!);
      await prompt(h, 'a/b:c*d?"e<f>g|h\\i');
      expect(h.vault.has(M("a_b_c_d__e_f_g_h_i.md"))).toBe(true);

      await h.click(h.$(".qx-memo-add")!);
      await prompt(h, "x".repeat(100));
      expect(h.vault.has(M(`${"x".repeat(80)}.md`))).toBe(true);

      await h.click(h.$(".qx-memo-add")!);
      await prompt(h, "taken");
      expect(h.notices.at(-1)).toBe("A memo with this name already exists");
      expect(h.vault.text(M("taken.md"))).toBe("keep");

      await h.click(h.byText(".qx-memo-side .qx-rail-add", "New category"));
      await prompt(h, "Recipes");
      expect(h.vault.has(M("Recipes"))).toBe(true);
      expect(cat(h, "Recipes").classList).toContain("is-active");
    });
  });

  describe("editing", () => {
    // @tg: verifies:: [[openspec:memos#Editing memos#Autosave]]
    it("saves 600 ms after typing stops and shows the save time", async () => {
      const h = await memos({ "a.md": "" });
      await h.type(editor(h), "hello memo world");
      expect(text(h.$(".qx-memo-status"))).toBe("3 words · Saving…");
      await h.advance(599);
      expect(h.vault.text(M("a.md"))).toBe("");
      await h.advance(1);
      expect(h.vault.text(M("a.md"))).toBe("hello memo world");
      expect(text(h.$(".qx-memo-status"))).toBe("3 words · Saved 10:00");
    });

    // @tg: verifies:: [[openspec:memos#Editing memos#Saving after 600 ms]]
    it("shows Saving… and writes the file 600 ms after the last key press", async () => {
      const h = await memos({ "a.md": "" });
      await h.type(editor(h), "one two");
      expect(status(h)).toBe("2 words · Saving…");
      await h.advance(400);
      await h.type(editor(h), "one two three");
      await h.advance(599);
      expect(h.vault.text(M("a.md"))).toBe("");
      expect(status(h)).toBe("3 words · Saving…");
      await h.advance(1);
      expect(h.vault.text(M("a.md"))).toBe("one two three");
    });

    // @tg: verifies:: [[openspec:memos#Editing memos#Save before leaving]]
    it("saves the memo before switching category, section or preview", async () => {
      const h = await memos({ "a.md": "", "Ideas/b.md": "" });
      await h.click(item(h, "a"));
      await h.type(editor(h), "category");
      await h.click(cat(h, "Ideas"));
      expect(h.vault.text(M("a.md"))).toBe("category");

      await h.type(editor(h), "section");
      await h.click(h.railItem("My day"));
      expect(h.vault.text(M("Ideas/b.md"))).toBe("section");

      await h.click(h.railItem("Memos"));
      await h.click(item(h, "b"));
      await h.type(editor(h), "preview");
      await h.click(h.button("Preview"));
      expect(h.vault.text(M("Ideas/b.md"))).toBe("preview");
    });

    // @tg: verifies:: [[openspec:memos#Editing memos#Footer status]]
    it("shows the word count with Synced, then the save time", async () => {
      const h = await memos({ "a.md": "Buy milk today" }, { now: "2026-12-05T14:05" });
      expect(status(h)).toBe("3 words · Synced");
      await h.type(editor(h), "Buy milk today!");
      await h.advance(600);
      expect(status(h)).toBe("3 words · Saved 14:05");
    });

    // @tg: verifies:: [[openspec:memos#Editing memos#Rename by the title field]]
    it("renames the file when the title is changed", async () => {
      const h = await memos({ "a.md": "text" });
      await h.change(titleInput(h), "b");
      expect(h.vault.has(M("a.md"))).toBe(false);
      expect(h.vault.text(M("b.md"))).toBe("text");
      expect(items(h)).toEqual(["b"]);
    });

    // @tg: verifies:: [[openspec:memos#Editing memos#Rename to an existing name]]
    it("keeps the file and shows a notice when the new title exists", async () => {
      const h = await memos({ "a.md": "A", "b.md": "B" });
      await h.click(item(h, "a"));
      await h.change(titleInput(h), "b");
      expect(h.notices.at(-1)).toBe("A memo with this name already exists");
      expect(h.vault.text(M("a.md"))).toBe("A");
      expect(h.vault.text(M("b.md"))).toBe("B");
      expect(titleInput(h).value).toBe("a");
    });

    // @tg: verifies:: [[openspec:memos#Editing memos]]
    it("saves before switching memo, category or section and closing the view, counts Chinese characters and renames from the title", async () => {
      const h = await memos({ "a.md": "", "b.md": "", "Ideas/c.md": "" });
      await h.click(item(h, "a"));
      expect(text(h.$(".qx-memo-status"))).toBe("0 words · Synced");
      await h.type(editor(h), "one");
      await h.click(item(h, "b"));
      expect(h.vault.text(M("a.md"))).toBe("one");

      await h.type(editor(h), "two");
      await h.click(cat(h, "Ideas"));
      expect(h.vault.text(M("b.md"))).toBe("two");

      await h.type(editor(h), "three");
      await h.click(h.railItem("My day"));
      expect(h.vault.text(M("Ideas/c.md"))).toBe("three");

      await h.click(h.railItem("Memos"));
      await h.click(item(h, "c"));
      await h.type(editor(h), "four");
      await h.closeView();
      expect(h.vault.text(M("Ideas/c.md"))).toBe("four");

      await h.openView();
      await h.click(item(h, "c"));
      await h.change(titleInput(h), "b");
      expect(h.vault.has(M("Ideas/b.md"))).toBe(true);
      await h.change(titleInput(h), "renamed");
      expect(h.vault.has(M("Ideas/renamed.md"))).toBe(true);
      const a = await setup({ files: { Home: "", [M("a.md")]: "", [M("b.md")]: "" }, settings: MEMO });
      await a.click(item(a, "a"));
      await a.change(titleInput(a), "b");
      expect(a.notices.at(-1)).toBe("A memo with this name already exists");
      expect(titleInput(a).value).toBe("a");

      const zh = await setup({ files: { Home: "", [M("z.md")]: "你好 世界" }, settings: MEMO, lang: "zh" });
      expect(text(zh.$(".qx-memo-status"))).toContain("4");
    });
  });

  describe("preview", () => {
    // @tg: verifies:: [[openspec:memos#Preview#Toggle with the keyboard]]
    it("saves the memo and shows it as a preview on Ctrl+E", async () => {
      const h = await memos({ "a.md": "" });
      await h.type(editor(h), "# Title");
      await h.press("e", { ctrl: true }, editor(h));
      expect(h.vault.text(M("a.md"))).toBe("# Title");
      expect(text(h.$(".qx-memo-preview h1"))).toBe("Title");
      await h.press("e", { ctrl: true }, h.root);
      expect(editor(h)).not.toBeNull();
    });

    // @tg: verifies:: [[openspec:memos#Preview#Toggle with the button]]
    it("shows a read-only preview with an Edit button, and the editor again on Edit", async () => {
      const h = await memos({ "a.md": "hello" });
      await h.click(h.button("Preview"));
      expect(h.$(".qx-memo-preview")).not.toBeNull();
      expect(h.$(".qx-memo-preview textarea, .qx-memo-preview [contenteditable='true']")).toBeNull();
      expect(h.$(".qx-memo-content")).toBeNull();
      expect(h.queryByText("button", "Preview")).toBeNull();
      await h.click(h.button("Edit"));
      expect(h.$(".qx-memo-preview")).toBeNull();
      expect(editor(h).value).toBe("hello");
      expect(h.button("Preview")).not.toBeNull();
    });

    // @tg: verifies:: [[openspec:memos#Preview#Rendered Markdown]]
    it("renders headings, blockquotes, checkboxes, bullets, code, bold and italic", async () => {
      const md = ["## Plan", "> note", "- [ ] open", "- [x] done", "- item", "```", "let y = 1", "```", "`x` **bold** *italic*"].join("\n");
      const h = await memos({ "a.md": md });
      await h.click(h.button("Preview"));
      const p = h.$(".qx-memo-preview")!;
      expect(text(p.querySelector("h2"))).toBe("Plan");
      expect(text(p.querySelector("blockquote"))).toBe("note");
      const checks = [...p.querySelectorAll(".qx-md-check")];
      expect(checks.map((c) => c.classList.contains("is-done"))).toEqual([false, true]);
      expect(text(checks[0].closest(".qx-md-li") ?? checks[0].parentElement)).toContain("open");
      expect(text(checks[1].closest(".qx-md-li") ?? checks[1].parentElement)).toContain("done");
      expect([...p.querySelectorAll(".qx-md-li")].map(text).some((t) => t.endsWith("item") && !t.includes("open"))).toBe(true);
      expect(text(p.querySelector("pre code"))).toBe("let y = 1");
      expect(text(p.querySelector("p code"))).toBe("x");
      expect(text(p.querySelector("strong"))).toBe("bold");
      expect(text(p.querySelector("em"))).toBe("italic");
    });

    // @tg: verifies:: [[openspec:memos#Preview]]
    it("renders headings, quotes, checkboxes, bullets, code, bold and italic, toggled with Preview and Edit", async () => {
      const md = ["# H1", "#### H4", "> quote", "- [ ] open", "- [x] done", "- item", "```", "code block", "```", "use `inline` **bold** *it*"].join("\n");
      const h = await memos({ "a.md": md });
      await h.click(h.button("Preview"));
      const p = h.$(".qx-memo-preview")!;
      expect(text(p.querySelector("h1"))).toBe("H1");
      expect(text(p.querySelector("h4"))).toBe("H4");
      expect(text(p.querySelector("blockquote"))).toBe("quote");
      expect(p.querySelectorAll(".qx-md-check")).toHaveLength(2);
      expect(p.querySelector(".qx-md-check.is-done")).not.toBeNull();
      expect(text(p.querySelector(".qx-md-li"))).toContain("item");
      expect(text(p.querySelector("pre code"))).toBe("code block");
      expect(text(p.querySelector("p code"))).toBe("inline");
      expect(text(p.querySelector("strong"))).toBe("bold");
      expect(text(p.querySelector("em"))).toBe("it");
      expect(h.$(".qx-memo-content")).toBeNull();
      await h.click(h.button("Edit"));
      expect(editor(h).value).toBe(md);
    });
  });

  describe("moving, opening and deleting", () => {
    // @tg: verifies:: [[openspec:memos#Moving, opening and deleting memos#Drag to a category]]
    it("moves a memo dragged onto Ideas into that folder with a notice", async () => {
      const h = await memos({ "a.md": "x", "Ideas/b.md": "" });
      await h.drag(item(h, "a"), cat(h, "Ideas"));
      expect(h.vault.has(M("Ideas/a.md"))).toBe(true);
      expect(h.vault.has(M("a.md"))).toBe(false);
      expect(h.notices.at(-1)).toBe('Moved to "Ideas"');
    });

    // @tg: verifies:: [[openspec:task-rows#Drop indicators#Memo category]]
    it("highlights the category a memo is dragged over until the memo leaves it", async () => {
      const h = await memos({ "a.md": "x", "Ideas/b.md": "" }, { width: 1200 });
      const ideas = cat(h, "Ideas");
      const plain = css(ideas).backgroundColor;
      const drag = await h.dragAcross(item(h, "a"), ideas, ideas.querySelector(".qx-col-count")!);
      expect(ideas.classList).toContain("is-drag-over");
      expect(css(ideas).backgroundColor).not.toBe(plain);
      await h.dragAcross(item(h, "a"), ideas, cat(h, "All"));
      expect(ideas.classList).not.toContain("is-drag-over");
      expect(css(ideas).backgroundColor).toBe(plain);
      await drag.cancel();
    });

    // @tg: verifies:: [[openspec:memos#Moving, opening and deleting memos#Move with the selector]]
    it("moves a memo picked in the Move to category selector with a notice", async () => {
      const h = await memos({ "a.md": "x", "Ideas/b.md": "" });
      await h.click(item(h, "a"));
      const sel = h.$(".qx-memo-foot select") as HTMLSelectElement;
      expect(sel.options[0].text).toBe("Move to category…");
      await h.change(sel, "Ideas");
      expect(h.vault.text(M("Ideas/a.md"))).toBe("x");
      expect(h.vault.has(M("a.md"))).toBe(false);
      expect(h.notices.at(-1)).toBe('Moved to "Ideas"');
    });

    // @tg: verifies:: [[openspec:memos#Moving, opening and deleting memos#Open note]]
    it("opens the memo file in Obsidian's editor", async () => {
      const h = await memos({ "a.md": "x" });
      await h.click(h.button("Open note"));
      expect((h.app.workspace.activeLeaf!.view as unknown as { file: { path: string } }).file.path).toBe(M("a.md"));
    });

    // @tg: verifies:: [[openspec:memos#Moving, opening and deleting memos#Delete a memo]]
    it("moves the memo to the trash after confirmation", async () => {
      const h = await memos({ "a.md": "x", "b.md": "" });
      await h.click(item(h, "a"));
      await h.click(h.button("Delete", h.$(".qx-memo-foot")!));
      expect(h.modal.contentEl.textContent).toContain('Delete the memo "a"?');
      await h.click(h.button("Delete", h.modal.contentEl));
      expect(h.app.fileManager.trashed).toEqual([M("a.md")]);
      expect(h.vault.has(M("a.md"))).toBe(false);
      expect(items(h)).toEqual(["b"]);
    });

    // @tg: verifies:: [[openspec:memos#Moving, opening and deleting memos#Cancel deleting]]
    it("keeps the memo when the confirmation is cancelled", async () => {
      const h = await memos({ "a.md": "x" });
      await h.click(h.button("Delete", h.$(".qx-memo-foot")!));
      await h.click(h.button("Cancel", h.modal.contentEl));
      expect(h.app.fileManager.trashed).toEqual([]);
      expect(h.vault.text(M("a.md"))).toBe("x");
      expect(items(h)).toEqual(["a"]);
    });

    // @tg: verifies:: [[openspec:memos#Moving, opening and deleting memos]]
    it("moves with the selector, opens the note and deletes after confirmation", async () => {
      const h = await memos({ "a.md": "x", "Ideas/b.md": "" });
      await h.click(item(h, "a"));
      const sel = h.$(".qx-memo-foot select") as HTMLSelectElement;
      expect([...sel.options].map((o) => o.text)).toEqual(["Move to category…", "Ideas"]);
      await h.change(sel, "Ideas");
      expect(h.vault.has(M("Ideas/a.md"))).toBe(true);

      await h.click(item(h, "a"));
      await h.type(editor(h), "edited");
      await h.click(h.button("Open note"));
      expect(h.vault.text(M("Ideas/a.md"))).toBe("edited");
      expect((h.app.workspace.activeLeaf!.view as unknown as { file: { path: string } }).file.path).toBe(M("Ideas/a.md"));

      await h.openView();
      await h.click(item(h, "a"));
      await h.click(h.button("Delete", h.$(".qx-memo-foot")!));
      expect(h.modal.contentEl.textContent).toContain('Delete the memo "a"?');
      await h.click(h.button("Delete", h.modal.contentEl));
      expect(h.app.fileManager.trashed).toEqual([M("Ideas/a.md")]);
      expect(items(h)).toEqual(["b"]);
    });
  });

  describe("memo menu", () => {
    const ITEMS = ["Open note", "Rename memo", "Move to category", "Delete"];

    // @tg: verifies:: [[openspec:memos#Memo menu#Menu of a memo]]
    it("offers the memo's actions on right-click and from ⋯ and keeps the selection", async () => {
      const h = await memos({ "a.md": "", "Ideas/b.md": "" });
      await h.click(item(h, "b"));
      await h.contextmenu(item(h, "a"));
      expect(h.menu.titles().filter(Boolean)).toEqual(ITEMS);
      expect(h.menuItem("Move to category").submenu!.titles()).toEqual(["Ideas"]);
      const more = item(h, "a").querySelector(".qx-memo-more")!;
      expect(more.getAttribute("aria-label")).toBe("More options");
      await h.click(more);
      expect(h.menu.titles().filter(Boolean)).toEqual(ITEMS);
      expect(titleInput(h).value).toBe("b");
    });

    // @tg: verifies:: [[openspec:memos#Memo menu]]
    it("offers no Move to category without another category, and opens the note", async () => {
      const h = await memos({ "a.md": "" });
      await h.contextmenu(item(h, "a"));
      expect(h.menu.titles()).not.toContain("Move to category");
      await h.chooseMenu("Open note");
      expect((h.app.workspace.activeLeaf!.view as unknown as { file: { path: string } }).file.path).toBe(M("a.md"));
    });

    // @tg: verifies:: [[openspec:memos#Memo menu#Long-press a memo]]
    it("opens the menu on a long press", async () => {
      const h = await memos({ "a.md": "" }, { coarse: true });
      await h.touch(item(h, "a"), { x: 5, y: 5 }, { x: 5, y: 5 }, 600);
      expect(h.menu.titles()).toContain("Rename memo");
    });

    // @tg: verifies:: [[openspec:memos#Memo menu#Rename from the menu]]
    it("renames the memo and keeps the open one", async () => {
      const h = await memos({ "a.md": "x", "b.md": "" });
      await h.click(item(h, "b"));
      await h.contextmenu(item(h, "a"));
      await h.chooseMenu("Rename memo");
      expect((h.modal.contentEl.querySelector("input") as HTMLInputElement).value).toBe("a");
      await prompt(h, "b");
      expect(h.notices.at(-1)).toBe("A memo with this name already exists");
      await h.contextmenu(item(h, "a"));
      await h.chooseMenu("Rename memo");
      await prompt(h, "c");
      expect(h.vault.has(M("a.md"))).toBe(false);
      expect(h.vault.text(M("c.md"))).toBe("x");
      expect(titleInput(h).value).toBe("b");
    });

    // @tg: verifies:: [[openspec:memos#Memo menu#Move from the menu]]
    it("moves the memo to the chosen category", async () => {
      const h = await memos({ "a.md": "x", "Ideas/b.md": "" });
      await h.contextmenu(item(h, "a"));
      await h.chooseMenu("Move to category", "Ideas");
      expect(h.vault.text(M("Ideas/a.md"))).toBe("x");
      expect(h.notices.at(-1)).toBe('Moved to "Ideas"');
    });

    // @tg: verifies:: [[openspec:memos#Memo menu#Delete from the menu]]
    it("deletes the memo after confirmation and saves the open one", async () => {
      const h = await memos({ "a.md": "x", "b.md": "" });
      await h.click(item(h, "b"));
      await h.type(editor(h), "unsaved");
      await h.contextmenu(item(h, "a"));
      await h.chooseMenu("Delete");
      await h.click(h.button("Delete", h.modal.contentEl));
      expect(h.app.fileManager.trashed).toEqual([M("a.md")]);
      expect(h.vault.text(M("b.md"))).toBe("unsaved");
      expect(titleInput(h).value).toBe("b");
      // The open memo is still saved after the action
      await h.type(editor(h), "later");
      await h.click(h.railItem("All"));
      expect(h.vault.text(M("b.md"))).toBe("later");
    });
  });

  describe("goal notes are not memos", () => {
    // @tg: verifies:: [[openspec:memos#Goal notes are not memos#Goal folder inside the memo folder]]
    it("leaves out the goal notes when the goal folder lies inside the memo folder", async () => {
      const h = await setup({
        files: { Home: "", "Notes/idea.md": "", "Notes/Goals/Ship v2.md": "" },
        settings: { ...MEMO, memoFolder: "Notes", goalFolder: "Notes/Goals" },
      });
      expect(h.$$(".qx-memo-item .qx-memo-title").map(text)).toEqual(["idea"]);
      expect(h.store.goals.map((g) => g.name)).toEqual(["Ship v2"]);
    });
  });
});

describe("memos and the history files", () => {
  // @tg: verifies:: [[openspec:memos#Memo files and categories#Deleted tasks file in the memo folder]]
  it("does not show the deleted tasks file in the memo folder as a memo", async () => {
    const h = await setup({
      settings: { memoFolder: "Notes", deletedTasksFile: "Notes/Deleted.md" },
      files: { "Notes/idea.md": "an idea", "Notes/Deleted.md": deletedFile([["2026-12-04 10:00", "Home", ["- [ ] gone"]]]) },
    });
    expect(h.store.memoFiles().map((f) => f.path)).toEqual(["Notes/idea.md"]);
  });
});

describe("memos in a vault that other programs change", () => {
  /** The vault of the web app checks that the file still has the text that was edited */
  async function edited(theirs: string | null) {
    const h = await memos({ "a.md": "one" });
    const { vault } = h.app as unknown as { vault: { read(f: unknown): Promise<string>; modify(f: unknown, text: string): Promise<void>; getAbstractFileByPath(p: string): unknown } };
    Object.assign(vault, {
      checksWrites: true,
      replaceText: async (f: { path: string }, before: string, next: string) => {
        if ((await vault.read(f)) !== before) throw Object.assign(new Error("changed"), { code: "changed", path: f.path });
        await vault.modify(f, next);
      },
    });
    await h.type(editor(h), "mine");
    if (theirs !== null) await vault.modify(vault.getAbstractFileByPath(M("a.md")), theirs);
    await h.advance(700);
    return { h, read: (name: string) => vault.read(vault.getAbstractFileByPath(M(name))) };
  }

  // @tg: [[decisions#Text replaces only the text it came from]]
  it("saves as usual if nothing else changed the memo", async () => {
    const { read } = await edited(null);
    expect(await read("a.md")).toBe("mine");
  });
  it("puts what was typed into a memo of its own if the file was changed", async () => {
    const { h, read } = await edited("theirs");
    expect(await read("a.md")).toBe("theirs");
    expect(await read("a 2.md")).toBe("mine");
    expect(editor(h).value).toBe("theirs");
  });
  it("keeps the other program's text if more is typed right after", async () => {
    const h = await memos({ "a.md": "one" });
    const { vault } = h.app as unknown as { vault: Record<string, (...args: any[]) => any> };
    const file = vault.getAbstractFileByPath(M("a.md"));
    const [read, create] = [vault.read.bind(vault), vault.create.bind(vault)];
    let typeMore = false;
    Object.assign(vault, {
      checksWrites: true,
      replaceText: async (f: { path: string }, before: string, next: string) => {
        if ((await read(f)) !== before) throw Object.assign(new Error("changed"), { code: "changed", path: f.path });
        await vault.modify(f, next);
      },
      create: async (...args: unknown[]) => ((typeMore = true), create(...args)),
      read: async (f: unknown) => {
        if (typeMore) {
          typeMore = false;
          await h.type(editor(h), "mine and more");
        }
        return read(f);
      },
    });
    await h.type(editor(h), "mine");
    await vault.modify(file, "theirs");
    await h.advance(2000);
    expect(await read(file)).toBe("theirs");
    const others = vault.getMarkdownFiles().filter((f: { path: string }) => /a \d\.md$/.test(f.path));
    expect(await Promise.all(others.map(read))).toContain("mine and more");
  });
  // @tg: verifies:: [[openspec:memos#Editing memos#Memo that cannot be saved in the web app]]
  it("says that an open memo is not saved, keeps what was typed and saves it with the next change", async () => {
    const h = await memos({ "a.md": "one" });
    const { vault } = h.app as unknown as { vault: Record<string, (...args: any[]) => any> };
    let isLocked = true;
    Object.assign(vault, {
      checksWrites: true,
      replaceText: async (f: unknown, _before: string, next: string) => {
        if (isLocked) throw Object.assign(new Error("in use"), { code: "failed" });
        await vault.modify(f, next);
      },
    });
    await h.type(editor(h), "mine");
    await h.advance(700);
    expect(text(h.$(".qx-memo-status")!)).toBe("1 word · Not saved");
    expect(h.notices.at(-1)).toBe('Couldn\'t save the memo "a". What you typed is still in the editor.');
    expect(editor(h).value).toBe("mine");
    expect(h.vault.text(M("a.md"))).toBe("one");
    isLocked = false;
    await h.type(editor(h), "mine too");
    await h.advance(700);
    expect(text(h.$(".qx-memo-status")!)).toMatch(/^2 words · Saved \d\d:\d\d$/);
    expect(h.vault.text(M("a.md"))).toBe("mine too");
  });
  it("saves what was typed after the editor closed, as soon as the file can be written again", async () => {
    const h = await memos({ "a.md": "one" });
    const { vault } = h.app as unknown as { vault: Record<string, (...args: any[]) => any> };
    let isLocked = true;
    Object.assign(vault, {
      checksWrites: true,
      replaceText: async (f: unknown, _before: string, next: string) => {
        if (isLocked) throw Object.assign(new Error("in use"), { code: "failed" });
        await vault.modify(f, next);
      },
    });
    await h.type(editor(h), "mine");
    await h.click(h.railItem("All"));
    await h.advance(3500);
    expect(h.vault.text(M("a.md"))).toBe("one");
    expect(h.store.writes.isWriting).toBe(true);
    isLocked = false;
    await h.advance(3500);
    expect(h.vault.text(M("a.md"))).toBe("mine");
    expect(h.store.writes.isWriting).toBe(false);
  });
});
