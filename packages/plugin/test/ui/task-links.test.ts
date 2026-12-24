// @vitest-environment jsdom
// UI tests for openspec/specs/task-links/spec.md
import { linkTo } from "@quiet-tasks/task-parser/text/links";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Menu } from "obsidian";
import type { TaskNode } from "@quiet-tasks/task-parser/model";
import type { Harness } from "./harness";
import { setup, text } from "./harness";
import { boot, line, roundTrip, suggestions } from "./helpers";
import { dragRow } from "../view/sortable";

const first = (h: Harness): TaskNode => h.store.list("Home")!.tasks[0];
const targets = (t: TaskNode) => t.links.map((l) => l.target);
const d = (h: Harness) => h.detail!;

async function open(h: Harness, title = "a") {
  await h.click(line(h.row(title)));
}
/** The rows of the open subtasks and links: titles of subtasks, labels of links */
const rows = (h: Harness) => h.$$(".qx-subtask", h.$(".qx-sub-list", d(h))!);
const names = (h: Harness) => rows(h).map((r) => r.querySelector<HTMLInputElement>("input[type=text]")?.value ?? text(r.querySelector(".qx-link-label")));
const rowOf = (h: Harness, name: string) => rows(h)[names(h).indexOf(name)];
const mode = (h: Harness) => h.$(".qx-add-mode", d(h))!;
const input = (h: Harness) => h.$(".qx-sub-add", d(h)) as HTMLInputElement;
async function expand(h: Harness) {
  const toggle = h.$(".qx-collapse-toggle", d(h))!;
  if (toggle.getAttribute("aria-expanded") === "false") await h.click(toggle);
}
async function linkMode(h: Harness) {
  await expand(h);
  await h.click(mode(h));
}
const suggested = () => suggestions().map((e) => text(e.querySelector(".qx-link-suggestion-name")));

afterEach(() => vi.restoreAllMocks());

