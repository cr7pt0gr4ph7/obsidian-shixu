// @vitest-environment jsdom
// UI tests for the details of several tasks (openspec/specs/task-detail/spec.md "Batch details panel" and the
// requirements after it, task-operations "Editing several tasks at once")
import { Notice } from "obsidian";
import { describe, expect, it } from "vitest";
import type { Harness } from "./harness";
import { GOALS, settle, setup, text } from "./harness";
import { line } from "./helpers";
import { DEFAULT_LOG, flush, historyFile } from "./history";

const ALL = { defaultSection: "all", hideDoneByView: { tasks: false, plan: true, month: false } } as const;

async function select(h: Harness, ...titles: string[]) {
  await h.click(h.button("Batch"));
  for (const t of titles) await h.click(line(h.row(t)));
}
/** Select the tasks and open their details from the batch bar */
async function open(h: Harness, ...titles: string[]) {
  await select(h, ...titles);
  await h.click(h.$(".qx-batch-details")!);
  return panel(h);
}
/** The open batch details, in the place of the detail drawer */
const panel = (h: Harness) => h.$(".qx-body > .qx-batch-detail")!;
const isOpen = (h: Harness) => !!h.$(".qx-batch-detail");
const input = (h: Harness, field: string) => h.$(`[data-field="${field}"]`, panel(h)) as HTMLInputElement;
const box = (h: Harness, field: string) => input(h, field).closest<HTMLElement>(".qx-batch-field")!;
const cover = (h: Harness, field: string) => text(h.$(".qx-batch-cover", box(h, field)));
const pill = (h: Harness, label: string) => h.$$(".qx-batch-pill", panel(h)).find((p) => text(h.$(".qx-batch-pill-label", p)) === label)!;
const act = (h: Harness, el: HTMLElement, label: RegExp) => h.click(h.$$("button", el).find((b) => label.test(b.getAttribute("aria-label") ?? ""))!);
const applyButton = (h: Harness) => h.button("Apply", panel(h)) as HTMLButtonElement;
const apply = (h: Harness) => h.click(applyButton(h));
const undo = (h: Harness) => h.press("z", { ctrl: true }, h.root);
const chip = (h: Harness, label: string) => h.click(h.$$(".qx-detail-quick button", panel(h)).find((b) => text(h.$(".qx-pill-label", b)) === label)!);
async function pick(h: Harness, sel: string, typed: string, choice: string | RegExp) {
  await h.type(h.$(sel, panel(h)) as HTMLInputElement, typed);
  const items = [...document.querySelectorAll<HTMLElement>(".suggestion-container .suggestion-item")];
  await h.click(items.find((e) => (typeof choice === "string" ? text(e).includes(choice) : choice.test(text(e))))!);
}

