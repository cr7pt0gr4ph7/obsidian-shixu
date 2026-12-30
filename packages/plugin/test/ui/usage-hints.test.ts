// @vitest-environment jsdom
// UI tests for openspec/specs/usage-hints/spec.md and the usage hint settings in openspec/specs/settings/spec.md
import { describe, expect, it } from "vitest";
import type { Harness } from "./harness";
import { setup, text } from "./harness";
import { line } from "./helpers";

const ALL = { defaultSection: "all" as const };
/** The hint card shown in the view, if any */
const card = (h: Harness) => h.$(".qx-hint-in-view .qx-hint-card");
const dialogCard = (h: Harness) => h.modal.modalEl.querySelector<HTMLElement>(".qx-hint-card");

/** Choose an item of a task's menu */
async function menu(h: Harness, title: string, ...path: string[]) {
  await h.contextmenu(line(h.row(title)));
  await h.chooseMenu(...path);
}

/** Move three tasks to tomorrow one after the other, from their menus */
async function threeTomorrows(h: Harness, titles = ["a", "b", "c"]) {
  for (const t of titles) await menu(h, t, "Move to tomorrow");
}

const THREE = { Home: "- [ ] a\n- [ ] b\n- [ ] c\n- [ ] d" };

/** The plugin's settings tab, attached to the document */
function settingsTab(h: Harness) {
  const tab = h.app.__settingTabs[0];
  document.body.appendChild(tab.containerEl);
  tab.hide();
  tab.display();
  const row = [...tab.containerEl.querySelectorAll<HTMLElement>(".setting-item")].find((x) => text(x.querySelector(".setting-item-name")) === "Usage hints");
  if (!row) throw new Error('No setting "Usage hints"');
  return {
    row,
    toggle: row.querySelector("input[type=checkbox]") as HTMLInputElement,
    reset: row.querySelector("button") as HTMLButtonElement,
  };
}

