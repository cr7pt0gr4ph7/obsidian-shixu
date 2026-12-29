// @vitest-environment jsdom
// UI tests for switching the preview chips of quick add off: openspec/specs/quick-add-parsing/spec.md, "Switching chips off"
import { describe, expect, it } from "vitest";
import type { Harness } from "./harness";
import { setup, text } from "./harness";

const boot = (files: Record<string, string>) => setup({ files, settings: { defaultSection: "all", quickAddLanguages: ["zh", "en"] } });
const all = (h: Harness, root: ParentNode = h.root) => [...root.querySelectorAll<HTMLElement>(".qx-smart-chip")];
/** The chips, those that are off with a `-` in front */
const chips = (h: Harness, root?: ParentNode) => all(h, root).map((c) => (c.classList.contains("is-off") ? "-" : "") + text(c));
const click = (h: Harness, label: string, root?: ParentNode) => h.click(all(h, root).find((c) => text(c).includes(label))!);

describe("switching preview chips off", () => {
  async function editTitle() {
    const h = await boot({ Home: "- [ ] Call Anna #work" });
    await h.dblclick(h.$(".qx-title-text", h.row("Call Anna"))!);
    return { h, input: h.$(".qx-inline-edit") as HTMLInputElement };
  }

  // @tg: verifies:: [[openspec:quick-add-parsing#Switching chips off#Chip switched off and on again]]
  it("strikes a chip through and offers it again when the pointer comes back", async () => {
    const { h, input } = await editTitle();
    await h.type(input, "Call Anna tomorrow #phone");
    const chip = all(h)[0];
    expect(chip.querySelector(".is-check")).toBeNull();
    await click(h, "Tomorrow");
    expect(chips(h)).toEqual(["-📅 Tomorrow", "#phone"]);
    expect(chip.getAttribute("aria-pressed")).toBe("false");
    expect(chip.classList.contains("is-fresh")).toBe(true);
    chip.dispatchEvent(new Event("pointerleave"));
    await h.advance(0);
    expect(chip.classList.contains("is-fresh")).toBe(false);
    expect(chip.querySelector(".is-check")).toBeTruthy();
    await click(h, "Tomorrow");
    expect(chips(h)).toEqual(["📅 Tomorrow", "#phone"]);
    // The row's own click would open the details
    expect(h.ctx.selectedId).toBeNull();
  });

  // @tg: verifies:: [[openspec:quick-add-parsing#Switching chips off#Saved without the chip]]
  it("keeps the words of a chip that is off in the title", async () => {
    const { h, input } = await editTitle();
    await h.type(input, "Call Anna tomorrow #phone");
    await click(h, "Tomorrow");
    await h.press("Enter", {}, input);
    expect(h.lines("Home")).toEqual(["- [ ] Call Anna tomorrow #work #phone"]);
  });

  // @tg: verifies:: [[openspec:quick-add-parsing#Switching chips off#Remembered while typing]]
  it("remembers the kind of a value while the text changes, and nothing after Escape", async () => {
    const { h, input } = await editTitle();
    await h.type(input, "Call Anna tomorrow #phone #home");
    await click(h, "Tomorrow");
    await click(h, "#phone");
    await h.type(input, "Call Anna #home");
    expect(chips(h)).toEqual(["#home"]);
    await h.type(input, "Call Anna today #home #phone");
    expect(chips(h)).toEqual(["-📅 Today", "#home", "-#phone"]);
    await h.press("Escape", {}, input);
    await h.dblclick(h.$(".qx-title-text", h.row("Call Anna"))!);
    await h.type(h.$(".qx-inline-edit") as HTMLInputElement, "Call Anna today #phone");
    expect(chips(h)).toEqual(["📅 Today", "#phone"]);
  });

  // @tg: verifies:: [[openspec:quick-add-parsing#Switching chips off]]
  it("works in the field of \"Move to new task\"", async () => {
    const h = await boot({ Home: "- [ ] Plan trip\n  - [ ] Book hotel" });
    await h.ctx.moveToNewTask(h.store.lists[0].tasks[0].children[0].id);
    const input = h.$(".qx-newtask-input") as HTMLInputElement;
    await h.type(input, "Hotel tomorrow #travel");
    await click(h, "#travel");
    await h.press("Enter", {}, input);
    expect(h.store.lists[0].tasks[1]).toMatchObject({ title: "Hotel travel", due: "2026-12-06", tags: [] });
  });

  // @tg: verifies:: [[openspec:inline-add-row#Add subtask line#Chip switched off]]
  it("works in the Add subtask field for one subtask", async () => {
    const h = await boot({ Home: "- [ ] P\n  - [ ] A" });
    await h.click(h.$(".qx-chevron", h.row("P"))!);
    await h.click(h.$("button.qx-addrow-sub")!);
    const input = h.$(".qx-addrow-sub .qx-addrow-input") as HTMLInputElement;
    await h.type(input, "Read #a");
    await click(h, "#a");
    expect(chips(h)).toEqual(["-#a"]);
    await h.press("Enter", {}, input);
    expect(h.lines("Home").at(-1)).toBe("  - [ ] Read a");
    expect(h.store.lists[0].tasks[0].children[1].tags).toEqual([]);
    await h.type(input, "Write #a");
    expect(chips(h)).toEqual(["#a"]);
  });

  // @tg: verifies:: [[openspec:inline-add-row#Live preview in the field#Chip switched off for one task]]
  it("works in the add field for one task", async () => {
    const h = await boot({ Home: "" });
    await h.click(h.$("button.qx-addrow")!);
    const input = h.$(".qx-addrow-input") as HTMLInputElement;
    await h.type(input, "Read today #a");
    await click(h, "Today");
    await h.press("Enter", {}, input);
    await h.type(input, "Write today");
    expect(chips(h)).toEqual(["📅 Today"]);
    await h.press("Enter", {}, input);
    expect(h.lines("Home")).toEqual(["- [ ] Read today #a", "- [ ] Write 📅 2026-12-05"]);
  });

  // @tg: verifies:: [[openspec:inline-add-row#Handing over to the dialog#Chips switched off]]
  // @tg: verifies:: [[openspec:new-task-dialog#Keep open#Chips are on for the next task]]
  it("hands over to the dialog, where they are on again for the next task", async () => {
    const h = await boot({ Home: "" });
    await h.click(h.$("button.qx-addrow")!);
    const input = h.$(".qx-addrow-input") as HTMLInputElement;
    await h.type(input, "Read today #a");
    await click(h, "Today");
    await h.press("Enter", { alt: true }, input);
    await h.advance(30);
    const m = h.modal.contentEl;
    expect(chips(h, m)).toEqual(["-📅 Today", "#a"]);
    await h.click(m.querySelector(".qx-add-keep-open")!);
    await h.click(h.button("Create task", m));
    expect(h.lines("Home")).toEqual(["- [ ] Read today #a"]);
    await h.type(m.querySelector(".qx-add-title-inp") as HTMLInputElement, "Write today");
    expect(chips(h, m)).toEqual(["📅 Today"]);
  });
});