describe("batch details panel", () => {
  // @tg: verifies:: [[openspec:task-detail#Batch details panel#Open from the batch bar]]
  it("opens from the batch bar for the selected tasks", async () => {
    const h = await setup({ files: { Home: "- [ ] a\n- [ ] b\n- [ ] c" }, settings: ALL });
    await open(h, "a", "c");
    expect(text(h.$(".qx-batch-heading", panel(h)))).toBe("Edit 2 tasks");
    expect(text(h.$(".qx-batch-names", panel(h)))).toBe("a, c");
    expect(h.modals).toHaveLength(0);
    expect(h.$(".qx-body > .qx-drawer-backdrop")).not.toBeNull();
  });

  // @tg: verifies:: [[openspec:task-detail#Batch details panel#Batch bar while the panel is open]]
  it("keeps the batch bar out of reach until it is closed", async () => {
    const h = await setup({ files: { Home: "- [ ] a\n- [ ] b" }, settings: ALL });
    await select(h, "a", "b");
    const bar = () => h.$(".qx-batchbar")!;
    expect(bar().inert).toBe(false);
    await h.click(h.$(".qx-batch-details")!);
    expect(bar().inert).toBe(true);
    await h.click(h.button("Cancel", panel(h)));
    expect(bar().inert).toBe(false);
    expect(text(bar())).toContain("2 selected");
  });

  // @tg: verifies:: [[openspec:task-detail#One details panel at a time#What now? opens]]
  it("closes when What now? opens, and stays closed after it", async () => {
    const h = await setup({ files: { Home: "- [ ] a\n- [ ] b" }, settings: ALL });
    await open(h, "a", "b");
    await h.click(h.button("What now?"));
    await settle();
    expect(h.ctx.whatNow).toBeTruthy();
    expect(isOpen(h)).toBe(false);
    await h.press("Escape", {}, h.root);
    expect(h.ctx.whatNow).toBeFalsy();
    expect(isOpen(h)).toBe(false);
  });

  // @tg: verifies:: [[openspec:task-detail#Batch details panel#Open from the menu of the selection]]
  it("opens from the menu of a selected row", async () => {
    const h = await setup({ files: { Home: "- [ ] a\n- [ ] b" }, settings: ALL });
    await select(h, "a", "b");
    await h.contextmenu(line(h.row("a")));
    await h.chooseMenu("Edit details");
    expect(text(h.$(".qx-batch-heading", panel(h)))).toBe("Edit 2 tasks");
  });

  // @tg: verifies:: [[openspec:task-detail#Batch details panel#Date buttons of the details]]
  it("shows the date buttons chosen for the task details", async () => {
    const h = await setup({ files: { Home: "- [ ] a\n- [ ] b" }, settings: { ...ALL, detailDateChips: ["tomorrow", "none"] } });
    await open(h, "a", "b");
    expect(h.$$(".qx-detail-quick .qx-pill-label", panel(h)).map(text)).toEqual(["Tomorrow", "Clear"]);
  });

  // @tg: verifies:: [[openspec:task-detail#Batch details panel#Selected task removed]]
  it("closes when none of the tasks is left", async () => {
    const h = await setup({ files: { Home: "- [ ] a\n- [ ] b" }, settings: ALL });
    await open(h, "a");
    await h.store.batchDelete([h.store.lists[0].tasks[0].id]);
    await h.advance(0);
    expect(isOpen(h)).toBe(false);
  });

  // @tg: verifies:: [[openspec:task-detail#One details panel at a time#Open while the drawer is open]]
  it("takes the place of an open drawer, whose edits are saved", async () => {
    const h = await setup({ files: { Home: "- [ ] a\n- [ ] b\n- [ ] c" }, settings: ALL });
    await select(h, "a", "b");
    await h.contextmenu(line(h.row("c")));
    await h.chooseMenu("Edit details");
    await h.type(h.$(".qx-detail textarea.qx-detail-note") as HTMLTextAreaElement, "typed");
    await h.click(h.$(".qx-batch-details")!);
    expect(h.$$(".qx-detail")).toHaveLength(1);
    expect(text(h.$(".qx-batch-names", panel(h)))).toBe("a, b");
    expect(h.file("Home")).toContain("typed");
  });

  // @tg: verifies:: [[openspec:task-detail#One details panel at a time#Another task opened]]
  it("gives its place to the drawer when a task is opened", async () => {
    const h = await setup({ files: { Home: "- [ ] a\n- [ ] b\n- [ ] c" }, settings: ALL });
    await open(h, "a", "b");
    h.ctx.selectTask(h.store.lists[0].tasks[2].id);
    await settle();
    expect(isOpen(h)).toBe(false);
    expect(h.detail).not.toBeNull();
    expect(h.ctx.batchIds.size).toBe(2);
  });

  // @tg: verifies:: [[openspec:task-detail#One details panel at a time#Switch the view]]
  it("closes when the view is switched, and stays closed", async () => {
    const h = await setup({ files: { Home: "- [ ] a\n- [ ] b" }, settings: ALL });
    await open(h, "a", "b");
    h.ctx.setSection("week");
    await settle();
    expect(isOpen(h)).toBe(false);
    h.ctx.setSection("all");
    await settle();
    expect(isOpen(h)).toBe(false);
    expect(h.ctx.batchMode).toBe(true);
    expect(h.ctx.batchIds.size).toBe(2);
  });

  // @tg: verifies:: [[openspec:task-detail#One details panel at a time#Batch mode ends]]
  it("closes when batch mode ends", async () => {
    const h = await setup({ files: { Home: "- [ ] a\n- [ ] b" }, settings: ALL });
    await open(h, "a", "b");
    await h.click(h.button("Exit batch"));
    expect(isOpen(h)).toBe(false);
  });

  // @tg: verifies:: [[openspec:task-detail#Batch details panel#Keys don't reach the board]]
  it("keeps keys pressed with nothing focused away from the board", async () => {
    const h = await setup({ files: { Home: "- [ ] a\n- [ ] b\n- [ ] c" }, settings: ALL });
    await open(h, "a", "b");
    (document.activeElement as HTMLElement | null)?.blur();
    document.body.dispatchEvent(new Event("cut", { bubbles: true, cancelable: true }));
    await h.press("w", {}, document.body);
    await h.press("ArrowDown", { alt: true }, document.body);
    expect(h.ctx.cutIds.size).toBe(0);
    expect(h.ctx.whatNow).toBeFalsy();
    expect(h.titles()).toEqual(["a", "b", "c"]);
    expect(isOpen(h)).toBe(true);
  });
});

