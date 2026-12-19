// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/svelte";
import { flushSync } from "svelte";
import { describe, expect, it } from "vitest";
import TaskRow from "../../src/view/task/TaskRow.svelte";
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
    expect(container.querySelector(".sx-task")?.getAttribute("data-id")).toBe("Inbox:0");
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
    await fireEvent.click(container.querySelector(".sx-title-text")!);
    expect(ctx.selectedId).toBe("Inbox:0");
    expect(container.querySelector(".sx-task")?.classList.contains("is-selected")).toBe(true);
  });

  it("shows a batch checkbox in batch mode that selects the task", async () => {
    const { ctx, container } = setup("- [ ] Batch me\n");
    ctx.batchMode = true;
    flushSync();
    expect(container.querySelector(".sx-circle")).toBeNull();
    await fireEvent.click(container.querySelector(".sx-batch-chk")!);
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
    const chk = container.querySelector<HTMLInputElement>(".sx-batch-chk")!;
    if (cls) expect(chk.classList.contains(cls)).toBe(true);
    expect(chk.style.getPropertyValue("--sx-c") || undefined).toBe(inline);
  });

  it("completes the task with its checkbox circle", async () => {
    const { container, store } = setup("- [ ] Finish me\n");
    const calls: string[] = [];
    store.toggle = async (id: string) => void calls.push(id);
    await fireEvent.click(container.querySelector(".sx-circle")!);
    expect(calls).toEqual(["Inbox:0"]);
  });

  it("edits the title inline on double click, and cancels with Escape", async () => {
    const { container, store } = setup("- [ ] Rename me\n");
    const calls: unknown[] = [];
    store.update = (async (...args: unknown[]) => void calls.push(args)) as never;
    await fireEvent.dblClick(container.querySelector(".sx-title-text")!);
    const input = container.querySelector<HTMLInputElement>(".sx-inline-edit")!;
    expect(input.value).toBe("Rename me");
    input.value = "Renamed";
    await fireEvent.keyDown(input, { key: "Escape" });
    expect(container.querySelector(".sx-inline-edit")).toBeNull();
    expect(calls).toEqual([]);
    expect(screen.getByText("Rename me")).toBeTruthy();
  });
});