describe("task links", () => {
  // @tg: verifies:: [[openspec:task-links#Link types#Type of a link]]
  it("shows the icon and tooltip of the link's type", async () => {
    const h = await boot({ Home: "- [ ] a [link::[[Plan]]]" });
    await open(h);
    const ic = h.$(".qx-link-ic", rowOf(h, "Plan"))!;
    expect(ic.getAttribute("aria-label")).toBe("Link");
    expect(ic.dataset.icon).toBe("link");
  });

  describe("links in a task line", () => {
    // @tg: verifies:: [[openspec:task-links#Links in a task line#Field form]]
    it("reads the links of a field", async () => {
      const h = await boot({ Home: "- [ ] a [link::[[Plan#Budget|Budget]], https://example.com/x#y, [Site](https://example.com)]" });
      expect(first(h)).toMatchObject({ title: "a", tags: [] });
      expect(targets(first(h))).toEqual(["[[Plan#Budget|Budget]]", "https://example.com/x#y", "[Site](https://example.com)"]);
    });

    // @tg: verifies:: [[openspec:task-links#Links in a task line#Emoji form]]
    it("reads 🔗 followed by a link", async () => {
      const h = await boot({ Home: "- [ ] a 🔗[[Plan]] 🔗https://example.com 📅 2026-12-07" });
      expect(first(h)).toMatchObject({ title: "a", due: "2026-12-07" });
      expect(targets(first(h))).toEqual(["[[Plan]]", "https://example.com"]);
    });

    // @tg: verifies:: [[openspec:task-links#Links in a task line#Written as a field]]
    it("writes one field with emoji shorthands off", async () => {
      expect(await roundTrip("- [ ] a 🔗[[Plan]] 🔗[[Plan#Budget|Budget]] 📅 2026-12-07")).toEqual(["- [ ] a 📅 2026-12-07 [link::[[Plan]], [[Plan#Budget|Budget]]]"]);
    });

    // @tg: verifies:: [[openspec:task-links#Links in a task line#Written as emojis]]
    it("writes one 🔗 per link with emoji shorthands on", async () => {
      expect(await roundTrip("- [ ] a [link::[[Plan]], [[Plan#Budget|Budget]]]", { settings: { emojiShorthands: true } })).toEqual(["- [ ] a 🔗[[Plan]] 🔗[[Plan#Budget|Budget]]"]);
    });

    // @tg: verifies:: [[openspec:task-links#Links in a task line#Mail link]]
    it("reads a link to a mail as it is written", async () => {
      const h = await boot({ Home: "- [ ] Answer Bob [link::[Invoice](mid:abc+1@example.com)]" });
      expect(first(h).title).toBe("Answer Bob");
      expect(targets(first(h))).toEqual(["[Invoice](mid:abc+1@example.com)"]);
      const odd = "[link::[A](mid:a,b=/$?#%25@[10.0.0.1]), [B](mid:x(1)@y), [[Plan]]]";
      expect(await roundTrip(`- [ ] c ${odd}`)).toEqual([`- [ ] c ${odd}`]);
    });

    // @tg: verifies:: [[openspec:task-links#Links in a task line#Mail id with brackets]]
    it("keeps the brackets and signs of a mail's id", async () => {
      const link = "[Invoice](mid:a+b=c%d(e)/?#@[192.0.2.1])";
      const h = await boot({ Home: `- [ ] a [link::${link}]` });
      expect(first(h).title).toBe("a");
      expect(targets(first(h))).toEqual([link]);
    });

    it("encodes only what a link from an app cannot hold", async () => {
      const cases = [
        ["mid:a)b@c", "mid:a%29b@c"],
        ["mid:a((b))@c", "mid:a%28%28b%29%29@c"],
        ["mid:a]b@c", "mid:a]b@c"],
        ["https://e.com/a_(b)", "https://e.com/a_(b)"],
        ["https://e.com/?x[]=1", "https://e.com/?x%5B%5D=1"],
        ["https://e.com/a)b", "https://e.com/a%29b"],
      ];
      for (const [url, kept] of cases) {
        const link = linkTo(url, "T");
        expect(link).toBe(`[T](${kept})`);
        const line = `- [ ] a [link::${link}, [[Plan]]]`;
        expect(await roundTrip(line)).toEqual([line]);
        const h = await boot({ Home: line });
        expect(targets(first(h))).toEqual([link, "[[Plan]]"]);
      }
    });

    // @tg: verifies:: [[openspec:task-links#Links in a task line#Bare mail address]]
    it("reads no bare mail address", async () => {
      const h = await boot({ Home: "- [ ] a [link::mid:abc@example.com]\n- [ ] b 🔗mid:abc@example.com" });
      expect(first(h)).toMatchObject({ title: "a [link::mid:abc@example.com]", links: [] });
      expect(h.store.list("Home")!.tasks[1].links).toEqual([]);
    });

    // @tg: verifies:: [[openspec:task-links#Links in a task line#Other values stay in the title]]
    it("keeps other values, and other kinds of addresses, in the title", async () => {
      const h = await boot({ Home: "- [ ] a [link::see below]\n- [ ] b 🔗javascript:alert(1)" });
      expect(first(h)).toMatchObject({ title: "a [link::see below]", links: [] });
      expect(h.store.list("Home")!.tasks[1]).toMatchObject({ title: "b 🔗javascript:alert(1)", links: [] });
    });

    // @tg: verifies:: [[openspec:task-links#Links in a task line#Task with nothing but links]]
    it("titles a task that has nothing but links with them", async () => {
      const h = await boot({ Home: "- [ ] [link::[[Plan]]]" });
      expect(first(h)).toMatchObject({ title: "[link::[[Plan]]]", links: [] });
      expect(await roundTrip("- [ ] [link::[[Plan]]]")).toEqual(["- [ ] [link::[[Plan]]]"]);
    });

    // @tg: verifies:: [[openspec:task-links#Links in a task line#Configured field name]]
    it("writes the configured field name and still reads the built-in ones", async () => {
      const fieldNames = { important: "important", urgent: "urgent", shelved: "shelved", postponed: "postponed", order: "order", goal: "goal", blockedBy: "blockedBy", waiting: "waiting", since: "since", link: "ref", yes: "yes" };
      expect(await roundTrip("- [ ] a [link::[[Plan]]]\n- [ ] b [链接::[[Plan]]]", { settings: { fieldNames } })).toEqual(["- [ ] a [ref::[[Plan]]]", "- [ ] b [ref::[[Plan]]]"]);
    });
  });

  describe("links among subtasks", () => {
    const MIXED = ["- [ ] a", "  - [link::[[L1]]]", "  - [ ] s1", "  - [link::[[L2]]]", "  - [ ] s2", "  - [link::[[L3]]]"];

    // @tg: verifies:: [[openspec:task-links#Links among subtasks#Links before the subtasks]]
    it("writes links before all subtasks on the task line", async () => {
      expect(await roundTrip("- [ ] a\n  - [link::[[Plan]]]\n  - [ ] s")).toEqual(["- [ ] a [link::[[Plan]]]", "  - [ ] s"]);
    });

    // @tg: verifies:: [[openspec:task-links#Links among subtasks#Links between subtasks]]
    it("writes every link on its own line once one follows a subtask", async () => {
      expect(await roundTrip(MIXED.join("\n"))).toEqual(MIXED);
      expect(await roundTrip("- [ ] a [link::[[L1]]]\n  - [ ] s1\n  - 🔗[[L2]]\n  - [ ] s2\n  - [link::[[L3]]]")).toEqual(MIXED);
      const emoji = await roundTrip(MIXED.join("\n"), { settings: { emojiShorthands: true } });
      expect(emoji).toEqual(MIXED.map((l) => l.replace(/\[link::(.*)\]$/, "🔗$1")));
    });

    // @tg: verifies:: [[openspec:task-links#Links among subtasks]]
    it("keeps notes, and tasks nested below a link line, with the task", async () => {
      const h = await boot({ Home: "- [ ] a\n  > note\n  - [ ] s\n  - [link::[[L]]]\n    - [ ] below\n  - [ ] [link::[[M]]]" });
      expect(first(h).note).toEqual(["note"]);
      expect(first(h).children.map((c) => c.title)).toEqual(["s", "below", "[link::[[M]]]"]);
      expect(targets(first(h))).toEqual(["[[L]]"]);
    });

    // @tg: verifies:: [[openspec:task-links#Links among subtasks#Subtask before a link deleted]]
    it("keeps a link's place when the subtask before it is deleted", async () => {
      const h = await boot({ Home: "- [ ] a\n  - [ ] s1\n  - [ ] s2\n  - [link::[[Plan]]]\n  - [ ] s3" });
      await h.store.remove(first(h).children[1].id);
      expect(h.lines("Home")).toEqual(["- [ ] a", "  - [ ] s1", "  - [link::[[Plan]]]", "  - [ ] s3"]);
    });

    // @tg: verifies:: [[openspec:task-links#Links among subtasks#Next occurrence]]
    it("copies links to the next occurrence and to the clipboard at the same places", async () => {
      const h = await boot({ Home: "- [ ] a 📅 2026-12-05 🔁 every day\n  - [ ] s1\n  - [link::[[Plan]]]\n  - [ ] s2" });
      await h.click(h.$(".qx-circle", h.row("a"))!);
      expect(h.lines("Home").slice(4)).toEqual(["- [ ] a 📅 2026-12-06 🔁 every day", "  - [ ] s1", "  - [link::[[Plan]]]", "  - [ ] s2"]);
    });
  });

  describe("links in the drawer", () => {
    // @tg: verifies:: [[openspec:task-links#Links in the drawer#Links and subtasks in order]]
    // @tg: verifies:: [[openspec:task-detail#Collapsible subtasks section#Task with only links]]
    it("lists links among the open subtasks, also for a task with only links", async () => {
      const h = await boot({ Home: "- [ ] a\n  - [ ] s1\n  - [link::[[Plan|My plan]]]\n  - [ ] s2\n- [ ] b [link::[[Plan]]]" });
      await open(h);
      expect(names(h)).toEqual(["s1", "My plan", "s2"]);
      await open(h, "b");
      expect(names(h)).toEqual(["Plan"]);
    });

    // @tg: verifies:: [[openspec:task-links#Links in the drawer#Link badge]]
    it("shows the number of links before the subtask count", async () => {
      const h = await boot({ Home: "- [ ] a [link::[[L1]], [[L2]]]\n  - [ ] s\n- [ ] b [link::[[L1]]]\n- [ ] c" });
      await open(h);
      const badges = () => h.$$(".qx-detail-counts .qx-col-count", d(h));
      expect(badges().map((b) => [text(b), b.getAttribute("aria-label")])).toEqual([["2", "2 links"], ["0/1", "1 task"]]);
      await open(h, "b");
      expect(badges().map((b) => b.getAttribute("aria-label"))).toEqual(["1 link"]);
      await open(h, "c");
      expect(badges()).toEqual([]);
    });

    // @tg: verifies:: [[openspec:task-links#Links in the drawer#Open a link]]
    it("opens notes in Obsidian and web pages in the browser", async () => {
      const h = await boot({ Home: "- [ ] a [link::[[Plan#Budget]], [Site](https://example.com)]" });
      const win = vi.spyOn(window, "open").mockReturnValue(null);
      await open(h);
      await h.click(h.$(".qx-link-label", rowOf(h, "Plan#Budget"))!);
      expect(h.app.workspace.openedLinks).toEqual([{ link: "Plan#Budget", source: "Projects/Tasks/Home.md" }]);
      await h.click(h.$(".qx-link-label", rowOf(h, "Site"))!);
      expect(win).toHaveBeenCalledWith("https://example.com", "_blank");
    });

    // @tg: verifies:: [[openspec:task-links#Links in the drawer#Open a mail]]
    it("hands a mail link to the system", async () => {
      const h = await boot({ Home: "- [ ] a [link::[Invoice](mid:abc@example.com)]" });
      const win = vi.spyOn(window, "open").mockReturnValue(null);
      await open(h);
      await h.click(h.$(".qx-link-label", rowOf(h, "Invoice"))!);
      expect(win).toHaveBeenCalledWith("mid:abc@example.com", "_blank");
    });

    // @tg: verifies:: [[openspec:task-links#Links in the drawer#Remove a link]]
    it("removes a link with its x icon, as one undo step", async () => {
      const h = await boot({ Home: "- [ ] a [link::[[L1]], [[L2]]]" });
      await open(h);
      await h.click(h.$(".qx-link-rm", rowOf(h, "L1"))!);
      expect(h.lines("Home")).toEqual(["- [ ] a [link::[[L2]]]"]);
      await h.store.undo();
      expect(h.lines("Home")).toEqual(["- [ ] a [link::[[L1]], [[L2]]]"]);
    });

    // @tg: verifies:: [[openspec:task-links#Links in the drawer#Move a link]]
    it("moves a link below a subtask by its grip and back with Alt+↑", async () => {
      const h = await boot({ Home: "- [ ] a [link::[[Plan]]]\n  - [ ] s" });
      await open(h);
      dragRow(rowOf(h, "Plan"), rowOf(h, "s"), { after: true });
      await h.advance(50);
      expect(h.lines("Home")).toEqual(["- [ ] a", "  - [ ] s", "  - [link::[[Plan]]]"]);
      h.$(".qx-link-label", rowOf(h, "Plan"))!.focus();
      await h.press("ArrowUp", { alt: true });
      expect(h.lines("Home")).toEqual(["- [ ] a [link::[[Plan]]]", "  - [ ] s"]);
    });
  });

  describe("adding links in the drawer", () => {
    // @tg: verifies:: [[openspec:task-links#Adding links in the drawer#Switch to adding links]]
    it("switches between subtasks and links, keeping the text", async () => {
      const h = await boot({ Home: "- [ ] a", "Notes/Meeting notes.md": "" });
      await open(h);
      await expand(h);
      await h.type(input(h), "meet");
      await h.click(mode(h));
      expect(mode(h).dataset.icon).toBe("link-interlocked");
      expect(mode(h).getAttribute("aria-label")).toBe("Adds a link. Click to add subtasks");
      expect(input(h).value).toBe("meet");
      expect(document.activeElement).toBe(input(h));
      await h.type(input(h), "meet");
      expect(suggested()).toEqual(["Meeting notes", "meet"]);
      await h.click(mode(h));
      expect(mode(h).dataset.icon).toBe("plus");
      expect(mode(h).getAttribute("aria-label")).toBe("Adds a subtask. Click to add links");
      await h.press("Enter", {}, input(h));
      expect(h.lines("Home")).toEqual(["- [ ] a", "  - [ ] meet"]);
    });

    // @tg: verifies:: [[openspec:task-links#Adding links in the drawer#Add a note]]
    it("adds a suggested note", async () => {
      const h = await boot({ Home: "- [ ] a", "Notes/Meeting notes.md": "" });
      await open(h);
      await linkMode(h);
      await h.type(input(h), "meet");
      suggestions()[0].dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true }));
      await h.advance(0);
      expect(h.lines("Home")).toEqual([expect.stringMatching(/^- \[ \] a \[link::\[\[.*Meeting notes\]\]\]$/)]);
      expect(input(h).value).toBe("");
    });

    // @tg: verifies:: [[openspec:task-links#Adding links in the drawer#Add a web address]]
    it("adds a typed web address, and links after the subtasks", async () => {
      const h = await boot({ Home: "- [ ] a\n  - [ ] s" });
      await open(h);
      await linkMode(h);
      await h.type(input(h), "https://example.com/a,b");
      expect(suggestions()).toHaveLength(1);
      await h.press("Enter", {}, input(h));
      expect(h.lines("Home")).toEqual(["- [ ] a", "  - [ ] s", "  - [link::https://example.com/a%2Cb]"]);
      expect(h.detail).not.toBeNull();
    });

    // @tg: verifies:: [[openspec:task-links#Adding links in the drawer#Link already there]]
    it("doesn't add a link twice", async () => {
      const h = await boot({ Home: "- [ ] a [link::[[Plan]]]" });
      await open(h);
      await linkMode(h);
      await h.type(input(h), "[[Plan]]");
      await h.press("Enter", {}, input(h));
      expect(h.lines("Home")).toEqual(["- [ ] a [link::[[Plan]]]"]);
      expect(h.notices).toContain("The task already has this link.");
    });
  });

  describe("converting", () => {
    const convert = async (h: Harness, title: string) => {
      await h.contextmenu(rowOf(h, title));
      await h.chooseMenu("Convert to link");
    };

    // @tg: verifies:: [[openspec:task-links#Converting between subtasks and links#Convert a subtask to a link]]
    it("converts subtasks to links at their place, as one undo step each", async () => {
      const h = await boot({ Home: "- [ ] a\n  - [ ] [[Plan]]\n  - [ ] Read [[Book]] #x 📅 2026-12-07\n  - [ ] Ideas" });
      await open(h);
      await convert(h, "Read [[Book]]");
      expect(h.lines("Home")).toEqual(["- [ ] a", "  - [ ] [[Plan]]", "  - [link::[[Book|Read Book]]]", "  - [ ] Ideas"]);
      await convert(h, "[[Plan]]");
      await convert(h, "Ideas");
      expect(h.lines("Home")).toEqual(["- [ ] a [link::[[Plan]], [[Book|Read Book]], [[Ideas]]]"]);
      await h.store.undo();
      expect(h.lines("Home")).toEqual(["- [ ] a [link::[[Plan]], [[Book|Read Book]]]", "  - [ ] Ideas"]);
    });

    // @tg: verifies:: [[openspec:task-links#Converting between subtasks and links#Convert a link to a subtask]]
    it("converts a link to a subtask at its place", async () => {
      const h = await boot({ Home: "- [ ] a\n  - [ ] s1\n  - [link::[[Plan]]]\n  - [ ] s2" });
      await open(h);
      await h.contextmenu(rowOf(h, "Plan"));
      expect(h.menu.items.map((i) => i.title)).toEqual(["Open link", "Convert to subtask", "Remove link"]);
      await h.chooseMenu("Convert to subtask");
      expect(h.lines("Home")).toEqual(["- [ ] a", "  - [ ] s1", "  - [ ] [[Plan]]", "  - [ ] s2"]);
    });

    // @tg: verifies:: [[openspec:task-links#Converting between subtasks and links#Subtask that can't be converted]]
    it("disables the item for subtasks a link can't hold, and leaves it out for tasks", async () => {
      const h = await boot({ Home: "- [ ] a\n  - [ ] s\n    > note\n  - [ ] [[A]] and [[B]]\n  - [ ] p\n    - [ ] c" });
      await open(h);
      for (const t of ["s", "[[A]] and [[B]]", "p"]) {
        await h.contextmenu(rowOf(h, t));
        expect(h.menuItem("Convert to link").disabled).toBe(true);
      }
      await h.contextmenu(line(h.row("a")));
      expect(h.menu.items.map((i) => i.title)).not.toContain("Convert to link");
    });

    // @tg: verifies:: [[openspec:task-detail#Menu of a subtask row#Menu button of a subtask or link]]
    it("opens the menus of a subtask and a link from their ⋯ buttons", async () => {
      const h = await setup({ files: { Home: "- [ ] t [link::[[Plan]]]\n  - [ ] A" }, settings: { defaultSection: "all" } });
      await h.click(h.row("t").querySelector<HTMLElement>(":scope > .qx-task-line")!);
      const more = (sel: string) => h.$(`${sel} .qx-sub-more`, h.detail!)!;
      expect(more(".qx-subtask").getAttribute("aria-label")).toBe("More options");
      await h.click(more(".qx-subtask:not(.qx-link-row)"));
      expect(h.menu.titles()).toContain("Convert to link");
      h.menu.hide();
      await h.click(more(".qx-link-row"));
      expect(h.menu.titles()).toContain("Convert to subtask");
    });

    // @tg: verifies:: [[openspec:task-detail#Menu of a subtask row#Long-press a subtask]]
    it("opens the task menu of a subtask on a long-press", async () => {
      const h = await setup({ files: { Home: "- [ ] t\n  - [ ] A" }, settings: { defaultSection: "all" }, coarse: true });
      await h.click(h.row("t").querySelector<HTMLElement>(":scope > .qx-task-line")!);
      await h.touch(h.$(".qx-subtask", h.detail!)!, { x: 5, y: 5 }, { x: 5, y: 5 }, 600);
      expect(h.menu.titles()).toContain("Convert to link");
      h.menu.hide();
      const shown = vi.spyOn(Menu.prototype, "showAtPosition");
      h.$(".qx-subtask input[type=text]", h.detail!)!.focus();
      await h.touch(h.$(".qx-subtask", h.detail!)!, { x: 5, y: 5 }, { x: 5, y: 5 }, 600);
      expect(shown).not.toHaveBeenCalled();
      shown.mockRestore();
    });

    // @tg: verifies:: [[openspec:task-detail#Menu of a subtask row#Right-click a subtask]]
    it("saves a title being edited before opening the menu", async () => {
      const h = await boot({ Home: "- [ ] a\n  - [ ] A" });
      await open(h);
      const field = rowOf(h, "A").querySelector<HTMLInputElement>("input[type=text]")!;
      field.focus();
      field.value = "A2";
      field.addEventListener("blur", () => field.dispatchEvent(new Event("change", { bubbles: true })), { once: true });
      await h.contextmenu(rowOf(h, "A2"));
      expect(h.lines("Home")).toEqual(["- [ ] a", "  - [ ] A2"]);
      expect(h.menuItem("Convert to link").disabled).toBe(false);
    });
  });

  describe("link icon on rows", () => {
    // @tg: verifies:: [[openspec:task-links#Link icon on rows#Link icon]]
    it("follows the note icon and names the links", async () => {
      const h = await boot({ Home: "- [ ] a [link::[[Plan|My plan]], https://example.com]\n  > note" });
      const ic = h.$(".qx-meta-link-ic", line(h.row("a")))!;
      expect(ic.getAttribute("aria-label")).toBe("My plan\nhttps://example.com");
      expect(ic.previousElementSibling?.className).toBe("qx-meta-note-ic");
    });

    // @tg: verifies:: [[openspec:task-links#Link icon on rows#No links]]
    it("is missing without links", async () => {
      const h = await boot({ Home: "- [ ] a\n  > note" });
      expect(h.$(".qx-meta-link-ic", h.row("a"))).toBeNull();
    });
  });
});

