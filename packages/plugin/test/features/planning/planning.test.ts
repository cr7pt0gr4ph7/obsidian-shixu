// Placement rule of "Fit my day" and the parsing of the day planning settings (src/features/planning/planning.ts)
import { describe, expect, it } from "vitest";
import {
  DEFAULT_WORKING_HOURS,
  TASK_MINUTES_RANGE,
  fmtClock,
  normalizeWorkingHours,
  parseMinutes,
  parseWorkingHours,
  placeTasks,
  planningOptions,
  type PlacementInput,
  type PlacementItem,
} from "#obsidian-plugin/features/planning/planning";

const t = (s: string) => {
  const [h, m] = s.split(":").map(Number);
  return h * 60 + m;
};
const WORKING = parseWorkingHours(DEFAULT_WORKING_HOURS)!;

/** Place 30-minute tasks with a 10-minute break in the default working hours; returns `id → HH:MM` and the ids that did not fit */
function place(ids: (string | PlacementItem)[], opts: Partial<PlacementInput> & { fixed?: string[] } = {}) {
  const items = ids.map((x) => (typeof x === "string" ? { id: x, length: 30 } : x));
  const { starts, notFit } = placeTasks({
    items,
    busy: (opts.fixed ?? []).map((f) => ({ start: t(f), end: t(f) + 30 })),
    working: opts.working ?? WORKING,
    breakMinutes: opts.breakMinutes ?? 10,
    earliest: opts.earliest ?? 0,
  });
  return { at: Object.fromEntries([...starts].map(([id, s]) => [id, fmtClock(s)])), notFit };
}

describe("timetable placement rule", () => {
  // @tg: verifies:: [[openspec:planning-boards#Timetable placement rule#A day around a fixed task]]
  it("places a day around a fixed task in the given order", () => {
    const r = place(["Report", "Review", "Call", "Email", "Tidy"], { fixed: ["09:30"], earliest: t("08:40") });
    expect(r.at).toEqual({ Report: "09:00", Review: "10:10", Call: "10:50", Email: "11:30", Tidy: "14:00" });
    expect(r.notFit).toEqual([]);
  });

  // @tg: verifies:: [[openspec:planning-boards#Timetable placement rule#Not before now]]
  it("starts no block before now, rounded up to 5 minutes", () => {
    expect(place(["a"], { earliest: t("10:02") }).at).toEqual({ a: "10:05" });
  });

  // @tg: verifies:: [[openspec:planning-boards#Timetable placement rule#Another day starts with the working hours]]
  it("starts another day with the working hours", () => {
    expect(place(["a"], { earliest: 0 }).at).toEqual({ a: "09:00" });
  });

  // @tg: verifies:: [[openspec:planning-boards#Timetable placement rule#Whole tasks only]]
  it("does not split a task over the end of a working period", () => {
    // a block ends at 12:00 (11:30–12:00); the next one would need 12:10–12:40
    expect(place(["x", "next"], { earliest: t("11:30") }).at).toEqual({ x: "11:30", next: "14:00" });
  });

  // @tg: verifies:: [[openspec:planning-boards#Timetable placement rule#Break after a fixed task]]
  it("leaves the break after a fixed task, and lets a block end when a fixed task starts", () => {
    const r = place(["a", "b"], { fixed: ["09:30"] });
    expect(r.at).toEqual({ a: "09:00", b: "10:10" });
    const late = place(["c"], { fixed: ["09:30"], earliest: t("09:01") });
    expect(late.at).toEqual({ c: "10:10" });
  });

  // @tg: verifies:: [[openspec:planning-boards#Timetable placement rule#Day is full]]
  it("reports a task that fits nowhere and still tries the tasks after it", () => {
    const r = place(["a", "b"], { earliest: t("17:20") });
    expect(r.at).toEqual({ a: "17:20" });
    expect(r.notFit).toEqual(["b"]);
    const r2 = place(["a", "b", { id: "short", length: 5 }], { earliest: t("17:00") });
    expect(r2.at).toEqual({ a: "17:00", short: "17:40" });
    expect(r2.notFit).toEqual(["b"]);
  });

  // @tg: verifies:: [[openspec:settings#Day planning settings#No break]]
  it("places blocks back to back without a break", () => {
    expect(place(["a", "b"], { breakMinutes: 0 }).at).toEqual({ a: "09:00", b: "09:30" });
  });

  it("leaves the break before a block that was placed earlier, but not before a fixed task", () => {
    // c is moved to 10:00; a must end 10 minutes before it
    const r = place(["a", { id: "c", length: 30, move: { hour: 10 } }], { working: [{ start: t("09:00"), end: t("12:00") }] });
    expect(r.at).toEqual({ c: "10:00", a: "09:00" });
    const r2 = place(["a", { id: "c", length: 30, move: { hour: 9 } }], { working: [{ start: t("09:00"), end: t("12:00") }], earliest: t("08:30") });
    expect(r2.at).toEqual({ c: "09:00", a: "09:40" });
  });
});

