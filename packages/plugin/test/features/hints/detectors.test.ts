// Detectors of the usage hints (src/features/hints/detectors.ts) and the patterns of the first hints (src/features/hints/definitions.ts)
import { describe, expect, it } from "vitest";
import { anyOf, countWithin, frequentSet, once, sequence, streak, times, type Detector } from "#obsidian-plugin/features/hints/detectors";
import { HINTS } from "#obsidian-plugin/features/hints/definitions";
import type { HintEvent, HintEventMap, HintEventName } from "#obsidian-plugin/features/hints/events";
import { setLang } from "@quiet-tasks/i18n";

const ev = <K extends HintEventName>(name: K, data: HintEventMap[K], time = 0) => ({ name, data, time }) as HintEvent;
const changed = (taskId: string, change: HintEventMap["task.changed"]["change"], value?: string, time = 0, via: HintEventMap["task.changed"]["via"] = "menu") =>
  ev("task.changed", { taskId, change, value, via }, time);
const nav = (name: string, time = 0, { kind = "list", pinned = false, via = "sidebar", available = 16 }: Partial<HintEventMap["nav.selected"]> = {}) =>
  ev("nav.selected", { kind, name, pinned, via, available }, time);

/** Feed events in order; returns the index of each event that matched */
function feed(d: Detector, events: HintEvent[]): number[] {
  return events.flatMap((e, i) => (d.feed(e) ? [i] : []));
}

const def = (id: string) => HINTS.find((h) => h.id === id)!;

describe("once and anyOf", () => {
  it("matches every accepted event, and any of several detectors", () => {
    const d = anyOf(
      once((e) => e.name === "batch.entered"),
      once((e) => e.name === "newTask.opened")
    );
    expect(feed(d, [ev("newTask.closed", { created: 0 }), ev("batch.entered", {}), ev("newTask.opened", {})])).toEqual([1, 2]);
  });
});

describe("streak", () => {
  const d = () =>
    streak({
      match: (e) => e.name === "task.changed",
      key: (e) => (e.name === "task.changed" ? `${e.data.change}:${e.data.value}` : ""),
      distinct: (e) => (e.name === "task.changed" ? e.data.taskId : ""),
      count: 3,
      maxGap: 60_000,
      breakOn: (e) => e.name === "batch.entered",
      params: (events) => ({ n: String(events.length) }),
    });

  it("matches three equal changes of different tasks and starts over afterwards", () => {
    const s = d();
    expect(feed(s, [changed("a", "move", "Work", 0), changed("b", "move", "Work", 10), changed("c", "move", "Work", 20)])).toEqual([2]);
    expect(s.feed(changed("d", "move", "Work", 30))).toBeNull();
  });

  it("restarts on another key, ignores repeats of a task and other events, and stops at breakOn", () => {
    expect(feed(d(), [changed("a", "move", "Work"), changed("b", "move", "Home"), changed("c", "move", "Work")])).toEqual([]);
    expect(feed(d(), [changed("a", "delete"), changed("a", "delete"), changed("a", "delete")])).toEqual([]);
    expect(feed(d(), [changed("a", "delete"), ev("newTask.opened", {}), changed("b", "delete"), changed("c", "delete")])).toEqual([3]);
    expect(feed(d(), [changed("a", "delete"), changed("b", "delete"), ev("batch.entered", {}), changed("c", "delete")])).toEqual([]);
  });

  it("restarts after a pause longer than maxGap", () => {
    expect(feed(d(), [changed("a", "delete", undefined, 0), changed("b", "delete", undefined, 60_000), changed("c", "delete", undefined, 120_001)])).toEqual([]);
    expect(feed(d(), [changed("a", "delete", undefined, 0), changed("b", "delete", undefined, 60_000), changed("c", "delete", undefined, 120_000)])).toEqual([2]);
  });

  it("hands the streak's events to params", () => {
    const s = d();
    feed(s, [changed("a", "delete"), changed("b", "delete")]);
    expect(s.feed(changed("c", "delete"))).toEqual({ params: { n: "3" } });
  });
});

describe("sequence", () => {
  const steps = [(e: HintEvent) => e.name === "newTask.opened", (e: HintEvent) => e.name === "newTask.closed"];

  it("matches the steps in order and ignores other events", () => {
    const s = sequence(steps, { within: 1000 });
    expect(feed(s, [ev("newTask.closed", { created: 1 }), ev("newTask.opened", {}), ev("batch.entered", {}), ev("newTask.closed", { created: 1 })])).toEqual([3]);
  });

  it("starts over after a late step, counting it as the first step if it is one", () => {
    const s = sequence([steps[0], steps[0]], { within: 1000 });
    expect(feed(s, [ev("newTask.opened", {}, 0), ev("newTask.opened", {}, 2000), ev("newTask.opened", {}, 2500)])).toEqual([2]);
  });

  it("starts over on resetOn", () => {
    const s = sequence(steps, { within: 1000, resetOn: (e) => e.name === "batch.entered" });
    expect(feed(s, [ev("newTask.opened", {}), ev("batch.entered", {}), ev("newTask.closed", { created: 1 })])).toEqual([]);
  });
});

