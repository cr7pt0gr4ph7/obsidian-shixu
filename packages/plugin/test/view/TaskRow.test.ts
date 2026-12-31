// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/svelte";
import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";
import { Menu } from "obsidian";
import { tr } from "@quiet-tasks/i18n";
import ListBoard from "#obsidian-plugin/view/boards/ListBoard.svelte";
import TaskRow from "#obsidian-plugin/view/task/TaskRow.svelte";
import { makeContext } from "./context";

const setup = (md: string) => {
  const { ctx, store } = makeContext({ Inbox: md });
  const list = store.lists[0];
  const task = list.tasks[0];
  const r = render(TaskRow, { props: { ctx, list, task } });
  return { ctx, store, list, task, ...r };
};

describe("TaskRow", () => {
  it("shows the title, tags and subtask count", () => {
    const { container } = setup("- [ ] Write report #work\n  - [ ] Outline\n  - [x] Sources\n");
    expect(screen.getByText("Write report")).toBeTruthy();
    expect(container.querySelector(".qx-task")?.getAttribute("data-id")).toBe("Inbox:0");
    expect(container.textContent).toContain("work");
  });

  it("follows in-place store changes after a refresh", () => {
    const { ctx, task } = setup("- [ ] Old title\n");
    task.title = "New title";
    ctx.refresh();
    flushSync();
    expect(screen.getByText("New title")).toBeTruthy();
  });

  it("selects the task on click", async () => {
    const { ctx, container } = setup("- [ ] Pick me\n");
    await fireEvent.click(container.querySelector(".qx-title-text")!);
    expect(ctx.selectedId).toBe("Inbox:0");
    expect(container.querySelector(".qx-task")?.classList.contains("is-selected")).toBe(true);
  });

  it("shows a batch checkbox in batch mode that selects the task", async () => {
    const { ctx, container } = setup("- [ ] Batch me\n");
    ctx.batchMode = true;
    flushSync();
    expect(container.querySelector(".qx-circle")).toBeNull();
    await fireEvent.click(container.querySelector(".qx-batch-chk")!);
    expect(ctx.batchIds.has("Inbox:0")).toBe(true);
  });

  // @tg: verifies:: [[openspec:task-rows#Batch mode#Checkbox in the list color]]
  it.each([
    ["teal", "c-teal", undefined],
    ["#2563eb", undefined, "#2563eb"],
  ])("gives the batch checkbox the list color %s, like the circle", (listColor, cls, inline) => {
    const { ctx, store, container } = setup("- [ ] Colored\n");
    store.colorOf = () => listColor;
    ctx.batchMode = true;
    ctx.refresh();
    flushSync();
    const chk = container.querySelector<HTMLInputElement>(".qx-batch-chk")!;
    if (cls) expect(chk.classList.contains(cls)).toBe(true);
    expect(chk.style.getPropertyValue("--qx-c") || undefined).toBe(inline);
  });

  it("completes the task with its checkbox circle", async () => {
    const { container, store } = setup("- [ ] Finish me\n");
    const calls: string[] = [];
    store.toggle = async (id: string) => void calls.push(id);
    await fireEvent.click(container.querySelector(".qx-circle")!);
    expect(calls).toEqual(["Inbox:0"]);
  });

  it("edits the title inline on double click, and cancels with Escape", async () => {
    const { container, store } = setup("- [ ] Rename me\n");
    const calls: unknown[] = [];
    store.update = (async (...args: unknown[]) => void calls.push(args)) as never;
    await fireEvent.dblClick(container.querySelector(".qx-title-text")!);
    const input = container.querySelector<HTMLInputElement>(".qx-inline-edit")!;
    expect(input.value).toBe("Rename me");
    input.value = "Renamed";
    await fireEvent.keyDown(input, { key: "Escape" });
    expect(container.querySelector(".qx-inline-edit")).toBeNull();
    expect(calls).toEqual([]);
    expect(screen.getByText("Rename me")).toBeTruthy();
  });
});