describe("moved blocks", () => {
  // @tg: verifies:: [[openspec:planning-boards#Adjusting the timetable preview#Drag a block to an hour]]
  it("places a block moved to an hour first and the others around it", () => {
    const r = place(["a", "b", { id: "c", length: 30, move: { hour: 9 } }]);
    expect(r.at).toEqual({ c: "09:00", a: "09:40", b: "10:20" });
  });

  // @tg: verifies:: [[openspec:planning-boards#Adjusting the timetable preview#Outside the working hours]]
  it("places a block moved to an hour outside the working hours", () => {
    expect(place([{ id: "a", length: 30, move: { hour: 19 } }]).at).toEqual({ a: "19:00" });
  });

  // @tg: verifies:: [[openspec:planning-boards#Adjusting the timetable preview#Afternoon]]
  it("places a block sent to the afternoon in the afternoon working hours", () => {
    expect(place([{ id: "a", length: 30, move: { half: "afternoon" } }]).at).toEqual({ a: "14:00" });
    // a period that starts before noon belongs to the morning, as a whole
    expect(place([{ id: "a", length: 30, move: { half: "morning" } }], { working: [{ start: t("11:00"), end: t("15:00") }], earliest: t("12:20") }).at).toEqual({ a: "12:20" });
  });

  // @tg: verifies:: [[openspec:planning-boards#Adjusting the timetable preview#Moved block without room]]
  it("reports a moved block for which no start is free", () => {
    const r = place([{ id: "a", length: 30, move: { half: "afternoon" } }], { working: [{ start: t("09:00"), end: t("12:00") }] });
    expect(r.at).toEqual({});
    expect(r.notFit).toEqual(["a"]);
  });
});

describe("day planning settings", () => {
  // @tg: verifies:: [[openspec:settings#Day planning settings#Invalid working hours]]
  it.each(["9-25", "14:00-12:00", "09:00-13:00, 12:00-18:00", "09:00", "25:00-26:00", "09:60-10:00", "a-b"])("rejects working hours %j", (text) => {
    expect(parseWorkingHours(text)).toBeNull();
    expect(normalizeWorkingHours(text)).toBeNull();
  });

  // @tg: verifies:: [[openspec:settings#Day planning settings#Change the working hours]]
  it("normalizes working hours", () => {
    expect(normalizeWorkingHours("8:00-16:00")).toBe("08:00-16:00");
    expect(normalizeWorkingHours(" 14:00 - 18:00 ,9:00-12:30")).toBe("09:00-12:30, 14:00-18:00");
    expect(parseWorkingHours("20:00-24:00")).toEqual([{ start: t("20:00"), end: 24 * 60 }]);
  });

  // @tg: verifies:: [[openspec:settings#Day planning settings#Empty means default]]
  it("reads empty working hours as the default", () => {
    expect(normalizeWorkingHours("  ")).toBe(DEFAULT_WORKING_HOURS);
  });

  // @tg: verifies:: [[openspec:settings#Day planning settings#Length out of range]]
  it.each([
    ["0", null],
    ["5", 5],
    ["240", 240],
    ["241", null],
    ["2.5", null],
    ["x", null],
  ])("reads the task length %j as %j", (text, expected) => {
    expect(parseMinutes(text, TASK_MINUTES_RANGE)).toBe(expected);
  });

  it("falls back to the defaults for invalid saved values", () => {
    expect(planningOptions({ workingHours: "nonsense", defaultTaskMinutes: 0, breakMinutes: "x" })).toEqual({ working: WORKING, length: 30, breakMinutes: 10 });
    expect(planningOptions({ workingHours: "08:00-16:00", defaultTaskMinutes: 45, breakMinutes: 0 })).toEqual({
      working: [{ start: t("08:00"), end: t("16:00") }],
      length: 45,
      breakMinutes: 0,
    });
  });
});