describe("frequentSet", () => {
  const d = () =>
    frequentSet({
      match: (e) => e.name === "nav.selected",
      key: (e) => (e.name === "nav.selected" ? e.data.name : ""),
      window: 12,
      maxAge: 20 * 60_000,
      minHits: 3,
      minSize: 2,
      maxSize: 3,
      share: 0.6,
      minSwitches: 4,
      params: (keys) => ({ names: keys.join(",") }),
    });

  it("finds two lists chosen again and again with others in between", () => {
    const names = ["Work", "Home", "Reading", "Work", "Home", "Errands", "Work", "Home"];
    const s = d();
    expect(feed(s, names.map((n, i) => nav(n, i * 1000)))).toEqual([7]);
  });

  it("names the set, most frequent first", () => {
    const s = d();
    let hit = null;
    for (const [i, n] of ["Work", "Home", "Work", "Home", "Work", "Home"].entries()) hit = s.feed(nav(n, i)) ?? hit;
    expect(hit).toEqual({ params: { names: "Work,Home" } });
  });

  it("doesn't match choices spread over many keys, or without enough switches", () => {
    expect(feed(d(), Array.from({ length: 12 }, (_, i) => nav(`L${i}`, i)))).toEqual([]);
    expect(feed(d(), ["A", "A", "A", "B", "B", "B"].map((n, i) => nav(n, i)))).toEqual([]);
  });

  it("forgets choices older than maxAge", () => {
    const names = ["Work", "Home", "Work", "Home", "Work", "Home"];
    expect(feed(d(), names.map((n, i) => nav(n, i * 5 * 60_000)))).toEqual([]);
  });
});

describe("batch actions hint", () => {
  // @tg: verifies:: [[openspec:usage-hints#Batch actions hint#Checking circles doesn't count]]
  it("ignores checking circles and rescheduling to other dates", () => {
    const t = def("batch-actions").trigger();
    expect(feed(t, ["a", "b", "c"].map((id) => changed(id, "complete", undefined, 0, "circle")))).toEqual([]);
    expect(feed(t, ["a", "b", "c"].map((id) => changed(id, "reschedule", "date")))).toEqual([]);
    expect(feed(t, ["a", "b", "c"].map((id) => changed(id, "complete", undefined, 0, "drawer")))).toEqual([2]);
  });

  it("is interrupted by a change batch mode doesn't offer and by batch mode", () => {
    const t = () => def("batch-actions").trigger();
    expect(feed(t(), [changed("a", "delete"), changed("b", "reopen"), changed("c", "delete"), changed("d", "delete")])).toEqual([]);
    expect(feed(t(), [changed("a", "delete"), ev("batch.entered", {}), changed("c", "delete"), changed("d", "delete")])).toEqual([]);
    expect(feed(t(), [changed("a", "delete"), changed("b", "delete"), ev("undo.done", {}), changed("c", "delete")])).toEqual([]);
  });

  it("is never retired by using batch mode", () => {
    expect(def("batch-actions").known).toBeUndefined();
  });
});

describe("keep open hint", () => {
  const created = (time: number, keepOpen = false) => ev("newTask.created", { keepOpen, asDone: false }, time);
  const closed = (time: number, n = 1) => ev("newTask.closed", { created: n }, time);
  const opened = (time: number) => ev("newTask.opened", {}, time);

  it("fires on the third opening after two quick creations", () => {
    const t = def("new-task-keep-open").trigger();
    expect(feed(t, [opened(0), created(10), closed(20), opened(30), created(40), closed(50), opened(60)])).toEqual([6]);
  });

  it("starts over after a change outside the dialog or a dialog closed without a task", () => {
    const t = () => def("new-task-keep-open").trigger();
    expect(feed(t(), [created(10), closed(20), changed("x", "delete", undefined, 25), opened(30), created(40), closed(50), opened(60)])).toEqual([]);
    expect(feed(t(), [created(10), closed(20), opened(30), closed(40, 0), opened(50)])).toEqual([]);
  });

  it("is known after turning Keep open on, or two tasks in one opening", () => {
    const k = def("new-task-keep-open").known();
    expect(feed(k, [ev("newTask.keepOpenToggled", { on: false }), ev("newTask.keepOpenToggled", { on: true })])).toEqual([1]);
    expect(feed(def("new-task-keep-open").known(), [opened(0), created(1), closed(2), opened(3), created(4), created(5)])).toEqual([5]);
  });
});