describe("mixed fields", () => {
  // @tg: verifies:: [[openspec:task-detail#Mixed fields in the batch details#Shared and mixed values]]
  it("shows shared values and Mixed where the tasks differ", async () => {
    const h = await setup({
      files: { Home: "- [ ] a 📅 2026-12-07 ⏰ 09:00 [important::yes] [estimate::1h]\n- [ ] b 📅 2026-12-07 [estimate::2h]", Work: "- [ ] c 📅 2026-12-07 [estimate::2h]" },
      settings: ALL,
    });
    await open(h, "a", "b", "c");
    expect(input(h, "due").value).toBe("2026-12-07");
    expect(cover(h, "due")).toBe("");
    expect(cover(h, "estimate")).toBe("Mixed");
    expect(input(h, "estimate").value).toBe("");
    expect((h.$(".qx-detail-list-input", panel(h)) as HTMLInputElement).placeholder).toBe("Mixed");
    expect(h.$$(".qx-detail-pri-pills .is-on", panel(h))).toEqual([]);
    expect(applyButton(h).disabled).toBe(true);
  });

  // @tg: verifies:: [[openspec:task-detail#Mixed fields in the batch details#Untouched fields stay]]
  it("changes only the fields the user changed", async () => {
    const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-07 [estimate::1h]\n- [ ] b 📅 2026-12-09 [estimate::2h] #x" }, settings: ALL });
    await open(h, "a", "b");
    await h.change(input(h, "deadline"), "2026-12-20");
    await apply(h);
    expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-07 🗓️ 2026-12-20 [estimate::1h]", "- [ ] b #x 📅 2026-12-09 🗓️ 2026-12-20 [estimate::2h]"]);
  });

  // @tg: verifies:: [[openspec:task-detail#Mixed fields in the batch details#Remove a mixed value]]
  it("removes a mixed value from every task, and leaves it alone after all", async () => {
    const h = await setup({ files: { Home: "- [ ] a [estimate::1h]\n- [ ] b [estimate::2h]" }, settings: ALL });
    await open(h, "a", "b");
    await act(h, box(h, "estimate"), /^Remove "Estimate"/);
    expect(cover(h, "estimate")).toBe("None");
    await act(h, box(h, "estimate"), /^Leave "Estimate"/);
    expect(cover(h, "estimate")).toBe("Mixed");
    expect(applyButton(h).disabled).toBe(true);
    await act(h, box(h, "estimate"), /^Remove "Estimate"/);
    await apply(h);
    expect(h.lines("Home")).toEqual(["- [ ] a", "- [ ] b"]);
  });

  // @tg: verifies:: [[openspec:task-detail#Mixed fields in the batch details#Mixed repeat]]
  it("offers Mixed in the repeat menu as the way back", async () => {
    const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-07 🔁 every day\n- [ ] b 📅 2026-12-07" }, settings: ALL });
    await open(h, "a", "b");
    const repeat = input(h, "repeat");
    expect(repeat.value).toBe("mixed");
    await h.change(repeat, "every week");
    expect(applyButton(h).disabled).toBe(false);
    await h.change(repeat, "mixed");
    expect(applyButton(h).disabled).toBe(true);
    await h.change(repeat, "every week");
    await apply(h);
    expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-07 🔁 every week", "- [ ] b 📅 2026-12-07 🔁 every week"]);
  });
});

