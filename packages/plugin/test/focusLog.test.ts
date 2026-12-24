import { describe, expect, it } from "vitest";
import { formatFocusLogLine, parseFocusLog, parseFocusLogLine } from "#obsidian-plugin/focus/log";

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
