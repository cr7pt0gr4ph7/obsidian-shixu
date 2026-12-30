// @vitest-environment jsdom
// UI tests for the keys that move what is typed in place (openspec/specs/task-operations/spec.md "Moving a task while its title
// is edited" and openspec/specs/inline-add-row/spec.md "Moving the field with the keyboard")
import { describe, expect, it } from "vitest";
import { Platform } from "obsidian";
import type { Harness } from "./harness";
import { setup, text } from "./harness";

const ALL = { defaultSection: "all", sortMode: "manual" } as const;
const MY_DAY = { defaultSection: "day", sortMode: "manual" } as const;
const alt = (h: Harness, dir: "Up" | "Down" | "Left" | "Right", repeat = false) => h.press(`Arrow${dir}`, { alt: true, repeat });
const title = (h: Harness) => h.$(".qx-inline-edit") as HTMLInputElement;
const field = (h: Harness) => h.$(".qx-addrow-input") as HTMLInputElement | null;
const titles = (el: Element | null | undefined) => (el ? [...el.querySelectorAll(":scope > .qx-task > .qx-task-line .qx-title-text")].map(text) : []);

async function edit(h: Harness, task: string, typed: string) {
  await h.dblclick(h.$(".qx-title-text", h.row(task))!);
  await h.type(title(h), typed);
}
/** The task whose subtasks the open field adds to; null: the "Add task" field of a card */
const owner = (h: Harness) => text(field(h)!.closest(".qx-task")?.querySelector(".qx-title-text")) || null;
const expand = (h: Harness, task: string) => h.click(h.$(":scope > .qx-task-line .qx-chevron", h.row(task))!);
const lineIn = (h: Harness, root: Element, sub: boolean) => h.$(sub ? "button.qx-addrow-sub" : "button.qx-addrow:not(.qx-addrow-sub)", root)!;

describe("moving the task whose title is edited", () => {
  // @tg: verifies:: [[openspec:task-operations#Moving a task while its title is edited#Move and go on typing]]
  it("moves the task down and up and keeps the text, the selection and the focus", async () => {
    const h = await setup({ files: { Home: "- [ ] a\n- [ ] b\n- [ ] c" }, settings: ALL });
    await edit(h, "a", "alpha");
    title(h).setSelectionRange(2, 4);
    await alt(h, "Down");
    expect(h.lines("Home")).toEqual(["- [ ] b", "- [ ] a", "- [ ] c"]);
    expect(document.activeElement).toBe(title(h));
    expect([title(h).value, title(h).selectionStart, title(h).selectionEnd]).toEqual(["alpha", 2, 4]);
    await alt(h, "Up");
    await h.press("Enter");
    expect(h.lines("Home")).toEqual(["- [ ] alpha", "- [ ] b", "- [ ] c"]);
    expect(title(h)).toBeNull();
  });

  // @tg: verifies:: [[openspec:task-operations#Moving a task while its title is edited#Indent and unindent while editing]]
  it("indents and unindents the edited task, not the selected one, and Escape leaves its title", async () => {
    const h = await setup({ files: { Home: "- [ ] a\n- [ ] b\n- [ ] c" }, settings: ALL });
    await edit(h, "b", "beta");
    h.ctx.selectedId = h.store.find(h.row("c").dataset.id!)!.task.id;
    await alt(h, "Right");
    expect(h.lines("Home")).toEqual(["- [ ] a", "  - [ ] b", "- [ ] c"]);
    expect(title(h).value).toBe("beta");
    expect(document.activeElement).toBe(title(h));
    await alt(h, "Left");
    expect(h.lines("Home")).toEqual(["- [ ] a", "- [ ] b", "- [ ] c"]);
    expect(title(h).value).toBe("beta");
    await h.press("Escape");
    expect(h.lines("Home")).toEqual(["- [ ] a", "- [ ] b", "- [ ] c"]);
  });

  // @tg: verifies:: [[openspec:task-operations#Moving a task while its title is edited#To another card]]
  it("follows the task to another day", async () => {
    const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05\n- [ ] b 📅 2026-12-06" }, settings: { ...MY_DAY, daySpan: 3 } as never });
    await edit(h, "a", "alpha");
    await alt(h, "Down");
    expect(h.file("Home")).toContain("a 📅 2026-12-06");
    expect(title(h).value).toBe("alpha");
    expect(document.activeElement).toBe(title(h));
    await h.press("Enter");
    expect(h.file("Home")).toContain("alpha 📅 2026-12-06");
  });

  it("does not repeat the step of a held Alt+→", async () => {
    const h = await setup({ files: { Home: "- [ ] a\n- [ ] b" }, settings: ALL });
    await edit(h, "b", "beta");
    await alt(h, "Right", true);
    expect(h.lines("Home")).toEqual(["- [ ] a", "- [ ] b"]);
  });
});