describe("pin to favorites hint", () => {
  it("leaves out pinned entries and choices in My favorites", () => {
    const t = def("pin-favorites").trigger();
    const names = ["Work", "Home", "Work", "Home", "Work", "Home"];
    expect(feed(t, names.map((n, i) => nav(n, i, { pinned: true })))).toEqual([]);
    expect(feed(t, names.map((n, i) => nav(n, i, { via: "favorites" })))).toEqual([]);
  });

  it("needs a sidebar with at least eight entries and three times the set", () => {
    const names = ["Work", "Home", "Work", "Home", "Work", "Home"];
    expect(feed(def("pin-favorites").trigger(), names.map((n, i) => nav(n, i, { available: 7 })))).toEqual([]);
    expect(feed(def("pin-favorites").trigger(), names.map((n, i) => nav(n, i, { available: 8 })))).toEqual([5]);
  });

  it("names tags with #", () => {
    setLang("en");
    const t = def("pin-favorites").trigger();
    let hit = null;
    for (const [i, n] of ["work", "home", "work", "home", "work", "home"].entries()) hit = t.feed(nav(n, i, { kind: "tag" })) ?? hit;
    expect(hit?.params?.names).toBe("“#work” and “#home”");
  });

  it("is known after pinning, or with pins saved before", () => {
    expect(feed(def("pin-favorites").known(), [ev("favorites.pinned", { kind: "list", name: "W", pinned: false }), ev("favorites.pinned", { kind: "tag", name: "w", pinned: true })])).toEqual([1]);
    expect(feed(def("pin-favorites").known(), [ev("favorites.loaded", { count: 0 }), ev("favorites.loaded", { count: 2 })])).toEqual([1]);
  });
});

describe("countWithin", () => {
  const circle = (taskId: string, time: number, swipeable = true) => ev("row.circleCompleted", { taskId, swipeable }, time);
  const d = () => countWithin({ match: (e) => e.name === "row.circleCompleted", distinct: (e) => (e.name === "row.circleCompleted" ? e.data.taskId : ""), count: 3, within: 600_000 });

  it("matches three distinct events within the window, first to last", () => {
    expect(feed(d(), [circle("a", 0), circle("b", 300_000), circle("c", 600_000)])).toEqual([2]);
    expect(feed(d(), [circle("a", 0), circle("b", 300_000), circle("c", 600_001)])).toEqual([]);
    // the oldest drops out as new ones come
    expect(feed(d(), [circle("a", 0), circle("b", 400_000), circle("c", 700_000), circle("d", 800_000)])).toEqual([3]);
  });

  it("counts a repeated value once", () => {
    expect(feed(d(), [circle("a", 0), circle("a", 1), circle("b", 2)])).toEqual([]);
  });

  it("starts over after an event of resetOn", () => {
    const r = countWithin({ match: (e) => e.name === "row.circleCompleted", count: 2, within: 600_000, resetOn: (e) => e.name === "undo.done" });
    expect(feed(r, [circle("a", 0), ev("undo.done", {}, 1), circle("b", 2), circle("c", 3)])).toEqual([3]);
  });
});

describe("times", () => {
  it("matches every nth match of its detector and starts over", () => {
    const d = times(2, once((e) => e.name === "undo.done"));
    expect(feed(d, [0, 1, 2, 3, 4].map((t) => ev("undo.done", {}, t * 1e9)))).toEqual([1, 3]);
  });
});

describe("swipe hint", () => {
  const circle = (taskId: string, time: number, swipeable = true) => ev("row.circleCompleted", { taskId, swipeable }, time);

  it("fires on three circles where swipes apply, within ten minutes", () => {
    expect(feed(def("swipe-rows").trigger(), [circle("a", 0), circle("b", 60_000), circle("c", 120_000)])).toEqual([2]);
    expect(feed(def("swipe-rows").trigger(), [circle("a", 0, false), circle("b", 60_000), circle("c", 120_000)])).toEqual([]);
    expect(feed(def("swipe-rows").trigger(), [circle("a", 0), circle("b", 900_000), circle("c", 1_800_000)])).toEqual([]);
  });

  it("is known after a swipe of any kind", () => {
    expect(feed(def("swipe-rows").known!(), [circle("a", 0), ev("row.swiped", { taskId: "a", action: "tray" })])).toEqual([1]);
  });

  it("doesn't count a swiped change for the batch hint", () => {
    const t = def("batch-actions").trigger();
    expect(feed(t, ["a", "b", "c"].map((id, i) => changed(id, "complete", undefined, i, "swipe")))).toEqual([]);
  });
});
