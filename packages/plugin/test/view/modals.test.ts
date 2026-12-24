// @vitest-environment jsdom
import { fireEvent, render } from "@testing-library/svelte";
import { tick } from "svelte";
import { describe, expect, it } from "vitest";
import { today } from "#obsidian-plugin/parser/dates";
import AddTask from "#obsidian-plugin/view/modals/AddTask.svelte";
import ListAppearance from "#obsidian-plugin/view/modals/ListAppearance.svelte";
import { makeContext } from "./context";
import { dragRow } from "./sortable";

describe("ListAppearance", () => {
  it("previews the picked color and icon, and applies them", async () => {
    const { store } = makeContext({ Inbox: "", Work: "" });
    const applied: unknown[] = [];
    store.saveListProperties = (async (...args: unknown[]) => void applied.push(args)) as never;
    let closed = 0;
    const { container } = render(ListAppearance, { props: { store, listName: "Work", close: () => closed++ } });
    const swatches = [...container.querySelectorAll<HTMLElement>(".qx-appear-swatch")];
    const icons = [...container.querySelectorAll<HTMLElement>(".qx-appear-icon-btn")];
    expect(swatches.filter((s) => s.textContent === "✓")).toHaveLength(1);
    await fireEvent.click(swatches[3]);
    await fireEvent.click(icons[2]);
    const color = swatches[3].className.match(/c-(\S+)/)![1];
    expect(container.querySelector(".qx-appear-badge")?.className).toBe(`qx-appear-badge c-${color}`);
    expect(container.querySelector(".qx-appear-badge")?.getAttribute("data-icon")).toBe(icons[2].getAttribute("data-icon"));
    expect(container.querySelector(".qx-appear-icons")?.classList.contains(`c-${color}`)).toBe(true);
    expect(swatches[3].textContent).toBe("✓");
    await fireEvent.click(container.querySelector(".qx-btn-primary")!);
    expect(applied).toEqual([["Work", { color, icon: icons[2].getAttribute("data-icon") }]]);
    expect(closed).toBe(1);
  });
});