describe("moving the add field", () => {
  const FILES = { Home: "- [ ] trip\n  - [ ] train\n- [ ] call", Work: "- [ ] report" };
  const home = (h: Harness) => h.$(".qx-list-section[data-list='Home']")!;

  async function open(h: Harness, typed: string) {
    await expand(h, "trip");
    await h.click(lineIn(h, h.row("trip"), true));
    await h.type(field(h)!, typed);
  }

  // @tg: verifies:: [[openspec:inline-add-row#Moving the field with the keyboard#One level up and down]]
  it("takes the text one level up to Add task, and down to the subtasks of the task above", async () => {
    const h = await setup({ files: FILES, settings: ALL });
    await open(h, "Pack bags");
    field(h)!.setSelectionRange(4, 4);
    await alt(h, "Right");
    expect(owner(h)).toBe("train");
    await alt(h, "Left");
    expect(owner(h)).toBe("trip");
    await alt(h, "Left");
    expect(owner(h)).toBeNull();
    expect(home(h).contains(field(h))).toBe(true);
    expect([field(h)!.value, field(h)!.selectionStart]).toEqual(["Pack bags", 4]);
    expect(document.activeElement).toBe(field(h));
    await alt(h, "Left");
    expect(owner(h)).toBeNull();
    await alt(h, "Right");
    expect(owner(h)).toBe("call");
    expect(h.lines("Home")).toEqual(FILES.Home.split("\n"));
    await h.press("Enter");
    expect(h.lines("Home")).toEqual(["- [ ] trip", "  - [ ] train", "- [ ] call", "  - [ ] Pack bags"]);
    expect(titles(home(h).querySelector(".qx-list-sec-body"))).toEqual(["trip", "call"]);
  });

  // @tg: verifies:: [[openspec:inline-add-row#Moving the field with the keyboard#To the next task]]
  it("goes to the previous and next task, and collapses a task only passed on the way", async () => {
    const h = await setup({ files: { Home: "- [ ] x\n  - [ ] s\n- [ ] trip\n  - [ ] train\n- [ ] call" }, settings: ALL });
    await open(h, "Pack");
    await alt(h, "Up");
    expect(owner(h)).toBe("x");
    await alt(h, "Up");
    expect(owner(h)).toBe("x");
    await alt(h, "Down");
    expect(owner(h)).toBe("trip");
    expect(h.ctx.expanded.has(h.row("x").dataset.id!)).toBe(false);
    await alt(h, "Down");
    await alt(h, "Down");
    expect(owner(h)).toBe("call");
    expect(h.ctx.expanded.has(h.row("trip").dataset.id!)).toBe(true);
    expect(field(h)!.value).toBe("Pack");
  });

  // @tg: verifies:: [[openspec:inline-add-row#Moving the field with the keyboard#To the next card]]
  it("takes an Add task field to the next and previous card", async () => {
    const h = await setup({ files: FILES, settings: ALL });
    await h.click(lineIn(h, home(h), false));
    await h.type(field(h)!, "Buy milk");
    await alt(h, "Down");
    await h.press("Enter");
    expect(h.lines("Work")).toEqual(["- [ ] report", "- [ ] Buy milk"]);
    await alt(h, "Up");
    expect(home(h).contains(field(h))).toBe(true);
  });

  // @tg: verifies:: [[openspec:inline-add-row#Moving the field with the keyboard#Text waiting in the other field]]
  it("brings back the text another field had, once the carried one has gone on or is added", async () => {
    const h = await setup({ files: FILES, settings: ALL });
    await h.click(lineIn(h, home(h), false));
    await h.type(field(h)!, "Later");
    await open(h, "Pack");
    await alt(h, "Left");
    expect(field(h)!.value).toBe("Pack");
    await alt(h, "Right");
    expect(owner(h)).toBe("call");
    expect(field(h)!.value).toBe("Pack");
    await alt(h, "Left");
    await h.press("Enter");
    expect(h.lines("Home").at(-1)).toBe("- [ ] Pack");
    expect(field(h)!.value).toBe("Later");
  });

  // @tg: verifies:: [[openspec:inline-add-row#Moving the field with the keyboard#In the Today panel]]
  it("works in the Today panel, whose titles don't move", async () => {
    const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05\n- [ ] b 📅 2026-12-05" }, settings: ALL });
    await h.openPanel();
    await h.click(lineIn(h, h.panelRoot, false));
    const input = () => h.$(".qx-addrow-input", h.panelRoot) as HTMLInputElement;
    await h.type(input(), "sub");
    await alt(h, "Right");
    expect(text(input().closest(".qx-task")!.querySelector(".qx-title-text"))).toBe("b");
    await h.press("Escape");
    await h.dblclick(h.$(".qx-title-text", h.panelRoot)!);
    await alt(h, "Down");
    expect(h.lines("Home").map((l) => l.slice(6, 7))).toEqual(["a", "b"]);
  });
});

