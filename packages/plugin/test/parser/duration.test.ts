import { describe, expect, it } from "vitest";
import { formatClock, formatDuration, parseDuration, parseDurationInput, taskTime, timeLabel } from "#obsidian-plugin/parser/duration";
import { formatFocusLogLine, parseFocusLog, parseFocusLogLine } from "#obsidian-plugin/focus/log";

describe("durations", () => {
  it.each([
    ["1h30m", 90],
    ["1h 30m", 90],
    ["45m", 45],
    ["2h", 120],
    ["90m", 90],
    ["1.5h", 90],
    ["1:30", 90],
    ["90", 90],
    ["0m", 0],
    ["2H", 120],
  ])("reads %s as %i minutes", (input, minutes) => {
    expect(parseDuration(input)).toBe(minutes);
  });

  it.each(["", "a lot", "1h30", "h", "m", "1:75", "-5m"])("reads %j as no duration", (input) => {
    expect(parseDuration(input)).toBeNull();
  });

  it("reads pomodoros only as drawer input, with the focus length", () => {
    expect(parseDurationInput("3 pomodoros", 25)).toBe(75);
    expect(parseDurationInput("3p", 50)).toBe(150);
    expect(parseDurationInput("3 个番茄", 25)).toBe(75);
    expect(parseDurationInput("", 25)).toBe(0);
    expect(parseDurationInput("soon", 25)).toBeNull();
    expect(parseDuration("3 pomodoros")).toBeNull();
  });

  it("writes hours and minutes without spaces", () => {
    expect([0, 45, 60, 120, 150, 61].map(formatDuration)).toEqual(["0m", "45m", "1h", "2h", "2h30m", "1h1m"]);
  });

  it("shows a running clock with hours from one hour on", () => {
    expect(formatClock(1122)).toBe("18:42");
    expect(formatClock(3909)).toBe("1:05:09");
    expect(formatClock(0)).toBe("00:00");
  });

  it("rolls up the time of subtasks", () => {
    const leaf = (spent: number, estimate: number) => ({ spent, estimate, children: [] });
    const p = { spent: 10, estimate: 0, children: [leaf(20, 30), leaf(0, 60)] };
    expect(taskTime(p)).toEqual({ spent: 30, estimate: 90 });
    expect(timeLabel(taskTime(p))).toEqual({ text: "30m / 1h30m", over: false });
    expect(timeLabel({ spent: 0, estimate: 0 })).toBeNull();
    expect(timeLabel({ spent: 80, estimate: 60 })).toEqual({ text: "1h20m / 1h", over: true });
  });
});

describe("focus log lines", () => {
  it("writes and reads a session", () => {
    const startedAt = new Date("2026-12-19T09:30:00").getTime();
    const line = formatFocusLogLine({ startedAt, minutes: 25, list: "Work", title: "Outline", parentTitle: "Write report", tags: ["client", "client"] });
    expect(line).toBe("- 2026-12-19 09:30 25m [[Work]] Write report › Outline [tags::client]");
    expect(parseFocusLogLine(line)).toEqual({ date: "2026-12-19", start: "09:30", minutes: 25, list: "Work", title: "Write report › Outline", tags: ["client"] });
  });

  it("ignores lines in other shapes", () => {
    const text = "# Focus log\n\nA paragraph.\n- 2026-12-18 16:00 45m [[Work]] Offline work\n- not a session\n- 2026-12-18 16:00 soon [[Work]] x\n";
    expect(parseFocusLog(text).map((e) => [e.date, e.minutes, e.title])).toEqual([["2026-12-18", 45, "Offline work"]]);
  });
});