describe("AddTask", () => {
  const setup = (opts = {}) => {
    const { ctx, store } = makeContext({ Inbox: "", Work: "" });
    const added: unknown[][] = [];
    store.addTask = (async (...args: unknown[]) => void added.push(args)) as never;
    const modalEl = document.createElement("div");
    document.body.appendChild(modalEl);
    let closed = 0;
    const r = render(AddTask, { target: modalEl, props: { app: ctx.app, store, opts, modalEl, close: () => closed++ } });
    const q = <T extends HTMLElement>(s: string) => r.container.querySelector<T>(s)!;
    return { ...r, q, added, closed: () => closed };
  };

  it("starts from the given options", () => {
    const { q, container } = setup({ dateStr: "2026-12-20", important: true, defaultList: "Work", defaultTag: "home" });
    expect(container.querySelectorAll<HTMLInputElement>("input[type=date]")[1].value).toBe("2026-12-20");
    const pri = container.querySelectorAll(".qx-add-pills")[1].querySelectorAll("button");
    expect(pri[1].getAttribute("aria-checked")).toBe("true");
    expect(q<HTMLInputElement>(".qx-field-list").value).toBe("Work");
    expect(q<HTMLInputElement>(".qx-add-tag-inp").value).toBe("#home");
  });

  it("shows the span of a multi-day task and deselects the date pills", async () => {
    const { container, q } = setup({ dateStr: "2026-12-20" });
    const start = container.querySelectorAll<HTMLInputElement>("input[type=date]")[0];
    start.value = "2026-12-18";
    await fireEvent.change(start);
    expect(q(".qx-add-span-badge").classList.contains("qx-hidden")).toBe(false);
    expect(container.querySelectorAll(".qx-add-pills")[0].querySelector(".is-on")).toBeNull();
    // "No date" clears the start date too
    const datePills = container.querySelectorAll<HTMLElement>(".qx-add-pills")[0].querySelectorAll("button");
    await fireEvent.click(datePills[datePills.length - 1]);
    expect(start.value).toBe("");
    expect(q(".qx-add-span-badge").classList.contains("qx-hidden")).toBe(true);
  });

  it("submits with Enter in the title, and not without a title", async () => {
    const { q, added, closed } = setup();
    const title = q<HTMLInputElement>(".qx-add-title-inp");
    await fireEvent.keyDown(title, { key: "Enter" });
    expect(added).toEqual([]);
    await fireEvent.input(title, { target: { value: "Plan trip" } });
    await fireEvent.input(q(".qx-add-note-inp"), { target: { value: "a\n\nb" } });
    await fireEvent.input(q(".qx-add-tag-inp"), { target: { value: "#x, y" } });
    await fireEvent.keyDown(title, { key: "Enter" });
    expect(added).toHaveLength(1);
    expect(added[0].slice(0, 2)).toEqual(["Inbox", "Plan trip"]);
    expect(added[0][3]).toMatchObject({ due: null, important: false, urgent: false, tags: ["x", "y"], note: ["a", "b"], status: " " });
    expect(closed()).toBe(1);
  });

  it("creates a completed task with Ctrl+Shift+Enter, dated today", async () => {
    const { q, added } = setup();
    await fireEvent.input(q(".qx-add-title-inp"), { target: { value: "Done already" } });
    await fireEvent.keyDown(q(".qx-add-note-inp"), { key: "Enter", ctrlKey: true, shiftKey: true });
    expect(added[0][3]).toMatchObject({ status: "x", due: today(), completedAt: today() });
  });

  // @tg: verifies:: [[openspec:new-task-dialog#Subtasks in the dialog#Add subtasks before creating the task]]
  // @tg: verifies:: [[openspec:new-task-dialog#Subtasks in the dialog#Checked and removed subtasks]]
  // @tg: verifies:: [[openspec:new-task-dialog#Subtasks in the dialog#Enter in the subtask input]]
  // @tg: verifies:: [[openspec:new-task-dialog#Subtasks in the dialog#Unfinished subtask input]]
  it("adds subtasks with Enter, edits and removes them, and creates them with the task", async () => {
    const { q, container, added } = setup();
    await fireEvent.input(q(".qx-add-title-inp"), { target: { value: "Paint room" } });
    await fireEvent.click(q(".qx-add-subs .qx-collapse-toggle"));
    const subAdd = q<HTMLInputElement>(".qx-sub-add");
    for (const v of ["Buy paint", "Tape", "Paint wall"]) {
      subAdd.value = v;
      await fireEvent.keyDown(subAdd, { key: "Enter" });
    }
    // Enter in the empty subtask input neither adds a subtask nor creates the task
    await fireEvent.keyDown(subAdd, { key: "Enter" });
    expect(added).toEqual([]);
    expect(subAdd.value).toBe("");
    const rows = () => [...container.querySelectorAll<HTMLElement>(".qx-add-subs .qx-subtask")];
    expect(rows().map((r) => r.querySelector<HTMLInputElement>("input[type=text]")!.value)).toEqual(["Buy paint", "Tape", "Paint wall"]);
    await fireEvent.click(rows()[1].querySelector("button")!);
    await fireEvent.click(rows()[0].querySelector("input[type=checkbox]")!);
    const second = rows()[1].querySelector<HTMLInputElement>("input[type=text]")!;
    second.value = "";
    await fireEvent.change(second);
    expect(second.value).toBe("Paint wall");
    second.value = "Paint walls";
    await fireEvent.change(second);
    expect(q(".qx-add-subs .qx-col-count").textContent).toBe("1/2");
    // Text left in the input becomes one more subtask
    subAdd.value = "Clean up";
    await fireEvent.keyDown(subAdd, { key: "Enter", ctrlKey: true });
    expect(added).toHaveLength(1);
    expect(added[0][3]).toMatchObject({
      subtasks: [
        { title: "Buy paint", done: true },
        { title: "Paint walls", done: false },
        { title: "Clean up", done: false },
      ],
    });
  });

  // @tg: verifies:: [[openspec:new-task-dialog#Collapsible subtasks section#Opens collapsed]]
  // @tg: verifies:: [[openspec:new-task-dialog#Collapsible subtasks section#Collapse with subtasks]]
  it("opens with the subtasks collapsed, and keeps the subtasks and the input's text while collapsed", async () => {
    const { q, container, added } = setup();
    const toggle = q(".qx-add-subs .qx-collapse-toggle");
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(container.querySelector(".qx-sub-add")).toBeNull();
    await fireEvent.click(toggle);
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    const subAdd = q<HTMLInputElement>(".qx-sub-add");
    for (const v of ["A", "B"]) {
      await fireEvent.input(subAdd, { target: { value: v } });
      await fireEvent.keyDown(subAdd, { key: "Enter" });
    }
    await fireEvent.input(subAdd, { target: { value: "C" } });
    await fireEvent.click(toggle);
    expect(container.querySelectorAll(".qx-add-subs .qx-subtask")).toHaveLength(0);
    expect(container.querySelector(".qx-sub-add")).toBeNull();
    // The count stays visible in the collapsed heading
    expect(q(".qx-add-subs .qx-col-count").textContent).toBe("0/2");
    await fireEvent.click(toggle);
    expect(q<HTMLInputElement>(".qx-sub-add").value).toBe("C");
    await fireEvent.click(toggle);
    await fireEvent.input(q(".qx-add-title-inp"), { target: { value: "Paint room" } });
    await fireEvent.click(q(".qx-btn-primary"));
    expect(added[0][3]).toMatchObject({ subtasks: [{ title: "A" }, { title: "B" }, { title: "C" }] });
  });

  // @tg: verifies:: [[openspec:new-task-dialog#Collapsible subtasks section#Type on the heading]]
  it("expands the subtasks and types into their input when a key is typed on the heading", async () => {
    const { q, container, added } = setup();
    const toggle = q(".qx-add-subs .qx-collapse-toggle");
    toggle.focus();
    // Tab, Shift+Tab, arrows and Ctrl+Enter don't expand it
    for (const init of [{ key: "Tab" }, { key: "Tab", shiftKey: true }, { key: "ArrowDown" }, { key: "Enter", ctrlKey: true }])
      await fireEvent.keyDown(toggle, init);
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    // Ctrl+Enter without a title moved the focus to the title
    toggle.focus();
    await fireEvent.keyDown(toggle, { key: "B" });
    const subAdd = q<HTMLInputElement>(".qx-sub-add");
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    expect(document.activeElement).toBe(subAdd);
    expect(subAdd.value).toBe("B");
    // Later keys go to the focused input on their own; the draft follows the input
    await fireEvent.input(subAdd, { target: { value: "Buy" } });
    // Typing on the expanded heading appends to the input's text
    toggle.focus();
    await fireEvent.keyDown(toggle, { key: "!" });
    expect(subAdd.value).toBe("Buy!");
    expect(document.activeElement).toBe(subAdd);
    await fireEvent.input(q(".qx-add-title-inp"), { target: { value: "Shop" } });
    await fireEvent.click(q(".qx-btn-primary"));
    expect(added[0][3]).toMatchObject({ subtasks: [{ title: "Buy!" }] });
    expect(container.querySelectorAll(".qx-add-subs .qx-subtask")).toHaveLength(0);
  });

  // @tg: verifies:: [[openspec:new-task-dialog#Subtasks in the dialog#Reorder subtasks before creating the task]]
  it("reorders the added subtasks by their grip and with Alt+Up/Down", async () => {
    const { q, container, added } = setup();
    await fireEvent.input(q(".qx-add-title-inp"), { target: { value: "Paint room" } });
    await fireEvent.click(q(".qx-add-subs .qx-collapse-toggle"));
    const subAdd = q<HTMLInputElement>(".qx-sub-add");
    for (const v of ["A", "B", "C"]) {
      subAdd.value = v;
      await fireEvent.keyDown(subAdd, { key: "Enter" });
    }
    const rows = () => [...container.querySelectorAll<HTMLElement>(".qx-add-subs .qx-subtask")];
    const titles = () => rows().map((r) => r.querySelector<HTMLInputElement>("input[type=text]")!.value);
    await fireEvent.click(rows()[2].querySelector("input[type=checkbox]")!);
    expect(dragRow(rows()[2], rows()[0]).slid).toEqual({ A: "translateY(30px)", B: "translateY(30px)" });
    await tick();
    await tick();
    expect(rows().map((r) => r.style.transform)).toEqual(["", "", ""]);
    expect(titles()).toEqual(["C", "A", "B"]);
    const a = rows()[1].querySelector<HTMLInputElement>("input[type=text]")!;
    a.focus();
    await fireEvent.keyDown(a, { key: "ArrowDown", altKey: true });
    await tick();
    expect(titles()).toEqual(["C", "B", "A"]);
    expect(document.activeElement).toBe(a);
    // Alt+Down on the last row changes nothing and doesn't create the task
    await fireEvent.keyDown(a, { key: "ArrowDown", altKey: true });
    expect(added).toEqual([]);
    await fireEvent.click(q(".qx-btn-primary"));
    expect(added[0][3]).toMatchObject({
      subtasks: [
        { title: "C", done: true },
        { title: "B", done: false },
        { title: "A", done: false },
      ],
    });
  });

  // @tg: verifies:: [[openspec:new-task-dialog#Keep open#Create several tasks in a row]]
  it("stays open after saving with Keep open, clearing only the title and note", async () => {
    const { q, added, closed } = setup({ dateStr: "2026-12-20", defaultList: "Work" });
    const title = q<HTMLInputElement>(".qx-add-title-inp");
    await fireEvent.click(q<HTMLInputElement>(".qx-add-keep-open"));
    await fireEvent.input(title, { target: { value: "First" } });
    await fireEvent.input(q(".qx-add-note-inp"), { target: { value: "n" } });
    await fireEvent.keyDown(title, { key: "Enter" });
    expect(closed()).toBe(0);
    expect(title.value).toBe("");
    expect(q<HTMLTextAreaElement>(".qx-add-note-inp").value).toBe("");
    expect(document.activeElement).toBe(title);
    await fireEvent.input(title, { target: { value: "Second" } });
    await fireEvent.click(q(".qx-btn-primary"));
    expect(added.map((a) => a.slice(0, 2))).toEqual([["Work", "First"], ["Work", "Second"]]);
    expect(added[1][3]).toMatchObject({ due: "2026-12-20", note: undefined });
    expect(closed()).toBe(0);
  });

  // @tg: verifies:: [[openspec:new-task-dialog#Keep open#Subtasks cleared for the next task]]
  it("clears the subtasks after saving with Keep open", async () => {
    const { q, container, added } = setup();
    await fireEvent.click(q<HTMLInputElement>(".qx-add-keep-open"));
    await fireEvent.input(q(".qx-add-title-inp"), { target: { value: "First" } });
    await fireEvent.click(q(".qx-add-subs .qx-collapse-toggle"));
    const subAdd = q<HTMLInputElement>(".qx-sub-add");
    subAdd.value = "A";
    await fireEvent.keyDown(subAdd, { key: "Enter" });
    subAdd.value = "B";
    await fireEvent.click(q(".qx-btn-primary"));
    expect(added[0][3]).toMatchObject({ subtasks: [{ title: "A" }, { title: "B" }] });
    expect(container.querySelectorAll(".qx-add-subs .qx-subtask")).toHaveLength(0);
    expect(subAdd.value).toBe("");
    await fireEvent.input(q(".qx-add-title-inp"), { target: { value: "Second" } });
    await fireEvent.click(q(".qx-btn-primary"));
    expect(added[1][3]).toMatchObject({ subtasks: undefined });
  });

  // @tg: verifies:: [[openspec:new-task-dialog#Keep open#Reset when the dialog closes]]
  it("starts with Keep open off, even after it was turned on in an earlier dialog", async () => {
    const first = setup();
    await fireEvent.click(first.q<HTMLInputElement>(".qx-add-keep-open"));
    expect(first.q<HTMLInputElement>(".qx-add-keep-open").getAttribute("aria-pressed")).toBe("true");
    first.unmount();
    expect(setup().q<HTMLInputElement>(".qx-add-keep-open").getAttribute("aria-pressed")).toBe("false");
  });

  it("closes with Escape in the title", async () => {
    const { q, added, closed } = setup();
    await fireEvent.keyDown(q(".qx-add-title-inp"), { key: "Escape" });
    expect(closed()).toBe(1);
    expect(added).toEqual([]);
  });
});