describe("sets of several tasks", () => {
  // @tg: verifies:: [[openspec:task-detail#Tags, goals, blockers and people of several tasks#Tags some tasks have]]
  it("counts a tag only some tasks have, and adds or removes tags without touching the others", async () => {
    const h = await setup({ files: { Home: "- [ ] a #both #one #gone\n- [ ] b #both #two" }, settings: ALL });
    await open(h, "a", "b");
    expect(h.$(".qx-batch-pill-count", pill(h, "#both"))).toBeNull();
    expect(text(h.$(".qx-batch-pill-count", pill(h, "#one")))).toBe("1/2");
    await act(h, pill(h, "#one"), /^Add "#one" to every task/);
    await act(h, pill(h, "#gone"), /^Remove "#gone" from every task/);
    const add = h.$(".qx-tag-input", panel(h)) as HTMLInputElement;
    await h.type(add, "new");
    await h.press("Enter", {}, add);
    expect(pill(h, "#new").classList).toContain("is-added");
    await apply(h);
    expect(h.lines("Home")).toEqual(["- [ ] a #both #one #new", "- [ ] b #both #two #one #new"]);
  });

  // @tg: verifies:: [[openspec:task-detail#Tags, goals, blockers and people of several tasks#Take a change back]]
  it("takes the change of a tag back", async () => {
    const h = await setup({ files: { Home: "- [ ] a #one\n- [ ] b" }, settings: ALL });
    await open(h, "a", "b");
    await act(h, pill(h, "#one"), /^Remove/);
    await act(h, pill(h, "#one"), /^Leave/);
    expect(applyButton(h).disabled).toBe(true);
    expect(pill(h, "#one").classList).toContain("is-some");
  });

  // @tg: verifies:: [[openspec:task-detail#Tags, goals, blockers and people of several tasks#Goals of several tasks]]
  it("adds one goal and removes another", async () => {
    const h = await setup({ files: { Home: "- [ ] a [goal::[[Read]]]\n- [ ] b [goal::[[Read]]] [goal::[[Run]]]", [`${GOALS}/Read.md`]: "", [`${GOALS}/Run.md`]: "", [`${GOALS}/Swim.md`]: "" }, settings: ALL });
    await open(h, "a", "b");
    expect(text(h.$(".qx-batch-pill-count", pill(h, "◎ Run")))).toBe("1/2");
    await act(h, pill(h, "◎ Read"), /^Remove/);
    await pick(h, ".qx-goal-input", "Swi", "Swim");
    await apply(h);
    expect(h.lines("Home")).toEqual(["- [ ] a [goal::[[Swim]]]", "- [ ] b [goal::[[Run]]] [goal::[[Swim]]]"]);
  });

  // @tg: verifies:: [[openspec:task-detail#Tags, goals, blockers and people of several tasks#Blockers of several tasks]]
  it("adds a blocker that can block all of them", async () => {
    const h = await setup({ files: { Home: "- [ ] a ^a1\n- [ ] b\n- [ ] invoice\n- [ ] after [blockedBy::[[Home#^a1]]]" }, settings: ALL });
    await open(h, "a", "b");
    await h.type(h.$(".qx-blocker-input", panel(h)) as HTMLInputElement, "a");
    expect([...document.querySelectorAll(".suggestion-item")].map((e) => text(e)).join()).not.toMatch(/after/);
    await pick(h, ".qx-blocker-input", "inv", "invoice");
    await apply(h);
    const id = /invoice \^(\w+)/.exec(h.file("Home")!)![1];
    expect(h.lines("Home")[0]).toContain(`[[Home#^${id}`);
    expect(h.lines("Home")[1]).toContain(`[[Home#^${id}`);
  });

  // @tg: verifies:: [[openspec:task-detail#Tags, goals, blockers and people of several tasks#People and closed tasks]]
  it("adds a person to the open tasks only, waiting since today where nobody was waited for", async () => {
    const h = await setup({ files: { Home: "- [ ] a [waiting::Bob] [since::2026-12-01]\n- [ ] b\n- [x] c ✅ 2026-12-04" }, settings: ALL });
    await h.click(h.$(".qx-done-head")!);
    await open(h, "a", "b", "c");
    const add = h.$(".qx-person-input", panel(h)) as HTMLInputElement;
    await h.type(add, "Ann");
    await apply(h);
    expect(h.lines("Home")).toEqual(["- [&] a [waiting::Bob, Ann] [since::2026-12-01]", "- [&] b [waiting::Ann] [since::2026-12-05]", "- [x] c ✅ 2026-12-04"]);
  });
});

