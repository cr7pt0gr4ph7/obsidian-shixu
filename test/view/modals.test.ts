// @vitest-environment jsdom
import { fireEvent, render } from "@testing-library/svelte";
import { describe, expect, it } from "vitest";
import { today } from "../../src/parser/dates";
import AddTask from "../../src/view/modals/AddTask.svelte";
import ListAppearance from "../../src/view/modals/ListAppearance.svelte";
import { makeContext } from "./context";

describe("ListAppearance", () => {
  it("previews the picked color and icon, and applies them", async () => {
    const { store } = makeContext({ Inbox: "", Work: "" });
    const applied: unknown[] = [];
    store.setListAppearance = (async (...args: unknown[]) => void applied.push(args)) as never;
    let closed = 0;
    const { container } = render(ListAppearance, { props: { store, listName: "Work", close: () => closed++ } });
    const swatches = [...container.querySelectorAll<HTMLElement>(".sx-appear-swatch")];
    const icons = [...container.querySelectorAll<HTMLElement>(".sx-appear-icon-btn")];
    expect(swatches.filter((s) => s.textContent === "✓")).toHaveLength(1);
    await fireEvent.click(swatches[3]);
    await fireEvent.click(icons[2]);
    const color = swatches[3].className.match(/c-(\S+)/)![1];
    expect(container.querySelector(".sx-appear-badge")?.className).toBe(`sx-appear-badge c-${color}`);
    expect(container.querySelector(".sx-appear-badge")?.getAttribute("data-icon")).toBe(icons[2].getAttribute("data-icon"));
    expect(container.querySelector(".sx-appear-icons")?.classList.contains(`c-${color}`)).toBe(true);
    expect(swatches[3].textContent).toBe("✓");
    await fireEvent.click(container.querySelector(".sx-btn-primary")!);
    expect(applied).toEqual([["Work", color, icons[2].getAttribute("data-icon")]]);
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
    const pri = container.querySelectorAll(".sx-add-pills")[1].querySelectorAll("button");
    expect(pri[1].getAttribute("aria-checked")).toBe("true");
    expect(q<HTMLSelectElement>(".sx-field-list").value).toBe("Work");
    expect(q<HTMLInputElement>(".sx-add-tag-inp").value).toBe("#home");
  });

  it("shows the span of a multi-day task and deselects the date pills", async () => {
    const { container, q } = setup({ dateStr: "2026-12-20" });
    const start = container.querySelectorAll<HTMLInputElement>("input[type=date]")[0];
    start.value = "2026-12-18";
    await fireEvent.change(start);
    expect(q(".sx-add-span-badge").classList.contains("sx-hidden")).toBe(false);
    expect(container.querySelectorAll(".sx-add-pills")[0].querySelector(".is-on")).toBeNull();
    // "No date" clears the start date too
    const datePills = container.querySelectorAll<HTMLElement>(".sx-add-pills")[0].querySelectorAll("button");
    await fireEvent.click(datePills[datePills.length - 1]);
    expect(start.value).toBe("");
    expect(q(".sx-add-span-badge").classList.contains("sx-hidden")).toBe(true);
  });

  it("submits with Enter in the title, and not without a title", async () => {
    const { q, added, closed } = setup();
    const title = q<HTMLInputElement>(".sx-add-title-inp");
    await fireEvent.keyDown(title, { key: "Enter" });
    expect(added).toEqual([]);
    await fireEvent.input(title, { target: { value: "Plan trip" } });
    await fireEvent.input(q(".sx-add-note-inp"), { target: { value: "a\n\nb" } });
    await fireEvent.input(q(".sx-add-tag-inp"), { target: { value: "#x, y" } });
    await fireEvent.keyDown(title, { key: "Enter" });
    expect(added).toHaveLength(1);
    expect(added[0].slice(0, 2)).toEqual(["Inbox", "Plan trip"]);
    expect(added[0][3]).toMatchObject({ due: null, important: false, urgent: false, tags: ["x", "y"], note: ["a", "b"], status: " " });
    expect(closed()).toBe(1);
  });

  it("creates a completed task with Ctrl+Shift+Enter, dated today", async () => {
    const { q, added } = setup();
    await fireEvent.input(q(".sx-add-title-inp"), { target: { value: "Done already" } });
    await fireEvent.keyDown(q(".sx-add-note-inp"), { key: "Enter", ctrlKey: true, shiftKey: true });
    expect(added[0][3]).toMatchObject({ status: "x", due: today(), completedAt: today() });
  });

  // @tg: verifies:: [[openspec:new-task-dialog#Keep open#Create several tasks in a row]]
  it("stays open after saving with Keep open, clearing only the title and note", async () => {
    const { q, added, closed } = setup({ dateStr: "2026-12-20", defaultList: "Work" });
    const title = q<HTMLInputElement>(".sx-add-title-inp");
    await fireEvent.click(q<HTMLInputElement>(".sx-add-keep-open input"));
    await fireEvent.input(title, { target: { value: "First" } });
    await fireEvent.input(q(".sx-add-note-inp"), { target: { value: "n" } });
    await fireEvent.keyDown(title, { key: "Enter" });
    expect(closed()).toBe(0);
    expect(title.value).toBe("");
    expect(q<HTMLTextAreaElement>(".sx-add-note-inp").value).toBe("");
    expect(document.activeElement).toBe(title);
    await fireEvent.input(title, { target: { value: "Second" } });
    await fireEvent.click(q(".sx-btn-primary"));
    expect(added.map((a) => a.slice(0, 2))).toEqual([["Work", "First"], ["Work", "Second"]]);
    expect(added[1][3]).toMatchObject({ due: "2026-12-20", note: undefined });
    expect(closed()).toBe(0);
  });

  // @tg: verifies:: [[openspec:new-task-dialog#Keep open#Remembered for the next dialog]]
  it("remembers Keep open for the next dialog", async () => {
    const open = () => {
      const r = setup();
      return { ...r, box: r.q<HTMLInputElement>(".sx-add-keep-open input") };
    };
    let d = open();
    if (!d.box.checked) await fireEvent.click(d.box);
    d.unmount();
    d = open();
    expect(d.box.checked).toBe(true);
    await fireEvent.click(d.box);
    d.unmount();
    expect(open().box.checked).toBe(false);
  });

  it("closes with Escape in the title", async () => {
    const { q, added, closed } = setup();
    await fireEvent.keyDown(q(".sx-add-title-inp"), { key: "Escape" });
    expect(closed()).toBe(1);
    expect(added).toEqual([]);
  });
});
