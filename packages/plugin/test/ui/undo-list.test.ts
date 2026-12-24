// @vitest-environment jsdom
// UI tests for the list of recent actions at the "Undo" button (openspec/specs/task-operations/spec.md)
import { describe, expect, it } from "vitest";
import type { Harness, SetupOptions } from "./harness";
import { settle, setup, TASKS, text } from "./harness";
import { UNDO_LIST_CLOSE_MS, UNDO_LIST_OPEN_MS } from "#obsidian-plugin/view/header/undoList";

const button = (h: Harness) => h.$(".qx-undo-btn", h.header)!;
const list = (h: Harness) => h.$(".qx-undo-list");
const entries = (h: Harness) => h.$$(".qx-undo-item").map((b) => text(b));
const entry = (h: Harness, label: string) => h.$$(".qx-undo-item").find((b) => text(b) === label)!;

/** Move a pointer onto (`pointerenter`) or off (`pointerleave`) an element */
function pointer(el: Element, type: "pointerenter" | "pointerleave", pointerType = "mouse") {
  const ev = new Event(type);
  Object.defineProperty(ev, "pointerType", { value: pointerType });
  el.dispatchEvent(ev);
}

async function hoverUndo(h: Harness) {
  pointer(button(h), "pointerenter");
  await h.advance(UNDO_LIST_OPEN_MS);
}

/** A view on "All" where the tasks `titles` were completed in this order */
async function completed(titles: string[], options: SetupOptions = {}) {
  const h = await setup({ files: { Home: titles.map((t) => `- [ ] ${t}`).join("\n") }, settings: { defaultSection: "all" }, ...options });
  for (const t of titles) await h.click(h.$(".qx-circle", h.row(t))!);
  return h;
}

const open = (h: Harness) => h.lines("Home").filter((l) => l.startsWith("- [ ]"));