describe("applying the batch details", () => {
  // @tg: verifies:: [[openspec:task-detail#Applying the batch details#Apply]]
  // @tg: verifies:: [[openspec:task-operations#Editing several tasks at once#One undo step and one log entry]]
  it("changes all tasks in one undo step and one log entry, and keeps batch mode", async () => {
    const h = await setup({ files: { Home: "- [ ] a\n- [ ] b 📅 2026-12-04", Work: "- [ ] c #x" }, settings: ALL });
    const before = [h.file("Home"), h.file("Work")];
    await open(h, "a", "b", "c");
    await chip(h, "Tomorrow");
    await h.type(h.$(".qx-tag-input", panel(h)) as HTMLInputElement, "trip");
    await h.click(h.$$(".qx-detail-pri-pills button", panel(h))[1]);
    await apply(h);
    expect(isOpen(h)).toBe(false);
    expect(h.ctx.batchMode).toBe(true);
    expect(h.ctx.batchIds.size).toBe(3);
    expect(h.notices.at(-1)).toBe("Changed 3 tasks");
    expect(h.lines("Home")[0]).toBe("- [ ] a #trip 📅 2026-12-06 [important::yes]");
    expect(h.lines("Work")[0]).toBe("- [ ] c #x #trip 📅 2026-12-06 [important::yes]");
    await flush(h);
    const log = historyFile(h, DEFAULT_LOG) ?? "";
    expect(log).toContain("edit 3 tasks");
    expect(log.match(/ edit /g)).toHaveLength(1);
    await undo(h);
    expect([h.file("Home"), h.file("Work")]).toEqual(before);
    expect(h.$(".qx-undo-btn")).toBeNull();
  });

  // @tg: verifies:: [[openspec:task-detail#Applying the batch details#Cancel]]
  it("changes nothing when cancelled and keeps the selection", async () => {
    const h = await setup({ files: { Home: "- [ ] a\n- [ ] b" }, settings: ALL });
    await open(h, "a", "b");
    await h.change(input(h, "due"), "2026-12-20");
    await h.click(h.button("Cancel", panel(h)));
    expect(isOpen(h)).toBe(false);
    expect(h.lines("Home")).toEqual(["- [ ] a", "- [ ] b"]);
    expect(h.ctx.batchMode).toBe(true);
    expect(h.ctx.batchIds.size).toBe(2);
  });

  // @tg: verifies:: [[openspec:task-detail#Applying the batch details#Close with the backdrop or Escape]]
  // @tg: verifies:: [[openspec:task-rows#Leaving batch mode#Batch mode outlasts the batch details]]
  // @tg: verifies:: [[openspec:main-view#Escape key#Escape closes the batch details before leaving batch mode]]
  it.each(["backdrop", "Escape"])("closes without a change with the %s, and keeps batch mode", async (how) => {
    const h = await setup({ files: { Home: "- [ ] a\n- [ ] b" }, settings: ALL });
    await open(h, "a", "b");
    await h.change(input(h, "due"), "2026-12-20");
    if (how === "backdrop") await h.click(h.$(".qx-drawer-backdrop")!);
    else {
      (document.activeElement as HTMLElement | null)?.blur();
      await h.press("Escape", {}, document.body);
    }
    expect(isOpen(h)).toBe(false);
    expect(h.lines("Home")).toEqual(["- [ ] a", "- [ ] b"]);
    expect(h.ctx.batchMode).toBe(true);
    expect(h.ctx.batchIds.size).toBe(2);
    await h.press("Escape", {}, h.root);
    expect(h.ctx.batchMode).toBe(false);
  });

  // @tg: verifies:: [[openspec:task-detail#Applying the batch details#Apply with the keyboard]]
  it("applies with Ctrl+Enter, taking the value being typed", async () => {
    const h = await setup({ files: { Home: "- [ ] a\n- [ ] b" }, settings: ALL });
    await open(h, "a", "b");
    const est = input(h, "estimate");
    est.focus();
    est.value = "30m";
    est.addEventListener("blur", () => est.dispatchEvent(new Event("change", { bubbles: true })), { once: true });
    await h.press("Enter", { ctrl: true }, est);
    expect(h.lines("Home")).toEqual(["- [ ] a [estimate::30m]", "- [ ] b [estimate::30m]"]);
  });

  it("applies when the view's Scope hands Ctrl+Enter on, but not with Shift", async () => {
    const h = await setup({ files: { Home: "- [ ] a\n- [ ] b" }, settings: ALL });
    await open(h, "a", "b");
    await h.change(input(h, "due"), "2026-12-20");
    h.ctx.detailSaveAndClose!(true);
    await settle();
    expect(isOpen(h)).toBe(true);
    h.ctx.detailSaveAndClose!(false);
    await settle();
    expect(isOpen(h)).toBe(false);
    expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-20", "- [ ] b 📅 2026-12-20"]);
  });

  // @tg: verifies:: [[openspec:task-detail#Applying the batch details#Invalid length]]
  it("rejects a length it can't read", async () => {
    const h = await setup({ files: { Home: "- [ ] a [estimate::1h]\n- [ ] b [estimate::1h]" }, settings: ALL });
    await open(h, "a", "b");
    await h.change(input(h, "estimate"), "soon");
    expect(h.notices).toHaveLength(1);
    expect(input(h, "estimate").value).toBe("1h");
    expect(applyButton(h).disabled).toBe(true);
  });
});

