// @vitest-environment jsdom
import { fireEvent, render } from "@testing-library/svelte";
import { describe, expect, it } from "vitest";
import TaskDetail from "#obsidian-plugin/view/task/TaskDetail.svelte";
import type { TaskNode } from "@quiet-tasks/task-parser/model";
import { makeContext } from "./context";

/** A detail drawer whose store records updates and applies them to the task in place, like the real store */
const setup = (md: string) => {
  const { ctx, store } = makeContext({ Inbox: md });
  const list = store.lists[0];
  const task = list.tasks[0];
  ctx.selectedId = task.id;
  const updates: [string, Partial<TaskNode>][] = [];
  store.update = (async (id: string, patch: Partial<TaskNode>) => {
    updates.push([id, patch]);
    Object.assign(store.find(id)!.task, patch);
    ctx.refresh();
  }) as never;
  const added: string[] = [];
  store.addTask = (async (_list: string, title: string) => void added.push(title)) as never;
  const r = render(TaskDetail, { props: { ctx, list, task } });
  return { ctx, task, updates, added, ...r };
};

describe("TaskDetail", () => {
  it("shows the task's fields", () => {
    const { container } = setup("- [ ] Plan trip 📅 2026-12-20 ⏰ 09:30 #travel\n  > Book hotel\n  - [ ] Flights\n");
    expect(container.querySelector<HTMLTextAreaElement>("textarea.qx-detail-title")!.value).toBe("Plan trip");
    expect(container.querySelector<HTMLTextAreaElement>("textarea.qx-detail-note")!.value).toBe("Book hotel");
    expect(container.querySelector<HTMLInputElement>('input[data-focus-key="due"]')!.value).toBe("2026-12-20");
    expect(container.querySelector<HTMLInputElement>('input[data-focus-key="time"]')!.value).toBe("09:30");
    expect(container.textContent).toContain("travel");
    expect(container.querySelector<HTMLInputElement>('input[data-focus-key^="sub-title:"]')!.value).toBe("Flights");
  });

  it("saves a changed title", async () => {
    const { container, updates } = setup("- [ ] Old\n");
    const title = container.querySelector<HTMLTextAreaElement>("textarea.qx-detail-title")!;
    title.value = "New";
    await fireEvent.change(title);
    expect(updates).toEqual([["Inbox:0", { title: "New" }]]);
  });

  it("restores an emptied title instead of saving it", async () => {
    const { container, updates } = setup("- [ ] Keep\n");
    const title = container.querySelector<HTMLTextAreaElement>("textarea.qx-detail-title")!;
    title.value = "  ";
    await fireEvent.change(title);
    expect(updates).toEqual([]);
    expect(title.value).toBe("Keep");
  });

  it("sets the priority with the pills and follows the update", async () => {
    const { container, updates } = setup("- [ ] Task\n");
    const pills = [...container.querySelectorAll<HTMLElement>(".qx-pri-pill")];
    expect(pills[3].getAttribute("aria-checked")).toBe("true");
    await fireEvent.click(pills[0]);
    expect(updates).toEqual([["Inbox:0", { important: true, urgent: true }]]);
    expect(pills[0].getAttribute("aria-checked")).toBe("true");
    expect(pills[3].getAttribute("aria-checked")).toBe("false");
  });

  it("adds a subtask with Enter and clears the input", async () => {
    const { container, added } = setup("- [ ] Task\n");
    await fireEvent.click(container.querySelector(".qx-collapse-toggle")!);
    const input = container.querySelector<HTMLInputElement>(".qx-sub-add")!;
    input.value = "Step one";
    await fireEvent.keyDown(input, { key: "Enter" });
    expect(added).toEqual(["Step one"]);
    expect(input.value).toBe("");
  });

  // @tg: verifies:: [[openspec:task-detail#Collapsible subtasks section#Task without subtasks]]
  it("starts with the subtasks collapsed for a task without subtasks", async () => {
    const { container } = setup("- [ ] Task\n");
    const toggle = container.querySelector<HTMLElement>(".qx-collapse-toggle")!;
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(container.querySelector(".qx-sub-add")).toBeNull();
    expect(container.querySelector(".qx-detail-subhead .qx-col-count")).toBeNull();
    await fireEvent.click(toggle);
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    expect(container.querySelector(".qx-sub-add")).not.toBeNull();
  });

  // @tg: verifies:: [[openspec:task-detail#Collapsible subtasks section#Collapse a task's subtasks]]
  it("starts expanded for a task with subtasks, and keeps the count when collapsed", async () => {
    const { container } = setup("- [ ] Task\n  - [ ] A\n  - [x] B\n");
    const toggle = container.querySelector<HTMLElement>(".qx-collapse-toggle")!;
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    expect(container.querySelectorAll(".qx-subtask")).toHaveLength(1);
    expect(container.querySelector(".qx-sub-done-detail")).not.toBeNull();
    await fireEvent.click(toggle);
    expect(container.querySelectorAll(".qx-subtask")).toHaveLength(0);
    expect(container.querySelector(".qx-sub-done-detail")).toBeNull();
    expect(container.querySelector(".qx-sub-add")).toBeNull();
    expect(container.querySelector(".qx-detail-subhead .qx-col-count")!.textContent).toBe("1/2");
  });

  // @tg: verifies:: [[openspec:task-detail#Collapsible subtasks section#Type on the heading]]
  it("expands the subtasks and types into their input when a key is typed on the heading", async () => {
    const { container, added } = setup("- [ ] Task\n");
    const toggle = container.querySelector<HTMLElement>(".qx-collapse-toggle")!;
    toggle.focus();
    await fireEvent.keyDown(toggle, { key: " " });
    await fireEvent.keyDown(toggle, { key: "Tab", shiftKey: true });
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    await fireEvent.keyDown(toggle, { key: "x" });
    const input = container.querySelector<HTMLInputElement>(".qx-sub-add")!;
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    expect(document.activeElement).toBe(input);
    expect(input.value).toBe("x");
    expect(added).toEqual([]);
  });
});