describe("list of recent actions at the Undo button", () => {
  // @tg: verifies:: [[openspec:task-operations#List of recent actions at the Undo button#Hover]]
  it("lists the last actions, newest first, when the mouse rests on Undo", async () => {
    const h = await completed(["a", "b", "c"]);
    pointer(button(h), "pointerenter");
    await h.advance(UNDO_LIST_OPEN_MS - 50);
    expect(list(h)).toBeNull();
    await h.advance(50);
    expect(entries(h)).toEqual(['Complete "c"', 'Complete "b"', 'Complete "a"']);
    expect(text(h.$(".qx-undo-list-head"))).toBe("Recent actions");
    expect(text(h.$(".qx-undo-activity"))).toBe("Undo other actions in Activity");
    expect(button(h).getAttribute("aria-expanded")).toBe("true");
    expect(button(h).getAttribute("data-tooltip-position")).toBe("top");
  });

  it("opens nothing when the mouse only crosses the button, or clicks it at once", async () => {
    const h = await completed(["a", "b"]);
    pointer(button(h), "pointerenter");
    await h.advance(UNDO_LIST_OPEN_MS - 50);
    pointer(button(h), "pointerleave");
    await h.advance(1000);
    expect(list(h)).toBeNull();
    pointer(button(h), "pointerenter");
    button(h).dispatchEvent(new Event("pointerdown", { bubbles: true }));
    await h.click(button(h));
    await h.advance(1000);
    expect(list(h)).toBeNull();
    expect(open(h)).toEqual(["- [ ] b"]);
  });

  // @tg: verifies:: [[openspec:task-operations#List of recent actions at the Undo button#At most five actions]]
  it("lists at most five actions", async () => {
    const h = await completed(["a", "b", "c", "d", "e", "f", "g"]);
    await hoverUndo(h);
    expect(entries(h)).toEqual(["g", "f", "e", "d", "c"].map((t) => `Complete "${t}"`));
  });

  // @tg: verifies:: [[openspec:task-operations#List of recent actions at the Undo button#Undo several actions]]
  it("undoes the chosen action and the newer ones, with one notice", async () => {
    const h = await completed(["a", "b", "c"]);
    await hoverUndo(h);
    pointer(entry(h, 'Complete "b"'), "pointerenter");
    await settle();
    expect(h.$$(".qx-undo-item.is-marked").map((b) => text(b))).toEqual(['Complete "c"', 'Complete "b"']);
    expect(text(h.$(".qx-undo-list-head"))).toBe("Undo the last 2 actions");
    const before = h.notices.length;
    await h.click(entry(h, 'Complete "b"'));
    expect(open(h)).toEqual(["- [ ] b", "- [ ] c"]);
    expect(h.notices.slice(before)).toEqual(["Undid 2 actions"]);
    expect(list(h)).toBeNull();
    await hoverUndo(h);
    expect(entries(h)).toEqual(['Complete "a"']);
    await h.click(entry(h, 'Complete "a"'));
    expect(h.notices.at(-1)).toBe('Undone: complete "a"');
    expect(h.$(".qx-undo-btn")).toBeNull();
    expect(list(h)).toBeNull();
  });

  it("follows the steps left while the button is clicked with the list open", async () => {
    const h = await completed(["a", "b"]);
    await hoverUndo(h);
    await h.click(button(h));
    expect(entries(h)).toEqual(['Complete "a"']);
    expect(open(h)).toEqual(["- [ ] b"]);
  });

  // @tg: verifies:: [[openspec:task-operations#List of recent actions at the Undo button#Long press]]
  it("opens on a long press without undoing", async () => {
    const h = await completed(["a"], { coarse: true });
    await h.touch(button(h), { x: 10, y: 10 }, { x: 10, y: 10 }, 600);
    expect(entries(h)).toEqual(['Complete "a"']);
    expect(open(h)).toEqual([]);
    // A tap elsewhere closes it
    h.root.dispatchEvent(new Event("pointerdown", { bubbles: true }));
    await settle();
    expect(list(h)).toBeNull();
  });

  // @tg: verifies:: [[openspec:task-operations#List of recent actions at the Undo button#Tap on a touch device]]
  it("undoes on a tap and opens no list", async () => {
    const h = await completed(["a", "b"], { coarse: true });
    pointer(button(h), "pointerenter", "touch");
    await h.touch(button(h), { x: 10, y: 10 });
    pointer(button(h), "pointerleave", "touch");
    await h.click(button(h));
    await h.advance(1000);
    expect(open(h)).toEqual(["- [ ] b"]);
    expect(list(h)).toBeNull();
  });

  // @tg: verifies:: [[openspec:task-operations#List of recent actions at the Undo button#Pointer leaves]]
  it("stays open while the pointer moves into it and closes after it left", async () => {
    const h = await completed(["a"]);
    await hoverUndo(h);
    pointer(button(h), "pointerleave");
    await h.advance(UNDO_LIST_CLOSE_MS - 50);
    pointer(list(h)!, "pointerenter");
    await h.advance(1000);
    expect(list(h)).not.toBeNull();
    pointer(list(h)!, "pointerleave");
    await h.advance(UNDO_LIST_CLOSE_MS);
    expect(list(h)).toBeNull();
  });

  // @tg: verifies:: [[openspec:task-operations#List of recent actions at the Undo button#Keyboard]]
  it("opens with ↓, moves with the arrow keys and closes with Escape, which does nothing else", async () => {
    const h = await completed(["a", "b"], { files: { Home: "- [ ] a\n- [ ] b\n- [ ] c" } });
    await h.click(h.row("c").querySelector(".qx-task-line")!);
    expect(h.detail).not.toBeNull();
    const selected = h.view.ctx.selectedId;
    button(h).focus();
    await h.press("ArrowDown", {}, button(h));
    expect(document.activeElement).toBe(entry(h, 'Complete "b"'));
    await h.press("ArrowDown", {}, document.activeElement!);
    expect(document.activeElement).toBe(entry(h, 'Complete "a"'));
    expect(text(h.$(".qx-undo-list-head"))).toBe("Undo the last 2 actions");
    await h.press("Escape", {}, document.activeElement!);
    expect(list(h)).toBeNull();
    expect(document.activeElement).toBe(button(h));
    expect(h.view.ctx.selectedId).toBe(selected);
    expect(h.detail).not.toBeNull();
    expect(open(h)).toEqual(["- [ ] c"]);
  });

  // @tg: verifies:: [[openspec:task-operations#List of recent actions at the Undo button#Open Activity]]
  it("opens Activity from the link, which Activity itself does not show", async () => {
    const h = await completed(["a"]);
    await hoverUndo(h);
    await h.click(h.$(".qx-undo-activity")!);
    expect(h.view.ctx.section).toBe("activity");
    expect(open(h)).toEqual([]);
    expect(list(h)).toBeNull();
    await hoverUndo(h);
    expect(entries(h)).toEqual(['Complete "a"']);
    expect(h.$(".qx-undo-activity")).toBeNull();
  });

  // @tg: verifies:: [[openspec:task-operations#List of recent actions at the Undo button#One of the actions cannot be undone]]
  it("stops at an action that cannot be undone and keeps it", async () => {
    const h = await setup({ files: { Home: "- [ ] a", Work: "- [ ] b" }, settings: { defaultSection: "all" } });
    for (const t of ["a", "b"]) await h.click(h.$(".qx-circle", h.row(t))!);
    await h.advance(2000);
    await hoverUndo(h);
    const vault = h.app.vault as unknown as { modify(file: { path: string }, text: string): Promise<void> };
    const modify = vault.modify;
    vault.modify = async function (file, content) {
      if (file.path === `${TASKS}/Home.md`) throw new Error("read-only");
      return modify.call(this, file, content);
    };
    await h.click(entry(h, 'Complete "a"'));
    expect(h.lines("Work")).toEqual(["- [ ] b"]);
    expect(open(h)).toEqual([]);
    expect(h.notices).toContain('Couldn\'t undo: complete "a". Nothing was lost; you can try again.');
    expect(h.notices).toContain('Undone: complete "b"');
    expect(h.store.lastUndoLabel).toBe('complete "a"');
  });

  it("undoes nothing for a step that is gone by now", async () => {
    const h = await completed(["a", "b"]);
    const [newest] = h.store.recentUndoSteps(1);
    await h.store.undo();
    expect(await h.store.undoThrough(newest)).toEqual([]);
    expect(open(h)).toEqual(["- [ ] b"]);
  });
});