describe("source links", () => {
  // @tg: verifies:: [[openspec:task-links#Link types#Source link in the drawer]]
  it("lists a source link with the source icon and opens its heading", async () => {
    const h = await boot({ Home: "- [ ] Send the slides ↪️[[Meeting notes#Agenda]]" });
    await open(h, "Send the slides");
    expect(names(h)).toEqual(["Meeting notes#Agenda"]);
    const ic = h.$(".qx-link-ic", rowOf(h, "Meeting notes#Agenda"))!;
    expect(ic.dataset.icon).toBe("source-link");
    expect(ic.getAttribute("aria-label")).toBe("Source");
    await h.click(h.$(".qx-link-label", rowOf(h, "Meeting notes#Agenda"))!);
    expect(h.app.workspace.openedLinks).toEqual([{ link: "Meeting notes#Agenda", source: "Projects/Tasks/Home.md" }]);
  });

  // @tg: verifies:: [[openspec:task-links#Link types#Row icons per type]]
  it("shows one row icon per type", async () => {
    const h = await boot({ Home: "- [ ] a ↪️[[Meeting notes]] 🔗[[Plan]]" });
    const icons = h.$$(".qx-meta-link-ic", line(h.row("a")));
    expect(icons.map((ic) => [ic.dataset.icon, ic.getAttribute("aria-label")])).toEqual([
      ["source-link", "Meeting notes"],
      ["link", "Plan"],
    ]);
  });

  // @tg: verifies:: [[openspec:task-links#Links in a task line#Source link forms]]
  it("reads ↪️, ↪ and the 来源 field", async () => {
    const h = await boot({ Home: "- [ ] a ↪️[[Meeting notes]]\n- [ ] b ↪[[Meeting notes]]\n- [ ] c [来源::[[Meeting notes]]]" });
    const tasks = h.store.list("Home")!.tasks;
    expect(tasks.map((t) => [t.title, t.links.map((l) => [l.type, l.target])])).toEqual(
      ["a", "b", "c"].map((t) => [t, [["source", "[[Meeting notes]]"]]])
    );
  });

  // @tg: verifies:: [[openspec:task-links#Links in a task line#Source links first]]
  it("writes source links before the other links", async () => {
    expect(await roundTrip("- [ ] a 🔗https://example.com ↪️[[Meeting notes]] 📅 2026-12-07")).toEqual([
      "- [ ] a 📅 2026-12-07 [source::[[Meeting notes]]] [link::https://example.com]",
    ]);
  });

  it("writes source links as ↪️ with emoji shorthands, and under a configured name", async () => {
    expect(await roundTrip("- [ ] a [source::[[N1]], [[N2]]]", { settings: { emojiShorthands: true } })).toEqual(["- [ ] a ↪️[[N1]] ↪️[[N2]]"]);
    const fieldNames = { important: "important", urgent: "urgent", shelved: "shelved", postponed: "postponed", order: "order", goal: "goal", blockedBy: "blockedBy", waiting: "waiting", since: "since", link: "link", source: "from", yes: "yes" };
    expect(await roundTrip("- [ ] a ↪️[[N1]]", { settings: { fieldNames } })).toEqual(["- [ ] a [from::[[N1]]]"]);
  });

  it("keeps a source link on a line of its own among the subtasks", async () => {
    expect(await roundTrip("- [ ] a\n  - [ ] s\n  - ↪️[[Meeting notes]]")).toEqual(["- [ ] a", "  - [ ] s", "  - [source::[[Meeting notes]]]"]);
  });
});