describe("Tab as an indent key", () => {
  const ON = { ...ALL, tabIndents: "on", doubleClickOpensDetails: "on" } as const;
  const FILES = { Home: "- [ ] a\n- [ ] b\n- [ ] c" };
  const select = (h: Harness, task: string) => h.click(h.$(":scope > .qx-task-line", h.row(task))!);
  const tab = (h: Harness, shift = false) => h.press("Tab", { shift });

  // @tg: verifies:: [[openspec:task-operations#Tab as an indent key#Selected task]]
  it("indents and unindents the selected task", async () => {
    const h = await setup({ files: FILES, settings: ON });
    await select(h, "b");
    await tab(h);
    expect(h.lines("Home")).toEqual(["- [ ] a", "  - [ ] b", "- [ ] c"]);
    await tab(h, true);
    expect(h.lines("Home")).toEqual(["- [ ] a", "- [ ] b", "- [ ] c"]);
  });

  // @tg: verifies:: [[openspec:task-operations#Tab as an indent key#While typing]]
  it("works in a title being edited and in the add fields", async () => {
    const h = await setup({ files: FILES, settings: ON });
    await edit(h, "b", "beta");
    await tab(h);
    expect(h.lines("Home")).toEqual(["- [ ] a", "  - [ ] b", "- [ ] c"]);
    expect(document.activeElement).toBe(title(h));
    await h.press("Escape");
    await h.click(lineIn(h, h.root, false));
    await h.type(field(h)!, "Pack");
    await tab(h);
    expect(owner(h)).toBe("c");
    await tab(h, true);
    expect(owner(h)).toBeNull();
    expect(field(h)!.value).toBe("Pack");
  });

  // @tg: verifies:: [[openspec:task-operations#Tab as an indent key#Off by default]]
  it("leaves Tab to the focus while the setting is off", async () => {
    const h = await setup({ files: FILES, settings: ALL });
    await select(h, "b");
    await tab(h);
    // Into the details, which cover the board
    expect(h.detail!.contains(document.activeElement)).toBe(true);
    await h.press("Escape");
    await h.click(lineIn(h, h.root, false));
    await h.type(field(h)!, "Pack");
    await tab(h);
    expect(owner(h)).toBeNull();
    expect(h.lines("Home")).toEqual(["- [ ] a", "- [ ] b", "- [ ] c"]);
  });

  // @tg: verifies:: [[openspec:task-operations#Tab as an indent key#On some devices]]
  it("indents only on the chosen devices", async () => {
    const h = await setup({ files: FILES, settings: { ...ON, tabIndents: "desktop" } });
    await select(h, "b");
    await tab(h);
    expect(h.lines("Home")).toEqual(["- [ ] a", "  - [ ] b", "- [ ] c"]);
    const was = Platform.isMobile;
    Platform.isMobile = true;
    try {
      await tab(h, true);
      expect(h.lines("Home")).toEqual(["- [ ] a", "  - [ ] b", "- [ ] c"]);
    } finally {
      Platform.isMobile = was;
    }
  });

  // @tg: verifies:: [[openspec:task-operations#Tab as an indent key#Where Tab keeps moving the focus]]
  it("leads into open details, and leaves Tab to the focus in other fields and without a selected task", async () => {
    const h = await setup({ files: FILES, settings: { ...ON, doubleClickOpensDetails: "off" } });
    await tab(h);
    await tab(h, true);
    await select(h, "b");
    await tab(h);
    expect(h.detail!.contains(document.activeElement)).toBe(true);
    for (const el of h.$$("button, input, textarea", h.detail!)) {
      el.focus();
      await tab(h);
      expect(h.detail!.contains(document.activeElement)).toBe(true);
    }
    h.$<HTMLElement>(".qx-header .qx-search")!.focus();
    await tab(h);
    expect(h.lines("Home")).toEqual(["- [ ] a", "- [ ] b", "- [ ] c"]);
  });
});
