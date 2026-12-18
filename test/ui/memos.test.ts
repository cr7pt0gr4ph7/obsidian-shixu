// @vitest-environment jsdom
// UI tests for openspec/specs/memos/spec.md
import { describe, expect, it } from "vitest";
import type { Harness, SetupOptions } from "./harness";
import { MEMOS, setup, text } from "./harness";

const M = (p: string) => `${MEMOS}/${p}`;
const MEMO = { defaultSection: "memo" as const };

async function memos(files: Record<string, string>, opts: Partial<SetupOptions> = {}) {
  const all: Record<string, string> = { Home: "" };
  for (const [p, c] of Object.entries(files)) all[M(p)] = c;
  return setup({ ...opts, files: all, settings: { ...MEMO, ...(opts.settings ?? {}) } });
}
const cats = (h: Harness) => h.$$(".sx-memo-side .sx-rail-item:not(.sx-rail-add)").map((i) => `${text(i.querySelector("span"))} ${text(i.querySelector(".sx-col-count"))}`);
const cat = (h: Harness, label: string) => h.$$(".sx-memo-side .sx-rail-item").find((i) => text(i.querySelector("span")) === label)!;
const items = (h: Harness) => h.$$(".sx-memo-item .sx-memo-title").map(text);
const item = (h: Harness, name: string) => h.$$(".sx-memo-item").find((i) => text(i.querySelector(".sx-memo-title")) === name)!;
const editor = (h: Harness) => h.$(".sx-memo-content") as HTMLTextAreaElement;
const titleInput = (h: Harness) => h.$(".sx-memo-head .sx-detail-title") as HTMLInputElement;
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
    it("skips files of the task folder inside the memo folder and uses Shixu/Memos by default", async () => {
      const h = await setup({
        files: { "Notes/a.md": "a", "Notes/Tasks/Home.md": "# Home\n\n- [ ] x\n", "Shixu/Memos/elsewhere.md": "" },
        settings: { ...MEMO, memoFolder: "Notes", folder: "Notes/Tasks" },
      });
      expect(items(h)).toEqual(["a"]);
      expect(cats(h)).not.toContain("Tasks 0");

      const d = await setup({ files: { [M("default.md")]: "" }, settings: MEMO, rawData: { defaultSection: "memo" } });
      expect(d.store.memoFolder).toBe("Shixu/Memos");
      expect(items(d)).toEqual(["default"]);
    });
  });

  describe("categories", () => {
    // @tg: verifies:: [[openspec:memos#Memo categories#Categories from folders]]
    it("lists Ideas (1) and Uncategorized (1), with All showing 2", async () => {
      const h = await memos({ "a.md": "", "Ideas/b.md": "" });
      expect(cats(h)).toEqual(["All 2", "Ideas 1", "Uncategorized 1"]);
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
      await h.type(h.$(".sx-search") as HTMLInputElement, "meet");
      expect(items(h).sort()).toEqual(["Meetup", "Team meeting"]);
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
      expect(text(item(h, "mid").querySelector(".sx-memo-meta"))).toBe("Ideas · Yesterday");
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
      await h.click(h.$(".sx-memo-add")!);
      await prompt(h, "Book list");
      expect(h.vault.text(M("Ideas/Book list.md"))).toBe("");
      expect(titleInput(h).value).toBe("Book list");
      expect(item(h, "Book list").classList).toContain("is-selected");
    });

    // @tg: verifies:: [[openspec:memos#Creating memos and categories]]
    it("replaces forbidden characters, limits the name to 80 characters, refuses an existing name and creates categories", async () => {
      const h = await memos({ "taken.md": "keep" });
      await h.click(h.$(".sx-memo-add")!);
      await prompt(h, 'a/b:c*d?"e<f>g|h\\i');
      expect(h.vault.has(M("a_b_c_d__e_f_g_h_i.md"))).toBe(true);

      await h.click(h.$(".sx-memo-add")!);
      await prompt(h, "x".repeat(100));
      expect(h.vault.has(M(`${"x".repeat(80)}.md`))).toBe(true);

      await h.click(h.$(".sx-memo-add")!);
      await prompt(h, "taken");
      expect(h.notices.at(-1)).toBe("A memo with this name already exists");
      expect(h.vault.text(M("taken.md"))).toBe("keep");

      await h.click(h.byText(".sx-memo-side .sx-rail-add", "New category"));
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
      expect(text(h.$(".sx-memo-status"))).toBe("3 words · Saving…");
      await h.advance(599);
      expect(h.vault.text(M("a.md"))).toBe("");
      await h.advance(1);
      expect(h.vault.text(M("a.md"))).toBe("hello memo world");
      expect(text(h.$(".sx-memo-status"))).toBe("3 words · Saved 10:00");
    });

    // @tg: verifies:: [[openspec:memos#Editing memos]]
    it("saves before switching memo, category or section and closing the view, counts Chinese characters and renames from the title", async () => {
      const h = await memos({ "a.md": "", "b.md": "", "Ideas/c.md": "" });
      await h.click(item(h, "a"));
      expect(text(h.$(".sx-memo-status"))).toBe("0 words · Synced");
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
      expect(text(zh.$(".sx-memo-status"))).toContain("4");
    });
  });

  describe("preview", () => {
    // @tg: verifies:: [[openspec:memos#Preview#Toggle with the keyboard]]
    it("saves the memo and shows it as a preview on Ctrl+E", async () => {
      const h = await memos({ "a.md": "" });
      await h.type(editor(h), "# Title");
      await h.press("e", { ctrl: true }, editor(h));
      expect(h.vault.text(M("a.md"))).toBe("# Title");
      expect(text(h.$(".sx-memo-preview h1"))).toBe("Title");
      await h.press("e", { ctrl: true }, h.root);
      expect(editor(h)).not.toBeNull();
    });

    // @tg: verifies:: [[openspec:memos#Preview]]
    it("renders headings, quotes, checkboxes, bullets, code, bold and italic, toggled with Preview and Edit", async () => {
      const md = ["# H1", "#### H4", "> quote", "- [ ] open", "- [x] done", "- item", "```", "code block", "```", "use `inline` **bold** *it*"].join("\n");
      const h = await memos({ "a.md": md });
      await h.click(h.button("Preview"));
      const p = h.$(".sx-memo-preview")!;
      expect(text(p.querySelector("h1"))).toBe("H1");
      expect(text(p.querySelector("h4"))).toBe("H4");
      expect(text(p.querySelector("blockquote"))).toBe("quote");
      expect(p.querySelectorAll(".sx-md-check")).toHaveLength(2);
      expect(p.querySelector(".sx-md-check.is-done")).not.toBeNull();
      expect(text(p.querySelector(".sx-md-li"))).toContain("item");
      expect(text(p.querySelector("pre code"))).toBe("code block");
      expect(text(p.querySelector("p code"))).toBe("inline");
      expect(text(p.querySelector("strong"))).toBe("bold");
      expect(text(p.querySelector("em"))).toBe("it");
      expect(h.$(".sx-memo-content")).toBeNull();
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

    // @tg: verifies:: [[openspec:memos#Moving, opening and deleting memos]]
    it("moves with the selector, opens the note and deletes after confirmation", async () => {
      const h = await memos({ "a.md": "x", "Ideas/b.md": "" });
      await h.click(item(h, "a"));
      const sel = h.$(".sx-memo-foot select") as HTMLSelectElement;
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
      await h.click(h.button("Delete", h.$(".sx-memo-foot")!));
      expect(h.modal.contentEl.textContent).toContain('Delete the memo "a"?');
      await h.click(h.button("Delete", h.modal.contentEl));
      expect(h.app.fileManager.trashed).toEqual([M("Ideas/a.md")]);
      expect(items(h)).toEqual(["b"]);
    });
  });
});