describe("Move to new task", () => {
  // Not implemented by jsdom
  Element.prototype.scrollIntoView ??= () => {};

  const setup = () => {
    const made = makeContext({ Inbox: "- [ ] Plan trip #travel\n  - [ ] Book flight\n  - [ ] Book hotel\n- [ ] Other\n" });
    const { ctx, store } = made;
    store.on("update", () => ctx.refresh());
    ctx.setSection("all");
    const r = render(ListBoard, { target: ctx.contentEl, props: { ctx } });
    flushSync();
    ctx.expanded.add("Inbox:0");
    flushSync();
    const menuOf = (title: string) => {
      const line = [...r.container.querySelectorAll<HTMLElement>(".qx-task-line")].find((el) => el.querySelector(".qx-title-text")?.textContent === title)!;
      fireEvent.contextMenu(line);
      return Menu.last!.items.filter((i) => !i.isSeparator);
    };
    const titles = () => [...r.container.querySelectorAll(".qx-task:not(.qx-is-subtask) > .qx-task-line .qx-title-text")].map((el) => el.textContent);
    const choose = async (title: string) => {
      menuOf(title).find((i) => i.title === tr("view.moveToNewTask"))!.handleEvent(new MouseEvent("click"));
      await vi.waitFor(() => expect(ctx.newTaskDraft).not.toBeNull());
      flushSync();
      return r.container.querySelector<HTMLInputElement>(".qx-newtask-input")!;
    };
    return { ...made, ...r, menuOf, titles, choose };
  };

  // @tg: verifies:: [[openspec:task-rows#Moving a subtask to a new task#Menu item only for subtasks]]
  it("is offered below Postpone one week for subtasks only", () => {
    const { menuOf } = setup();
    const sub = menuOf("Book hotel").map((i) => i.title);
    expect(sub[sub.indexOf(tr("view.postponeOneWeek")) + 1]).toBe(tr("view.moveToNewTask"));
    expect(menuOf("Plan trip").map((i) => i.title)).not.toContain(tr("view.moveToNewTask"));
  });

  // @tg: verifies:: [[openspec:task-rows#Moving a subtask to a new task#Keep the parent's title]]
  it("shows an empty field with the parent's title as placeholder, and keeps that title on Enter", async () => {
    const { choose, ctx, store, titles, container } = setup();
    const input = await choose("Book hotel");
    expect(input.value).toBe("");
    expect(input.placeholder).toBe("Plan trip");
    expect(document.activeElement).toBe(input);
    await fireEvent.keyDown(input, { key: "Enter" });
    flushSync();
    expect(container.querySelector(".qx-newtask-input")).toBeNull();
    expect(ctx.newTaskDraft).toBeNull();
    expect(titles()).toEqual(["Plan trip", "Plan trip", "Other"]);
    const created = store.lists[0].tasks[1];
    expect(created).toMatchObject({ title: "Plan trip", tags: ["travel"] });
    expect(created.children.map((c) => c.title)).toEqual(["Book hotel"]);
    // Expanded, so the moved subtask shows
    expect(container.querySelector(`.qx-task[data-id="${created.id}"] .qx-is-subtask .qx-title-text`)?.textContent).toBe("Book hotel");
  });

  // @tg: verifies:: [[openspec:task-rows#Moving a subtask to a new task#Type a title]]
  it.each([["Enter"], ["blur"]])("uses the typed title (%s)", async (how) => {
    const { choose, store } = setup();
    const input = await choose("Book hotel");
    input.value = "Hotel";
    if (how === "Enter") await fireEvent.keyDown(input, { key: "Enter" });
    else await fireEvent.blur(input);
    await vi.waitFor(() => expect(store.lists[0].tasks[1].title).toBe("Hotel"));
  });

  // @tg: verifies:: [[openspec:task-rows#Moving a subtask to a new task#Escape cancels]]
  it("cancels the move with Escape", async () => {
    const { choose, store, ctx, container } = setup();
    const input = await choose("Book hotel");
    const newId = store.lists[0].tasks[1].id;
    const cancelled: string[] = [];
    store.cancelMoveToNewTask = async (id: string) => {
      cancelled.push(id);
      return true;
    };
    input.value = "Hotel";
    await fireEvent.keyDown(input, { key: "Escape" });
    flushSync();
    expect(cancelled).toEqual([newId]);
    expect(ctx.newTaskDraft).toBeNull();
    expect(container.querySelector(".qx-newtask-input")).toBeNull();
  });
});