describe("usage hints", () => {
  describe("batch actions hint", () => {
    // @tg: verifies:: [[openspec:usage-hints#Batch actions hint#Three reschedules in a row]]
    it("points to Batch after three tasks were moved to tomorrow one by one", async () => {
      const h = await setup({ files: THREE, settings: ALL });
      await threeTomorrows(h, ["a", "b"]);
      expect(card(h)).toBeNull();
      await menu(h, "c", "Move to tomorrow");
      expect(text(card(h)!.querySelector(".qx-hint-text"))).toBe(
        "Tip: to apply “Tomorrow” to several tasks at once, click “Batch” in the header, select the tasks and choose the action once."
      );
      expect([...card(h)!.querySelectorAll("button")].map(text)).toEqual(["Show me", "Don't show again", "Got it", ""]);
    });

    // @tg: verifies:: [[openspec:usage-hints#Batch actions hint#Batch users see it too]]
    it("shows the batch hint also to a user who completed two tasks at once in batch mode", async () => {
      const h = await setup({ files: { Home: "- [ ] x\n- [ ] y\n- [ ] a\n- [ ] b\n- [ ] c" }, settings: ALL });
      await h.click(h.button("Batch"));
      await h.click(line(h.row("x")));
      await h.click(line(h.row("y")));
      await h.click(h.button("Complete", h.$(".qx-batchbar")!));
      await threeTomorrows(h);
      expect(card(h)?.dataset.hintId).toBe("batch-actions");
    });

    // @tg: verifies:: [[openspec:usage-hints#Batch actions hint#Batch users see it too]]
    it("ignores a batch hint retired as known by an earlier version", async () => {
      const h = await setup({ files: THREE, settings: { ...ALL, hints: { enabled: true, state: { "batch-actions": { disabled: "known" } } } } });
      await threeTomorrows(h);
      expect(card(h)?.dataset.hintId).toBe("batch-actions");
    });

    // @tg: verifies:: [[openspec:usage-hints#Batch actions hint#Deletes from the context menu]]
    it("names Delete after three tasks were deleted from their menus", async () => {
      const h = await setup({ files: THREE, settings: ALL });
      for (const t of ["a", "b", "c"]) await menu(h, t, "Delete");
      expect(text(card(h)!.querySelector(".qx-hint-text"))).toBe(
        "Tip: to apply “Delete” to several tasks at once, click “Batch” in the header, select the tasks and choose the action once."
      );
    });

    // @tg: verifies:: [[openspec:usage-hints#Batch actions hint#Moves by dragging]]
    it("names the list after three tasks were dragged onto it", async () => {
      const h = await setup({ files: { ...THREE, Work: "" }, settings: ALL });
      for (const t of ["a", "b", "c"]) await h.drag(h.row(t), h.railItem("Work"));
      expect(text(card(h))).toContain("“Move to Work”");
    });

    // @tg: verifies:: [[openspec:usage-hints#Batch actions hint#Reschedules in the timeline]]
    it("names Tomorrow after three tasks were dragged onto it in the timeline", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05\n- [ ] b 📅 2026-12-05\n- [ ] c 📅 2026-12-05" }, settings: { defaultSection: "day", dayLayout: "board", daySpan: 3 } });
      for (const t of ["a", "b", "c"]) {
        const chip = h.$$(".qx-tlb-chip").find((el) => text(el.querySelector(".qx-tlb-title")) === t)!;
        await h.drag(chip, h.$(".qx-tlb-strip-day[data-date='2026-12-06']")!);
      }
      expect(text(card(h))).toContain("Tomorrow");
    });

    // @tg: verifies:: [[openspec:usage-hints#Batch actions hint#Different changes don't count]]
    it("doesn't count different changes", async () => {
      const h = await setup({ files: { ...THREE, Work: "", Errands: "" }, settings: ALL });
      for (const [title, list] of [["a", "Work"], ["b", "Errands"], ["c", "Work"]]) {
        await h.contextmenu(line(h.row(title)));
        await h.chooseMoveToList(list);
      }
      expect(card(h)).toBeNull();
    });

    // @tg: verifies:: [[openspec:usage-hints#Batch actions hint#Checking circles doesn't count]]
    it("doesn't count tasks checked with their circles", async () => {
      const h = await setup({ files: THREE, settings: ALL });
      for (const t of ["a", "b", "c"]) await h.click(h.$(".qx-circle", h.row(t))!);
      expect(card(h)).toBeNull();
    });

    // @tg: verifies:: [[openspec:usage-hints#Batch actions hint#Same task three times]]
    it("doesn't count the same task changed three times", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-09" }, settings: ALL });
      for (let i = 0; i < 3; i++) {
        await menu(h, "a", "Move to today");
        await h.ctx.doUndo();
      }
      expect(card(h)).toBeNull();
    });

    // @tg: verifies:: [[openspec:usage-hints#Batch actions hint#Tasks with the same title]]
    it("counts tasks with the same title as different tasks", async () => {
      const h = await setup({ files: { Home: "- [ ] test\n- [ ] test\n- [ ] test\n- [ ] other" }, settings: ALL });
      for (let i = 0; i < 3; i++) await menu(h, "test", "Delete");
      expect(h.$$(".qx-task .qx-title-text").map(text)).toEqual(["other"]);
      expect(text(card(h)!.querySelector(".qx-hint-text"))).toContain("to apply “Delete” to several tasks");
    });

    // @tg: verifies:: [[openspec:usage-hints#Batch actions hint#Undo breaks the series]]
    it("starts over after an undo", async () => {
      const h = await setup({ files: THREE, settings: ALL });
      await threeTomorrows(h, ["a", "b"]);
      await h.ctx.doUndo();
      await menu(h, "c", "Move to tomorrow");
      expect(card(h)).toBeNull();
    });

    // @tg: verifies:: [[openspec:usage-hints#Batch actions hint#Pause breaks the series]]
    it("starts over after a pause of two minutes", async () => {
      const h = await setup({ files: THREE, settings: ALL });
      await threeTomorrows(h, ["a", "b"]);
      await h.advance(2 * 60_000);
      await menu(h, "c", "Move to tomorrow");
      expect(card(h)).toBeNull();
    });

    // @tg: verifies:: [[openspec:usage-hints#Batch actions hint#Unrelated actions in between]]
    it("keeps counting across other lists and the drawer", async () => {
      const h = await setup({ files: { ...THREE, Work: "- [ ] w" }, settings: ALL });
      await menu(h, "a", "Move to tomorrow");
      await h.click(h.railItem("Work"));
      await menu(h, "w", "Move to tomorrow");
      await h.click(h.railItem("All"));
      await h.click(line(h.row("b")));
      await h.press("Escape", {}, h.root);
      await menu(h, "c", "Move to tomorrow");
      expect(card(h)).not.toBeNull();
    });

    // @tg: verifies:: [[openspec:usage-hints#Batch actions hint#Batch in the ⋯ menu]]
    it("names the ⋯ menu when the header has moved Batch there", async () => {
      const h = await setup({ files: THREE, settings: ALL });
      h.$(".qx-header")!.classList.add("qx-cmp-more");
      await threeTomorrows(h);
      expect(text(card(h))).toContain("choose “Batch edit” in the ⋯ menu");
    });

    // @tg: verifies:: [[openspec:usage-hints#Batch actions hint#Other batch changes]]
    it("names Mark failed after three tasks were marked failed one by one", async () => {
      const h = await setup({ files: THREE, settings: ALL });
      for (const t of ["a", "b", "c"]) await menu(h, t, "Mark failed");
      expect(text(card(h)!.querySelector(".qx-hint-text"))).toContain("to apply “Mark failed” to several tasks");
    });

    // @tg: verifies:: [[openspec:usage-hints#Batch actions hint#Changes batch mode doesn't offer]]
    it("doesn't count changes batch mode doesn't offer", async () => {
      const h = await setup({ files: THREE, settings: ALL });
      for (const t of ["a", "b", "c"]) await menu(h, t, "Postpone one week");
      expect(card(h)).toBeNull();
    });

    // @tg: verifies:: [[openspec:usage-hints#Batch actions hint#Entering batch mode breaks the series]]
    it("starts over when batch mode is turned on in between", async () => {
      const h = await setup({ files: THREE, settings: ALL });
      await threeTomorrows(h, ["a", "b"]);
      await h.click(h.button("Batch"));
      await h.click(h.button("Exit batch"));
      await menu(h, "c", "Move to tomorrow");
      expect(card(h)).toBeNull();
    });
  });

  describe("hint card", () => {
    // @tg: verifies:: [[openspec:usage-hints#Hint card#Show me]]
    it("highlights the Batch button for a moment with Show me", async () => {
      const h = await setup({ files: THREE, settings: ALL });
      await threeTomorrows(h);
      const batch = h.button("Batch");
      await h.click(h.button("Show me", card(h)!));
      expect(batch.classList.contains("qx-hint-pulse")).toBe(true);
      expect(card(h)).not.toBeNull();
      await h.advance(2000);
      expect(batch.classList.contains("qx-hint-pulse")).toBe(false);
    });

    // @tg: verifies:: [[openspec:usage-hints#Hint card#Got it]]
    it("closes with Got it and isn't shown again in this session", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b\n- [ ] c\n- [ ] d\n- [ ] e\n- [ ] f" }, settings: ALL });
      await threeTomorrows(h);
      await h.click(h.button("Got it", card(h)!));
      expect(card(h)).toBeNull();
      await h.advance(10 * 60_000);
      await threeTomorrows(h, ["d", "e", "f"]);
      expect(card(h)).toBeNull();
      expect(h.saved.hints.state["batch-actions"]).toMatchObject({ shownCount: 1 });
    });

    // @tg: verifies:: [[openspec:usage-hints#Hint card#Don't show again]]
    it("is never shown again after Don't show again, also after a restart", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b\n- [ ] c" }, settings: ALL });
      await threeTomorrows(h);
      await h.click(h.button("Don't show again", card(h)!));
      expect(card(h)).toBeNull();
      expect(h.saved.hints.state["batch-actions"].disabled).toBe("user");
      await h.restart();
      await threeTomorrows(h);
      expect(card(h)).toBeNull();
    });

    // @tg: verifies:: [[openspec:usage-hints#Hint card#Card doesn't block the view]]
    it("leaves the view usable while it is shown", async () => {
      const h = await setup({ files: THREE, settings: ALL });
      await threeTomorrows(h);
      await h.click(line(h.row("d")));
      expect(h.detail).not.toBeNull();
      expect(card(h)).not.toBeNull();
    });

    // @tg: verifies:: [[openspec:usage-hints#Hint card#Bold tip prefix]]
    it("starts its text with a bold Tip:", async () => {
      const h = await setup({ files: THREE, settings: ALL });
      await threeTomorrows(h);
      const tip = card(h)!.querySelector(".qx-hint-text strong");
      expect(text(tip)).toBe("Tip:");
      expect(tip!.previousSibling).toBeNull();
    });

    // @tg: verifies:: [[openspec:usage-hints#Hint card#Bold tip prefix]]
    it("starts its text with a bold 提示： in Chinese, without a space after it", async () => {
      const h = await setup({ files: THREE, settings: ALL, lang: "zh" });
      for (const t of ["a", "b", "c"]) await menu(h, t, "改期到明天");
      const tip = card(h)!.querySelector(".qx-hint-text strong");
      expect(text(tip)).toBe("提示：");
      expect(tip!.nextSibling!.textContent!.startsWith("要把")).toBe(true);
    });

    // @tg: verifies:: [[openspec:usage-hints#Hint card#Close button]]
    it("closes with its close button like Got it", async () => {
      const h = await setup({ files: THREE, settings: ALL });
      await threeTomorrows(h);
      await h.click(card(h)!.querySelector(".qx-hint-close")!);
      expect(card(h)).toBeNull();
      expect(h.saved.hints.state["batch-actions"].disabled).toBeUndefined();
    });
  });

  describe("statuses and pacing", () => {
    // @tg: verifies:: [[openspec:usage-hints#Hint statuses#Shown in a past session]]
    it("shows a hint again in a later session", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b\n- [ ] c" }, settings: ALL });
      await threeTomorrows(h);
      await h.click(h.button("Got it", card(h)!));
      await h.restart();
      expect(h.plugin.hints.status("batch-actions").shown).toBe("past");
      await threeTomorrows(h);
      expect(card(h)).not.toBeNull();
    });

    // @tg: verifies:: [[openspec:usage-hints#Hint statuses#Retired after three showings]]
    it("isn't shown in a fourth session after three showings", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b\n- [ ] c" }, settings: { ...ALL, hints: { enabled: true, state: { "batch-actions": { shownCount: 2 } } } } });
      await threeTomorrows(h);
      await h.click(h.button("Got it", card(h)!));
      await h.restart();
      await threeTomorrows(h);
      expect(card(h)).toBeNull();
      expect(h.plugin.hints.status("batch-actions").disabledBy).toBe("system");
    });

    // @tg: verifies:: [[openspec:usage-hints#Hint statuses#Nothing of what the user did is saved]]
    it("saves nothing of what the user did", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b\n- [ ] c" }, settings: ALL });
      await threeTomorrows(h, ["a", "b"]);
      await h.restart();
      await menu(h, "c", "Move to tomorrow");
      expect(card(h)).toBeNull();
      expect(h.saved.hints).toEqual({ enabled: true, state: {} });
    });

    // @tg: verifies:: [[openspec:usage-hints#Hint pacing#Hints turned off]]
    it("shows nothing while Show usage hints is off", async () => {
      const h = await setup({ files: THREE, settings: { ...ALL, hints: { enabled: false, state: {} } } });
      await threeTomorrows(h);
      expect(card(h)).toBeNull();
    });

    // @tg: verifies:: [[openspec:usage-hints#Hint pacing#One hint at a time]]
    it("shows a second hint only after the pause that follows the first", async () => {
      const lists = Object.fromEntries(["Work", "Home", "L3", "L4", "L5", "L6", "L7", "L8"].map((n) => [n, n === "Home" ? "- [ ] a\n- [ ] b\n- [ ] c" : ""]));
      const h = await setup({ files: lists, settings: ALL });
      await h.click(h.railItem("Home"));
      await threeTomorrows(h);
      expect(card(h)?.dataset.hintId).toBe("batch-actions");
      for (const n of ["Work", "Home", "Work", "Home", "Work", "Home"]) await h.click(h.railItem(n));
      expect(card(h)?.dataset.hintId).toBe("batch-actions");
      await h.click(h.button("Got it", card(h)!));
      expect(card(h)).toBeNull();
      await h.advance(3 * 60_000);
      expect(card(h)?.dataset.hintId).toBe("pin-favorites");
    });

    // @tg: verifies:: [[openspec:usage-hints#Hint pacing#Waiting hint forgotten at the end of the session]]
    it("forgets a waiting hint when the session ends", async () => {
      const lists = Object.fromEntries(["Work", "Home", "L3", "L4", "L5", "L6", "L7", "L8"].map((n) => [n, n === "Home" ? "- [ ] a\n- [ ] b\n- [ ] c" : ""]));
      const h = await setup({ files: lists, settings: ALL });
      await h.click(h.railItem("Home"));
      await threeTomorrows(h);
      for (const n of ["Work", "Home", "Work", "Home", "Work", "Home"]) await h.click(h.railItem(n));
      await h.click(h.button("Got it", card(h)!));
      await h.restart();
      await h.advance(3 * 60_000);
      expect(card(h)).toBeNull();
    });
  });

  describe("keep open hint", () => {
    async function createInDialog(h: Harness, title: string) {
      await h.click(h.$(".qx-header-add")!);
      await h.advance(30);
      await h.type(h.modal.contentEl.querySelector(".qx-add-title-inp") as HTMLInputElement, title);
      await h.click(h.button("Create task", h.modal.contentEl));
    }

    // @tg: verifies:: [[openspec:usage-hints#Keep open hint#Third opening in a row]]
    it("appears in the third opening in a row, at the top of the dialog", async () => {
      const h = await setup({ files: { Home: "" }, settings: ALL });
      await createInDialog(h, "one");
      await createInDialog(h, "two");
      expect(h.modals).toHaveLength(0);
      await h.click(h.$(".qx-header-add")!);
      const hint = dialogCard(h)!;
      expect(text(hint.querySelector(".qx-hint-text"))).toBe("Tip: turn on “Keep open” (∞) to create several tasks in a row without opening this dialog again.");
      const host = hint.closest(".qx-hint-host")!;
      expect(host.previousElementSibling).toBeNull();
      expect(host.nextElementSibling!.classList.contains("qx-add-editor-card")).toBe(true);
      expect(card(h)).toBeNull();
    });

    // @tg: verifies:: [[openspec:usage-hints#Keep open hint#Show me in the dialog]]
    it("highlights the Keep open toggle with Show me", async () => {
      const h = await setup({ files: { Home: "" }, settings: ALL });
      await createInDialog(h, "one");
      await createInDialog(h, "two");
      await h.click(h.$(".qx-header-add")!);
      await h.click(h.button("Show me", dialogCard(h)!));
      expect(h.modal.contentEl.querySelector(".qx-add-keep-open")!.classList.contains("qx-hint-pulse")).toBe(true);
    });

    // @tg: verifies:: [[openspec:usage-hints#Hint card#Show me again]]
    it("restarts the highlight when Show me is clicked again while it runs", async () => {
      const h = await setup({ files: { Home: "" }, settings: ALL });
      await createInDialog(h, "one");
      await createInDialog(h, "two");
      await h.click(h.$(".qx-header-add")!);
      const toggle = h.modal.contentEl.querySelector<HTMLElement>(".qx-add-keep-open")!;
      await h.click(h.button("Show me", dialogCard(h)!));
      await h.advance(1500);
      // Re-adding a class that is still set would not replay the CSS animation: it has to go away first
      const states: boolean[] = [];
      const observer = new MutationObserver((records) => {
        for (const r of records) states.push(r.oldValue?.includes("qx-hint-pulse") ?? false);
      });
      observer.observe(toggle, { attributes: true, attributeFilter: ["class"], attributeOldValue: true });
      await h.click(h.button("Show me", dialogCard(h)!));
      const records = observer.takeRecords();
      observer.disconnect();
      expect([...states, ...records.map((r) => r.oldValue?.includes("qx-hint-pulse") ?? false)]).toEqual([true, false]);
      expect(toggle.classList.contains("qx-hint-pulse")).toBe(true);
      await h.advance(1500);
      expect(toggle.classList.contains("qx-hint-pulse")).toBe(true);
      await h.advance(600);
      expect(toggle.classList.contains("qx-hint-pulse")).toBe(false);
    });

    // @tg: verifies:: [[openspec:usage-hints#Keep open hint#Turning Keep open on closes the hint]]
    it("closes for good when Keep open is turned on", async () => {
      const h = await setup({ files: { Home: "" }, settings: ALL });
      await createInDialog(h, "one");
      await createInDialog(h, "two");
      await h.click(h.$(".qx-header-add")!);
      await h.click(h.modal.contentEl.querySelector(".qx-add-keep-open")!);
      expect(dialogCard(h)).toBeNull();
      expect(h.saved.hints.state["new-task-keep-open"].disabled).toBe("known");
    });

    // @tg: verifies:: [[openspec:usage-hints#Keep open hint#Slow series]]
    it("doesn't appear when the dialog is opened again only after five minutes", async () => {
      const h = await setup({ files: { Home: "" }, settings: ALL });
      await createInDialog(h, "one");
      await createInDialog(h, "two");
      await h.advance(5 * 60_000);
      await h.click(h.$(".qx-header-add")!);
      expect(dialogCard(h)).toBeNull();
    });

    // @tg: verifies:: [[openspec:usage-hints#Keep open hint#Dialog closed without a task]]
    it("doesn't appear after the dialog was closed without a task", async () => {
      const h = await setup({ files: { Home: "" }, settings: ALL });
      await createInDialog(h, "one");
      await h.click(h.$(".qx-header-add")!);
      await h.click(h.button("Cancel", h.modal.contentEl));
      await h.click(h.$(".qx-header-add")!);
      expect(dialogCard(h)).toBeNull();
    });

    // @tg: verifies:: [[openspec:usage-hints#Keep open hint#Changing a task in between]]
    it("starts over when a task is changed outside the dialog in between", async () => {
      const h = await setup({ files: { Home: "- [ ] x" }, settings: ALL });
      await createInDialog(h, "one");
      await createInDialog(h, "two");
      await menu(h, "x", "Move to tomorrow");
      await h.click(h.$(".qx-header-add")!);
      expect(dialogCard(h)).toBeNull();
    });

    // @tg: verifies:: [[openspec:usage-hints#Keep open hint#Opened with the key N]]
    it("appears also when the dialog is opened with the key N", async () => {
      const h = await setup({ files: { Home: "" }, settings: ALL });
      await createInDialog(h, "one");
      await createInDialog(h, "two");
      await h.press("n", {}, h.root);
      expect(dialogCard(h)?.dataset.hintId).toBe("new-task-keep-open");
    });

    // @tg: verifies:: [[openspec:usage-hints#Hint card#Card closes with its dialog]]
    it("goes away with its dialog", async () => {
      const h = await setup({ files: { Home: "" }, settings: ALL });
      await createInDialog(h, "one");
      await createInDialog(h, "two");
      await h.click(h.$(".qx-header-add")!);
      expect(dialogCard(h)).not.toBeNull();
      await h.click(h.button("Cancel", h.modal.contentEl));
      expect(h.modals).toHaveLength(0);
      expect(document.querySelector(".qx-hint-card")).toBeNull();
    });

    // @tg: verifies:: [[openspec:usage-hints#Known features retire hints#Keep open user never sees the keep-open hint]]
    it("never appears again for a user who turned Keep open on, also after a restart", async () => {
      const h = await setup({ files: { Home: "" }, settings: ALL });
      await h.click(h.$(".qx-header-add")!);
      await h.click(h.modal.contentEl.querySelector(".qx-add-keep-open")!);
      await h.click(h.button("Cancel", h.modal.contentEl));
      await h.restart();
      await createInDialog(h, "one");
      await createInDialog(h, "two");
      await h.click(h.$(".qx-header-add")!);
      expect(dialogCard(h)).toBeNull();
      expect(h.plugin.hints.status("new-task-keep-open")).toMatchObject({ enabled: false, disabledBy: "system", shown: "never" });
    });

    // @tg: verifies:: [[openspec:usage-hints#Known features retire hints#Known while hints are off]]
    it("is retired by Keep open turned on while hints are off", async () => {
      const h = await setup({ files: { Home: "" }, settings: { ...ALL, hints: { enabled: false, state: {} } } });
      await h.click(h.$(".qx-header-add")!);
      await h.click(h.modal.contentEl.querySelector(".qx-add-keep-open")!);
      await h.click(h.button("Cancel", h.modal.contentEl));
      h.plugin.hints.setEnabled(true);
      await createInDialog(h, "one");
      await createInDialog(h, "two");
      await h.click(h.$(".qx-header-add")!);
      expect(dialogCard(h)).toBeNull();
    });
  });

  describe("pin to favorites hint", () => {
    const LISTS = ["Work", "Home", "Reading", "L4", "L5", "L6"];
    const TAGS = Array.from({ length: 10 }, (_, i) => `#t${i}`).join(" ");

    // @tg: verifies:: [[openspec:usage-hints#Pin to favorites hint#Switching between a few lists]]
    it("names the lists the user keeps switching between", async () => {
      const h = await setup({ files: Object.fromEntries(LISTS.map((n) => [n, n === "L4" ? `- [ ] tags ${TAGS}` : ""])) });
      for (const n of ["Work", "Home", "Reading", "Work", "Home", "L5", "Work"]) await h.click(h.railItem(n));
      expect(card(h)).toBeNull();
      await h.click(h.railItem("Home"));
      expect(text(card(h)!.querySelector(".qx-hint-text"))).toBe(
        "Tip: you often switch between “Work” and “Home”. Pin them to “My favorites” (right-click → Pin to favorites) to keep them at the top of the sidebar."
      );
    });

    // @tg: verifies:: [[openspec:usage-hints#Pin to favorites hint#Short sidebar]]
    it("stays away from a short sidebar", async () => {
      const h = await setup({ files: { Work: "- [ ] a #x #y", Home: "", L3: "" } });
      for (let i = 0; i < 5; i++) {
        await h.click(h.railItem("Work"));
        await h.click(h.railItem("Home"));
      }
      expect(card(h)).toBeNull();
    });

    // @tg: verifies:: [[openspec:usage-hints#Pin to favorites hint#Choices spread over many lists]]
    it("stays away when the choices are spread over many lists", async () => {
      const names = Array.from({ length: 20 }, (_, i) => `L${i}`);
      const h = await setup({ files: Object.fromEntries(names.map((n) => [n, ""])) });
      for (const n of names.slice(0, 12)) await h.click(h.railItem(n));
      expect(card(h)).toBeNull();
    });

    // @tg: verifies:: [[openspec:usage-hints#Pin to favorites hint#Already pinned]]
    it("stays away from users who pinned something", async () => {
      const h = await setup({ files: Object.fromEntries(LISTS.map((n) => [n, n === "L4" ? `- [ ] tags ${TAGS}` : ""])), settings: { pinnedLists: ["L6"] } });
      for (let i = 0; i < 5; i++) {
        await h.click(h.railItem("Work"));
        await h.click(h.railItem("Home"));
      }
      expect(card(h)).toBeNull();
      expect(h.saved.hints.state["pin-favorites"].disabled).toBe("known");
    });

    // @tg: verifies:: [[openspec:usage-hints#Pin to favorites hint#Tags in the hint]]
    it("counts tags chosen in the sidebar, with # in the hint", async () => {
      const h = await setup({ files: { Home: `- [ ] a #work #home ${TAGS}` } });
      for (let i = 0; i < 3; i++) {
        await h.click(h.railItem("work"));
        await h.click(h.railItem("home"));
      }
      expect(text(card(h))).toContain("“#work” and “#home”");
    });

    // @tg: verifies:: [[openspec:usage-hints#Hint card#Using the feature closes the card]]
    it("closes for good when a list is pinned", async () => {
      const h = await setup({ files: Object.fromEntries(LISTS.map((n) => [n, n === "L4" ? `- [ ] tags ${TAGS}` : ""])) });
      for (const n of ["Work", "Home", "Work", "Home", "Work", "Home"]) await h.click(h.railItem(n));
      expect(card(h)?.dataset.hintId).toBe("pin-favorites");
      await h.contextmenu(h.railItem("Work"));
      await h.chooseMenu("Pin to favorites");
      expect(card(h)).toBeNull();
      expect(h.saved.hints.state["pin-favorites"].disabled).toBe("known");
    });

    // @tg: verifies:: [[openspec:usage-hints#Pin to favorites hint#Old choices expire]]
    it("forgets choices older than 20 minutes", async () => {
      const h = await setup({ files: Object.fromEntries(LISTS.map((n) => [n, n === "L4" ? `- [ ] tags ${TAGS}` : ""])) });
      for (const n of ["Work", "Home", "Work", "Home"]) await h.click(h.railItem(n));
      await h.advance(21 * 60_000);
      for (const n of ["Work", "Home", "Work", "Home"]) await h.click(h.railItem(n));
      expect(card(h)).toBeNull();
    });
  });

  describe("settings", () => {
    // @tg: verifies:: [[openspec:settings#Usage hint settings#Hint settings row]]
    it("ends General with Show usage hints, on, and a Reset hints button", async () => {
      const h = await setup({ files: { Home: "" }, rawData: undefined });
      const t = settingsTab(h);
      expect(t.toggle.checked).toBe(true);
      expect(text(t.reset)).toBe("Reset hints");
      expect(text(t.row.querySelector(".setting-item-description"))).toBe("Now and then, shows a faster way to do what you just did.");
    });

    // @tg: verifies:: [[openspec:settings#Usage hint settings#Turning hints off]]
    it("closes a shown hint and stays off after a restart", async () => {
      const h = await setup({ files: THREE, settings: ALL });
      await threeTomorrows(h);
      expect(card(h)).not.toBeNull();
      await h.toggle(settingsTab(h).toggle);
      expect(card(h)).toBeNull();
      expect(h.saved.hints.enabled).toBe(false);
      await h.restart();
      expect(settingsTab(h).toggle.checked).toBe(false);
    });

    // @tg: verifies:: [[openspec:settings#Usage hint settings#Reset after confirmation]]
    it("makes a hint turned off new again after confirming the reset", async () => {
      const h = await setup({ files: THREE, settings: { ...ALL, hints: { enabled: true, state: { "batch-actions": { disabled: "user", shownCount: 1 } } } } });
      await h.click(settingsTab(h).reset);
      expect(h.modal.titleEl.textContent).toBe("Reset hints?");
      expect(text(h.modal.contentEl.querySelector(".qx-modal-msg"))).toBe("Hints you dismissed or turned off will be shown again when they apply.");
      await h.click(h.button("Reset", h.modal.contentEl));
      expect(h.saved.hints).toEqual({ enabled: true, state: {} });
      await threeTomorrows(h);
      expect(card(h)).not.toBeNull();
    });

    // @tg: verifies:: [[openspec:settings#Usage hint settings#Cancelled reset]]
    it("changes nothing when the reset is cancelled", async () => {
      const h = await setup({ files: THREE, settings: { ...ALL, hints: { enabled: true, state: { "batch-actions": { disabled: "user" } } } } });
      await h.click(settingsTab(h).reset);
      await h.click(h.button("Cancel", h.modal.contentEl));
      expect(h.settings.hints.state["batch-actions"].disabled).toBe("user");
      await threeTomorrows(h);
      expect(card(h)).toBeNull();
    });

    // @tg: verifies:: [[openspec:settings#Usage hint settings#Reset keeps the toggle]]
    it("keeps the toggle off when the hints are reset", async () => {
      const h = await setup({ files: THREE, settings: { ...ALL, hints: { enabled: false, state: { "batch-actions": { disabled: "user" } } } } });
      await h.click(settingsTab(h).reset);
      await h.click(h.button("Reset", h.modal.contentEl));
      expect(h.saved.hints).toEqual({ enabled: false, state: {} });
      expect(settingsTab(h).toggle.checked).toBe(false);
    });
  });

  describe("swipe hint", () => {
    const SWIPE_TEXT = "Tip: swipe a task to the right to complete it, or to the left for its menu.";
    const FIVE = { Home: ["a", "b", "c", "d", "e"].map((t) => `- [ ] ${t} 📅 2026-12-05`).join("\n") };
    /** Complete tasks by tapping their circles, `gapMs` apart */
    async function tapCircles(h: Harness, titles: string[], gapMs = 0) {
      for (const [i, t] of titles.entries()) {
        if (i && gapMs) await h.advance(gapMs);
        await h.click(h.$(".qx-circle", h.row(t))!);
      }
    }
    const swipe = (h: Harness, title: string, dx: number) => h.swipe(line(h.row(title)), [{ x: 200, y: 100 }, { x: 200 + dx, y: 100 }]);

    // @tg: verifies:: [[openspec:usage-hints#Swipe hint#Three taps on circles]]
    it("suggests swiping after three circles were tapped within two minutes on a touch device", async () => {
      const h = await setup({ files: FIVE, coarse: true });
      await tapCircles(h, ["a", "b"], 30_000);
      expect(card(h)).toBeNull();
      await tapCircles(h, ["c"]);
      expect(text(card(h)!.querySelector(".qx-hint-text"))).toBe(SWIPE_TEXT);
      expect([...card(h)!.querySelectorAll("button")].map(text)).not.toContain("Show me");
    });

    // @tg: verifies:: [[openspec:usage-hints#Swipe hint#Taps spread over time]]
    it("shows no hint for three taps 15 minutes apart each", async () => {
      const h = await setup({ files: FIVE, coarse: true });
      await tapCircles(h, ["a", "b", "c"], 15 * 60_000);
      expect(card(h)).toBeNull();
    });

    // @tg: verifies:: [[openspec:usage-hints#Swipe hint#Swiping retires the hint]]
    it("shows no hint to a user who completed a task by swiping", async () => {
      const h = await setup({ files: FIVE, coarse: true });
      await swipe(h, "a", 100);
      await tapCircles(h, ["b", "c", "d"], 10_000);
      expect(card(h)).toBeNull();
    });

    // @tg: verifies:: [[openspec:usage-hints#Swipe hint#Swiping closes the shown hint]]
    it("closes the shown swipe hint when a swipe tray is opened", async () => {
      const h = await setup({ files: FIVE, coarse: true });
      await tapCircles(h, ["a", "b", "c"]);
      expect(text(card(h)!.querySelector(".qx-hint-text"))).toBe(SWIPE_TEXT);
      await swipe(h, "d", -80);
      expect(card(h)).toBeNull();
    });

    // @tg: verifies:: [[openspec:usage-hints#Swipe hint#No swipe hint with a mouse]]
    it("never shows the swipe hint with a fine pointer", async () => {
      const h = await setup({ files: FIVE });
      await tapCircles(h, ["a", "b", "c", "d", "e"]);
      expect(card(h)?.dataset.hintId).not.toBe("swipe-rows");
    });

    // @tg: verifies:: [[openspec:usage-hints#Swipe hint#Swipes turned off]]
    it("shows no swipe hint while swipe actions are off", async () => {
      const h = await setup({ files: FIVE, coarse: true, settings: { swipeActions: false } });
      await tapCircles(h, ["a", "b", "c"]);
      expect(card(h)).toBeNull();
    });
  });

  describe("keys while typing hint", () => {
    async function addSubtask(h: Harness, title: string) {
      await h.click(h.$(".qx-chevron", h.row("a"))!);
      await h.click(h.$("button.qx-addrow-sub", h.row("a"))!);
      const field = h.$(".qx-addrow-input") as HTMLInputElement;
      await h.type(field, title);
      await h.press("Enter", {}, field);
      return field;
    }
    const FILES = { Home: "- [ ] a\n  - [ ] s" };

    // @tg: verifies:: [[openspec:usage-hints#Keys while typing hint#Turning Tab on from the hint]]
    it("names the keys after the first subtask and turns Tab on with its button", async () => {
      const h = await setup({ files: FILES, settings: ALL });
      const field = await addSubtask(h, "t");
      expect(card(h)?.dataset.hintId).toBe("typing-keys");
      expect(text(card(h))).toContain("Alt+→ and Alt+←");
      expect([...card(h)!.querySelectorAll("button")].map(text)).toEqual(["Use Tab and Shift+Tab", "Don't show again", "Got it", ""]);
      await h.click(h.button("Use Tab and Shift+Tab", card(h)!));
      expect(card(h)).toBeNull();
      expect(h.saved.tabIndents).toBe("on");
      expect(document.activeElement).toBe(field);
      expect(h.notices.at(-1)).toContain("Accessibility");
      await h.restart();
      await addSubtask(h, "u");
      expect(card(h)).toBeNull();
    });

    // @tg: verifies:: [[openspec:usage-hints#Keys while typing hint#Tab turned on already]]
    it("is not shown while Tab is on", async () => {
      const on = await setup({ files: FILES, settings: { ...ALL, tabIndents: "on" } });
      await addSubtask(on, "t");
      expect(card(on)).toBeNull();
    });

    it("is not shown on touch devices", async () => {
      const h = await setup({ files: FILES, settings: ALL, coarse: true });
      await addSubtask(h, "t");
      expect(card(h)).toBeNull();
    });
  });

  describe("card header hint", () => {
    const FILES = { Home: "- [ ] a\n- [ ] b", Work: "- [ ] c", Errands: "- [ ] d" };
    const LISTS = ["Home", "Work", "Errands"];
    const head = (h: Harness, name: string) => h.$$(".qx-list-sec-head").find((el) => text(el.querySelector(".qx-col-name")) === name)!;
    async function selectAll(h: Harness, name: string, entry = "Select all") {
      await h.contextmenu(head(h, name));
      await h.chooseMenu(entry);
    }
    const check = (h: Harness, name: string) => h.click(h.$(".qx-batch-all", head(h, name))!);
    const toggleBatch = (h: Harness) => h.click(h.button(h.ctx.batchMode ? "Exit batch" : "Batch"));

    // @tg: verifies:: [[openspec:usage-hints#Card header hint#Batch mode and the header checkbox]]
    it("shows after batch mode was turned on and a card checked three times", async () => {
      const h = await setup({ files: FILES, settings: ALL });
      for (const name of LISTS) {
        expect(card(h)).toBeNull();
        await toggleBatch(h);
        await check(h, name);
        if (name !== "Errands") await toggleBatch(h);
      }
      expect(card(h)?.dataset.hintId).toBe("card-header-select");
      expect(text(card(h)!.querySelector(".qx-hint-text"))).toBe(
        "Tip: to select all tasks of a card at once, click its header while holding Ctrl or Shift. This turns on batch mode too."
      );
      expect([...card(h)!.querySelectorAll("button")].map(text)).toEqual(["Don't show again", "Got it", ""]);
    });

    // @tg: verifies:: [[openspec:usage-hints#Card header hint#Select all from the menu]]
    it("shows after Select all was chosen in the menus of three cards", async () => {
      const h = await setup({ files: FILES, settings: ALL });
      await selectAll(h, "Home");
      await selectAll(h, "Work");
      expect(card(h)).toBeNull();
      await selectAll(h, "Errands");
      expect(card(h)?.dataset.hintId).toBe("card-header-select");
    });

    // @tg: verifies:: [[openspec:usage-hints#Card header hint#Both ways count together]]
    it("counts the menu and the checkbox together", async () => {
      const h = await setup({ files: FILES, settings: ALL });
      await selectAll(h, "Home");
      await selectAll(h, "Work");
      await toggleBatch(h);
      await toggleBatch(h);
      await check(h, "Home");
      expect(card(h)?.dataset.hintId).toBe("card-header-select");
    });

    // @tg: verifies:: [[openspec:usage-hints#Card header hint#Several cards in one go]]
    it("counts the checkboxes of several cards once while batch mode stays on", async () => {
      const h = await setup({ files: FILES, settings: ALL });
      await toggleBatch(h);
      for (const name of LISTS) await check(h, name);
      expect(card(h)).toBeNull();
    });

    // @tg: verifies:: [[openspec:usage-hints#Card header hint#Deselecting doesn't count]]
    it("doesn't count deselecting a card", async () => {
      const h = await setup({ files: FILES, settings: ALL });
      await selectAll(h, "Home");
      await selectAll(h, "Home", "Deselect all");
      await selectAll(h, "Home");
      expect(card(h)).toBeNull();
    });

    // @tg: verifies:: [[openspec:usage-hints#Card header hint#Title of a list's page]]
    it("doesn't count Select all of a list page's title", async () => {
      const h = await setup({ files: FILES, settings: ALL });
      await h.click(h.railItem("Home"));
      for (const entry of ["Select all", "Deselect all", "Select all", "Deselect all", "Select all"]) {
        await h.contextmenu(h.$(".qx-title-wrap")!);
        await h.chooseMenu(entry);
      }
      expect(card(h)).toBeNull();
    });

    // @tg: verifies:: [[openspec:usage-hints#Card header hint#Clicking a header retires the hint]]
    it("is retired by a Ctrl+click on a card's header", async () => {
      const h = await setup({ files: FILES, settings: ALL });
      await h.click(head(h, "Home"), { ctrlKey: true });
      for (const name of ["Work", "Errands"]) await selectAll(h, name);
      await selectAll(h, "Work", "Deselect all");
      await selectAll(h, "Work");
      expect(card(h)).toBeNull();
      expect(h.saved.hints.state["card-header-select"]).toEqual({ disabled: "known" });
    });

    // @tg: verifies:: [[openspec:usage-hints#Card header hint#Touch devices]]
    it("is not shown on touch devices", async () => {
      const h = await setup({ files: FILES, settings: ALL, coarse: true });
      for (const name of LISTS) await selectAll(h, name);
      expect(card(h)).toBeNull();
    });
  });

  describe("auto-postpone hint", () => {
    const OFF = { ...ALL, autoPostpone: false };
    const FILES = { Home: "- [ ] a 📅 2026-12-02\n- [ ] b 📅 2026-12-03\n- [ ] c 📅 2026-12-04\n- [ ] d 📅 2026-12-06" };
    const buttons = (h: Harness) => [...card(h)!.querySelectorAll("button")].map(text);
    async function toToday(h: Harness, titles = ["a", "b", "c"]) {
      for (const t of titles) await menu(h, t, "Move to today");
    }
    async function turnedOn(settings = {}) {
      const h = await setup({ files: FILES, settings: { ...OFF, ...settings } });
      await toToday(h);
      await h.click(h.button("Turn on", card(h)!));
      return h;
    }

    // @tg: verifies:: [[openspec:usage-hints#Auto-postpone hint#Three overdue tasks moved one by one]]
    it("offers the setting after three overdue tasks were moved to today", async () => {
      const h = await setup({ files: FILES, settings: OFF });
      await toToday(h, ["a", "b"]);
      expect(card(h)).toBeNull();
      await toToday(h, ["c"]);
      expect(card(h)?.dataset.hintId).toBe("auto-postpone");
      expect(text(card(h))).toContain("Turn on “Move overdue tasks to today”");
      expect(buttons(h)).toEqual(["Turn on", "Don't show again", "Got it", ""]);
    });

    // @tg: verifies:: [[openspec:usage-hints#Auto-postpone hint#Overdue tasks moved as a batch]]
    it("counts each overdue task of a batch", async () => {
      const h = await setup({ files: FILES, settings: OFF });
      await h.click(h.button("Batch"));
      for (const t of ["a", "b", "c"]) await h.click(line(h.row(t)));
      await h.click(h.button("Today", h.$(".qx-batchbar")!));
      expect(card(h)?.dataset.hintId).toBe("auto-postpone");
    });

    // @tg: verifies:: [[openspec:usage-hints#Auto-postpone hint#Overdue tasks dragged to today]]
    it("counts overdue tasks dragged onto today in the timeline", async () => {
      const h = await setup({ files: FILES, settings: { autoPostpone: false, defaultSection: "day", dayLayout: "board", daySpan: 7, dayStart: "monday" } });
      for (const t of ["a", "b", "c"]) {
        const chip = h.$$(".qx-tlb-chip").find((el) => text(el.querySelector(".qx-tlb-title")) === t)!;
        await h.drag(chip, h.$(".qx-tlb-strip-day[data-date='2026-12-05']")!);
      }
      expect(h.file("Home")).not.toMatch(/2026-12-0[234]/);
      expect(card(h)?.dataset.hintId).toBe("auto-postpone");
    });

    // @tg: verifies:: [[openspec:usage-hints#Auto-postpone hint#Turning it on from the hint]]
    it("turns the setting on and confirms it in the same place", async () => {
      const h = await turnedOn();
      expect(h.saved.autoPostpone).toBe(true);
      expect(h.$$(".qx-hint-card")).toHaveLength(1);
      expect(text(card(h)!.querySelector(".qx-hint-text"))).toBe(
        "Overdue tasks now move to today when Obsidian starts and at midnight. To turn this off later, switch off “Move overdue tasks to today” in the plugin's settings under “General”."
      );
      expect(buttons(h)).toEqual(["Revert", "Got it", ""]);
      await h.click(h.button("Got it", card(h)!));
      expect(card(h)).toBeNull();
      expect(h.saved.autoPostpone).toBe(true);
      expect(h.saved.hints.state["auto-postpone"].disabled).toBe("known");
    });

    // @tg: verifies:: [[openspec:usage-hints#Auto-postpone hint#Reverting it]]
    it("turns the setting off again with Revert and goes back to the hint", async () => {
      const h = await turnedOn();
      await h.click(h.button("Revert", card(h)!));
      expect(buttons(h)).toEqual(["Turn on", "Don't show again", "Got it", ""]);
      expect(text(card(h)!.querySelector(".qx-hint-tip"))).toBe("Tip:");
      expect(h.saved.autoPostpone).toBe(false);
      // The moved tasks are not part of it
      expect(h.file("Home")).not.toMatch(/2026-12-0[234]/);
      expect(h.plugin.hints.status("auto-postpone").enabled).toBe(true);
      // The hint works as before: it can be turned on again, reverted and closed
      await h.click(h.button("Turn on", card(h)!));
      expect(h.saved.autoPostpone).toBe(true);
      await h.click(h.button("Revert", card(h)!));
      await h.click(h.button("Got it", card(h)!));
      expect(card(h)).toBeNull();
      expect(h.saved.autoPostpone).toBe(false);
      expect(h.saved.hints.state["auto-postpone"].disabled).toBeUndefined();
    });

    // @tg: verifies:: [[openspec:usage-hints#Auto-postpone hint#Turned off in the settings while the confirmation is shown]]
    it("closes the confirmation when the setting is turned off in the settings", async () => {
      const h = await turnedOn();
      await h.app.__settingTabs[0].setControlValue("autoPostpone", false);
      await h.advance(10);
      expect(card(h)).toBeNull();
    });

    // @tg: verifies:: [[openspec:usage-hints#Auto-postpone hint#Tasks that aren't overdue don't count]]
    it("doesn't count a task that isn't overdue", async () => {
      const h = await setup({ files: FILES, settings: OFF });
      await toToday(h, ["a", "d", "b"]);
      expect(card(h)?.dataset.hintId).not.toBe("auto-postpone");
    });

    // @tg: verifies:: [[openspec:usage-hints#Auto-postpone hint#Moved, undone and moved again]]
    it("starts over after an undo", async () => {
      const h = await setup({ files: FILES, settings: OFF });
      for (let i = 0; i < 3; i++) {
        await toToday(h, ["a"]);
        await h.ctx.doUndo();
      }
      expect(card(h)).toBeNull();
    });
  });
});
