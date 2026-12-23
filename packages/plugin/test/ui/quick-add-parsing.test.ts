// @vitest-environment jsdom
// UI tests for openspec/specs/quick-add-parsing/spec.md
import { describe, expect, it } from "vitest";
import type { Harness, SetupOptions } from "./harness";
import { BASE_SETTINGS, setup, text } from "./harness";

const ALL = { defaultSection: "all" as const };
const m = (h: Harness) => h.modal.contentEl;
const titleInput = (h: Harness) => m(h).querySelector(".qx-add-title-inp") as HTMLInputElement;
const preview = (h: Harness) => m(h).querySelector(".qx-smart-preview") as HTMLElement;
const chips = (h: Harness) => [...preview(h).querySelectorAll(".qx-smart-chip")].map(text);

/** Boot with an empty list "Home" in the All view; `langs` sets the enabled quick-add languages */
function boot(langs: ("zh" | "en" | "de")[] = ["zh", "en"], opts: SetupOptions = {}) {
  return setup({ files: { Home: "" }, ...opts, settings: { ...ALL, quickAddLanguages: langs, ...(opts.settings ?? {}) } });
}

async function openDialog(h: Harness) {
  await h.click(h.$(".qx-header-add")!);
  await h.advance(30);
}

/** Enter `input` as the title in the "New task" dialog, create the task and return the parsed task */
async function add(h: Harness, input: string) {
  await openDialog(h);
  await h.type(titleInput(h), input);
  await h.click(h.button("Create task", m(h)));
  expect(h.modals).toHaveLength(0);
  const t = h.store.list("Home")!.tasks.at(-1)!;
  return { title: t.title, due: t.due, time: t.time, repeat: t.repeat, important: t.important, urgent: t.urgent, tags: t.tags };
}

/** Due date that each `x <keyword>` input gets */
async function dues(h: Harness, keywords: string[]) {
  const out: Record<string, string | null> = {};
  for (const k of keywords) out[k] = (await add(h, `x ${k}`)).due;
  return out;
}

