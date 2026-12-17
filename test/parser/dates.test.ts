import { describe, expect, it } from "vitest";
import { canonicalRepeat, humanDate, humanRepeat, nextOccurrence, overdueDays, parseSmartInput, setQuickAddLanguages } from "../../src/parser/dates";
import { setLang } from "../../src/i18n";

const NOW = "2026-12-05"; // Saturday

describe("parseSmartInput (Chinese keywords)", () => {
  it("parses due date and importance: 明天 (tomorrow) + 重要 (important)", () => {
    const p = parseSmartInput("TTA溶解方案 明天 重要", NOW);
    expect(p).toMatchObject({ title: "TTA溶解方案", due: "2026-12-06", important: true });
  });

  it.each([
    ["周报 下周一", "2026-12-14"],
    ["开会 周五", "2026-12-11"],
    ["年报 12/9", "2026-12-09"],
  ])("%s → %s", (input, due) => {
    expect(parseSmartInput(input, NOW).due).toBe(due);
  });

  it("parses daily repeat: 每天 (every day)", () => {
    expect(parseSmartInput("日报 每天", NOW)).toMatchObject({ title: "日报", repeat: "every day" });
  });

  it("parses monthly repeat and priority: 每月 (every month) + 重要且紧急 (important and urgent)", () => {
    expect(parseSmartInput("学习 每月 重要且紧急", NOW)).toMatchObject({ repeat: "every month", important: true, urgent: true });
  });

  it("parses repeat interval: 每2周 (every 2 weeks)", () => {
    expect(parseSmartInput("每2周 复盘", NOW)).toMatchObject({ title: "复盘", repeat: "every 2 weeks" });
  });

  it("parses time 9:30", () => {
    const p = parseSmartInput("写周报 明天 9:30 每月 重要", NOW);
    expect(p).toMatchObject({ title: "写周报", time: "09:30", repeat: "every month", due: "2026-12-06" });
  });

  it("parses hour: 9点 (9 o'clock)", () => {
    expect(parseSmartInput("站会 今天 9点", NOW)).toMatchObject({ title: "站会", time: "09:00" });
  });

  it("parses half hour: 12点半 (half past 12)", () => {
    expect(parseSmartInput(" lunch 12点半", NOW)).toMatchObject({ title: "lunch", time: "12:30" });
  });

  it("does not mistake version numbers for times", () => {
    expect(parseSmartInput("版本 1.2.3 发布", NOW)).toMatchObject({ title: "版本 1.2.3 发布", time: null });
  });

  it("does not split words containing keywords: 工作日志 (work log) contains 工作日 (weekday)", () => {
    expect(parseSmartInput("工作日志", NOW).repeat).toBeNull();
  });
});

describe("parseSmartInput (quick-add languages)", () => {
  describe("English only", () => {
    it("recognizes English keywords", () => {
      setQuickAddLanguages(["en"]);
      const p = parseSmartInput("Report tomorrow 3pm important #work", NOW);
      expect(p).toMatchObject({ title: "Report", due: "2026-12-06", time: "15:00", important: true, tags: ["work"] });
    });

    it("recognizes every N / next", () => {
      setQuickAddLanguages(["en"]);
      const p = parseSmartInput("Retro every 2 weeks next Monday", NOW);
      expect(p).toMatchObject({ title: "Retro", repeat: "every 2 weeks", due: "2026-12-14" });
    });

    it("recognizes weekdays, am times and is case-insensitive", () => {
      setQuickAddLanguages(["en"]);
      const p = parseSmartInput("Standup weekdays 9:30am Important and Urgent", NOW);
      expect(p).toMatchObject({ title: "Standup", repeat: "every weekday", time: "09:30", important: true, urgent: true });
    });

    it("requires keywords to be whole words", () => {
      setQuickAddLanguages(["en"]);
      const p = parseSmartInput("Todays notes on Mondays", NOW);
      expect(p.title).toBe("Todays notes on Mondays");
      expect(p.due).toBeFalsy();
    });

    it("recognizes multi-word keywords", () => {
      setQuickAddLanguages(["en"]);
      const p = parseSmartInput("Pay rent end of month daily 12pm", NOW);
      expect(p).toMatchObject({ due: "2026-12-31", repeat: "every day", time: "12:00", title: "Pay rent" });
    });

    it("ignores Chinese keywords", () => {
      setQuickAddLanguages(["en"]);
      const p = parseSmartInput("明天下午3点 评审 重要", NOW);
      expect(p.due).toBeFalsy();
      expect(p.time).toBeFalsy();
      expect(p.important).toBeFalsy();
    });
  });

  it("ignores English keywords when only Chinese is enabled", () => {
    setQuickAddLanguages(["zh"]);
    const p = parseSmartInput("Report tomorrow 3pm important", NOW);
    expect(p.due).toBeFalsy();
    expect(p.time).toBeFalsy();
    expect(p.important).toBeFalsy();
  });

  it("recognizes both languages together", () => {
    setQuickAddLanguages(["zh", "en"]);
    const p = parseSmartInput("明天 Report 3pm important 每周", NOW);
    expect(p).toMatchObject({ due: "2026-12-06", time: "15:00", important: true, repeat: "every week", title: "Report" });
  });

  it("recognizes only language-neutral formats when all languages are disabled", () => {
    setQuickAddLanguages([]);
    const p = parseSmartInput("明天 tomorrow 15:30 12/9 #tag", NOW);
    expect(p).toMatchObject({ title: "明天 tomorrow", time: "15:30", due: "2026-12-09", tags: ["tag"] });
  });
});

