import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_SETTINGS } from "#obsidian-plugin/settings/index";
import { TaskStore } from "#obsidian-plugin/store";
import { parseMarkdown } from "@quiet-tasks/task-parser/format/listFile";
import type { ListInfo } from "@quiet-tasks/task-parser/model";
import { MIN_VISIBLE_MS, SLOW_WRITE_MS, WriteActivity } from "@quiet-tasks/task-store/writeActivity";

/** A write that finishes when the returned `done()` is called */
function deferred() {
  let done!: () => void;
  const promise = new Promise<void>((r) => (done = r));
  return { promise, done };
}

describe("WriteActivity", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  // @tg: verifies:: [[openspec:main-view#Progress indicator for slow saves#Quick save]]
  it("reports nothing for writes that finish within the delay", async () => {
    const changes: boolean[] = [];
    const activity = new WriteActivity((b) => changes.push(b));
    const w = deferred();
    const run = activity.track(() => w.promise);
    await vi.advanceTimersByTimeAsync(SLOW_WRITE_MS - 100);
    w.done();
    await run;
    await vi.advanceTimersByTimeAsync(SLOW_WRITE_MS * 2);
    expect(changes).toEqual([]);
    expect(activity.busy).toBe(false);
  });

  // @tg: verifies:: [[openspec:main-view#Progress indicator for slow saves#Slow save]]
  it("reports a write still running after the delay, and its end", async () => {
    const changes: boolean[] = [];
    const activity = new WriteActivity((b) => changes.push(b));
    const w = deferred();
    const run = activity.track(() => w.promise);
    await vi.advanceTimersByTimeAsync(SLOW_WRITE_MS - 1);
    expect(changes).toEqual([]);
    await vi.advanceTimersByTimeAsync(1);
    expect(changes).toEqual([true]);
    expect(activity.busy).toBe(true);
    await vi.advanceTimersByTimeAsync(MIN_VISIBLE_MS);
    w.done();
    await run;
    await vi.advanceTimersByTimeAsync(1);
    expect(changes).toEqual([true, false]);
  });

  // @tg: verifies:: [[openspec:main-view#Progress indicator for slow saves#Several files at once]]
  it("counts consecutive writes of one operation as one stretch", async () => {
    const changes: boolean[] = [];
    const activity = new WriteActivity((b) => changes.push(b));
    const op = (async () => {
      // Three files of 400 ms each: the count drops to zero between them, but only for a microtask
      for (let i = 0; i < 3; i++) await activity.track(() => new Promise<void>((r) => setTimeout(r, 400)));
    })();
    await vi.advanceTimersByTimeAsync(SLOW_WRITE_MS);
    expect(changes).toEqual([true]);
    await vi.advanceTimersByTimeAsync(200);
    await op;
    expect(changes).toEqual([true]);
    await vi.advanceTimersByTimeAsync(MIN_VISIBLE_MS);
    expect(changes).toEqual([true, false]);
  });

  it("keeps the indicator for a moment once shown", async () => {
    const changes: boolean[] = [];
    const activity = new WriteActivity((b) => changes.push(b));
    const run = activity.track(() => new Promise<void>((r) => setTimeout(r, SLOW_WRITE_MS + 50)));
    await vi.advanceTimersByTimeAsync(SLOW_WRITE_MS + 50);
    await run;
    expect(changes).toEqual([true]);
    await vi.advanceTimersByTimeAsync(MIN_VISIBLE_MS - 60);
    expect(changes).toEqual([true]);
    await vi.advanceTimersByTimeAsync(20);
    expect(changes).toEqual([true, false]);
  });

  it("ends the stretch when a write fails", async () => {
    const changes: boolean[] = [];
    const activity = new WriteActivity((b) => changes.push(b), 100, 0);
    const run = activity.track(() => new Promise<void>((_, rej) => setTimeout(() => rej(new Error("disk full")), 200)));
    const caught = run.catch((e: Error) => e.message);
    await vi.advanceTimersByTimeAsync(200);
    expect(await caught).toBe("disk full");
    await vi.advanceTimersByTimeAsync(1);
    expect(changes).toEqual([true, false]);
  });
});

describe("TaskStore write tracking", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  // @tg: verifies:: [[openspec:main-view#Progress indicator for slow saves#Move to shelf on a slow vault]]
  it("triggers writing while a slow list write runs", async () => {
    const file = { path: "Projects/Inbox.md" };
    let content = "";
    const app = {
      vault: {
        getAbstractFileByPath: () => null,
        getMarkdownFiles: () => [],
        createFolder: async () => {},
        create: (_p: string, t: string) => new Promise((r) => setTimeout(() => r((content = t, file)), 3000)),
      },
    };
    const store = new TaskStore(app as never, () => DEFAULT_SETTINGS);
    store.lists = [
      { name: "Inbox", path: file.path, frontmatter: "", preamble: "", tasks: parseMarkdown("- [ ] Call the bank\n", "Inbox:") },
    ] as unknown as ListInfo[];
    const events: boolean[] = [];
    store.on("writing", (b: boolean) => events.push(b));
    const id = store.lists[0].tasks[0].id;
    const shelving = store.setShelved([id], true);
    await vi.advanceTimersByTimeAsync(SLOW_WRITE_MS);
    expect(events).toEqual([true]);
    await vi.advanceTimersByTimeAsync(2000);
    expect(await shelving).toBe(1);
    expect(content).toContain("Call the bank");
    await vi.advanceTimersByTimeAsync(1);
    expect(events).toEqual([true, false]);
  });
});