describe("quick add parsing", () => {
  describe("recognized languages", () => {
    // @tg: verifies:: [[openspec:quick-add-parsing#Recognized languages#Both languages by default]]
    it("recognizes English and Chinese keywords when the setting was never changed", async () => {
      const { quickAddLanguages: _, ...unchanged } = BASE_SETTINGS;
      const h = await setup({ files: { Home: "" }, rawData: { ...unchanged, ...ALL } });
      expect(h.settings.quickAddLanguages).toEqual(["zh", "en"]);
      expect(await add(h, "Report tomorrow 下午3点")).toMatchObject({ title: "Report", due: "2026-12-06", time: "15:00" });
    });

    // @tg: verifies:: [[openspec:quick-add-parsing#Recognized languages#German off by default]]
    it("ignores German keywords when the setting was never changed", async () => {
      const { quickAddLanguages: _, ...unchanged } = BASE_SETTINGS;
      const h = await setup({ files: { Home: "" }, rawData: { ...unchanged, ...ALL } });
      expect(await add(h, "Bericht morgen")).toMatchObject({ title: "Bericht morgen", due: null });
    });

    // @tg: verifies:: [[openspec:quick-add-parsing#Recognized languages#English keywords ignored when English is disabled]]
    it("keeps English keywords in the title with only Chinese enabled", async () => {
      const h = await boot(["zh"]);
      expect(await add(h, "x tomorrow 明天")).toMatchObject({ title: "x tomorrow", due: "2026-12-06" });
    });

    // @tg: verifies:: [[openspec:quick-add-parsing#Recognized languages#Always recognized without a language]]
    it("recognizes ISO dates and tags with no language enabled", async () => {
      const h = await boot([]);
      expect(await add(h, "Plan 2026-12-09 #work")).toMatchObject({ title: "Plan", due: "2026-12-09", tags: ["work"] });
    });

    // @tg: verifies:: [[openspec:quick-add-parsing#Recognized languages#Language-specific times need their language]]
    it("ignores English and Chinese times with no language enabled", async () => {
      const h = await boot([]);
      expect(await add(h, "x 9:30am 下午3点")).toMatchObject({ title: "x 9:30am 下午3点", time: null });
    });

    // @tg: verifies:: [[openspec:quick-add-parsing#Recognized languages#Case-insensitive keywords]]
    it("matches English keywords regardless of case", async () => {
      const h = await boot(["en"]);
      expect(await add(h, "Call TOMORROW")).toMatchObject({ title: "Call", due: "2026-12-06" });
    });
  });

  describe("whole-word keywords", () => {
    // @tg: verifies:: [[openspec:quick-add-parsing#Whole-word keywords#Multi-word keyword with any whitespace]]
    it("matches a multi-word keyword separated by several spaces and a tab", async () => {
      const h = await boot(["en"]);
      expect(await add(h, "x day   after\ttomorrow")).toMatchObject({ title: "x", due: "2026-12-07" });
    });

    // @tg: verifies:: [[openspec:quick-add-parsing#Whole-word keywords#Chinese repeat prefix]]
    it("splits a Chinese repeat keyword off the start of the title", async () => {
      const h = await boot(["zh"]);
      expect(await add(h, "每天跑步")).toMatchObject({ title: "跑步", repeat: "every day" });
    });

    // @tg: verifies:: [[openspec:quick-add-parsing#Whole-word keywords#Chinese date prefix]]
    it("splits a Chinese date keyword off the start of the title", async () => {
      const h = await boot(["zh"]);
      expect(await add(h, "后天见")).toMatchObject({ title: "见", due: "2026-12-07" });
    });

    // @tg: verifies:: [[openspec:quick-add-parsing#Whole-word keywords#Chinese keyword not at the start]]
    it("leaves a Chinese keyword glued to the end of a word in the title", async () => {
      const h = await boot(["zh"]);
      expect(await add(h, "开会明天")).toMatchObject({ title: "开会明天", due: null });
    });
  });

  describe("dates", () => {
    // @tg: verifies:: [[openspec:quick-add-parsing#Dates#Relative dates]]
    it("gives today, tomorrow, the day after tomorrow and in 3 days", async () => {
      const h = await boot();
      expect(await dues(h, ["today", "今天", "tomorrow", "tmr", "明天", "day after tomorrow", "后天", "in 3 days", "大后天"])).toEqual({
        today: "2026-12-05",
        今天: "2026-12-05",
        tomorrow: "2026-12-06",
        tmr: "2026-12-06",
        明天: "2026-12-06",
        "day after tomorrow": "2026-12-07",
        后天: "2026-12-07",
        "in 3 days": "2026-12-08",
        大后天: "2026-12-08",
      });
    });

    // @tg: verifies:: [[openspec:quick-add-parsing#Dates#Weekend on a Saturday]]
    it("gives today for the weekend on a Saturday", async () => {
      const h = await boot();
      expect(await dues(h, ["weekend", "this weekend", "周末", "本周末", "这周末"])).toEqual({
        weekend: "2026-12-05",
        "this weekend": "2026-12-05",
        周末: "2026-12-05",
        本周末: "2026-12-05",
        这周末: "2026-12-05",
      });
    });

    // @tg: verifies:: [[openspec:quick-add-parsing#Dates#This weekend on a Sunday]]
    it("gives today for this weekend but the next Saturday for weekend on a Sunday", async () => {
      const h = await boot(["zh", "en"], { now: "2026-12-06T10:00" });
      expect(await dues(h, ["this weekend", "本周末", "这周末", "weekend", "周末"])).toEqual({
        "this weekend": "2026-12-06",
        本周末: "2026-12-06",
        这周末: "2026-12-06",
        weekend: "2026-12-12",
        周末: "2026-12-12",
      });
      expect(h.store.list("Home")!.tasks.map((t) => t.title)).toEqual(["x", "x", "x", "x", "x"]);
    });

    // @tg: verifies:: [[openspec:quick-add-parsing#Dates#This weekend on a weekday]]
    it("gives the coming Saturday for this weekend on a Wednesday", async () => {
      const h = await boot(["zh", "en"], { now: "2026-12-09T10:00" });
      expect(await dues(h, ["this weekend", "本周末", "这周末", "weekend"])).toEqual({
        "this weekend": "2026-12-12",
        本周末: "2026-12-12",
        这周末: "2026-12-12",
        weekend: "2026-12-12",
      });
    });

    // @tg: verifies:: [[openspec:quick-add-parsing#Dates#Weekend on a weekday]]
    it("gives the coming Saturday for the weekend on a Wednesday", async () => {
      const h = await boot(["zh", "en"], { now: "2026-12-09T10:00" });
      expect(await add(h, "x weekend")).toMatchObject({ title: "x", due: "2026-12-12" });
    });

    // @tg: verifies:: [[openspec:quick-add-parsing#Dates#Next and coming weekend on a Saturday]]
    it("gives the Saturday a week later for next weekend and coming weekend on a Saturday", async () => {
      const h = await boot();
      expect(await dues(h, ["next weekend", "下周末", "下个周末", "coming weekend", "next saturday"])).toEqual({
        "next weekend": "2026-12-12",
        下周末: "2026-12-12",
        下个周末: "2026-12-12",
        "coming weekend": "2026-12-12",
        "next saturday": "2026-12-12",
      });
      expect(h.store.list("Home")!.tasks.map((t) => t.title)).toEqual(["x", "x", "x", "x", "x"]);
    });

    // @tg: verifies:: [[openspec:quick-add-parsing#Dates#Next and coming weekend on a weekday]]
    it("gives next week's Saturday for next weekend and this week's for coming weekend on a Wednesday", async () => {
      const h = await boot(["zh", "en"], { now: "2026-12-09T10:00" });
      expect(await dues(h, ["next weekend", "下周末", "下个周末", "next saturday", "coming weekend"])).toEqual({
        "next weekend": "2026-12-19",
        下周末: "2026-12-19",
        下个周末: "2026-12-19",
        "next saturday": "2026-12-19",
        "coming weekend": "2026-12-12",
      });
    });

    // @tg: verifies:: [[openspec:quick-add-parsing#Dates#Next and coming weekend on a Sunday]]
    it("gives the Saturday of the next calendar week for next, coming and plain weekend on a Sunday", async () => {
      const h = await boot(["zh", "en"], { now: "2026-12-06T10:00" });
      expect(await dues(h, ["next weekend", "下周末", "coming weekend", "weekend"])).toEqual({
        "next weekend": "2026-12-12",
        下周末: "2026-12-12",
        "coming weekend": "2026-12-12",
        weekend: "2026-12-12",
      });
    });

    // @tg: verifies:: [[openspec:quick-add-parsing#Dates]]
    it("recognizes 下周末 joined to the title", async () => {
      const h = await boot();
      expect(await add(h, "下周末开会")).toMatchObject({ title: "开会", due: "2026-12-12" });
    });

    // @tg: verifies:: [[openspec:quick-add-parsing#Dates#End of month in Chinese]]
    it("gives the last day of the month for end of month and 月底", async () => {
      const h = await boot();
      expect(await dues(h, ["end of month", "月底"])).toEqual({ "end of month": "2026-12-31", 月底: "2026-12-31" });
    });
  });

  describe("weekday dates", () => {
    // @tg: verifies:: [[openspec:quick-add-parsing#Weekday dates#Today's weekday]]
    it("gives today for today's weekday and a week later with next and coming", async () => {
      const h = await boot();
      expect(await dues(h, ["saturday", "周六", "next saturday", "下周六", "coming saturday"])).toEqual({
        saturday: "2026-12-05",
        周六: "2026-12-05",
        "next saturday": "2026-12-12",
        下周六: "2026-12-12",
        "coming saturday": "2026-12-12",
      });
    });

    // @tg: verifies:: [[openspec:quick-add-parsing#Weekday dates#This and Chinese variants]]
    it("treats this and 本 like the plain weekday and accepts every Chinese name for Sunday", async () => {
      const h = await boot();
      expect(await dues(h, ["this friday", "friday", "本周五", "星期天", "周天", "周日"])).toEqual({
        "this friday": "2026-12-11",
        friday: "2026-12-11",
        本周五: "2026-12-11",
        星期天: "2026-12-06",
        周天: "2026-12-06",
        周日: "2026-12-06",
      });
    });

    // @tg: verifies:: [[openspec:quick-add-parsing#Weekday dates#Next weekday in the middle of the week]]
    it("gives the weekday of the next calendar week for next and the coming one for this and coming", async () => {
      const h = await boot(["zh", "en"], { now: "2026-12-09T10:00" });
      expect(await dues(h, ["next friday", "下周五", "next monday", "下周一", "friday", "this friday", "coming friday"])).toEqual({
        "next friday": "2026-12-18",
        下周五: "2026-12-18",
        "next monday": "2026-12-14",
        下周一: "2026-12-14",
        friday: "2026-12-11",
        "this friday": "2026-12-11",
        "coming friday": "2026-12-11",
      });
    });

    // @tg: verifies:: [[openspec:quick-add-parsing#Weekday dates#Next weekday on a Sunday]]
    it("gives tomorrow for next monday on a Sunday", async () => {
      const h = await boot(["zh", "en"], { now: "2026-12-06T10:00" });
      expect(await dues(h, ["next monday", "下周一", "next sunday"])).toEqual({ "next monday": "2026-12-07", 下周一: "2026-12-07", "next sunday": "2026-12-13" });
    });

    // @tg: verifies:: [[openspec:quick-add-parsing#Weekday dates#Coming weekday on that weekday]]
    it("gives a week later for coming friday on a Friday", async () => {
      const h = await boot(["en"], { now: "2026-12-11T10:00" });
      expect(await dues(h, ["coming friday", "friday", "this friday"])).toEqual({ "coming friday": "2026-12-18", friday: "2026-12-11", "this friday": "2026-12-11" });
    });
  });

  describe("numeric dates", () => {
    // @tg: verifies:: [[openspec:quick-add-parsing#Numeric dates#Numeric forms]]
    it("recognizes YYYY-MM-DD, M/D, M月D日 and M月D号", async () => {
      const h = await boot();
      expect(await dues(h, ["2026-12-09", "12/9", "12月9日", "12月9号"])).toEqual({
        "2026-12-09": "2026-12-09",
        "12/9": "2026-12-09",
        "12月9日": "2026-12-09",
        "12月9号": "2026-12-09",
      });
    });

    // @tg: verifies:: [[openspec:quick-add-parsing#Numeric dates#Recent past stays in the current year]]
    it("keeps a date up to 180 days ago in the current year", async () => {
      const h = await boot();
      expect(await add(h, "Plan 7/1")).toMatchObject({ title: "Plan", due: "2026-07-01" });
    });

    // @tg: verifies:: [[openspec:quick-add-parsing#Numeric dates#More than 180 days ago]]
    it("moves a date more than 180 days ago to next year", async () => {
      const h = await boot();
      expect(await add(h, "Plan 6/1")).toMatchObject({ title: "Plan", due: "2027-06-01" });
    });

    // @tg: verifies:: [[openspec:quick-add-parsing#Numeric dates#Invalid date]]
    it("leaves invalid dates in the title", async () => {
      const h = await boot();
      expect(await add(h, "x 2/30")).toMatchObject({ title: "x 2/30", due: null });
      expect(await add(h, "x 2026-02-30")).toMatchObject({ title: "x 2026-02-30", due: null });
    });
  });

  describe("times", () => {
    /** Time that each `x <form>` input gets */
    async function times(h: Harness, forms: string[]) {
      const out: Record<string, string | null> = {};
      for (const f of forms) out[f] = (await add(h, `x ${f}`)).time;
      return out;
    }

    // @tg: verifies:: [[openspec:quick-add-parsing#Times#24-hour times]]
    it("recognizes a 24-hour time with a one-digit hour", async () => {
      const h = await boot([]);
      expect(await add(h, "x 7:05")).toMatchObject({ title: "x", time: "07:05" });
    });

    // @tg: verifies:: [[openspec:quick-add-parsing#Times#English times]]
    it("recognizes am/pm times with English enabled", async () => {
      const h = await boot(["en"]);
      expect(await times(h, ["9:30am", "3 p.m.", "3pm"])).toEqual({ "9:30am": "09:30", "3 p.m.": "15:00", "3pm": "15:00" });
    });

    // @tg: verifies:: [[openspec:quick-add-parsing#Times#Chinese times]]
    it("recognizes 点, 点半 and 点…分 with Chinese enabled", async () => {
      const h = await boot(["zh"]);
      expect(await times(h, ["9点", "9点半", "9点15分"])).toEqual({ "9点": "09:00", "9点半": "09:30", "9点15分": "09:15" });
    });

    // @tg: verifies:: [[openspec:quick-add-parsing#Times#Period words]]
    it("shifts Chinese times by their period word", async () => {
      const h = await boot(["zh"]);
      expect(await times(h, ["下午3点", "傍晚6点", "中午1点", "中午12点", "中午6点", "凌晨2点", "上午9点"])).toEqual({
        下午3点: "15:00",
        傍晚6点: "18:00",
        中午1点: "13:00",
        中午12点: "12:00",
        中午6点: "06:00",
        凌晨2点: "02:00",
        上午9点: "09:00",
      });
    });

    // @tg: verifies:: [[openspec:quick-add-parsing#Times#Out-of-range time]]
    it("leaves an out-of-range time in the title", async () => {
      const h = await boot();
      expect(await add(h, "x 25:00")).toMatchObject({ title: "x 25:00", time: null });
    });

    // @tg: verifies:: [[openspec:quick-add-parsing#Times#Version number]]
    it("does not read a version number as a time", async () => {
      const h = await boot();
      expect(await add(h, "Release 1.2.3")).toMatchObject({ title: "Release 1.2.3", time: null });
    });
  });

  describe("repeat rules", () => {
    /** Repeat rule that each `x <keyword>` input gets */
    async function repeats(h: Harness, keywords: string[]) {
      const out: Record<string, string | null> = {};
      for (const k of keywords) out[k] = (await add(h, `x ${k}`)).repeat;
      return out;
    }

    // @tg: verifies:: [[openspec:quick-add-parsing#Repeat rules#Single-period keywords]]
    it("gives single-period rules for daily, weekday, weekly, monthly and yearly keywords", async () => {
      const h = await boot();
      expect(await repeats(h, ["daily", "every day", "weekdays", "every weekday", "工作日", "每个工作日", "weekly", "monthly", "yearly", "每年"])).toEqual({
        daily: "every day",
        "every day": "every day",
        weekdays: "every weekday",
        "every weekday": "every weekday",
        工作日: "every weekday",
        每个工作日: "every weekday",
        weekly: "every week",
        monthly: "every month",
        yearly: "every year",
        每年: "every year",
      });
    });

    // @tg: verifies:: [[openspec:quick-add-parsing#Repeat rules#English intervals]]
    it("gives interval rules for every N units and 每N个月", async () => {
      const h = await boot();
      expect(await repeats(h, ["every 3 days", "every 2 years", "每3个月"])).toEqual({
        "every 3 days": "every 3 days",
        "every 2 years": "every 2 years",
        每3个月: "every 3 months",
      });
    });

    // @tg: verifies:: [[openspec:quick-add-parsing#Repeat rules#Interval of one]]
    it("gives the single-period rule for an interval of 1", async () => {
      const h = await boot();
      expect(await add(h, "x every 1 week")).toMatchObject({ title: "x", repeat: "every week" });
      expect(await add(h, "x 每1周")).toMatchObject({ title: "x", repeat: "every week" });
    });
  });

  describe("weekly repeat on a weekday", () => {
    // @tg: verifies:: [[openspec:quick-add-parsing#Weekly repeat on a weekday#Every Monday in Chinese]]
    it("repeats 每周一 every week from the next Monday", async () => {
      const h = await boot(["zh"]);
      expect(await add(h, "每周一 例会")).toMatchObject({ title: "例会", repeat: "every week", due: "2026-12-07" });
      expect(await add(h, "复盘 每星期天")).toMatchObject({ title: "复盘", repeat: "every week", due: "2026-12-06" });
      expect(await add(h, "复盘 每周天")).toMatchObject({ title: "复盘", repeat: "every week", due: "2026-12-06" });
      expect(h.lines("Home")[0]).toBe("- [ ] 例会 📅 2026-12-07 🔁 every week");
    });

    // @tg: verifies:: [[openspec:quick-add-parsing#Weekly repeat on a weekday#Every Friday in English]]
    it("repeats every friday every week from the next Friday with English enabled", async () => {
      const h = await boot(["en"]);
      expect(await add(h, "Team lunch every friday")).toMatchObject({ title: "Team lunch", repeat: "every week", due: "2026-12-11" });
    });

    // @tg: verifies:: [[openspec:quick-add-parsing#Weekly repeat on a weekday#Today is that weekday]]
    it("starts on today when today is that weekday", async () => {
      const h = await boot(["zh"]);
      expect(await add(h, "每周六 打扫")).toMatchObject({ title: "打扫", repeat: "every week", due: "2026-12-05" });
    });

    // @tg: verifies:: [[openspec:quick-add-parsing#Weekly repeat on a weekday#Preview of a weekly repeat]]
    it("previews the weekly repeat and the date while typing", async () => {
      const h = await boot(["zh"]);
      await openDialog(h);
      await h.type(titleInput(h), "每周一 例会");
      expect(chips(h)).toEqual(["📅 In 2 days", "🔁 Weekly"]);
    });
  });

  describe("priority", () => {
    const flags = async (h: Harness, input: string) => {
      const t = await add(h, input);
      return { title: t.title, important: t.important, urgent: t.urgent };
    };

    // @tg: verifies:: [[openspec:quick-add-parsing#Priority#Single flags]]
    it("makes the task important or urgent", async () => {
      const h = await boot();
      expect(await flags(h, "x important")).toEqual({ title: "x", important: true, urgent: false });
      expect(await flags(h, "x 重要")).toEqual({ title: "x", important: true, urgent: false });
      expect(await flags(h, "x urgent")).toEqual({ title: "x", important: false, urgent: true });
      expect(await flags(h, "x 紧急")).toEqual({ title: "x", important: false, urgent: true });
    });

    // @tg: verifies:: [[openspec:quick-add-parsing#Priority#Combined keywords]]
    it("makes the task important and urgent with combined keywords", async () => {
      const h = await boot();
      for (const k of ["important and urgent", "urgent and important", "重要且紧急", "紧急且重要"]) {
        expect(await flags(h, `x ${k}`), k).toEqual({ title: "x", important: true, urgent: true });
      }
    });

    // @tg: verifies:: [[openspec:quick-add-parsing#Priority#Not inside a word]]
    it("ignores priority keywords inside a word", async () => {
      const h = await boot();
      expect(await flags(h, "importantly x")).toEqual({ title: "importantly x", important: false, urgent: false });
      expect(await flags(h, "x!!")).toEqual({ title: "x!!", important: false, urgent: false });
    });
  });

  describe("title fallback", () => {
    // @tg: verifies:: [[openspec:quick-add-parsing#Title fallback#Only keywords]]
    it("uses the whole input as the title and still applies the keywords", async () => {
      const h = await boot();
      expect(await add(h, "tomorrow 3pm")).toMatchObject({ title: "tomorrow 3pm", due: "2026-12-06", time: "15:00" });
      expect(h.lines("Home")).toEqual(["- [ ] tomorrow 3pm 📅 2026-12-06 ⏰ 15:00"]);
    });

    // @tg: verifies:: [[openspec:quick-add-parsing#Title fallback#Only a tag]]
    it("uses the tag as the title and still tags the task", async () => {
      const h = await boot();
      expect(await add(h, "#work")).toMatchObject({ title: "#work", tags: ["work"] });
    });
  });

  describe("live preview", () => {
    // @tg: verifies:: [[openspec:quick-add-parsing#Live preview#Selected date emoji]]
    it("uses the selected date emoji in the date chip", async () => {
      const h = await boot(["zh", "en"], { settings: { dayEmoji: "⏳" } });
      await openDialog(h);
      await h.type(titleInput(h), "Report tomorrow");
      expect(chips(h)).toEqual(["⏳ Tomorrow"]);
    });

    // @tg: verifies:: [[openspec:quick-add-parsing#Live preview#Repeat and priority chips]]
    it("shows chips for the repeat rule and the priority", async () => {
      const h = await boot();
      await openDialog(h);
      await h.type(titleInput(h), "Standup daily important");
      expect(preview(h).classList).not.toContain("qx-hidden");
      expect(chips(h)).toEqual(["🔁 Daily", "Important"]);
    });

    // @tg: verifies:: [[openspec:quick-add-parsing#Live preview#Nothing recognized]]
    it("hides the preview when nothing is recognized", async () => {
      const h = await boot();
      await openDialog(h);
      await h.type(titleInput(h), "Report tomorrow");
      expect(preview(h).classList).not.toContain("qx-hidden");
      await h.type(titleInput(h), "Buy bread");
      expect(preview(h).classList).toContain("qx-hidden");
      expect(chips(h)).toEqual([]);
    });
  });

  describe("keyword help in the settings", () => {
    /** Description of a language toggle under "Quick add parsing", split into words */
    function desc(h: Harness, name: string) {
      const tab = h.app.__settingTabs[0];
      document.body.appendChild(tab.containerEl);
      tab.display();
      const s = [...tab.containerEl.querySelectorAll<HTMLElement>(".setting-item")].find((x) => text(x.querySelector(".setting-item-name")) === name);
      if (!s) throw new Error(`No setting "${name}"`);
      return text(s.querySelector(".setting-item-description"));
    }

    // @tg: verifies:: [[openspec:quick-add-parsing#Keyword help in the settings#Chinese description]]
    it("lists Chinese keywords and examples in the Chinese toggle's description", async () => {
      const h = await boot();
      const d = desc(h, "Chinese (中文)");
      for (const k of ["明天", "下周五", "每3周", "重要", "下午3点半"]) expect(d, k).toContain(k);
    });

    // @tg: verifies:: [[openspec:quick-add-parsing#Keyword help in the settings#English description]]
    it("lists English keywords and examples in the English toggle's description", async () => {
      const h = await boot();
      const d = desc(h, "English");
      for (const k of ["tomorrow", "tmr", "next friday", "this friday", "coming friday", "every 3 weeks", "important", "3pm"]) expect(d, k).toContain(k);
    });

    // @tg: verifies:: [[openspec:quick-add-parsing#Weekly repeat on a weekday#Listed in the keyword help]]
    it("lists the weekly repeat on a weekday among the repeat examples", async () => {
      const h = await boot();
      expect(desc(h, "Chinese (中文)")).toContain("每周一");
      expect(desc(h, "English")).toContain("every monday");
    });

    // @tg: verifies:: [[openspec:quick-add-parsing#Keyword help in the settings#Help follows the keyword table]]
    it("lists the keywords the parser recognizes under their language", async () => {
      const h = await boot();
      const en = desc(h, "English");
      const zh = desc(h, "Chinese (中文)");
      for (const k of ["eom", "end of month", "tmr", "this weekend", "next weekend", "coming weekend", "every weekday", "urgent and important"]) expect(en, k).toContain(k);
      for (const k of ["月底", "大后天", "本周末", "这周末", "下周末", "下个周末", "星期天", "每个工作日", "紧急且重要"]) expect(zh, k).toContain(k);
      expect(en).not.toContain("月底");
      expect(zh).not.toContain("eom");

      // and the parser recognizes them
      expect(await add(h, "x eom")).toMatchObject({ title: "x", due: "2026-12-31" });
    });
  });
  describe("German keywords and formats", () => {
    // @tg: verifies:: [[openspec:quick-add-parsing#German keywords and formats#German sentence]]
    it("recognizes a German date, time, priority and tag", async () => {
      const h = await boot(["de"]);
      expect(await add(h, "Bericht morgen um 15 Uhr wichtig #arbeit")).toMatchObject({
        title: "Bericht", due: "2026-12-06", time: "15:00", important: true, urgent: false, tags: ["arbeit"],
      });
    });

    // @tg: verifies:: [[openspec:quick-add-parsing#German keywords and formats#German weekdays]]
    it("recognizes German weekdays with this, coming and next prefixes", async () => {
      const h = await boot(["de"], { now: "2026-12-09T10:00" });
      expect(await dues(h, ["freitag", "diesen freitag", "am Freitag", "kommenden Freitag", "nächsten Freitag", "nächster freitag"])).toEqual({
        freitag: "2026-12-11", "diesen freitag": "2026-12-11", "am Freitag": "2026-12-11", "kommenden Freitag": "2026-12-11",
        "nächsten Freitag": "2026-12-18", "nächster freitag": "2026-12-18",
      });
    });

    // @tg: verifies:: [[openspec:quick-add-parsing#German keywords and formats#German repeat]]
    it("recognizes German repeat rules", async () => {
      const h = await boot(["de"]);
      expect(await add(h, "Joggen täglich")).toMatchObject({ title: "Joggen", repeat: "every day" });
      expect(await add(h, "Retro alle 2 Wochen")).toMatchObject({ title: "Retro", repeat: "every 2 weeks" });
      expect(await add(h, "Teamrunde jeden Montag")).toMatchObject({ title: "Teamrunde", repeat: "every week", due: "2026-12-07" });
    });

    // @tg: verifies:: [[openspec:quick-add-parsing#German keywords and formats#German times and dates]]
    it("recognizes German times and dates", async () => {
      const h = await boot(["de"]);
      expect(await add(h, "x 9:30 Uhr")).toMatchObject({ title: "x", time: "09:30" });
      expect(await add(h, "x 9.30 uhr")).toMatchObject({ title: "x", time: "09:30" });
      expect(await add(h, "x 9.12.")).toMatchObject({ title: "x", due: "2026-12-09" });
      expect(await add(h, "x 1.2.2027")).toMatchObject({ title: "x", due: "2027-02-01" });
    });

    // @tg: verifies:: [[openspec:quick-add-parsing#German keywords and formats#Spelling without umlauts]]
    it("accepts ue for ü", async () => {
      const h = await boot(["de"]);
      expect(await dues(h, ["uebermorgen", "übermorgen"])).toEqual({ uebermorgen: "2026-12-07", übermorgen: "2026-12-07" });
    });

    // @tg: verifies:: [[openspec:quick-add-parsing#German keywords and formats#German ignored when German is disabled]]
    it("ignores German keywords and formats when German is off", async () => {
      const h = await boot(["zh", "en"]);
      expect(await add(h, "Bericht morgen 15 Uhr 9.12.")).toMatchObject({ title: "Bericht morgen 15 Uhr 9.12.", due: null, time: null });
    });

    // @tg: verifies:: [[openspec:quick-add-parsing#Keyword help in the settings#German description]]
    it("lists German keywords and examples in the German toggle's description", async () => {
      const h = await boot();
      const tab = h.app.__settingTabs[0];
      document.body.appendChild(tab.containerEl);
      tab.display();
      const s = [...tab.containerEl.querySelectorAll<HTMLElement>(".setting-item")].find((x) => text(x.querySelector(".setting-item-name")) === "German (Deutsch)")!;
      const d = text(s.querySelector(".setting-item-description"));
      for (const k of ["morgen", "nächsten freitag", "diesen freitag", "kommenden freitag", "alle 3 wochen", "wichtig", "15 uhr"]) expect(d, k).toContain(k);
      expect(d).not.toContain("nächster freitag");
    });
  });
});