describe("rules of single edits", () => {
  // @tg: verifies:: [[openspec:task-operations#Editing several tasks at once#Postponed count per task]]
  it("counts the postponed days of each task on its own", async () => {
    const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-06 [postponed::2]\n- [ ] b 📅 2026-12-09\n- [ ] c 📅 2026-12-20 [postponed::4]" }, settings: ALL });
    await open(h, "a", "b", "c");
    await h.change(input(h, "due"), "2026-12-10");
    await apply(h);
    expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-10 [postponed::6]", "- [ ] b 📅 2026-12-10 [postponed::1]", "- [ ] c 📅 2026-12-10 [postponed::4]"]);
  });

  // @tg: verifies:: [[openspec:task-operations#Editing several tasks at once#Clear the dates]]
  it("clears start date, date and postponed count with Clear, and keeps the deadline", async () => {
    const h = await setup({ files: { Home: "- [ ] a 🛫 2026-12-06 📅 2026-12-08 🗓️ 2026-12-20 [postponed::2]\n- [ ] b 📅 2026-12-09" }, settings: ALL });
    await open(h, "a", "b");
    await chip(h, "Clear");
    await apply(h);
    expect(h.lines("Home")).toEqual(["- [ ] a 🗓️ 2026-12-20", "- [ ] b"]);
  });

  it("removes template placeholders with the value they stand for, and keeps the others", async () => {
    const h = await setup({ files: { Home: "- [ ] a 📅 {{day}} ⏰ {{time}}\n- [ ] b 📅 2026-12-09" }, settings: ALL });
    await open(h, "a", "b");
    await chip(h, "Clear");
    await apply(h);
    expect(h.lines("Home")).toEqual(["- [ ] a ⏰ {{time}}", "- [ ] b"]);
  });

  // @tg: verifies:: [[openspec:task-operations#Editing several tasks at once#Start date without a date]]
  it("gives a task without a date the start date as its date", async () => {
    const h = await setup({ files: { Home: "- [ ] a\n- [ ] b 📅 2026-12-09" }, settings: ALL });
    await open(h, "a", "b");
    await h.change(input(h, "startDate"), "2026-12-07");
    await apply(h);
    expect(h.lines("Home")).toEqual(["- [ ] a 🛫 2026-12-07 📅 2026-12-07", "- [ ] b 🛫 2026-12-07 📅 2026-12-09"]);
  });

  // @tg: verifies:: [[openspec:task-operations#Editing several tasks at once#Move to a list with blockers]]
  it("moves tasks with their subtasks, skips those in the list and keeps links to them", async () => {
    const h = await setup({ files: { Home: "- [ ] a ^a1\n  - [ ] s\n- [ ] b [blockedBy::[[Home#^a1]]]", Work: "- [ ] w" }, settings: ALL });
    await h.click(h.$(".qx-chevron", h.row("a"))!);
    await open(h, "a", "s", "w");
    const list = h.$(".qx-detail-list-input", panel(h)) as HTMLInputElement;
    list.focus();
    await h.type(list, "Work");
    await h.click(document.querySelector(".suggestion-container .suggestion-item")!);
    await apply(h);
    expect(h.lines("Work")).toEqual(["- [ ] w", "- [ ] a ^a1", "  - [ ] s"]);
    expect(h.lines("Home")).toEqual(["- [ ] b [blockedBy::[[Work#^a1]]]"]);
    expect(h.notices.at(-1)).toMatch(/^Changed \d tasks?$/);
  });

  // @tg: verifies:: [[openspec:task-operations#Editing several tasks at once#Nothing to change]]
  it("reports no tasks and adds no undo step when every task has the value", async () => {
    const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-06\n- [ ] b 📅 2026-12-06" }, settings: ALL });
    await open(h, "a", "b");
    await chip(h, "Tomorrow");
    await apply(h);
    expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-06", "- [ ] b 📅 2026-12-06"]);
    expect(h.$(".qx-undo-btn")).toBeNull();
  });
});