describe("parseSmartInput #tags (consistent with Obsidian)", () => {
  it("accepts tags with diacritics", () => {
    const p = parseSmartInput("Einkaufen #Küche #Bücher/Größe #straße", NOW);
    expect(p.tags).toEqual(["Küche", "Bücher/Größe", "straße"]);
    expect(p.title).toBe("Einkaufen");
  });

  it("ends tags at punctuation", () => {
    expect(parseSmartInput("任务 #工作, #café. #日本語 #tag-a_b #🎉", NOW).tags).toEqual(["工作", "café", "日本語", "tag-a_b", "🎉"]);
  });

  it("does not treat purely numeric tags as tags", () => {
    const p = parseSmartInput("Issue #123 修复", NOW);
    expect(p.tags).toEqual([]);
    expect(p.title).toBe("Issue #123 修复");
  });

  it("only treats # after whitespace as a tag", () => {
    const p = parseSmartInput("见 [[笔记#章节]] a#b #ok", NOW);
    expect(p.tags).toEqual(["ok"]);
    expect(p.title).toBe("见 [[笔记#章节]] a#b");
  });

  it("accepts mixed digits and long tags", () => {
    expect(parseSmartInput("#y2024 #a1 长标签 #abcdefghijklmnopqrstuvwxyz0123", NOW).tags).toEqual(["y2024", "a1", "abcdefghijklmnopqrstuvwxyz0123"]);
  });
});

describe("nextOccurrence", () => {
  it.each([
    ["every day", "2026-12-05", "2026-12-06"],
    ["every week", "2026-12-05", "2026-12-12"],
    ["every month", "2026-12-05", "2027-01-05"],
    ["every month", "2026-11-01", "2027-01-01"], // overdue: rolls forward into the future
  ])("%s from %s → %s", (rule, from, next) => {
    expect(nextOccurrence(rule, from, NOW)).toBe(next);
  });
});

describe("overdueDays", () => {
  it("counts days overdue", () => expect(overdueDays("2026-12-03", NOW)).toBe(2));
  it("is zero for future dates", () => expect(overdueDays("2026-12-06", NOW)).toBe(0));
});

describe("canonicalRepeat", () => {
  it("normalizes interval 1", () => expect(canonicalRepeat("every 1 week")).toBe("every week"));
  it("returns null for non-trivial intervals", () => expect(canonicalRepeat("every 2 weeks")).toBeNull());
});

describe("humanRepeat", () => {
  it.each([
    ["every weekday", "每个工作日"],
    ["every 2 weeks", "每2周"],
    ["every year", "每年"],
  ])("zh: %s → %s", (rule, text) => {
    expect(humanRepeat(rule)).toBe(text);
  });

  it.each([
    ["every weekday", "Every weekday"],
    ["every month", "Monthly"],
    ["every 3 days", "Every 3 days"],
  ])("en: %s → %s", (rule, text) => {
    setLang("en");
    expect(humanRepeat(rule)).toBe(text);
  });
});

describe("humanDate", () => {
  it("en", () => {
    setLang("en");
    expect(humanDate("2026-12-06", NOW)).toBe("Tomorrow");
    expect(humanDate("2026-12-19", NOW)).toBe("12/19 Sat");
  });

  it("zh", () => {
    expect(humanDate("2026-12-06", NOW)).toBe("明天");
  });
});