describe("deadlines in quick add", () => {
  // @tg: verifies:: [[openspec:quick-add-parsing#Deadlines#Deadline on a day card]]
  it("keeps the day of a day card as the date", async () => {
    const h = await boot(["zh", "en"], { settings: { defaultSection: "week" } });
    await h.click(h.byText(".qx-header button", "›"));
    const card = h.$$(".qx-day-card").find((c) => text(c.querySelector(".qx-day-card-title")).includes("Dec 7"))!;
    await h.click(h.$$(".qx-sec-add-btn", card).at(-1)!);
    await h.type(titleInput(h), "Report due friday");
    await h.click(h.button("Create task", m(h)));
    expect(h.store.list("Home")!.tasks[0]).toMatchObject({ title: "Report", due: "2026-12-07", deadline: "2026-12-11" });
  });

  // @tg: verifies:: [[openspec:quick-add-parsing#Deadlines#Preview chip]]
  it("shows a 🗓️ chip for a recognized deadline", async () => {
    const h = await boot();
    await openDialog(h);
    await h.type(titleInput(h), "Report tomorrow due friday");
    expect(chips(h)).toEqual(["📅 Tomorrow", "🗓️ Fri"]);
  });

  // @tg: verifies:: [[openspec:quick-add-parsing#Deadlines#Keyword help]]
  it("lists the deadline keywords in each language's keyword help", async () => {
    const h = await boot(["zh", "en", "de"]);
    const tab = h.app.__settingTabs[0];
    document.body.appendChild(tab.containerEl);
    tab.display();
    const desc = (name: string) =>
      text([...tab.containerEl.querySelectorAll<HTMLElement>(".setting-item")].find((x) => text(x.querySelector(".setting-item-name")) === name)!.querySelector(".setting-item-description"));
    expect(desc("English")).toContain("due friday");
    expect(desc("English")).toContain("by friday");
    expect(desc("Chinese (中文)")).toContain("截止周五");
    expect(desc("Chinese (中文)")).toContain("周五前");
    expect(desc("German (Deutsch)")).toContain("bis freitag");
  });

  // @tg: verifies:: [[openspec:quick-add-parsing#Deadlines]]
  it("creates a task with the deadline typed in the add row", async () => {
    const h = await boot();
    await add(h, "Report due friday");
    expect(h.lines("Home")).toEqual(["- [ ] Report 🗓️ 2026-12-11"]);
  });
});

