// @vitest-environment jsdom
// UI tests for the requirement "Details dialog" of openspec/specs/task-detail/spec.md
import { describe, expect, it } from "vitest";
import type { Harness } from "./harness";
import { settle, setup, text } from "./harness";
import { TaskDetailModal } from "#obsidian-plugin/view/modals/taskDetail";
import { MarkdownView } from "obsidian";

const NOW = "2026-12-21T10:00";
const dialog = (h: Harness) => (h.modals.at(-1) instanceof TaskDetailModal ? (h.modals.at(-1) as TaskDetailModal) : null);
const $d = (h: Harness, sel: string) => dialog(h)!.contentEl.querySelector<HTMLElement>(sel);

/** Open the Today panel and the details dialog of the task `title` from its row */
async function openDialog(files: Record<string, string>, title = "a", open = false) {
  const h = await setup({ now: NOW, open, files });
  await h.openPanel();
  await h.click(h.row(title, h.panelRoot).querySelector(".qx-task-line")!);
  expect(dialog(h)).not.toBeNull();
  return h;
}

describe("details dialog", () => {
  // @tg: verifies:: [[openspec:task-detail#Details dialog#Same content as the drawer]]
  it("shows the content of the detail drawer", async () => {
    const h = await openDialog({ Home: "- [ ] a 📅 2026-12-21\n  - [ ] s" });
    const d = dialog(h)!.contentEl;
    expect((d.querySelector(".qx-detail-list-input") as HTMLInputElement).value).toBe("Home");
    expect((d.querySelector(".qx-detail-title") as HTMLTextAreaElement).value).toBe("a");
    for (const sel of ["textarea.qx-detail-note, .qx-detail-body textarea:not(.qx-detail-title)", "input[type=date]", "input[type=time]", "select", ".qx-tag-input"]) {
      expect(d.querySelector(sel), sel).not.toBeNull();
    }
    expect(text(d.querySelector(".qx-detail-btns"))).toMatch(/Complete.*Failed.*Open file.*Delete/);
  });

  // @tg: verifies:: [[openspec:task-detail#Details dialog#Close saves]]
  it("saves the note when the dialog is closed by a click outside it", async () => {
    const h = await openDialog({ Home: "- [ ] a 📅 2026-12-21" });
    const note = [...dialog(h)!.contentEl.querySelectorAll<HTMLTextAreaElement>("textarea")].find((t) => !t.classList.contains("qx-detail-title"))!;
    await h.type(note, "remember milk");
    // Obsidian closes a modal on a click outside it
    dialog(h)!.close();
    await settle();
    expect(h.modals).toHaveLength(0);
    expect(h.store.lists[0].tasks[0].note).toEqual(["remember milk"]);
  });

  // @tg: verifies:: [[openspec:task-detail#Details dialog#Escape]]
  it("closes on Escape without switching tabs", async () => {
    const h = await openDialog({ Home: "- [ ] a 📅 2026-12-21" }, "a", true);
    const active = h.app.workspace.activeLeaf;
    (document.activeElement as HTMLElement | null)?.blur();
    await h.press("Escape", {}, dialog(h)!.contentEl.querySelector(".qx-detail")!);
    expect(h.modals).toHaveLength(0);
    expect(h.app.workspace.activeLeaf).toBe(active);
  });

  // @tg: verifies:: [[openspec:task-detail#Details dialog#Save and close with the keyboard]]
  it("saves the title and closes with Ctrl+Enter", async () => {
    const h = await openDialog({ Home: "- [ ] a 📅 2026-12-21" });
    const title = $d(h, ".qx-detail-title") as HTMLTextAreaElement;
    await h.type(title, "renamed");
    await h.press("Enter", { ctrl: true }, title);
    expect(h.modals).toHaveLength(0);
    expect(h.lines("Home")).toEqual(["- [ ] renamed 📅 2026-12-21"]);
  });

  it("saves, completes and closes with Ctrl+Shift+Enter", async () => {
    const h = await openDialog({ Home: "- [ ] a 📅 2026-12-21" });
    await h.press("Enter", { ctrl: true, shift: true }, $d(h, ".qx-detail-title")!);
    expect(h.modals).toHaveLength(0);
    expect(h.store.lists[0].tasks[0].status).toBe("x");
  });

  // @tg: verifies:: [[openspec:task-detail#Details dialog#Complete from the dialog]]
  it("completes the task with Complete and then offers Reopen, as the drawer does", async () => {
    const h = await openDialog({ Home: "- [ ] a 📅 2026-12-21" });
    await h.click(h.button("Complete", dialog(h)!.contentEl));
    expect(h.store.lists[0].tasks[0].status).toBe("x");
    expect(h.button("Reopen", dialog(h)!.contentEl)).not.toBeNull();
  });

  it("closes with Delete", async () => {
    const h = await openDialog({ Home: "- [ ] a 📅 2026-12-21\n- [ ] b 📅 2026-12-21" });
    await h.click(h.button("Delete", dialog(h)!.contentEl));
    expect(h.modals).toHaveLength(0);
    expect(h.lines("Home")).toEqual(["- [ ] b 📅 2026-12-21"]);
  });

  // @tg: verifies:: [[openspec:task-detail#Details dialog#Open file]]
  it("closes and opens the list file at the task with Open file", async () => {
    const h = await openDialog({ Home: "- [ ] x\n- [ ] a 📅 2026-12-21" });
    await h.click(h.button("Open file", dialog(h)!.contentEl));
    expect(h.modals).toHaveLength(0);
    const view = h.app.workspace.activeLeaf!.view as MarkdownView;
    expect(view.file!.path).toBe("Projects/Tasks/Home.md");
    expect(view.editor.cursor?.line).toBe(3);
  });

  // @tg: verifies:: [[openspec:task-detail#Details dialog#Task deleted elsewhere]]
  it("closes when the task's line is removed from the list file", async () => {
    const h = await openDialog({ Home: "- [ ] a 📅 2026-12-21\n- [ ] b" });
    await h.vault.modify(h.vault.getAbstractFileByPath("Projects/Tasks/Home.md") as never, "# Home\n\n- [ ] b\n");
    await h.advance(500);
    expect(h.modals).toHaveLength(0);
  });

  // @tg: verifies:: [[openspec:task-detail#Details dialog#Same task in the drawer]]
  it("shows edits in the drawer of the same task in the Quiet Tasks view", async () => {
    const h = await setup({ now: NOW, files: { Home: "- [ ] a 📅 2026-12-21" } });
    await h.click(h.row("a").querySelector(".qx-task-line")!);
    await h.openPanel();
    await h.click(h.row("a", h.panelRoot).querySelector(".qx-task-line")!);
    const tag = $d(h, ".qx-tag-input") as HTMLInputElement;
    await h.type(tag, "work");
    await h.press("Enter", {}, tag);
    expect(h.store.lists[0].tasks[0].tags).toEqual(["work"]);
    expect(text(h.detail)).toContain("#work");
    expect(text(h.row("a"))).toContain("#work");
  });

  it("does not select the task in the Quiet Tasks view", async () => {
    const h = await openDialog({ Home: "- [ ] a 📅 2026-12-21" }, "a", true);
    expect(h.ctx.selectedId).toBeNull();
    expect(h.detail).toBeNull();
  });

  it("follows the task to another list", async () => {
    const h = await openDialog({ Home: "- [ ] a 📅 2026-12-21", Work: "" });
    const list = $d(h, ".qx-detail-list-input") as HTMLInputElement;
    await h.click(list);
    await h.press("ArrowDown", {}, list);
    await h.press("Enter", {}, list);
    expect(h.lines("Work")).toEqual(["- [ ] a 📅 2026-12-21"]);
    expect(dialog(h)).not.toBeNull();
    expect(($d(h, ".qx-detail-list-input") as HTMLInputElement).value).toBe("Work");
  });
});
