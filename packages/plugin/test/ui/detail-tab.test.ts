// @vitest-environment jsdom
// UI tests for the requirement "Tab stays in the details" of openspec/specs/task-detail/spec.md
import { describe, expect, it } from "vitest";
import type { Harness } from "./harness";
import { setup, text } from "./harness";

const FILES = { Home: "- [ ] a #one\n- [ ] b #two" };
const active = () => document.activeElement as HTMLElement;
const del = (root: HTMLElement) => root.querySelector<HTMLElement>("[data-focus-key='btn:delete']")!;
/** The first control of the details ("‹ Back" is hidden only by CSS, which jsdom does not load) */
const first = (root: HTMLElement) => root.querySelector<HTMLElement>("[data-focus-key='back']")!;

async function openDrawer(h: Harness) {
  await h.click(h.row("a"));
  return h.detail as HTMLElement;
}
/** Press Tab where the focus is; whether the plugin moved the focus (jsdom does not move it by itself) */
async function tab(h: Harness, shift = false) {
  const before = active();
  await h.press("Tab", { shift });
  return active() !== before;
}

describe("Tab in the task details", () => {
  // @tg: verifies:: [[openspec:task-detail#Tab stays in the details#Tab on the last control]]
  it("goes round at both ends and leaves the browser to move between the others", async () => {
    const h = await setup({ files: FILES, settings: { defaultSection: "all" } });
    const d = await openDrawer(h);
    del(d).focus();
    await tab(h);
    expect(active()).toBe(first(d));
    await tab(h, true);
    expect(active()).toBe(del(d));
    expect(await tab(h, true)).toBe(false);
    d.querySelector<HTMLElement>("[data-focus-key='tag-input']")!.focus();
    expect(await tab(h)).toBe(false);
  });

  // @tg: verifies:: [[openspec:task-detail#Tab stays in the details#Tab after clicking a row]]
  it("enters the drawer from the board behind it and from nowhere", async () => {
    const h = await setup({ files: FILES, settings: { defaultSection: "all" } });
    const d = await openDrawer(h);
    h.$<HTMLElement>(".qx-header-add")!.focus();
    await tab(h);
    expect(active()).toBe(first(d));
    active().blur();
    expect(active()).toBe(document.body);
    await tab(h, true);
    expect(active()).toBe(del(d));
  });

  // @tg: verifies:: [[openspec:task-detail#Tab stays in the details#Tab in the details dialog]]
  it("stays in the details dialog", async () => {
    const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, open: false });
    await h.openPanel();
    await h.click(h.row("a", h.panelRoot).querySelector(".qx-task-line")!);
    const d = h.modal.contentEl.querySelector(".qx-detail") as HTMLElement;
    del(d).focus();
    await tab(h);
    expect(active()).toBe(first(d));
  });

  // @tg: verifies:: [[openspec:task-detail#Tab stays in the details#Suggestions and Escape]]
  // @tg: verifies:: [[openspec:task-detail#Tag suggestions#Escape closes the suggestions only]]
  it("keeps Escape for the suggestions and the field, then enters again", async () => {
    const h = await setup({ files: FILES, settings: { defaultSection: "all" } });
    const d = await openDrawer(h);
    const input = d.querySelector<HTMLInputElement>("[data-focus-key='tag-input']")!;
    input.focus();
    await h.type(input, "t");
    expect([...document.querySelectorAll(".suggestion-item")].map(text)).toEqual(["#two", "Add tag#t"]);
    await h.press("Escape", {}, input);
    expect(document.querySelector(".suggestion-container")).toBeNull();
    expect(h.detail).not.toBeNull();
    active().blur();
    await tab(h);
    expect(active()).toBe(first(h.detail as HTMLElement));
  });

  it("goes round inside a popover opened from the drawer", async () => {
    const h = await setup({ files: FILES, settings: { defaultSection: "all" } });
    const d = await openDrawer(h);
    await h.contextmenu(h.byText(".qx-detail button", "Complete"));
    await h.chooseMenu("Complete with note");
    const pop = document.querySelector<HTMLElement>(".qx-popover")!;
    const buttons = pop.querySelectorAll<HTMLElement>("button");
    buttons[buttons.length - 1].focus();
    await tab(h);
    expect(pop.contains(active())).toBe(true);
    expect(d.contains(active()) && !pop.contains(active())).toBe(false);
  });

  // @tg: verifies:: [[openspec:task-detail#Tab stays in the details#Tab without the drawer]]
  it("leaves Tab alone once the drawer is closed", async () => {
    const h = await setup({ files: FILES, settings: { defaultSection: "all" } });
    await openDrawer(h);
    await h.press("Escape", {}, h.root);
    expect(h.detail).toBeNull();
    h.$<HTMLElement>(".qx-header-add")!.focus();
    expect(await tab(h)).toBe(false);
  });
});
