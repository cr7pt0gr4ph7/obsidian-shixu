// @vitest-environment jsdom
import { render } from "@testing-library/svelte";
import { flushSync } from "svelte";
import { afterEach, describe, expect, it, vi } from "vitest";
import ListBoard from "#obsidian-plugin/view/boards/ListBoard.svelte";
import { FIRST_PAINT_ROWS } from "#obsidian-plugin/view/context.svelte.js";
import { makeContext } from "./context";

const tasks = (prefix: string, n: number) => Array.from({ length: n }, (_, i) => `- [ ] ${prefix} ${i + 1}`).join("\n");
const rowsIn = (c: HTMLElement, list: string) => c.querySelectorAll(`.qx-list-section[data-list="${list}"] .qx-task`).length;

describe("ListBoard", () => {
  afterEach(() => vi.useRealTimers());

  it("mounts the first rows of the board before the first paint after a switch, and the rest right after it", () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "requestAnimationFrame"] });
    const { ctx } = makeContext({ A: tasks("a", 30), B: tasks("b", 30) });
    ctx.setSection("all");
    const { container } = render(ListBoard, { props: { ctx } });
    flushSync();
    expect(rowsIn(container, "A")).toBe(30);
    expect(rowsIn(container, "B")).toBe(FIRST_PAINT_ROWS - 30);
    // The open count in the header is the full one
    expect(container.querySelector('.qx-list-section[data-list="B"] .qx-col-count')?.textContent).toBe("30");

    vi.runAllTimers();
    flushSync();
    expect(ctx.firstPaint).toBe(false);
    expect(rowsIn(container, "B")).toBe(30);
  });

  it("doesn't count the rows of collapsed lists as above the next list", () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "requestAnimationFrame"] });
    const { ctx } = makeContext({ A: tasks("a", 50), B: tasks("b", 30) });
    ctx.collapsedGroups.add("all:A");
    ctx.setSection("all");
    const { container } = render(ListBoard, { props: { ctx } });
    flushSync();
    expect(rowsIn(container, "A")).toBe(0);
    expect(rowsIn(container, "B")).toBe(30);
  });
});