// @tg: verifies:: [[openspec:quick-add-parsing#Links in the text]]
describe("links in quick add", () => {
  it("previews and saves only what stands around the links", async () => {
    const h = await boot();
    await openDialog(h);
    await h.type(titleInput(h), "Call [[Plan 12/9 #work review|plan]]");
    expect(preview(h).classList).toContain("qx-hidden");
    await h.type(titleInput(h), "Call [[Plan 12/9 #work review|plan]] tomorrow #home");
    expect(chips(h)).toEqual(["📅 Tomorrow", "#home"]);
    await h.click(h.button("Create task", m(h)));
    expect(h.lines("Home")).toEqual(["- [ ] Call [[Plan 12/9 #work review|plan]] #home 📅 2026-12-06"]);
  });
});

// @tg: verifies:: [[openspec:quick-add-parsing#Inline fields in the text]]
// @tg: verifies:: [[openspec:task-file-format#Unknown fields are kept whole]]
describe("inline fields in quick add", () => {
  it("previews and saves only what stands around a field", async () => {
    const h = await boot();
    await openDialog(h);
    await h.type(titleInput(h), "Call [slot:: tomorrow ⏰ 09:00 !! ]");
    expect(preview(h).classList).toContain("qx-hidden");
    await h.type(titleInput(h), "Call [slot:: tomorrow ⏰ 09:00 !! ] tomorrow #home");
    expect(chips(h)).toEqual(["📅 Tomorrow", "#home"]);
    await h.click(h.button("Create task", m(h)));
    expect(h.lines("Home")).toEqual(["- [ ] Call [slot:: tomorrow ⏰ 09:00 !! ] #home 📅 2026-12-06"]);
  });
});