describe("returning to discarded changes", () => {
  const AB = { files: { Home: "- [ ] a\n- [ ] b\n- [ ] c" }, settings: ALL };
  const DISCARDED = "Changes discarded. Click to return to dialog";
  /** The notice about discarded changes that is still shown */
  const discarded = () => Notice.instances.filter((n) => !n.hidden && n.message === DISCARDED);
  const goBack = async (h: Harness) => {
    await h.click(discarded()[0].messageEl!.querySelector("a")!);
    await settle();
  };
  const cancel = (h: Harness) => h.click(h.button("Cancel", panel(h)));

  // @tg: verifies:: [[openspec:task-detail#Returning to discarded batch changes#Return to the changes]]
  it("opens again with everything that was entered, which can then be applied", async () => {
    const h = await setup(AB);
    await open(h, "a", "b");
    await h.change(input(h, "due"), "2026-12-20");
    await h.click(h.$$(".qx-detail-pri-pills button", panel(h))[0]);
    await h.type(input(h, "tags"), "trip");
    await h.press("Enter", {}, input(h, "tags"));
    await cancel(h);
    expect(discarded()).toHaveLength(1);
    await goBack(h);
    expect(discarded()).toHaveLength(0);
    expect(text(h.$(".qx-batch-names", panel(h)))).toBe("a, b");
    expect(input(h, "due").value).toBe("2026-12-20");
    expect(pill(h, "#trip")).toBeTruthy();
    expect(h.lines("Home")).toEqual(["- [ ] a", "- [ ] b", "- [ ] c"]);
    await apply(h);
    await settle();
    for (const l of h.lines("Home").slice(0, 2)) {
      expect(l).toContain("2026-12-20");
      expect(l).toContain("#trip");
      expect(l).toContain("[important::yes]");
    }
    expect(h.lines("Home")[2]).toBe("- [ ] c");
    expect(discarded()).toHaveLength(0);
  });

  // @tg: verifies:: [[openspec:task-detail#Returning to discarded batch changes#Nothing entered]]
  it("shows no notice when nothing was entered", async () => {
    const h = await setup(AB);
    await open(h, "a", "b");
    await cancel(h);
    expect(discarded()).toHaveLength(0);
  });

  it("keeps what was entered when the view is built anew", async () => {
    const h = await setup(AB);
    await open(h, "a", "b");
    await h.change(input(h, "due"), "2026-12-20");
    await h.view.remount();
    await settle();
    expect(discarded()).toHaveLength(0);
    expect(input(h, "due").value).toBe("2026-12-20");
  });

  // @tg: verifies:: [[openspec:task-detail#Returning to discarded batch changes#Typed text comes back]]
  it("brings back text that was typed but not entered", async () => {
    const h = await setup(AB);
    await open(h, "a", "b");
    await h.type(input(h, "tags"), "wor");
    await h.click(h.$(".qx-drawer-backdrop")!);
    await goBack(h);
    expect(input(h, "tags").value).toBe("wor");
  });

  // @tg: verifies:: [[openspec:task-detail#Returning to discarded batch changes#Return after batch mode ended in another view]]
  it("returns to the view and the batch mode it was closed in", async () => {
    const h = await setup(AB);
    await open(h, "a", "b");
    await h.change(input(h, "due"), "2026-12-20");
    await h.click(h.button("Exit batch"));
    h.ctx.setSection("week");
    await settle();
    await goBack(h);
    expect(h.ctx.section).toBe("all");
    expect(h.ctx.batchMode).toBe(true);
    expect(h.ctx.batchIds.size).toBe(2);
    expect(input(h, "due").value).toBe("2026-12-20");
  });

  it.each(["drawer", "What now?"])("takes the place back from the %s", async (what) => {
    const h = await setup(AB);
    await open(h, "a", "b");
    await h.change(input(h, "due"), "2026-12-20");
    if (what === "drawer") h.ctx.selectTask(h.store.lists[0].tasks[2].id);
    else await h.click(h.button("What now?"));
    await settle();
    expect(isOpen(h)).toBe(false);
    await goBack(h);
    expect(h.ctx.whatNow).toBeFalsy();
    expect(h.$$(".qx-detail")).toHaveLength(1);
    expect(input(h, "due").value).toBe("2026-12-20");
  });

  // @tg: verifies:: [[openspec:task-detail#Returning to discarded batch changes#Other batch details open]]
  it("forgets the changes when batch details are opened anew", async () => {
    const h = await setup(AB);
    await open(h, "a", "b");
    await h.change(input(h, "due"), "2026-12-20");
    await cancel(h);
    await h.click(h.$(".qx-batch-details")!);
    expect(discarded()).toHaveLength(0);
    expect(input(h, "due").value).toBe("");
  });
});
