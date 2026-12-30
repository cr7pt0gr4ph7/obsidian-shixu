// @vitest-environment jsdom
// UI tests for openspec/specs/task-rows/spec.md
import { describe, expect, it, vi } from "vitest";
import { Menu, Platform } from "obsidian";
import styles from "../../src/styles/main.scss?inline";
import { css, Harness, settle, setup, text } from "./harness";
import { line } from "./helpers";
import { ListAppearanceModal } from "#obsidian-plugin/view/modals/appearance";
import { CHECK_POP_MS, CLOSE_GAP_MS, SLIDE_DELAY_MS, SLIDE_OUT_MS } from "#obsidian-plugin/view/task/checkPop";

const meta = (row: HTMLElement) => text(line(row).querySelector(".qx-task-meta"));

describe("task rows", () => {
  describe("row content", () => {
    // @tg: verifies:: [[openspec:task-rows#Row content#Wikilink with alias]]
    // @tg: verifies:: [[openspec:task-rows#Row actions#Open a wikilink]]
    it("renders [[target|alias]] as a link showing the alias", async () => {
      const h = await setup({ files: { Home: "- [ ] Read [[Book notes|notes]]" }, settings: { defaultSection: "all" } });
      const title = h.$(".qx-title-text")!;
      expect(title.textContent).toBe("Read notes");
      const link = title.querySelector(".qx-wikilink")!;
      expect(link.textContent).toBe("notes");
      await h.click(link);
      expect(h.app.workspace.openedLinks).toEqual([{ link: "Book notes", source: "" }]);
      expect(h.detail).toBeNull(); // the link click doesn't open the drawer
    });

    // @tg: verifies:: [[openspec:task-rows#Row content]]
    // @tg: verifies:: [[openspec:task-rows#Row content#Subtask count]]
    it("shows a circle in the list's color, ✓/✕ for completed/failed tasks and the subtask progress", async () => {
      const h = await setup({
        files: { Home: "- [ ] open\n  - [x] s1 ✅ 2026-12-01\n  - [ ] s2\n  - [ ] s3\n- [x] done ✅ 2026-12-04\n- [-] failed ❌ 2026-12-04" },
        settings: { defaultSection: "all", listColors: { Home: "rose" }, hideDoneByView: { tasks: false, plan: true, month: false } },
      });
      await h.click(h.$(".qx-done-head")!);
      expect(h.$(".qx-circle", h.row("open"))!.classList).toContain("c-rose");
      expect(h.$(".qx-circle", h.row("open"))!.textContent).toBe("");
      expect(h.$(".qx-circle", h.row("done"))!.textContent).toBe("✓");
      expect(h.$(".qx-circle", h.row("failed"))!.textContent).toBe("✕");
      expect(text(h.$(".qx-task-prog", h.row("open")))).toBe("1/3");
    });

    // @tg: verifies:: [[openspec:task-rows#Row content#Circle states]]
    it("colors the circles of open, completed and failed tasks like their list and marks them ✓ and ✕", async () => {
      const h = await setup({
        files: { Work: "- [ ] open\n- [x] done ✅ 2026-12-04\n- [-] failed ❌ 2026-12-04", Home: "- [ ] other" },
        settings: { defaultSection: "all", listColors: { Work: "#e11d48", Home: "blue" }, hideDoneByView: { tasks: false, plan: true, month: false } },
      });
      await h.click(h.$(".qx-done-head")!);
      const circles = ["open", "done", "failed"].map((t) => h.$(".qx-circle", h.row(t))!);
      expect(circles.map((c) => c.style.getPropertyValue("--qx-c"))).toEqual(["#e11d48", "#e11d48", "#e11d48"]);
      expect(circles.map(text)).toEqual(["", "✓", "✕"]);
      expect(h.$(".qx-circle", h.row("other"))!.classList).toContain("c-blue");
    });

    // @tg: verifies:: [[openspec:task-rows#Row content#Plain wikilink]]
    it("renders [[target]] as a link showing the target", async () => {
      const h = await setup({ files: { Home: "- [ ] Read [[Book notes]]" }, settings: { defaultSection: "all" } });
      const title = h.$(".qx-title-text")!;
      expect(title.textContent).toBe("Read Book notes");
      expect(h.$$(".qx-wikilink", title).map(text)).toEqual(["Book notes"]);
    });

    // @tg: verifies:: [[openspec:task-rows#Row content#No count without subtasks]]
    // @tg: verifies:: [[openspec:task-rows#Subtasks in rows#No chevron without subtasks]]
    it("shows neither a subtask count nor a chevron for a task without subtasks", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b\n  - [ ] c" }, settings: { defaultSection: "all" } });
      const parts = (title: string) => [".qx-task-prog", ".qx-chevron"].map((sel) => !!h.$(sel, h.row(title)));
      expect(parts("a")).toEqual([false, false]);
      expect(parts("b")).toEqual([true, true]);
    });

    // @tg: verifies:: [[openspec:task-rows#Row content#Name of the circle]]
    it("names the circle Complete, and Reopen for a completed task", async () => {
      const h = await setup({
        files: { Home: "- [ ] open\n- [x] done ✅ 2026-12-04" },
        settings: { defaultSection: "all", hideDoneByView: { tasks: false, plan: true, month: false } },
      });
      await h.click(h.$(".qx-done-head")!);
      expect(["open", "done"].map((t) => h.$(".qx-circle", h.row(t))!.getAttribute("aria-label"))).toEqual(["Complete", "Reopen"]);
    });

    // @tg: verifies:: [[openspec:task-rows#Row content#Much meta information in a wide row]]
    it("lets the meta information of a wide row wrap below the title", async () => {
      const h = await setup({ files: { Home: "- [ ] a #one #two 📅 2026-12-05" }, settings: { defaultSection: "all" }, width: 1200 });
      // jsdom has no layout: the line may wrap, and the title asks for its own width instead of for none
      expect(css(h.$(".qx-task-line", h.row("a"))!).flexWrap).toBe("wrap");
      expect(css(h.$(".qx-task-text", h.row("a"))!).flexBasis).toBe("auto");
    });
  });

  describe("meta information", () => {
    // @tg: verifies:: [[openspec:task-rows#Row meta information#Overdue task]]
    it("highlights an overdue date and shows the days postponed", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-03" }, settings: { autoPostpone: false, defaultSection: "all" } });
      const row = h.row("a");
      expect(h.$(".qx-meta-due", row)!.classList).toContain("is-overdue");
      expect(text(h.$(".qx-meta-od", row))).toBe("Postponed 2 days");
    });

    // @tg: verifies:: [[openspec:task-rows#Row meta information]]
    // @tg: verifies:: [[openspec:task-rows#Row meta information#Note icon]]
    // @tg: verifies:: [[openspec:task-rows#Row meta information#Date with time]]
    // @tg: verifies:: [[openspec:task-rows#Row meta information#Multi-day range]]
    it("shows note icon, tags, repeat rule, relative date and time, ranges, start dates and the postponed count", async () => {
      const h = await setup({
        files: {
          Home: [
            "- [ ] noted 📅 2026-12-06 ⏰ 09:30",
            "  > first line",
            "  > second line",
            "- [ ] tagged #a #b 📅 2026-12-09 🔁 every week [postponed::3]",
            "- [ ] range 🛫 2026-12-08 📅 2026-12-10",
            "- [ ] later 🛫 2026-12-20",
            "- [ ] far 📅 2026-12-20",
            "- [ ] today 📅 2026-12-05",
          ].join("\n"),
        },
        settings: { defaultSection: "all", sortMode: "manual" },
      });
      const noted = h.row("noted");
      expect(h.$(".qx-meta-note-ic", noted)!.getAttribute("aria-label")).toBe("first line\nsecond line");
      expect(meta(noted)).toBe("Tomorrow 09:30");
      expect(h.$$(".qx-task-tag", h.row("tagged")).map((c) => c.textContent)).toEqual(["#a", "#b"]);
      expect(meta(h.row("tagged"))).toBe("#a#b↻ WeeklyWedPostponed 3 days");
      expect(meta(h.row("range"))).toBe("12/8~12/10 · 3 days");
      expect(meta(h.row("later"))).toBe("From 12/20 Sun");
      expect(meta(h.row("far"))).toBe("12/20 Sun");
      expect(meta(h.row("today"))).toBe("Today");
    });

    // @tg: verifies:: [[openspec:task-rows#Row meta information#Tags and repeat rule]]
    it("shows the tag as a chip and the repeat rule after ↻", async () => {
      const h = await setup({ files: { Home: "- [ ] a #work 🔁 every week" }, settings: { defaultSection: "all" } });
      expect(h.$$(".qx-task-tag", h.row("a")).map(text)).toEqual(["#work"]);
      expect(text(h.$(".qx-meta-rep", h.row("a")))).toBe("↻ Weekly");
    });

    // @tg: verifies:: [[openspec:task-rows#Row meta information#Relative dates]]
    it("shows a near date by its name or weekday and a later one as a date", async () => {
      const h = await setup({
        files: { Home: "- [ ] a 📅 2026-12-05\n- [ ] b 📅 2026-12-06\n- [ ] c 📅 2026-12-09\n- [ ] d 📅 2026-12-16" },
        settings: { defaultSection: "all" },
      });
      expect(["a", "b", "c", "d"].map((t) => meta(h.row(t)))).toEqual(["Today", "Tomorrow", "Wed", "12/16 Wed"]);
    });

    // @tg: verifies:: [[openspec:task-rows#Row meta information#Start date only]]
    it("shows a start date without a date as From", async () => {
      const h = await setup({ files: { Home: "- [ ] a 🛫 2026-12-06" }, settings: { defaultSection: "all" } });
      expect(meta(h.row("a"))).toBe("From Tomorrow");
    });

    // @tg: verifies:: [[openspec:task-rows#Row meta information#Postponed task not overdue]]
    it("shows the postponed days of a task dated today without highlighting its date", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05 [postponed::3]" }, settings: { defaultSection: "all" } });
      expect(text(h.$(".qx-meta-od", h.row("a")))).toBe("Postponed 3 days");
      expect(text(h.$(".qx-meta-due", h.row("a")))).toBe("Today");
      expect(h.$(".qx-meta-due", h.row("a"))!.classList).not.toContain("is-overdue");
    });
  });

  describe("tag and list visibility", () => {
    const tagsBtn = (h: Harness) => h.$(".qx-header .qx-row-tags-btn") as HTMLButtonElement;
    const listsBtn = (h: Harness) => h.$(".qx-header .qx-row-lists-btn") as HTMLButtonElement;

    // @tg: verifies:: [[openspec:task-rows#Hidden tags on rows#Hidden tag on a row]]
    it("shows no chip of a hidden tag, but keeps it in the details", async () => {
      const h = await setup({ files: { Home: "- [ ] a #work/calls #home 📅 2026-12-05" }, settings: { hiddenTags: [{ tag: "work", includeSubtags: true }] } });
      expect(h.$$(".qx-task-tag", h.row("a")).map(text)).toEqual(["#home"]);
      await h.click(h.row("a"));
      expect(text(h.$(".qx-detail .qx-detail-tags"))).toContain("#work/calls");
    });

    // @tg: verifies:: [[openspec:task-rows#Tag and list visibility#Hide tags]]
    it("hides the tag chips of every board from the tags button", async () => {
      const h = await setup({ files: { Home: "- [ ] a #work 📅 2026-12-05" } });
      expect(h.$$(".qx-task-tag", h.row("a")).map((c) => c.textContent)).toEqual(["#work"]);
      expect(tagsBtn(h).getAttribute("aria-label")).toBe("Hide tags");
      // never blue: the icon shows the state
      expect(tagsBtn(h).classList).not.toContain("is-on");
      expect(tagsBtn(h).getAttribute("aria-pressed")).toBe("true");
      expect(tagsBtn(h).getAttribute("data-icon")).toBe("tag");
      await h.click(tagsBtn(h));
      expect(h.$(".qx-task-tag", h.row("a"))).toBeNull();
      expect(tagsBtn(h).getAttribute("aria-label")).toBe("Show tags");
      expect(tagsBtn(h).getAttribute("aria-pressed")).toBe("false");
      expect(tagsBtn(h).getAttribute("data-icon")).toBe("tag-off-alt");
      expect(tagsBtn(h).classList).not.toContain("is-on");
      expect(h.saved.showRowTags).toBe(false);
      await h.click(h.railItem("All"));
      expect(h.$(".qx-task-tag", h.row("a"))).toBeNull();
      // the list name stays
      await h.click(h.railItem("My day"));
      expect(text(h.$(".qx-task-list", h.row("a")))).toBe("Home");
      await h.click(tagsBtn(h));
      expect(h.$$(".qx-task-tag", h.row("a")).map((c) => c.textContent)).toEqual(["#work"]);
    });

    // @tg: verifies:: [[openspec:task-rows#Tag and list visibility#Hide lists]]
    it("hides the list names in the planning boards from the lists button", async () => {
      const h = await setup({ files: { Home: "- [ ] a #work 📅 2026-12-05" } });
      expect(listsBtn(h).getAttribute("aria-label")).toBe("Hide lists");
      expect(listsBtn(h).classList).not.toContain("is-on");
      await h.click(listsBtn(h));
      expect(listsBtn(h).classList).not.toContain("is-on");
      expect(h.$(".qx-task-list", h.row("a"))).toBeNull();
      expect(h.$(".qx-task-tag", h.row("a"))).not.toBeNull();
      expect(listsBtn(h).getAttribute("aria-label")).toBe("Show lists");
      expect(listsBtn(h).getAttribute("data-icon")).toBe("folder-open-off-alt");
      expect(h.saved.showRowLists).toBe(false);
      await h.click(h.railItem("My week"));
      expect(h.$(".qx-task-list", h.row("a"))).toBeNull();
      // boards whose rows name no list have no lists button
      await h.click(h.railItem("All"));
      expect(listsBtn(h)).toBeNull();
      expect(tagsBtn(h)).not.toBeNull();
    });

    // @tg: verifies:: [[openspec:task-rows#Tag and list visibility#Hide lists in Matrix, Recurring and Waiting for]]
    it.each(["matrix", "recurring", "waiting"])("hides the list names in %s from the lists button", async (section) => {
      const h = await setup({ files: { Home: "- [ ] a 🔁 every day [waiting::Bob]" }, settings: { defaultSection: section as never } });
      expect(text(h.$(".qx-task-list", h.row("a")))).toBe("Home");
      await h.click(listsBtn(h));
      expect(h.$(".qx-task-list", h.row("a"))).toBeNull();
    });

    // @tg: verifies:: [[openspec:task-rows#Tag and list visibility#Remembered after a restart]]
    it("keeps tags and lists hidden after a restart", async () => {
      const h = await setup({ files: { Home: "- [ ] a #work 📅 2026-12-05" } });
      await h.click(tagsBtn(h));
      await h.click(listsBtn(h));
      await h.restart();
      expect(h.$(".qx-task-tag", h.row("a"))).toBeNull();
      expect(h.$(".qx-task-list", h.row("a"))).toBeNull();
      expect(tagsBtn(h).getAttribute("aria-label")).toBe("Show tags");
    });

    it("offers Hide tags and Hide lists in the ⋯ menu", async () => {
      const h = await setup({ files: { Home: "- [ ] a #work 📅 2026-12-05" }, coarse: true });
      await h.click(h.$(".qx-mobile-more-btn")!);
      await h.chooseMenu("Hide tags");
      expect(h.$(".qx-task-tag", h.row("a"))).toBeNull();
      await h.click(h.$(".qx-mobile-more-btn")!);
      expect(h.menuItem("Show tags").icon).toBe("tag-off-alt");
      // The icon of the header button
      expect(listsBtn(h).getAttribute("data-icon")).toBe("folder");
      expect(h.menuItem("Hide lists").icon).toBe("folder");
      await h.chooseMenu("Hide lists");
      expect(h.$(".qx-task-list", h.row("a"))).toBeNull();
      await h.click(h.$(".qx-mobile-more-btn")!);
      expect(h.menuItem("Show lists").icon).toBe("folder-open-off-alt");
    });
  });

  describe("date visibility", () => {
    const datesBtn = (h: Harness) => h.$(".qx-header .qx-row-dates-btn") as HTMLButtonElement;
    const files = { Home: "- [ ] a #work 📅 2026-12-05 ⏰ 09:30 🗓️ 2026-12-06 🔁 every week [postponed::3]\n- [ ] late 📅 2026-12-03" };

    // @tg: verifies:: [[openspec:task-rows#Date visibility#Hide dates]]
    it("hides the date, time, deadline and postponed days of every board from the dates button", async () => {
      const h = await setup({ files, settings: { autoPostpone: false } });
      const parts = (title: string) => [".qx-meta-due", ".qx-meta-deadline", ".qx-meta-od"].map((sel) => !!h.$(sel, h.row(title)));
      expect(parts("a")).toEqual([true, true, true]);
      expect(parts("late")).toEqual([true, false, true]);
      expect(datesBtn(h).getAttribute("aria-label")).toBe("Hide dates");
      expect(datesBtn(h).getAttribute("data-icon")).toBe("calendar");
      expect(datesBtn(h).classList).not.toContain("is-on");
      await h.click(datesBtn(h));
      expect(meta(h.row("a"))).toBe("#workHome↻ Weekly");
      expect(meta(h.row("late"))).toBe("Home");
      expect(datesBtn(h).getAttribute("aria-label")).toBe("Show dates");
      expect(datesBtn(h).getAttribute("aria-pressed")).toBe("false");
      expect(datesBtn(h).getAttribute("data-icon")).toBe("calendar-off-alt");
      expect(h.saved.showRowDates).toBe(false);
      await h.click(h.railItem("All"));
      expect(parts("a")).toEqual([false, false, false]);
      // nothing else to show: no empty meta
      expect(h.$(".qx-task-meta", h.row("late"))).toBeNull();
      await h.click(datesBtn(h));
      expect(parts("a")).toEqual([true, true, true]);
    });

    // @tg: verifies:: [[openspec:task-rows#Date visibility#Place of the dates button]]
    it("has its button right after the lists button", async () => {
      const h = await setup({ files });
      expect(datesBtn(h).previousElementSibling).toBe(h.$(".qx-header .qx-row-lists-btn"));
    });

    // @tg: verifies:: [[openspec:task-rows#Date visibility#Completed tasks keep their date]]
    it("keeps the completion date of completed tasks", async () => {
      const h = await setup({
        files: { Home: "- [x] done 📅 2026-12-01 ✅ 2026-12-05" },
        settings: { defaultSection: "all", hideDoneByView: { tasks: false, plan: true, month: false }, showRowDates: false },
      });
      await h.click(h.$(".qx-done-head")!);
      expect(meta(h.row("done"))).toBe("Completed 2026-12-05 Sat");
    });

    // @tg: verifies:: [[openspec:task-rows#Date visibility#Dates stay hidden after a restart]]
    it("keeps dates hidden after a restart", async () => {
      const h = await setup({ files });
      await h.click(datesBtn(h));
      await h.restart();
      expect(h.$(".qx-meta-due", h.row("a"))).toBeNull();
      expect(datesBtn(h).getAttribute("aria-label")).toBe("Show dates");
    });

    it("offers Hide dates in the ⋯ menu", async () => {
      const h = await setup({ files, coarse: true });
      await h.click(h.$(".qx-mobile-more-btn")!);
      expect(h.menuItem("Hide dates").icon).toBe("calendar");
      await h.chooseMenu("Hide dates");
      expect(h.$(".qx-meta-due", h.row("a"))).toBeNull();
      await h.click(h.$(".qx-mobile-more-btn")!);
      expect(h.menuItem("Show dates").icon).toBe("calendar-off-alt");
    });
  });

  describe("meta of completed tasks", () => {
    // @tg: verifies:: [[openspec:task-rows#Meta of completed tasks#Completed task]]
    it("shows the completion date with its weekday", async () => {
      const h = await setup({
        files: { Home: "- [x] done 📅 2026-12-01 ✅ 2026-12-05" },
        settings: { defaultSection: "all", hideDoneByView: { tasks: false, plan: true, month: false } },
      });
      await h.click(h.$(".qx-done-head")!);
      expect(meta(h.row("done"))).toBe("Completed 2026-12-05 Sat");
    });

    // @tg: verifies:: [[openspec:task-rows#Meta of completed tasks]]
    it("shows the failure date of failed tasks and marks open important/urgent tasks by priority", async () => {
      const h = await setup({
        files: {
          Home: "- [-] failed ❌ 2026-12-04\n- [ ] q1 [important::yes] [urgent::yes]\n- [ ] q2 [important::yes]\n- [ ] q3 [urgent::yes]\n- [x] closed [important::yes] ✅ 2026-12-04",
        },
        settings: { defaultSection: "all", hideDoneByView: { tasks: false, plan: true, month: false } },
      });
      await h.click(h.$(".qx-done-head")!);
      expect(meta(h.row("failed"))).toBe("Failed 2026-12-04 Fri");
      expect(h.row("q1").classList).toContain("qx-p3");
      expect(h.row("q2").classList).toContain("qx-p2");
      expect(h.row("q3").classList).toContain("qx-p1");
      expect([...h.row("closed").classList].some((c) => /^qx-p\d$/.test(c))).toBe(false);
    });

    // @tg: verifies:: [[openspec:task-rows#Meta of completed tasks#Failed task]]
    // @tg: verifies:: [[openspec:task-rows#Meta of completed tasks#No tags or dates for completed tasks]]
    it("shows only the completion or failure date for completed and failed tasks", async () => {
      const h = await setup({
        files: { Home: "- [-] failed ❌ 2026-12-05\n- [x] done #work 📅 2026-12-03 ✅ 2026-12-05" },
        settings: { defaultSection: "all", hideDoneByView: { tasks: false, plan: true, month: false } },
      });
      await h.click(h.$(".qx-done-head")!);
      expect(meta(h.row("failed"))).toBe("Failed 2026-12-05 Sat");
      expect(meta(h.row("done"))).toBe("Completed 2026-12-05 Sat");
      expect(h.$(".qx-task-tag", h.row("done"))).toBeNull();
    });

    // @tg: verifies:: [[openspec:task-rows#Meta of completed tasks#Priority color]]
    it("marks an important and urgent task with the color of quadrant Ⅰ and leaves a normal one unmarked", async () => {
      const h = await setup({ files: { Home: "- [ ] a [important::yes] [urgent::yes]\n- [ ] b" }, settings: { defaultSection: "all" } });
      const priority = (title: string) => [...h.row(title).classList].filter((c) => /^qx-p\d$/.test(c));
      expect(priority("a")).toEqual(["qx-p3"]);
      expect(priority("b")).toEqual([]);
    });
  });

  describe("checking animation", () => {
    const circle = (h: Harness, title: string) => h.$(".qx-circle", h.row(title))!;
    // Pop until the slide starts, slide out, close the gap
    const ALL_MS = SLIDE_DELAY_MS + SLIDE_OUT_MS + CLOSE_GAP_MS;

    // @tg: verifies:: [[openspec:task-rows#Checking animation#Pop before completing]]
    it("saves the task at once, keeps the row until the animation has played, then hides it", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b" }, settings: { defaultSection: "all" }, motion: true });
      await h.click(circle(h, "a"));
      expect(circle(h, "a").classList).toContain("is-popping");
      expect(circle(h, "a").textContent).toBe("✓");
      expect(h.titles()).toEqual(["a", "b"]);
      expect(h.lines("Home")).toEqual(["- [x] a ✅ 2026-12-05", "- [ ] b"]);
      await h.advance(ALL_MS - 20);
      expect(h.titles()).toEqual(["a", "b"]);
      await h.advance(20);
      expect(h.titles()).toEqual(["b"]);
      expect(h.lines("Home")).toEqual(["- [x] a ✅ 2026-12-05", "- [ ] b"]);
    });

    // @tg: verifies:: [[openspec:task-rows#Checking animation#Slide out and close the gap]]
    it("slides the row out to the right edge of its list section, then shrinks it to nothing", async () => {
      const calls: { el: Element; frames: Keyframe[]; cancelled: boolean }[] = [];
      const proto = Element.prototype as any;
      proto.animate = function (frames: Keyframe[]) {
        const c = { el: this, frames, cancelled: false };
        calls.push(c);
        return { cancel: () => (c.cancelled = true) };
      };
      try {
        const h = await setup({ files: { Home: "- [ ] a\n- [ ] b" }, settings: { defaultSection: "all" }, motion: true });
        const row = h.row("a");
        const section = row.closest<HTMLElement>(".qx-list-section")!;
        section.style.overflow = "hidden";
        section.getBoundingClientRect = () => ({ left: 0, right: 500, top: 0, bottom: 300, width: 500, height: 300 }) as DOMRect;
        row.getBoundingClientRect = () => ({ left: 20, right: 480, top: 40, bottom: 80, width: 460, height: 40 }) as DOMRect;
        await h.click(circle(h, "a"));
        await h.advance(SLIDE_DELAY_MS - 10);
        expect(calls).toHaveLength(0);
        await h.advance(10); // the slide starts while the circle still pops
        expect(SLIDE_DELAY_MS).toBeLessThan(CHECK_POP_MS);
        expect(calls).toHaveLength(1);
        expect(calls[0].el).toBe(row);
        expect(calls[0].frames.at(-1)).toMatchObject({ transform: "translateX(480px)", opacity: 0 });
        await h.advance(SLIDE_OUT_MS);
        expect(calls).toHaveLength(2);
        expect(calls[1].frames.at(-1)).toMatchObject({ height: "0px" });
        expect(h.titles()).toEqual(["a", "b"]);
        await h.advance(CLOSE_GAP_MS);
        expect(h.titles()).toEqual(["b"]);
        expect(calls.every((c) => c.cancelled)).toBe(true);
      } finally {
        delete proto.animate;
      }
    });

    // @tg: verifies:: [[openspec:task-rows#Checking animation#Double click while popping]]
    it("ignores a second click while the circle pops", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: { defaultSection: "all" }, motion: true });
      await h.click(circle(h, "a"));
      await h.click(circle(h, "a"));
      await h.advance(ALL_MS);
      expect(h.lines("Home")).toEqual(["- [x] a ✅ 2026-12-05"]);
    });

    // @tg: verifies:: [[openspec:task-rows#Checking animation]]
    it("keeps a task completed some other way while its circle pops", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: { defaultSection: "all" }, motion: true });
      await h.click(circle(h, "a"));
      await h.store.toggle(h.row("a").dataset.id!); // e.g. from the task menu
      await h.advance(ALL_MS);
      expect(h.lines("Home")[0]).toMatch(/^- \[x\] a/);
    });

    // @tg: verifies:: [[openspec:task-rows#Checking animation#Reopen at once]]
    it("reopens a completed task at once", async () => {
      const h = await setup({
        files: { Home: "- [x] a ✅ 2026-12-04" },
        settings: { defaultSection: "all", hideDoneByView: { tasks: false, plan: true, month: false } },
        motion: true,
      });
      await h.click(h.$(".qx-done-head")!);
      await h.click(circle(h, "a"));
      expect(h.lines("Home")).toEqual(["- [ ] a"]);
      expect(circle(h, "a").classList).not.toContain("is-popping");
    });

    // @tg: verifies:: [[openspec:task-rows#Checking animation#Reduced motion]]
    it("completes at once when reduced motion is asked for", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: { defaultSection: "all" } });
      await h.click(circle(h, "a"));
      expect(h.lines("Home")).toEqual(["- [x] a ✅ 2026-12-05"]);
    });
  });

  describe("actions", () => {
    // @tg: verifies:: [[openspec:task-rows#Row actions#Rename in place]]
    it("renames a task in place with double-click and Enter", async () => {
      const h = await setup({ files: { Home: "- [ ] Old title" }, settings: { defaultSection: "all" } });
      await h.dblclick(h.$(".qx-title-text", h.row("Old title"))!);
      const input = h.$(".qx-inline-edit") as HTMLInputElement;
      expect(document.activeElement).toBe(input);
      input.value = "New title";
      await h.press("Enter", {}, input);
      expect(h.lines("Home")).toEqual(["- [ ] New title"]);
      expect(h.titles()).toEqual(["New title"]);
    });

    // @tg: verifies:: [[openspec:task-rows#Row actions]]
    // @tg: verifies:: [[openspec:task-rows#Row actions#Open the drawer]]
    // @tg: verifies:: [[openspec:task-rows#Row actions#Tag chip toggles the filter]]
    it("completes with the circle, opens the drawer on click, toggles the tag filter from a chip", async () => {
      const h = await setup({ files: { Home: "- [ ] a #x\n- [ ] b" }, settings: { defaultSection: "all" } });
      await h.click(h.$(".qx-task-tag", h.row("a"))!);
      expect(h.titles()).toEqual(["a"]);
      expect(h.detail).toBeNull();
      await h.click(h.$(".qx-task-tag", h.row("a"))!);
      expect(h.titles()).toEqual(["a", "b"]);

      await h.click(line(h.row("b")));
      expect((h.$(".qx-detail-title") as HTMLTextAreaElement).value).toBe("b");

      await h.click(h.$(".qx-circle", h.row("a"))!);
      expect(h.lines("Home")[0]).toBe("- [x] a #x ✅ 2026-12-05");
    });

    // @tg: verifies:: [[openspec:task-rows#Row actions#Complete with the circle]]
    it("completes a task with its circle and reopens it with another click", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: { defaultSection: "all", hideDoneByView: { tasks: false, plan: true, month: false } } });
      await h.click(h.$(".qx-circle", h.row("a"))!);
      expect(h.lines("Home")).toEqual(["- [x] a ✅ 2026-12-05"]);
      await h.click(h.$(".qx-done-head")!);
      await h.click(h.$(".qx-circle", h.row("a"))!);
      expect(h.lines("Home")).toEqual(["- [ ] a"]);
    });

    // @tg: verifies:: [[openspec:task-rows#Row actions]]
    // @tg: verifies:: [[openspec:task-rows#Row actions#Escape cancels renaming]]
    it("saves the inline title when leaving the field, but not when it is empty or Escape is pressed", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b\n- [ ] c" }, settings: { defaultSection: "all" } });
      await h.dblclick(h.$(".qx-title-text", h.row("a"))!);
      let input = h.$(".qx-inline-edit") as HTMLInputElement;
      input.value = "A!";
      await h.blur(input);
      expect(h.lines("Home")[0]).toBe("- [ ] A!");

      await h.dblclick(h.$(".qx-title-text", h.row("b"))!);
      input = h.$(".qx-inline-edit") as HTMLInputElement;
      input.value = "changed";
      await h.press("Escape", {}, input);
      expect(h.lines("Home")[1]).toBe("- [ ] b");
      expect(h.titles()).toContain("b");

      await h.dblclick(h.$(".qx-title-text", h.row("c"))!);
      input = h.$(".qx-inline-edit") as HTMLInputElement;
      input.value = "   ";
      await h.press("Enter", {}, input);
      expect(h.lines("Home")[2]).toBe("- [ ] c");
    });

    // @tg: verifies:: [[openspec:task-rows#Row actions#Leave the field to save]]
    it("saves the title when the user clicks elsewhere", async () => {
      const h = await setup({ files: { Home: "- [ ] Old" }, settings: { defaultSection: "all" } });
      await h.dblclick(h.$(".qx-title-text", h.row("Old"))!);
      await h.type(h.$(".qx-inline-edit") as HTMLInputElement, "New title");
      await h.click(h.$(".qx-title")!);
      expect(h.$(".qx-inline-edit")).toBeNull();
      expect(h.lines("Home")).toEqual(["- [ ] New title"]);
    });

    // @tg: verifies:: [[openspec:task-rows#Row actions#Empty title not saved]]
    it("keeps the title when it is cleared and Enter is pressed", async () => {
      const h = await setup({ files: { Home: "- [ ] Old" }, settings: { defaultSection: "all" } });
      await h.dblclick(h.$(".qx-title-text", h.row("Old"))!);
      const input = h.$(".qx-inline-edit") as HTMLInputElement;
      await h.type(input, "");
      await h.press("Enter", {}, input);
      expect(h.lines("Home")).toEqual(["- [ ] Old"]);
      expect(h.titles()).toEqual(["Old"]);
    });
  });

  describe("editing a title by double-click", () => {
    const files = { Home: "- [ ] a\n- [ ] b" };
    const title = (h: Harness, name: string) => h.$(".qx-title-text", h.row(name))!;
    const shown = (h: Harness) => (h.$(".qx-detail-title") as HTMLTextAreaElement | null)?.value ?? null;

    // @tg: verifies:: [[openspec:task-rows#Editing a title by double-click#Double-click edits without opening the details]]
    it("edits the title and doesn't open the drawer", async () => {
      const h = await setup({ files, settings: { defaultSection: "all" } });
      await h.pointerDblclick(title(h, "a"));
      const input = h.$(".qx-inline-edit") as HTMLInputElement;
      expect(input.value).toBe("a");
      await h.advance(1000);
      expect(h.detail).toBeNull();
      await h.type(input, "A");
      await h.press("Enter", {}, input);
      expect(h.lines("Home")).toEqual(["- [ ] A", "- [ ] b"]);
      expect(h.detail).toBeNull();
    });

    // @tg: verifies:: [[openspec:task-rows#Editing a title by double-click#Single click on the title]]
    it("opens the details after 300 ms on a single click on the title, at once elsewhere on the row", async () => {
      const h = await setup({ files, settings: { defaultSection: "all" } });
      await h.pointerClick(title(h, "a"));
      await h.advance(200);
      expect(h.detail).toBeNull();
      await h.advance(100);
      expect(shown(h)).toBe("a");
      await h.pointerClick(line(h.row("b")));
      expect(shown(h)).toBe("b");
    });

    // @tg: verifies:: [[openspec:task-rows#Editing a title by double-click#Click elsewhere during the wait]]
    it("stays with the row clicked last when it is clicked during the wait", async () => {
      const h = await setup({ files, settings: { defaultSection: "all" } });
      await h.pointerClick(title(h, "a"));
      await h.pointerClick(line(h.row("b")));
      expect(shown(h)).toBe("b");
      await h.advance(1000);
      expect(shown(h)).toBe("b");
    });

    // @tg: verifies:: [[openspec:task-rows#Editing a title by double-click#Tap on a touchscreen]]
    it("opens the details at once on a tap, and never edits by touch", async () => {
      const h = await setup({ files, settings: { defaultSection: "all" } });
      await h.pointerClick(title(h, "a"), { pointerType: "touch" });
      expect(shown(h)).toBe("a");
      await h.pointerDblclick(title(h, "a"), { pointerType: "touch" });
      expect(h.$(".qx-inline-edit")).toBeNull();
    });

    // @tg: verifies:: [[openspec:task-rows#Editing a title by double-click]]
    it("selects rows at once in batch mode and with Shift", async () => {
      const h = await setup({ files, settings: { defaultSection: "all", batchClickSelectsOnly: "off" } });
      await h.click(title(h, "a"), { detail: 1, shiftKey: true });
      expect(h.ctx.batchMode).toBe(true);
      await h.pointerClick(title(h, "b"));
      expect(h.ctx.inBatch(h.store.lists[0].tasks[1].id)).toBe(true);
      await h.dblclick(title(h, "b"));
      expect(h.$(".qx-inline-edit")).toBeNull();
    });

    // @tg: verifies:: [[openspec:task-rows#Editing a title by double-click#Double-click editing off]]
    it("opens the details at the first click and doesn't edit when the setting is off", async () => {
      const h = await setup({ files, settings: { defaultSection: "all", doubleClickEditsTitle: "off" } });
      await h.pointerClick(title(h, "a"));
      expect(shown(h)).toBe("a");
      await h.pointerDblclick(title(h, "a"));
      expect(h.$(".qx-inline-edit")).toBeNull();
    });
  });

  describe("subtasks", () => {
    // @tg: verifies:: [[openspec:task-rows#Subtasks in rows#Expand subtasks]]
    // @tg: verifies:: [[openspec:task-rows#Subtasks in rows#Collapse subtasks]]
    // @tg: verifies:: [[openspec:task-rows#Subtasks in rows#Show completed subtasks]]
    it("shows the open subtasks and a Completed subtasks toggle when expanded", async () => {
      const h = await setup({
        files: { Home: "- [ ] parent\n  - [x] done sub ✅ 2026-12-01\n  - [ ] open 1\n  - [ ] open 2" },
        settings: { defaultSection: "all" },
      });
      expect(h.titles()).toEqual(["parent"]);
      await h.click(h.$(".qx-chevron", h.row("parent"))!);
      expect(h.titles()).toEqual(["parent", "open 1", "open 2"]);
      expect(h.row("open 1").classList).toContain("qx-is-subtask");
      expect(text(h.$(".qx-sub-done-toggle"))).toBe("Completed subtasks (1)");
      await h.click(h.$(".qx-sub-done-toggle")!);
      expect(h.titles()).toEqual(["parent", "open 1", "open 2", "done sub"]);
      await h.click(h.$(".qx-chevron", h.row("parent"))!);
      expect(h.titles()).toEqual(["parent"]);
    });

    // @tg: verifies:: [[openspec:task-rows#Subtasks in rows#Count and chevron after the title]]
    it("shows the subtask count and the chevron as one button after the title", async () => {
      const h = await setup({ files: { Home: "- [ ] parent\n  - [ ] sub" }, settings: { defaultSection: "all" }, width: 1200 });
      const title = h.$(".qx-task-title", h.row("parent"))!;
      const cls = (els: Iterable<Element>) => [...els].map((el) => el.className.split(" ")[0]);
      expect(cls(title.children)).toEqual(["qx-title-text", "qx-chevron"]);
      const button = h.$(".qx-chevron", title)!;
      expect(button.tagName).toBe("BUTTON");
      expect(cls(button.children)).toEqual(["qx-task-prog", "qx-chevron-icon"]);
      expect(text(button)).toBe("0/1");
      // As tall as the ⋯ button, without making the row taller
      expect(getComputedStyle(button).paddingTop).toBe("4px");
      expect(getComputedStyle(button).paddingBottom).toBe("4px");
      expect(getComputedStyle(button).marginTop).toBe("-2px");
      expect(getComputedStyle(button).marginBottom).toBe("-2px");
    });

    // @tg: verifies:: [[openspec:task-rows#Subtasks in rows#Click the subtask count]]
    it("toggles the subtasks when the subtask count is clicked, without opening the drawer", async () => {
      const h = await setup({ files: { Home: "- [ ] parent\n  - [x] done sub ✅ 2026-12-01\n  - [ ] open 1" }, settings: { defaultSection: "all" } });
      await h.click(h.$(".qx-task-prog", h.row("parent"))!);
      expect(h.titles()).toEqual(["parent", "open 1"]);
      expect(h.$(".qx-chevron", h.row("parent"))!.classList).toContain("is-open");
      expect(h.detail).toBeNull();
      await h.click(h.$(".qx-task-prog", h.row("parent"))!);
      expect(h.titles()).toEqual(["parent"]);
    });

    // @tg: verifies:: [[openspec:task-rows#Subtasks in rows]]
    it("opens the completed subtasks while a search is active", async () => {
      const h = await setup({ files: { Home: "- [ ] parent\n  - [x] done sub ✅ 2026-12-01\n  - [ ] open 1" }, settings: { defaultSection: "all" } });
      await h.click(h.$(".qx-chevron", h.row("parent"))!);
      await h.type(h.$(".qx-search") as HTMLInputElement, "parent");
      expect(h.titles()).toEqual(["parent", "open 1", "done sub"]);
    });

    // @tg: verifies:: [[openspec:task-rows#Subtasks in rows#Search opens the completed subtasks]]
    it("shows a completed subtask the search matches", async () => {
      const h = await setup({ files: { Home: "- [ ] Project\n  - [x] Send invoice ✅ 2026-12-01\n  - [ ] Call" }, settings: { defaultSection: "all" } });
      await h.click(h.$(".qx-chevron", h.row("Project"))!);
      expect(h.queryRow("Send invoice")).toBeNull();
      await h.type(h.$(".qx-search") as HTMLInputElement, "invoice");
      expect(text(h.$(".qx-sub-done-toggle"))).toBe("Completed subtasks (1)");
      expect(h.queryRow("Send invoice")).not.toBeNull();
    });

    // @tg: verifies:: [[openspec:task-rows#Subtasks in rows#Close the completed subtasks during a search]]
    it("closes and reopens the completed subtasks during a search", async () => {
      const h = await setup({ files: { Home: "- [ ] parent\n  - [x] done sub ✅ 2026-12-01\n  - [ ] open 1" }, settings: { defaultSection: "all" } });
      await h.click(h.$(".qx-chevron", h.row("parent"))!);
      const search = h.$(".qx-search") as HTMLInputElement;
      await h.type(search, "par");
      const toggle = () => h.click(h.$(".qx-sub-done-toggle")!);
      await toggle();
      expect(h.titles()).toEqual(["parent", "open 1"]);
      await toggle();
      expect(h.titles()).toEqual(["parent", "open 1", "done sub"]);
      await toggle();
      await h.type(search, "parent");
      expect(h.titles()).toEqual(["parent", "open 1", "done sub"]);
      await h.type(search, "");
      expect(h.titles()).toEqual(["parent", "open 1"]);
    });

    // @tg: verifies:: [[openspec:task-rows#Subtasks in rows#Expanded state is not saved]]
    it("shows expanded subtasks collapsed again after the view is reopened", async () => {
      const h = await setup({ files: { Home: "- [ ] parent\n  - [ ] sub" }, settings: { defaultSection: "all" } });
      await h.click(h.$(".qx-chevron", h.row("parent"))!);
      expect(h.titles()).toEqual(["parent", "sub"]);
      await h.closeView();
      await h.openView();
      expect(h.titles()).toEqual(["parent"]);
    });
  });

  describe("task menu", () => {
    // @tg: verifies:: [[openspec:task-rows#Task menu#Postpone a week]]
    it("moves the task to one week after today", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, settings: { defaultSection: "all" } });
      await h.contextmenu(line(h.row("a")));
      await h.chooseMenu("Postpone one week");
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-12 [postponed::7]"]);
    });

    // @tg: verifies:: [[openspec:task-rows#Task menu]]
    // @tg: verifies:: [[openspec:task-rows#Task menu#Menu items of an open task]]
    // @tg: verifies:: [[openspec:task-rows#Task menu#Menu of a completed task]]
    it("offers the task actions on right-click of the row", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [x] b ✅ 2026-12-01", Work: "", Other: "" }, settings: { defaultSection: "all", hideDoneByView: { tasks: false, plan: true, month: false } } });
      await h.contextmenu(line(h.row("a")));
      expect(h.menu.titles()).toEqual([
        "Mark complete",
        "Mark failed",
        "Status",
        "Start focus",
        "Move to today",
        "Move to tomorrow",
        "Postpone one week",
        "Modify tags…",
        "Move to list…",
        "Duplicate",
        "Save as template…",
        "Edit details",
        "Open file",
        "Delete",
      ]);
      await h.chooseMenu("Move to tomorrow");
      expect(h.lines("Home")[0]).toBe("- [ ] a 📅 2026-12-06");

      await h.click(h.$(".qx-done-head")!);
      await h.contextmenu(line(h.row("b")));
      expect(h.menu.titles()[0]).toBe("Reopen");
      expect(h.menu.titles()).toContain("Move to today");
      expect(h.menu.titles()).toContain("Move to yesterday");
      expect(h.menuItem("Postpone one week").disabled).toBe(true);
      expect(h.menu.titles()).not.toContain("Mark failed");
      expect(h.menu.titles()).not.toContain("Move to tomorrow");
      await h.chooseMenu("Edit details");
      expect((h.$(".qx-detail-title") as HTMLTextAreaElement).value).toBe("b");
    });

    // @tg: verifies:: [[openspec:task-rows#Task menu#Duplicate from the menu]]
    it("duplicates a task from its menu without opening the drawer", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b" }, settings: { defaultSection: "all" } });
      await h.contextmenu(line(h.row("a")));
      await h.chooseMenu("Duplicate");
      expect(h.lines("Home")).toEqual(["- [ ] a", "- [ ] a", "- [ ] b"]);
      expect(h.notices.at(-1)).toBe("Task duplicated");
      expect(h.detail).toBeNull();
    });

    // @tg: verifies:: [[openspec:task-rows#Task menu#Duplicate in the menu of a completed task and of a subtask]]
    it("offers Duplicate for completed tasks and subtasks", async () => {
      const h = await setup({ files: { Home: "- [x] done ✅ 2026-12-01\n- [ ] p\n  - [ ] s" }, settings: { defaultSection: "all", hideDoneByView: { tasks: false, plan: true, month: false } } });
      await h.click(h.$(".qx-done-head")!);
      await h.contextmenu(line(h.row("done")));
      expect(h.menu.titles()).toContain("Duplicate");
      await h.click(h.$(".qx-chevron", h.row("p"))!);
      await h.contextmenu(line(h.row("s")));
      expect(h.menu.titles()).toContain("Duplicate");
    });

    // @tg: verifies:: [[openspec:task-rows#Task menu#Duplicate when there is only one list]]
    it("offers Duplicate and no Move to list when there is only one list", async () => {
      const h = await setup({ files: { Inbox: "- [ ] a" }, settings: { defaultSection: "all" } });
      await h.contextmenu(line(h.row("a")));
      expect(h.menu.titles()).toContain("Modify tags…");
      expect(h.menu.titles()).toContain("Duplicate");
      expect(h.menu.titles()).not.toContain("Move to list…");
    });

    // @tg: verifies:: [[openspec:task-rows#Task menu#Save as template in the menu]]
    it("offers Save as template for a task and a subtask, prefilled with the title", async () => {
      const h = await setup({ files: { Home: "- [ ] parent\n  - [ ] child" }, settings: { defaultSection: "all" } });
      await h.contextmenu(line(h.row("parent")));
      expect(h.menu.titles()).toContain("Save as template…");
      await h.click(h.$(".qx-chevron", h.row("parent"))!);
      await h.contextmenu(line(h.row("child")));
      await h.chooseMenu("Save as template…");
      expect((h.modal.contentEl.querySelector("input") as HTMLInputElement).value).toBe("child");
      await h.click(h.button("OK", h.modal.contentEl));
      expect(h.file("Projects/Templates/Tasks/child.md")).toBe("# child\n\n- [ ] child\n");
    });

    // @tg: verifies:: [[openspec:task-rows#Task menu#Move to list with the list picker]]
    it("moves the task to the list picked by typing, with the other lists on offer", async () => {
      const h = await setup({ files: { Inbox: "- [ ] a", Work: "", Home: "" }, settings: { defaultSection: "all" } });
      await h.contextmenu(line(h.row("a")));
      expect(h.menuItem("Move to list…").submenu).toBeFalsy();
      await h.chooseMenu("Move to list…");
      expect([...h.picker.shownTexts].sort()).toEqual(["Home", "Work"]);
      expect(h.picker.inputEl.placeholder).toBe("Enter list name");
      expect(h.modal.modalEl.querySelector(".prompt-instructions")!.textContent).toBe("Moving task a · shift ↵to create a new list");
      await h.type(h.picker.inputEl, "wo");
      expect(h.picker.shownTexts).toEqual(["Work"]);
      await h.press("Enter", {}, h.picker.inputEl);
      expect(h.modals).toHaveLength(0);
      expect(h.lines("Work")).toEqual(["- [ ] a"]);
      expect(h.lines("Inbox")).toEqual([]);
      expect(h.detail).toBeNull();
    });

    // @tg: verifies:: [[openspec:task-rows#Task menu#Cancel the list picker]]
    it("moves nothing when the list picker is closed with Escape", async () => {
      const h = await setup({ files: { Inbox: "- [ ] a", Work: "" }, settings: { defaultSection: "all" } });
      await h.contextmenu(line(h.row("a")));
      await h.chooseMenu("Move to list…");
      await h.press("Escape", {}, h.picker.inputEl);
      expect(h.modals).toHaveLength(0);
      expect(h.lines("Inbox")).toEqual(["- [ ] a"]);
      expect(h.lines("Work")).toEqual([]);
    });

    // @tg: verifies:: [[openspec:task-rows#Task menu#Move to today and tomorrow]]
    it.each([
      { item: "Move to today", date: "2026-12-05" },
      { item: "Move to tomorrow", date: "2026-12-06" },
    ])("dates the task $date with $item", async ({ item, date }) => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: { defaultSection: "all" } });
      await h.contextmenu(line(h.row("a")));
      await h.chooseMenu(item);
      expect(h.lines("Home")).toEqual([`- [ ] a 📅 ${date}`]);
    });

    // @tg: verifies:: [[openspec:task-rows#Task menu#Right-click the circle]]
    it("opens the status menu on a right-click on the circle without completing the task", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: { defaultSection: "all" } });
      await h.contextmenu(h.$(".qx-circle", h.row("a"))!);
      expect(h.menu.titles().slice(0, 2)).toEqual(["Task status", "To do"]);
      expect(h.lines("Home")).toEqual(["- [ ] a"]);
      expect(h.vault.writes).toEqual([]);
    });

    // @tg: verifies:: [[openspec:task-rows#Task menu#Menu button on hover]]
    it("shows a ⋯ button over the row's right end while it has the focus, which opens the menu", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05\n  - [ ] sub" }, settings: { defaultSection: "all" }, width: 1200 });
      const more = h.$<HTMLButtonElement>(".qx-task-more", line(h.row("a")))!;
      expect(more.getAttribute("aria-label")).toBe("More options");
      // jsdom has no :hover; the button is hidden until the row is hovered or has the focus
      expect(getComputedStyle(more).opacity).toBe("0"); // not hidden, so Tab reaches it
      expect(getComputedStyle(more).position).toBe("absolute"); // an overlay: the row's layout doesn't change
      expect(getComputedStyle(more).right).toBe("8px"); // the chevron sits next to the title, not at the right end
      more.focus();
      expect(getComputedStyle(more).opacity).toBe("1");
      await h.click(more);
      expect(h.menu.titles()[0]).toBe("Mark complete");
      expect(h.detail).toBeNull();
    });

    // @tg: verifies:: [[openspec:task-rows#Task menu#No menu button on phones]]
    it("hides the ⋯ button on phones", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: { defaultSection: "all" }, width: 400 });
      const more = h.$<HTMLButtonElement>(".qx-task-more", line(h.row("a")))!;
      more.focus();
      expect(getComputedStyle(more).display).toBe("none");
    });

    // @tg: verifies:: [[openspec:task-rows#Task menu]]
    // @tg: verifies:: [[openspec:task-rows#Task menu#Long-press on a touch device]]
    // @tg: verifies:: [[openspec:task-rows#Task menu#Long-press cancelled by moving]]
    it("opens the menu on a 500 ms long-press, vibrating briefly, unless the finger moves", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: { defaultSection: "all" }, coarse: true });
      const vibrate = vi.fn();
      Object.defineProperty(navigator, "vibrate", { configurable: true, value: vibrate });
      await h.touch(line(h.row("a")), { x: 10, y: 10 }, { x: 10, y: 10 }, 499);
      expect(Menu.last).toBeNull();
      const el = line(h.row("a"));
      el.dispatchEvent(Object.assign(new Event("touchstart", { bubbles: true }), { touches: [{ clientX: 10, clientY: 10 }] }));
      el.dispatchEvent(Object.assign(new Event("touchmove", { bubbles: true }), { touches: [{ clientX: 10, clientY: 25 }] }));
      await vi.advanceTimersByTimeAsync(600);
      expect(Menu.last).toBeNull();
      el.dispatchEvent(Object.assign(new Event("touchstart", { bubbles: true }), { touches: [{ clientX: 10, clientY: 10 }] }));
      await vi.advanceTimersByTimeAsync(500);
      expect(h.menu.titles()[0]).toBe("Mark complete");
      expect(vibrate).toHaveBeenCalled();
    });
  });

  describe("list name menu", () => {
    const name = (h: Harness, title: string) => h.$(".qx-task-list", h.row(title))!;
    const list = (value: string, negated = false) => ({ kind: "list", value, negated });
    const opts = (h: Harness) => (h.modal as unknown as { opts: Record<string, unknown> }).opts;

    // @tg: verifies:: [[openspec:task-rows#List name menu]]
    // @tg: verifies:: [[openspec:task-rows#List name menu#Entries of the list name menu]]
    it("opens a menu about the list on a right-click on its name, and the task menu elsewhere", async () => {
      const h = await setup({ files: { Work: "- [ ] a 📅 2026-12-05" } });
      await h.contextmenu(name(h, "a"));
      expect(h.menu.layout()).toEqual(["Work", "Add task", "---", "Modify filter", "Show tasks from this list", "Hide tasks from this list", "---", "Edit list", "Open list", "Open file"]);
      const items = h.menu.items.filter((i) => !i.isSeparator);
      expect(items.filter((i) => i.isLabel).map((i) => i.title)).toEqual(["Work", "Modify filter"]);
      expect(items[0].icon).toBeNull();
      expect(h.menuItem("Show tasks from this list").icon).toBe("funnel-plus");
      expect(h.menuItem("Hide tasks from this list").icon).toBe("funnel-minus");
      await h.contextmenu(line(h.row("a")));
      expect(h.menu.titles()[0]).toBe("Mark complete");
    });

    // @tg: verifies:: [[openspec:task-rows#List name menu#Add task beside the row's]]
    it("prefills the list and the day of the card", async () => {
      const h = await setup({ files: { Home: "- [ ] b 📅 2026-12-05", Work: "- [ ] a 📅 2026-12-06" }, settings: { defaultSection: "week" } });
      await h.contextmenu(name(h, "a"));
      await h.chooseMenu("Add task");
      expect(opts(h)).toMatchObject({ defaultList: "Work", dateStr: "2026-12-06" });
    });

    // @tg: verifies:: [[openspec:task-rows#List name menu#Add task in a quadrant]]
    it("prefills importance and urgency in the matrix", async () => {
      const h = await setup({ files: { Home: "", Work: "- [ ] a ⏫" }, settings: { defaultSection: "matrix" } });
      await h.contextmenu(name(h, "a"));
      await h.chooseMenu("Add task");
      expect(opts(h)).toMatchObject({ defaultList: "Work", important: true, urgent: false });
    });

    // @tg: verifies:: [[openspec:task-rows#List name menu#Add task in Recurring]]
    it("prefills today and the repeat rule in Recurring", async () => {
      const h = await setup({ files: { Home: "", Work: "- [ ] a 🔁 every week 📅 2026-12-10" }, settings: { defaultSection: "recurring" } });
      await h.contextmenu(name(h, "a"));
      await h.chooseMenu("Add task");
      expect(opts(h)).toMatchObject({ defaultList: "Work", dateStr: "2026-12-05", repeat: "every week" });
    });

    it("prefills the status in All grouped by status, except from a finished task", async () => {
      const h = await setup({
        files: { Home: "", Work: "- [/] a\n- [x] b ✅ 2026-12-05" },
        settings: { defaultSection: "all", hideDoneByView: { tasks: false, plan: false, month: false } },
      });
      expect(h.ctx.newTaskPreset(h.store.list("Work")!.tasks[0])).toEqual({});
      vi.spyOn(h.ctx, "statusGrouped").mockReturnValue(true);
      const [a, b] = h.store.list("Work")!.tasks;
      expect(h.ctx.newTaskPreset(a).status).toBe("/");
      expect(h.ctx.newTaskPreset(b).status).toBeUndefined();
    });

    // @tg: verifies:: [[openspec:task-rows#List name menu#Show and hide a list]]
    it("adds the list to the active filters, replacing its opposite", async () => {
      const h = await setup({ files: { Work: "- [ ] a #x 📅 2026-12-05", Home: "- [ ] b #x 📅 2026-12-05" } });
      const x = { kind: "tag", value: "x", negated: false };
      h.ctx.filters = [x as never];
      await settle();
      await h.contextmenu(name(h, "a"));
      await h.chooseMenu("Show tasks from this list");
      expect(h.ctx.filters).toEqual([x, list("Work")]);
      await h.contextmenu(name(h, "a"));
      await h.chooseMenu("Hide tasks from this list");
      expect(h.ctx.filters).toHaveLength(2);
      expect(h.ctx.filters).toEqual(expect.arrayContaining([x, list("Work", true)]));
      expect(h.titles()).toEqual(["b"]);
    });

    // @tg: verifies:: [[openspec:task-rows#List name menu#Remove the filter again]]
    it("checks the entry of an active filter and removes the filter with it", async () => {
      const h = await setup({ files: { Work: "- [ ] a 📅 2026-12-05" } });
      await h.contextmenu(name(h, "a"));
      expect(h.menuItem("Show tasks from this list").checked).toBe(false);
      await h.chooseMenu("Show tasks from this list");
      await h.contextmenu(name(h, "a"));
      expect(h.menuItem("Show tasks from this list").checked).toBe(true);
      expect(h.menuItem("Hide tasks from this list").checked).toBe(false);
      await h.chooseMenu("Show tasks from this list");
      expect(h.ctx.filters).toEqual([]);
    });

    // @tg: verifies:: [[openspec:task-rows#List name menu#Edit and open the list]]
    it("opens the list's details, file and page", async () => {
      const h = await setup({ files: { Home: "", Work: "- [ ] a 📅 2026-12-05" } });
      const openFile = vi.spyOn(h.ctx, "openFile").mockImplementation(() => undefined as never);
      await h.contextmenu(name(h, "a"));
      await h.chooseMenu("Open file");
      expect(openFile).toHaveBeenCalledWith(h.store.list("Work")!.path);
      await h.contextmenu(name(h, "a"));
      await h.chooseMenu("Edit list");
      expect(h.modal).toBeInstanceOf(ListAppearanceModal);
      h.modal.close();
      await h.contextmenu(name(h, "a"));
      await h.chooseMenu("Open list");
      expect([h.ctx.section, h.ctx.activeListName]).toEqual(["single-list", "Work"]);
    });

    // @tg: verifies:: [[openspec:task-rows#List name menu#Long-press on the list name]]
    it("opens the list's menu, not the task menu, on a long-press on its name", async () => {
      const h = await setup({ files: { Work: "- [ ] a 📅 2026-12-05" }, coarse: true });
      name(h, "a").dispatchEvent(Object.assign(new Event("touchstart", { bubbles: true }), { touches: [{ clientX: 10, clientY: 10 }] }));
      await vi.advanceTimersByTimeAsync(600);
      expect(h.menu.titles().slice(0, 2)).toEqual(["Work", "Add task"]);
    });
  });

  describe("tag menu", () => {
    const chip = (h: Harness, title: string, i = 0) => h.$$(".qx-task-tag", h.row(title))[i];

    // @tg: verifies:: [[openspec:task-rows#Tag menu]]
    // @tg: verifies:: [[openspec:task-rows#Tag menu#Entries of the tag menu]]
    it("opens a menu about the tag on a right-click on it", async () => {
      const h = await setup({ files: { Work: "- [ ] a #work/office 📅 2026-12-05" } });
      await h.contextmenu(chip(h, "a"));
      expect(h.menu.layout()).toEqual(["#work/office", "---", "Modify filter", "Show tasks with this tag", "Hide tasks with this tag", "---", "Remove tag"]);
      expect(h.menu.items.filter((i) => i.isLabel).map((i) => i.title)).toEqual(["#work/office", "Modify filter"]);
      expect(["Show tasks with this tag", "Hide tasks with this tag", "Remove tag"].map((t) => h.menuItem(t).icon)).toEqual(["funnel-plus", "funnel-minus", "trash-2"]);
    });

    // @tg: verifies:: [[openspec:task-rows#Tag menu#Show and hide a tag]]
    it("adds the tag to the active filters, replacing its opposite, and removes an active one", async () => {
      const h = await setup({ files: { Work: "- [ ] a #x 📅 2026-12-05\n- [ ] b 📅 2026-12-05" } });
      const work = { kind: "list", value: "Work", negated: false };
      h.ctx.filters = [work as never];
      await settle();
      await h.contextmenu(chip(h, "a"));
      await h.chooseMenu("Show tasks with this tag");
      expect(h.ctx.filters).toEqual([work, { kind: "tag", value: "x", negated: false }]);
      await h.contextmenu(chip(h, "a"));
      expect(h.menuItem("Show tasks with this tag").checked).toBe(true);
      await h.chooseMenu("Show tasks with this tag");
      expect(h.ctx.filters).toEqual([work]);
      await h.contextmenu(chip(h, "a"));
      await h.chooseMenu("Hide tasks with this tag");
      expect(h.ctx.filters).toEqual([work, { kind: "tag", value: "x", negated: true }]);
      expect(h.titles()).toEqual(["b"]);
    });

    // @tg: verifies:: [[openspec:task-rows#Tag menu#Remove a tag from the task]]
    it("removes the tag from this task only", async () => {
      const h = await setup({ files: { Work: "- [ ] a #x #y 📅 2026-12-05\n- [ ] b #x #y 📅 2026-12-05" } });
      await h.contextmenu(chip(h, "a"));
      await h.chooseMenu("Remove tag");
      await settle();
      expect(h.store.list("Work")!.tasks.map((t) => t.tags)).toEqual([["y"], ["x", "y"]]);
      expect(h.$$(".qx-task-tag", h.row("a")).map(text)).toEqual(["#y"]);
    });

    // @tg: verifies:: [[openspec:task-rows#Tag menu#Tag menu in batch mode]]
    it("offers no Remove tag in batch mode", async () => {
      const h = await setup({ files: { Work: "- [ ] a #x 📅 2026-12-05" } });
      h.ctx.batchMode = true;
      await settle();
      await h.contextmenu(chip(h, "a"));
      expect(h.menu.layout()).toEqual(["#x", "---", "Modify filter", "Show tasks with this tag", "Hide tasks with this tag"]);
    });

    // @tg: verifies:: [[openspec:task-rows#Tag menu#Long-press on a tag]]
    it("opens the tag's menu, not the task menu, on a long-press on it", async () => {
      const h = await setup({ files: { Work: "- [ ] a #x 📅 2026-12-05" }, coarse: true });
      chip(h, "a").dispatchEvent(Object.assign(new Event("touchstart", { bubbles: true }), { touches: [{ clientX: 10, clientY: 10 }] }));
      await vi.advanceTimersByTimeAsync(600);
      expect(h.menu.titles()[0]).toBe("#x");
    });
  });

  describe("dragging", () => {
    // @tg: verifies:: [[openspec:task-rows#Dragging tasks#Touch device]]
    it("makes rows non-draggable on touch devices, where long-press opens the menu", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: { defaultSection: "all" }, coarse: true });
      expect(h.row("a").draggable).toBe(false);
      const el = line(h.row("a"));
      el.dispatchEvent(Object.assign(new Event("touchstart", { bubbles: true }), { touches: [{ clientX: 1, clientY: 1 }] }));
      await vi.advanceTimersByTimeAsync(500);
      expect(h.menu.titles()).toContain("Move to today");
    });

    // @tg: verifies:: [[openspec:task-rows#Dragging tasks]]
    it("makes rows draggable with a fine pointer, highlights drop targets, and keeps them draggable in batch mode", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b", Work: "" }, settings: { defaultSection: "all" } });
      expect(h.row("a").draggable).toBe(true);
      const finish = await h.dragOver(h.row("a"), h.$(".qx-list-section[data-list='Work']")!);
      expect(h.$(".qx-list-section[data-list='Work']")!.classList).toContain("is-drag-over");
      expect(h.row("a").classList).toContain("is-dragging");
      await finish();
      expect(h.lines("Work")).toEqual(["- [ ] a"]);

      await h.click(h.button("Batch"));
      expect(h.row("b").draggable).toBe(true);
    });
  });

  describe("dragging a batch selection", () => {
    const opts = (files: Record<string, string>) => ({ files, settings: { defaultSection: "all" as const } });
    /** Start a fresh batch selection of these rows (leaving batch mode first if a drop kept it on) */
    const select = async (h: Harness, ...titles: string[]) => {
      if (h.ctx.batchMode) await h.click(h.button("Exit batch"));
      await h.click(h.button("Batch"));
      for (const t of titles) await h.click(line(h.row(t)));
    };
    const work = (h: Harness) => h.$(".qx-list-section[data-list='Work']")!;
    const dialogItems = (h: Harness) => [...h.modal.contentEl.querySelectorAll("li")].map((li) => text(li));
    const expand = (h: Harness, title: string) => h.click(h.$(".qx-chevron", h.row(title))!);

    // @tg: verifies:: [[openspec:task-rows#Dragging a batch selection#Drag the selection to another list]]
    it("moves every selected task, shows them all as dragged and keeps batch mode and the selection", async () => {
      const h = await setup(opts({ Home: "- [ ] a\n- [ ] b\n- [ ] c", Work: "" }));
      await select(h, "a", "c");
      const finish = await h.dragOver(h.row("a"), work(h));
      expect(["a", "b", "c"].map((t) => h.row(t).classList.contains("is-dragging"))).toEqual([true, false, true]);
      await finish();
      expect(h.lines("Work")).toEqual(["- [ ] a", "- [ ] c"]);
      expect(h.lines("Home")).toEqual(["- [ ] b"]);
      expect(h.notices.at(-1)).toBe('Moved 2 tasks to "Work"');
      expect(h.ctx.batchMode).toBe(true);
      expect(["a", "b", "c"].map((t) => h.row(t).classList.contains("is-selected"))).toEqual([true, false, true]);
      expect(h.$$(".qx-task.is-dragging")).toEqual([]);
      // One undo step
      await h.ctx.store.undo();
      await settle();
      expect(h.lines("Home")).toEqual(["- [ ] a", "- [ ] b", "- [ ] c"]);
    });

    // @tg: verifies:: [[openspec:task-rows#Dragging a batch selection#Drag the selection to a list in the sidebar]]
    it("keeps batch mode and the selection after a drop on a list in the sidebar", async () => {
      const h = await setup(opts({ Home: "- [ ] a\n- [ ] b\n- [ ] c", Work: "" }));
      await select(h, "a", "c");
      await h.drag(h.row("a"), h.railItem("Work"));
      expect(h.lines("Work")).toEqual(["- [ ] a", "- [ ] c"]);
      expect(h.ctx.batchMode).toBe(true);
      expect(h.$$(".qx-task.is-selected")).toEqual([h.row("a"), h.row("c")]);
    });

    // @tg: verifies:: [[openspec:task-rows#Dragging a batch selection#Drag the selection on]]
    it("keeps the selection after a drop on the board, so it can be dragged again", async () => {
      const h = await setup(opts({ Home: "- [ ] a\n- [ ] b\n- [ ] c", Work: "", Errands: "" }));
      await select(h, "a", "c");
      await h.drag(h.row("a"), work(h));
      await h.drag(h.row("c"), h.$(".qx-list-section[data-list='Errands']")!);
      expect(h.lines("Errands")).toEqual(["- [ ] a", "- [ ] c"]);
      expect(h.lines("Work")).toEqual([]);
      expect(h.ctx.batchMode).toBe(true);
    });

    // @tg: verifies:: [[openspec:task-rows#Dragging a batch selection#Drag an unselected row in batch mode]]
    it("drags only an unselected row and keeps batch mode and the selection", async () => {
      const h = await setup(opts({ Home: "- [ ] a\n- [ ] b\n- [ ] c", Work: "" }));
      await select(h, "a", "c");
      await h.drag(h.row("b"), work(h));
      expect(h.lines("Work")).toEqual(["- [ ] b"]);
      expect(h.lines("Home")).toEqual(["- [ ] a", "- [ ] c"]);
      expect(h.ctx.batchMode).toBe(true);
      expect(h.ctx.batchIds.size).toBe(2);
    });

    // @tg: verifies:: [[openspec:task-rows#Dragging a batch selection]]
    it("drags only the row when it is the only selected one", async () => {
      const h = await setup(opts({ Home: "- [ ] a\n- [ ] b", Work: "" }));
      await select(h, "a");
      await h.drag(h.row("a"), work(h));
      expect(h.lines("Work")).toEqual(["- [ ] a"]);
      expect(h.ctx.batchMode).toBe(true);
    });

    // @tg: verifies:: [[openspec:task-rows#Dragging a batch selection#Selected subtask with its selected task]]
    it("moves a selected subtask with its selected task, without asking", async () => {
      const h = await setup(opts({ Home: "- [ ] p\n  - [ ] s\n- [ ] b", Work: "" }));
      await expand(h, "p");
      await select(h, "p", "s", "b");
      await h.drag(h.row("b"), work(h));
      expect(h.modals).toHaveLength(0);
      expect(h.lines("Work")).toEqual(["- [ ] p", "  - [ ] s", "- [ ] b"]);
      expect(h.notices.at(-1)).toBe('Moved 2 tasks to "Work"');
    });

    // @tg: verifies:: [[openspec:task-rows#Dragging a batch selection#Confirm turning subtasks into top-level tasks]]
    it("asks before turning selected subtasks into top-level tasks", async () => {
      const h = await setup(opts({ Home: "- [ ] p\n  - [ ] s\n- [ ] b", Work: "" }));
      await expand(h, "p");
      await select(h, "s", "b");
      await h.drag(h.row("b"), work(h));
      expect(h.modal.titleEl.textContent).toBe("Turn subtasks into top-level tasks?");
      expect(text(h.modal.contentEl.querySelector(".qx-modal-msg"))).toBe("The drag contains 1 subtask that will be turned into a top-level task:");
      expect(dialogItems(h)).toEqual(['s in "p"']);
      expect(h.lines("Home")).toEqual(["- [ ] p", "  - [ ] s", "- [ ] b"]);
      await h.click(h.button("Turn subtasks into top-level tasks", h.modal.contentEl));
      expect(h.modals).toHaveLength(0);
      expect(h.lines("Work")).toEqual(["- [ ] s", "- [ ] b"]);
      expect(h.lines("Home")).toEqual(["- [ ] p"]);
      expect(h.ctx.batchMode).toBe(true);
    });

    // @tg: verifies:: [[openspec:task-rows#Dragging a batch selection#Cancel turning subtasks into top-level tasks]]
    it("changes nothing when the question is cancelled or closed", async () => {
      const h = await setup(opts({ Home: "- [ ] p\n  - [ ] s\n- [ ] b", Work: "" }));
      await expand(h, "p");
      await select(h, "s", "b");
      await h.drag(h.row("b"), work(h));
      await h.click(h.button("Cancel", h.modal.contentEl));
      expect(h.modals).toHaveLength(0);
      expect(h.lines("Home")).toEqual(["- [ ] p", "  - [ ] s", "- [ ] b"]);
      expect(h.ctx.batchMode).toBe(true);
      expect(h.ctx.batchIds.size).toBe(2);
      // Closing the dialog (Escape) cancels as well
      await h.drag(h.row("b"), work(h));
      h.modal.close();
      await settle();
      expect(h.lines("Home")).toEqual(["- [ ] p", "  - [ ] s", "- [ ] b"]);
      expect(h.ctx.batchMode).toBe(true);
    });

    // @tg: verifies:: [[openspec:task-rows#Dragging a batch selection#Long list of subtasks]]
    it("lists the first 5 of more than 7 subtasks and the rest on request", async () => {
      const subs = Array.from({ length: 9 }, (_, i) => `s${i + 1}`);
      const h = await setup(opts({ Home: "- [ ] p\n" + subs.map((t) => `  - [ ] ${t}`).join("\n"), Work: "" }));
      await expand(h, "p");
      await select(h, ...subs);
      await h.drag(h.row("s1"), work(h));
      expect(dialogItems(h)).toEqual([...subs.slice(0, 5).map((t) => `${t} in "p"`), "and 4 more"]);
      await h.click(h.button("and 4 more", h.modal.contentEl));
      expect(dialogItems(h)).toEqual(subs.map((t) => `${t} in "p"`));
    });

    // @tg: verifies:: [[openspec:task-rows#Dragging a batch selection]]
    it("lists up to 7 subtasks in full", async () => {
      const subs = Array.from({ length: 7 }, (_, i) => `s${i + 1}`);
      const h = await setup(opts({ Home: "- [ ] p\n" + subs.map((t) => `  - [ ] ${t}`).join("\n"), Work: "" }));
      await expand(h, "p");
      await select(h, ...subs);
      await h.drag(h.row("s1"), work(h));
      expect(dialogItems(h)).toEqual(subs.map((t) => `${t} in "p"`));
    });

    // @tg: verifies:: [[openspec:task-rows#Dragging a batch selection#Do not ask in the future]]
    it("stops asking after \"Do not ask in the future\"", async () => {
      const h = await setup(opts({ Home: "- [ ] p\n  - [ ] s\n  - [ ] t\n- [ ] b\n- [ ] c", Work: "" }));
      await expand(h, "p");
      await select(h, "s", "b");
      await h.drag(h.row("b"), work(h));
      await h.toggle(h.modal.contentEl.querySelector<HTMLInputElement>("input[type=checkbox]")!);
      await h.click(h.button("Turn subtasks into top-level tasks", h.modal.contentEl));
      expect(h.lines("Work")).toEqual(["- [ ] s", "- [ ] b"]);
      expect(h.saved.confirmSubtasksToTopLevel).toBe(false);
      await select(h, "t", "c");
      await h.drag(h.row("c"), work(h));
      expect(h.modals).toHaveLength(0);
      expect(h.lines("Work")).toEqual(["- [ ] s", "- [ ] b", "- [ ] t", "- [ ] c"]);
    });

    // @tg: verifies:: [[openspec:task-rows#Dragging a batch selection#Selection of subtasks dropped on a task]]
    it("drops a selection of subtasks on a task as its last subtasks", async () => {
      const h = await setup(opts({ Home: "- [ ] p\n  - [ ] s1\n  - [ ] s2\n  - [ ] s3\n- [ ] q\n  - [ ] r" }));
      await expand(h, "p");
      await select(h, "s1", "s3");
      await h.drag(h.row("s3"), line(h.row("q")), { x: 100 });
      expect(h.modals).toHaveLength(0);
      expect(h.lines("Home")).toEqual(["- [ ] p", "  - [ ] s2", "- [ ] q", "  - [ ] r", "  - [ ] s1", "  - [ ] s3"]);
      expect(h.ctx.batchMode).toBe(true);
    });

    // @tg: verifies:: [[openspec:task-operations#Dropping a task among subtasks#Selection among subtasks]]
    it("places a selection with a top-level task before the subtask it is dropped on", async () => {
      const h = await setup(opts({ Home: "- [ ] p\n  - [ ] s\n- [ ] b\n- [ ] q\n  - [ ] r" }));
      await expand(h, "p");
      await expand(h, "q");
      await select(h, "s", "b");
      const drag = await h.dragAcross(h.row("s"), line(h.row("r")));
      expect(h.$$(".is-drop-before, .is-drop-after, .is-drop-into").map((el) => el.dataset.id)).toEqual([h.row("r").dataset.id]);
      await drag.drop();
      expect(h.lines("Home")).toEqual(["- [ ] p", "- [ ] q", "  - [ ] s", "  - [ ] b", "  - [ ] r"]);
      expect(h.ctx.batchMode).toBe(true);
    });
  });

  describe("drop indicators", () => {
    /** Kind (task title, list, or first class) and drop classes of every element that shows a drop mark */
    const marks = (h: Harness) =>
      h.$$(".is-drag-over, .is-drop-before, .is-drop-after, .is-drop-into").map((el) => {
        const title = el.querySelector(":scope > .qx-task-line .qx-title-text")?.textContent;
        const kind = title ?? el.dataset.list ?? el.className.split(" ")[0];
        return `${kind}:${[...el.classList].filter((c) => /^is-(drag-over|drop-)/.test(c)).join("+")}`;
      });
    const card = (h: Harness, label: string) =>
      h.$$(".qx-day-card").find((c) => c.querySelector(".qx-day-card-title")?.textContent?.includes(label))!;

    // @tg: verifies:: [[openspec:task-rows#Drop indicators#Subtask over another day card]]
    it("marks the row, then the parent, then the card a subtask is dragged over on another day card", async () => {
      const h = await setup({
        files: { Home: "- [ ] A 📅 2026-12-05\n  - [ ] a\n- [ ] C 📅 2026-12-06\n  - [ ] c" },
        settings: { defaultSection: "day", daySpan: 3 },
      });
      await h.click(h.$(".qx-chevron", h.row("A"))!);
      await h.click(h.$(".qx-chevron", h.row("C"))!);
      const tomorrow = card(h, "Tomorrow");
      const c = h.row("c");
      const C = h.row("C");

      let drag = await h.dragAcross(h.row("a"), card(h, "Today"), h.row("A"), tomorrow, line(c));
      expect(marks(h)).toEqual(["c:is-drop-before"]);
      await drag.cancel();
      drag = await h.dragAcross(h.row("a"), tomorrow, line(c), [line(C), 0, 100]);
      expect(marks(h)).toEqual(["C:is-drop-into"]);
      await drag.cancel();
      drag = await h.dragAcross(h.row("a"), line(c), tomorrow.querySelector(".qx-day-card-head")!);
      expect(marks(h)).toEqual(["qx-day-card:is-drag-over"]);
      expect(tomorrow.classList).toContain("is-drag-over");
      await drag.cancel();
      expect(marks(h)).toEqual([]);
    });

    // @tg: verifies:: [[openspec:task-rows#Drop indicators#Today's card in the dark theme]]
    it("outlines today's card in the accent color, also in the dark theme", async () => {
      const h = await setup({
        files: { Home: "- [ ] A 📅 2026-12-05\n- [ ] T 📅 2026-12-06" },
        settings: { defaultSection: "day", daySpan: 3 },
        width: 1200,
      });
      document.body.classList.add("theme-dark");
      try {
        const today = card(h, "Today");
        expect(today.classList).toContain("is-today");
        const drag = await h.dragAcross(h.row("T"), today);
        expect(today.classList).toContain("is-drag-over");
        expect(css(today).outlineStyle).toBe("solid");
        expect(css(today).outlineWidth).toBe("2px");
        await drag.drop();
        expect(h.lines("Home")).toEqual(["- [ ] A 📅 2026-12-05", "- [ ] T 📅 2026-12-05"]);
        expect(today.classList).not.toContain("is-drag-over");
      } finally {
        document.body.classList.remove("theme-dark");
      }
    });

    // @tg: verifies:: [[openspec:task-rows#Drop indicators#Calendar day]]
    it("outlines a calendar day of My month while a task is over it", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, settings: { defaultSection: "month" }, width: 1200 });
      const days = h.$$(".qx-hm-cell:not(.is-blank)");
      const day = days[20];
      expect(day.querySelector(".qx-hm-num")?.textContent).toBe("21");
      let drag = await h.dragAcross(h.row("a"), day);
      expect(day.classList).toContain("is-drag-over");
      expect(css(day).outlineStyle).toBe("solid");
      await drag.cancel();
      drag = await h.dragAcross(h.row("a"), day, days[21]);
      expect(day.classList).not.toContain("is-drag-over");
      expect(days[21].classList).toContain("is-drag-over");
      await drag.cancel();
    });

    // @tg: verifies:: [[openspec:task-rows#Drop indicators#One mark at a time]]
    it("marks only the end zone, not the list section around it", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b" }, settings: { defaultSection: "all" } });
      const section = h.$(".qx-list-section[data-list='Home']")!;
      const end = h.$(".qx-task-drop-end", section)!;
      let drag = await h.dragAcross(h.row("a"), section);
      expect(marks(h)).toEqual(["Home:is-drag-over"]);
      await drag.cancel();
      drag = await h.dragAcross(h.row("a"), section, line(h.row("b")), end);
      expect(marks(h)).toEqual(["qx-task-drop-end:is-drop-before"]);
      await drag.drop();
      expect(h.lines("Home")).toEqual(["- [ ] b", "- [ ] a"]);
      expect(marks(h)).toEqual([]);
    });

    // @tg: verifies:: [[openspec:task-rows#Drop indicators#Back from a row to a quadrant]]
    it("highlights a quadrant again after a subtask was over one of its rows", async () => {
      const h = await setup({ files: { Home: "- [ ] p\n  - [ ] s\n- [ ] q" }, settings: { defaultSection: "matrix" } });
      await h.click(h.$(".qx-chevron", h.row("p"))!);
      const q4 = h.$(".qx-quad-card.q4")!;
      const drag = await h.dragAcross(h.row("s"), q4, [line(h.row("q")), 0, 100]);
      expect(marks(h)).toEqual(["q:is-drop-into"]);
      await h.dragAcross(h.row("s"), [line(h.row("q")), 0, 100], q4);
      expect(marks(h)).toEqual(["qx-quad-card:is-drag-over"]);
      await drag.cancel();
    });

    // @tg: verifies:: [[openspec:task-rows#Drop indicators#Right half of a task's line]]
    it("shows a line on the left half of a task's line and an outline on its right half", async () => {
      const h = await setup({ files: { Home: "- [ ] p\n- [ ] q" }, settings: { defaultSection: "all" } });
      const p = line(h.row("p"));
      // jsdom has no layout: the line is a box at 0 with no width, so x = 100 is its right half
      const drag = await h.dragAcross(h.row("q"), [p, 0, 0], [p, 0, 100]);
      expect(marks(h)).toEqual(["p:is-drop-into"]);
      await drag.cancel();
      const left = await h.dragAcross(h.row("q"), [p, 0, 100], [p, 0, 0]);
      expect(marks(h)).toEqual(["p:is-drop-before"]);
      await left.cancel();
    });

    // @tg: verifies:: [[openspec:task-rows#Drop indicators#Own row]]
    it.each([
      ["list", "- [ ] a\n- [ ] b"],
      ["day", "- [ ] a 📅 2026-12-05\n- [ ] b 📅 2026-12-05"],
    ])("shows the line above a task's own row in %s, where a drop changes nothing", async (defaultSection, file) => {
      const h = await setup({ files: { Home: file }, settings: { defaultSection } });
      const a = h.row("a");
      const drag = await h.dragAcross(a, line(a));
      expect(marks(h)).toEqual(["a:is-drop-before"]);
      await drag.drop();
      expect(h.lines("Home")).toEqual(file.split("\n"));
    });

    // @tg: verifies:: [[openspec:task-rows#Drop indicators#Own row]]
    it("shows the line above a subtask's own row, where a drop changes nothing", async () => {
      const h = await setup({ files: { Home: "- [ ] p 📅 2026-12-05\n  - [ ] s\n  - [ ] t" }, settings: { defaultSection: "day" } });
      await h.click(h.$(".qx-chevron", h.row("p"))!);
      const s = h.row("s");
      const drag = await h.dragAcross(s, line(s));
      expect(marks(h)).toEqual(["s:is-drop-before"]);
      await drag.drop();
      expect(h.lines("Home")).toEqual(["- [ ] p 📅 2026-12-05", "  - [ ] s", "  - [ ] t"]);
    });

    /** Give each row a 40px box, one under the other from y = 100, as a layout would */
    const layOut = (rows: HTMLElement[]) =>
      rows.forEach((r, i) => vi.spyOn(r, "getBoundingClientRect").mockReturnValue({ top: 100 + i * 40, height: 40, bottom: 140 + i * 40 } as DOMRect));

    // @tg: verifies:: [[openspec:task-rows#Drop indicators#Between rows in a card body]]
    it("marks a place between two rows wherever a task is in a day card's body, never the card", async () => {
      const h = await setup({
        files: { Home: "- [ ] a 📅 2026-12-05\n- [ ] b 📅 2026-12-05\n- [ ] c 📅 2026-12-06" },
        settings: { defaultSection: "day", daySpan: 3, sortMode: "smart" },
      });
      const body = h.$(".qx-day-card-body", card(h, "Today"))!;
      layOut([h.row("a", body), h.row("b", body)]);
      const c = h.row("c");

      let drag = await h.dragAcross(c, [body, 90]);
      expect(marks(h)).toEqual(["a:is-drop-before"]);
      await drag.cancel();
      drag = await h.dragAcross(c, [body, 135]);
      expect(marks(h)).toEqual(["b:is-drop-before"]);
      await drag.cancel();
      drag = await h.dragAcross(c, [body, 175], [h.$(".qx-addrow", body) ?? body, 200]);
      expect(marks(h)).toEqual(["b:is-drop-after"]);
      await drag.drop();
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-05 [order::1]", "- [ ] b 📅 2026-12-05 [order::2]", "- [ ] c 📅 2026-12-05 [order::3]"]);
      expect(marks(h)).toEqual([]);
    });

    // @tg: verifies:: [[openspec:task-rows#Drop indicators#Between rows in a card body]]
    it("drops a task between two rows of a list section and marks the top of an empty card body", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b", Work: "- [ ] w" }, settings: { defaultSection: "all" } });
      const body = h.$(".qx-list-section[data-list='Home'] .qx-list-sec-body")!;
      layOut([h.row("a", body), h.row("b", body)]);
      const drag = await h.dragAcross(h.row("w"), [body, 130]);
      expect(marks(h)).toEqual(["b:is-drop-before"]);
      await drag.drop();
      expect(h.lines("Home")).toEqual(["- [ ] a", "- [ ] w", "- [ ] b"]);

      const empty = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, settings: { defaultSection: "day", daySpan: 3 } });
      const tomorrow = empty.$(".qx-day-card-body", card(empty, "Tomorrow"))!;
      const toEmpty = await empty.dragAcross(empty.row("a"), tomorrow);
      expect(tomorrow.classList).toContain("is-drop-before");
      expect(card(empty, "Tomorrow").classList).not.toContain("is-drag-over");
      await toEmpty.drop();
      expect(empty.lines("Home")).toEqual(["- [ ] a 📅 2026-12-06 [postponed::1] [order::1]"]);
    });

    // @tg: verifies:: [[openspec:task-rows#Drop indicators#Between subtasks]]
    it("marks a place between two subtasks wherever a subtask is in an expanded task outside its line", async () => {
      const h = await setup({
        files: { Home: "- [ ] p\n  - [ ] x\n  - [ ] y\n- [ ] q\n  - [ ] s" },
        settings: { defaultSection: "all" },
      });
      await h.click(h.$(".qx-chevron", h.row("p"))!);
      await h.click(h.$(".qx-chevron", h.row("q"))!);
      const p = h.row("p");
      layOut([h.row("x"), h.row("y")]);
      const s = h.row("s");

      let drag = await h.dragAcross(s, [p, 130]);
      expect(marks(h)).toEqual(["y:is-drop-before"]);
      await drag.cancel();
      drag = await h.dragAcross(s, [p, 190]);
      expect(marks(h)).toEqual(["y:is-drop-after"]);
      await drag.drop();
      expect(h.lines("Home")).toEqual(["- [ ] p", "  - [ ] x", "  - [ ] y", "  - [ ] s", "- [ ] q"]);
      expect(marks(h)).toEqual([]);
    });

    // @tg: verifies:: [[openspec:task-rows#Drop indicators#List dragged down]]
    it("shows the line of a dragged list on the side it lands on", async () => {
      const h = await setup({ files: { A: "", B: "", C: "" }, settings: { listOrder: ["A", "B", "C"] } });
      const side = (name: string) => [...h.railItem(name).classList].filter((c) => c.startsWith("is-drop-"));
      const order = () => h.railLabels(".qx-rail-lists .qx-rail-item");
      let drag = await h.dragAcross(h.railItem("A"), h.railItem("B"), h.railItem("C"));
      expect(h.railItem("A").classList).toContain("is-dragging");
      expect([side("B"), side("C")]).toEqual([[], ["is-drop-after"]]);
      await drag.drop();
      expect(order()).toEqual(["B", "C", "A"]);
      expect(side("C")).toEqual([]);
      drag = await h.dragAcross(h.railItem("A"), h.railItem("B"));
      expect(side("B")).toEqual(["is-drop-before"]);
      // Onto the entry's own label the line stays
      await drag.cancel();
      drag = await h.dragAcross(h.railItem("A"), h.railItem("B"), h.$(".qx-rail-label", h.railItem("B"))!);
      expect(side("B")).toEqual(["is-drop-before"]);
      await drag.drop();
      expect(order()).toEqual(["A", "B", "C"]);
    });

    // @tg: verifies:: [[openspec:task-rows#Drop indicators#Side of a column or section]]
    it("shows a line beside the column or section a dragged list lands next to", async () => {
      const files = { A: "", B: "", C: "" };
      const kanban = await setup({ files, settings: { defaultSection: "all", boardLayout: "kanban" } });
      const col = (n: string) => kanban.$(`.qx-col[data-list='${n}']`)!;
      const head = (n: string) => col(n).querySelector(".qx-col-head")!;
      let drag = await kanban.dragAcross(head("A"), col("B"));
      expect(marks(kanban)).toEqual(["B:is-drop-after"]);
      await drag.cancel();
      expect(marks(kanban)).toEqual([]);
      drag = await kanban.dragAcross(head("C"), col("B"));
      expect(marks(kanban)).toEqual(["B:is-drop-before"]);
      await drag.drop();
      expect(kanban.$$(".qx-col[data-list]").map((c) => c.dataset.list)).toEqual(["A", "C", "B"]);

      const list = await setup({ files, settings: { defaultSection: "all" } });
      const section = list.$(".qx-list-section[data-list='B']")!;
      drag = await list.dragAcross(list.railItem("A"), section);
      expect(marks(list)).toEqual(["B:is-drop-after"]);
      await drag.cancel();
    });

    // @tg: verifies:: [[openspec:task-rows#Drop indicators#Dropped where it already is]]
    it("changes nothing and shows no notice when a task is dropped where it already is", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05 [postponed::2]" } });
      const before = h.vault.writes;
      await h.drag(h.row("a"), h.railItem("Home"));
      await h.click(h.railItem("My month"));
      await h.drag(h.row("a"), h.$$(".qx-hm-cell:not(.is-out)").find((c) => /^5/.test(c.textContent!.trim()))!);
      await h.click(h.railItem("Matrix"));
      await h.drag(h.row("a"), h.$(".qx-quad-card.q4")!);
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-05 [postponed::2]"]);
      expect(h.vault.writes).toBe(before);
      expect(h.notices).toEqual([]);
      expect(h.store.canUndo).toBe(false);
    });

    // @tg: verifies:: [[openspec:task-rows#Drop indicators#Between subtasks]]
    it("drops a subtask after the last subtask from the lower half of its line", async () => {
      const h = await setup({ files: { Home: "- [ ] p\n  - [ ] x\n  - [ ] y\n- [ ] q\n  - [ ] s" }, settings: { defaultSection: "all" } });
      await h.click(h.$(".qx-chevron", h.row("p"))!);
      await h.click(h.$(".qx-chevron", h.row("q"))!);
      for (const [title, top] of [["x", 100], ["y", 140]] as const) {
        vi.spyOn(line(h.row(title)), "getBoundingClientRect").mockReturnValue({ top, height: 40, bottom: top + 40 } as DOMRect);
      }
      let drag = await h.dragAcross(h.row("s"), [line(h.row("x")), 130]);
      expect(marks(h)).toEqual(["y:is-drop-before"]);
      await drag.cancel();
      drag = await h.dragAcross(h.row("s"), [line(h.row("y")), 170]);
      expect(marks(h)).toEqual(["y:is-drop-after"]);
      await drag.drop();
      expect(h.lines("Home")).toEqual(["- [ ] p", "  - [ ] x", "  - [ ] y", "  - [ ] s", "- [ ] q"]);
    });

    // @tg: verifies:: [[openspec:task-rows#Drop indicators#Top-level task among subtasks]]
    it("places a top-level task between the subtasks of an expanded task", async () => {
      const h = await setup({ files: { Home: "- [ ] p\n  - [ ] x\n- [ ] q" }, settings: { defaultSection: "all" } });
      await h.click(h.$(".qx-chevron", h.row("p"))!);
      const drag = await h.dragAcross(h.row("q"), [h.row("p"), 150]);
      expect(marks(h)).toEqual(["x:is-drop-after"]);
      await drag.drop();
      expect(h.lines("Home")).toEqual(["- [ ] p", "  - [ ] x", "  - [ ] q"]);
      expect(h.titles(h.row("p"))).toEqual(["x", "q"]);
    });

    describe("drop area hints", () => {
      /** Labels of the shown drop hints, the highlighted one in brackets */
      const hints = (h: Harness) => h.$$(".qx-drop-hints .qx-drop-hint").map((el) => (el.classList.contains("is-active") ? `[${text(el)}]` : text(el)));
      const TOP = "Insert as top-level task";
      const SUB = "Insert as sub-task";

      // @tg: verifies:: [[openspec:task-rows#Drop area hints#Hints over the hovered line]]
      it("shows both hints over the hovered line and highlights the half under the pointer", async () => {
        const h = await setup({ files: { Home: "- [ ] p\n- [ ] q" }, settings: { defaultSection: "all" } });
        const p = line(h.row("p"));
        const drag = await h.dragAcross(h.row("q"), [p, 0, 0]);
        expect(hints(h)).toEqual([`[${TOP}]`, SUB]);
        await drag.cancel();
        const right = await h.dragAcross(h.row("q"), [p, 0, 0], [p, 0, 100]);
        expect(hints(h)).toEqual([TOP, `[${SUB}]`]);
        await right.drop();
        expect(hints(h)).toEqual([]);
        expect(h.lines("Home")).toEqual(["- [ ] p", "  - [ ] q"]);
      });

      // @tg: verifies:: [[openspec:task-rows#Drop area hints#Only over the line]]
      it("shows no hints over the subtasks of an expanded task, a subtask's line or the dragged task's own line", async () => {
        const h = await setup({ files: { Home: "- [ ] p\n  - [ ] x\n- [ ] q" }, settings: { defaultSection: "all" } });
        await h.click(h.$(".qx-chevron", h.row("p"))!);
        let drag = await h.dragAcross(h.row("q"), line(h.row("p")), [h.row("p"), 150]);
        expect(hints(h)).toEqual([]);
        await drag.cancel();
        drag = await h.dragAcross(h.row("q"), line(h.row("x")));
        expect(hints(h)).toEqual([]);
        await drag.cancel();
        drag = await h.dragAcross(h.row("q"), line(h.row("q")));
        expect(hints(h)).toEqual([]);
        await drag.cancel();
      });

      // @tg: verifies:: [[openspec:task-rows#Drop area hints#Dragged subtask]]
      it("shows the hints for a dragged subtask too", async () => {
        const h = await setup({ files: { Home: "- [ ] p\n  - [ ] x\n- [ ] q" }, settings: { defaultSection: "all" } });
        await h.click(h.$(".qx-chevron", h.row("p"))!);
        const drag = await h.dragAcross(h.row("x"), line(h.row("q")));
        expect(hints(h)).toEqual([`[${TOP}]`, SUB]);
        await drag.cancel();
        expect(hints(h)).toEqual([]);
      });

      // @tg: verifies:: [[openspec:task-rows#Drop area hints#No hints where the setting is off]]
      it("shows no hints where the setting does not apply", async () => {
        const h = await setup({ files: { Home: "- [ ] p\n- [ ] q" }, settings: { defaultSection: "all", dropRightHalfNests: "off" } });
        const drag = await h.dragAcross(h.row("q"), line(h.row("p")));
        expect(hints(h)).toEqual([]);
        await drag.cancel();
      });
    });

    // @tg: verifies:: [[openspec:task-rows#Drop indicators#Refused place]]
    it("does not highlight a sidebar list, list section or end zone for a dragged subtask", async () => {
      const h = await setup({ files: { Home: "- [ ] p\n  - [ ] s", Work: "- [ ] w" }, settings: { defaultSection: "all" } });
      await h.click(h.$(".qx-chevron", h.row("p"))!);
      const work = h.$(".qx-list-section[data-list='Work']")!;
      const rail = h.$(".qx-rail-list-item[data-rail-key='lists:list:Home']")!;
      const drag = await h.dragAcross(h.row("s"), rail, work, h.$(".qx-task-drop-end", work)!);
      expect(marks(h)).toEqual([]);
      await drag.cancel();
    });
  });

  describe("batch mode", () => {
    // @tg: verifies:: [[openspec:task-rows#Batch mode#Select by clicking rows]]
    it("checks clicked rows and counts them in the bar", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b\n- [ ] c" }, settings: { defaultSection: "all" } });
      await h.click(h.button("Batch"));
      await h.click(line(h.row("a")));
      await h.click(line(h.row("c")));
      expect((h.$(".qx-batch-chk", h.row("a")) as HTMLInputElement).checked).toBe(true);
      expect((h.$(".qx-batch-chk", h.row("b")) as HTMLInputElement).checked).toBe(false);
      expect((h.$(".qx-batch-chk", h.row("c")) as HTMLInputElement).checked).toBe(true);
      expect(text(h.$(".qx-batch-count"))).toBe("2 selected");
    });

    // @tg: verifies:: [[openspec:task-rows#Batch mode#Checkboxes and closed drawer]]
    it("closes the drawer and shows checkboxes instead of circles", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n  - [ ] sub\n- [ ] b" }, settings: { defaultSection: "all" } });
      await h.click(line(h.row("a")));
      expect(h.detail).not.toBeNull();
      await h.click(h.$(".qx-chevron", h.row("a"))!);
      await h.click(h.button("Batch"));
      expect(h.detail).toBeNull();
      expect(h.$(".qx-batch-chk", line(h.row("a")))).not.toBeNull();
      expect(h.$(".qx-circle", line(h.row("a")))).toBeNull();
      expect(h.$(".qx-batch-chk", line(h.row("b")))).not.toBeNull();
      // subtasks get one too
      expect(h.$(".qx-circle", h.row("sub"))).toBeNull();
      expect(h.$(".qx-batch-chk", h.row("sub"))).not.toBeNull();
    });

    // The colors need a browser; this checks the variables they come from
    // @tg: verifies:: [[openspec:task-rows#Batch mode#Checkbox in the list color]]
    it("draws and fills the checkbox in the list color, whatever an earlier version saved for the fill", async () => {
      const h = await setup({
        files: { Home: "- [ ] a" },
        settings: { defaultSection: "all", listColors: { Home: "#14b8a6" }, batchCheckboxListColor: "off" } as never,
      });
      await h.click(h.button("Batch"));
      const box = h.$(".qx-batch-chk", h.row("a")) as HTMLInputElement;
      expect(box.style.getPropertyValue("--qx-c")).toBe("#14b8a6");
      const own = styles.match(/\n\.qx-root input\.qx-batch-chk \{([^}]*)\}/)?.[1];
      expect(own).toContain("--qx-chk-ink: var(--qx-c, ");
      expect(own).toContain("--checkbox-color: var(--qx-chk-ink);");
      expect(styles).toMatch(/\.qx-batch-chk:not\(:checked\) \{\s*border-color: var\(--qx-chk-ink\);/);
    });

    // @tg: verifies:: [[openspec:task-rows#Batch mode#Deselect a row]]
    it("unchecks a selected row clicked again", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b" }, settings: { defaultSection: "all" } });
      await h.click(h.button("Batch"));
      await h.click(line(h.row("a")));
      await h.click(line(h.row("b")));
      expect(text(h.$(".qx-batch-count"))).toBe("2 selected");
      await h.click(line(h.row("a")));
      expect((h.$(".qx-batch-chk", h.row("a")) as HTMLInputElement).checked).toBe(false);
      expect((h.$(".qx-batch-chk", h.row("b")) as HTMLInputElement).checked).toBe(true);
      expect(text(h.$(".qx-batch-count"))).toBe("1 selected");
      // the checkbox deselects too
      await h.toggle(h.$(".qx-batch-chk", h.row("b")) as HTMLInputElement);
      expect(text(h.$(".qx-batch-count"))).toBe("0 selected");
    });

    // @tg: verifies:: [[openspec:task-rows#Batch mode#Leave batch mode]]
    it("clears the selection when leaving batch mode", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b" }, settings: { defaultSection: "all" } });
      await h.click(h.button("Batch"));
      await h.click(line(h.row("a")));
      await h.toggle(h.$(".qx-batch-chk", h.row("b")) as HTMLInputElement);
      expect(text(h.$(".qx-batch-count"))).toBe("2 selected");
      await h.click(h.button("Exit batch"));
      expect(h.$(".qx-batchbar")).toBeNull();
      expect(h.$(".qx-batch-chk")).toBeNull();
      await h.click(h.button("Batch"));
      expect(text(h.$(".qx-batch-count"))).toBe("0 selected");
      expect(h.$$(".qx-batch-chk").filter((el) => (el as HTMLInputElement).checked)).toHaveLength(0);
    });

    // @tg: verifies:: [[openspec:task-rows#Batch mode#Batch mode from the mobile menu]]
    it("turns batch mode on from the ⋯ menu on a phone", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b" }, settings: { defaultSection: "all" }, coarse: true, width: 400 });
      await h.click(h.$(".qx-mobile-more-btn")!);
      await h.chooseMenu("Batch edit");
      expect(h.ctx.batchMode).toBe(true);
      expect(h.$(".qx-batchbar")).not.toBeNull();
      expect(h.$$(".qx-batch-chk")).toHaveLength(2);
    });
  });

  describe("batch selection per view", () => {
    const opts = (files: Record<string, string>) => ({ files, settings: { defaultSection: "list" as const } });
    const checked = (h: Harness, title: string) => (h.$(".qx-batch-chk", line(h.row(title))) as HTMLInputElement).checked;
    const count = (h: Harness) => text(h.$(".qx-batch-count"));
    const bar = (h: Harness, label: string) => h.click(h.button(label, h.$(".qx-batchbar")!));

    // @tg: verifies:: [[openspec:task-rows#Batch selection per view#Selection kept when switching views]]
    it("keeps a view's selection when switching away and back", async () => {
      const h = await setup(opts({ Home: "- [ ] a\n- [ ] b\n- [ ] c" }));
      await h.click(h.button("Batch"));
      await h.click(line(h.row("a")));
      await h.click(line(h.row("b")));
      await h.click(h.railItem("My day"));
      await h.click(h.railItem("All"));
      expect(h.ctx.batchMode).toBe(true);
      expect([checked(h, "a"), checked(h, "b"), checked(h, "c")]).toEqual([true, true, false]);
      expect(count(h)).toBe("2 selected");
      // the anchor is kept too: a Shift+click selects the range from "b"
      await h.click(line(h.row("c")), { shiftKey: true });
      expect([checked(h, "a"), checked(h, "b"), checked(h, "c")]).toEqual([false, true, true]);
    });

    // @tg: verifies:: [[openspec:task-rows#Batch selection per view#Each view selects on its own]]
    it("gives each view a selection of its own", async () => {
      const h = await setup(opts({ Home: "- [ ] a 📅 2026-12-05\n- [ ] b 📅 2026-12-05" }));
      await h.click(h.button("Batch"));
      await h.click(line(h.row("a")));
      await h.click(h.railItem("My day"));
      expect(checked(h, "a")).toBe(false);
      expect(count(h)).toBe("0 selected");
      await h.click(line(h.row("b")));
      await h.click(h.railItem("All"));
      expect([checked(h, "a"), checked(h, "b")]).toEqual([true, false]);
      await h.click(h.railItem("My day"));
      expect([checked(h, "a"), checked(h, "b")]).toEqual([false, true]);
      // a list opened on its own is a view of its own as well
      await h.click(h.railItem("Home"));
      expect(count(h)).toBe("0 selected");
    });

    // @tg: verifies:: [[openspec:task-rows#Batch selection per view#Leaving batch mode clears every view]]
    it("clears the selection of every view when batch mode ends", async () => {
      const h = await setup(opts({ Home: "- [ ] a 📅 2026-12-05\n- [ ] b 📅 2026-12-05" }));
      await h.click(h.button("Batch"));
      await h.click(line(h.row("a")));
      await h.click(h.railItem("My day"));
      await h.click(line(h.row("b")));
      await h.click(h.button("Exit batch"));
      await h.click(h.button("Batch"));
      expect(count(h)).toBe("0 selected");
      await h.click(h.railItem("All"));
      expect(count(h)).toBe("0 selected");
      expect([checked(h, "a"), checked(h, "b")]).toEqual([false, false]);
    });

    // @tg: verifies:: [[openspec:task-rows#Batch selection per view#Actions skip tasks the board no longer shows]]
    it("leaves selected tasks the board doesn't show out of the count and the actions", async () => {
      const h = await setup(opts({ Home: "- [ ] apple\n- [ ] bread" }));
      await h.click(h.button("Batch"));
      await h.click(line(h.row("apple")));
      await h.click(line(h.row("bread")));
      await h.type(h.$(".qx-search") as HTMLInputElement, "apple");
      expect(count(h)).toBe("1 selected");
      await bar(h, "Complete");
      expect(h.lines("Home")).toEqual(["- [x] apple ✅ 2026-12-05", "- [ ] bread"]);
      expect(h.notices).toContain("Completed 1 task");
    });

    // @tg: verifies:: [[openspec:task-rows#Batch selection per view#Dragging skips tasks the board no longer shows]]
    it("drags only the selected tasks the board shows", async () => {
      const h = await setup(opts({ Home: "- [ ] apple pie\n- [ ] apple tart\n- [ ] bread", Work: "" }));
      await h.click(h.button("Batch"));
      for (const t of ["apple pie", "apple tart", "bread"]) await h.click(line(h.row(t)));
      await h.type(h.$(".qx-search") as HTMLInputElement, "apple");
      await h.drag(h.row("apple pie"), h.railItem("Work"));
      expect(h.lines("Work")).toEqual(["- [ ] apple pie", "- [ ] apple tart"]);
      expect(h.lines("Home")).toEqual(["- [ ] bread"]);
    });

    // @tg: verifies:: [[openspec:task-rows#Batch selection per view#Hidden tasks count again once shown]]
    it("counts a hidden selected task again once the board shows it", async () => {
      const h = await setup(opts({ Home: "- [ ] apple\n- [ ] bread" }));
      await h.click(h.button("Batch"));
      await h.click(line(h.row("apple")));
      await h.click(line(h.row("bread")));
      await h.type(h.$(".qx-search") as HTMLInputElement, "apple");
      expect(count(h)).toBe("1 selected");
      await h.type(h.$(".qx-search") as HTMLInputElement, "");
      expect(checked(h, "bread")).toBe(true);
      expect(count(h)).toBe("2 selected");
    });

    // @tg: verifies:: [[openspec:task-rows#Batch selection per view#Collapsed cards and tasks still count]]
    it("counts and changes selected tasks in collapsed cards and under collapsed tasks", async () => {
      const h = await setup(opts({ Home: "- [ ] p\n  - [ ] s" }));
      await h.click(h.$(".qx-chevron", h.row("p"))!);
      await h.click(h.button("Batch"));
      await h.click(line(h.row("p")));
      await h.click(line(h.row("s")));
      await h.click(h.$(".qx-chevron", h.row("p"))!);
      await h.click(h.$(".qx-list-sec-head")!);
      expect(h.queryRow("p")).toBeNull();
      expect(count(h)).toBe("2 selected");
      await bar(h, "Complete");
      expect(h.lines("Home")).toEqual(["- [x] p ✅ 2026-12-05", "  - [x] s ✅ 2026-12-05"]);
    });
  });

  describe("global batch selection", () => {
    const opts = (files: Record<string, string>) => ({ files, settings: { defaultSection: "list" as const, batchSelectionScope: "global" as const } });
    const checked = (h: Harness, title: string) => (h.$(".qx-batch-chk", line(h.row(title))) as HTMLInputElement).checked;
    const count = (h: Harness) => text(h.$(".qx-batch-count"));

    // @tg: verifies:: [[openspec:task-rows#Global batch selection#One selection for all views]]
    it("shares one selection between views", async () => {
      const h = await setup(opts({ Home: "- [ ] a 📅 2026-12-05\n- [ ] b 📅 2026-12-05" }));
      await h.click(h.button("Batch"));
      await h.click(line(h.row("a")));
      await h.click(h.railItem("My day"));
      expect([checked(h, "a"), checked(h, "b")]).toEqual([true, false]);
      expect(count(h)).toBe("1 selected");
      await h.click(line(h.row("b")));
      await h.click(h.railItem("All"));
      expect([checked(h, "a"), checked(h, "b")]).toEqual([true, true]);
    });

    // @tg: verifies:: [[openspec:task-rows#Global batch selection#Actions change tasks of other views]]
    it("applies batch actions to selected tasks of other views too", async () => {
      const h = await setup(opts({ Home: "- [ ] a 📅 2026-12-05\n- [ ] b" }));
      await h.click(h.button("Batch"));
      await h.click(line(h.row("b")));
      await h.click(h.railItem("My day"));
      await h.click(line(h.row("a")));
      expect(h.queryRow("b")).toBeNull();
      expect(count(h)).toBe("2 selected");
      await h.click(h.button("Complete", h.$(".qx-batchbar")!));
      expect(h.lines("Home")).toEqual(["- [x] a 📅 2026-12-05 ✅ 2026-12-05", "- [x] b ✅ 2026-12-05"]);
      expect(h.notices).toContain("Completed 2 tasks");
    });

    // @tg: verifies:: [[openspec:task-rows#Global batch selection#Count in the header]]
    it("shows the number of selected tasks next to the batch button", async () => {
      const h = await setup(opts({ Home: "- [ ] a\n- [ ] b" }));
      await h.click(h.button("Batch"));
      expect(h.$(".qx-header-batch-chip")).toBeNull();
      await h.click(line(h.row("a")));
      await h.click(line(h.row("b")));
      const chip = h.$(".qx-header-batch-chip")!;
      expect(text(chip)).toBe("2 tasks selected");
      expect(chip.closest(".qx-header")).not.toBeNull();
      await h.click(h.button("Exit batch"));
      expect(h.$(".qx-header-batch-chip")).toBeNull();
    });

    // @tg: verifies:: [[openspec:task-rows#Global batch selection#No header count per view]]
    it("shows no header count with a selection per view", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b" }, settings: { defaultSection: "list" } });
      await h.click(h.button("Batch"));
      await h.click(line(h.row("a")));
      await h.click(line(h.row("b")));
      expect(count(h)).toBe("2 selected");
      expect(h.$(".qx-header-batch-chip")).toBeNull();
    });
  });

  describe("selection count chips", () => {
    const opts = (files: Record<string, string>) => ({ files, settings: { defaultSection: "list" as const } });
    const rowChip = (row: HTMLElement) => line(row).querySelector(".qx-batch-chip");

    // @tg: verifies:: [[openspec:task-rows#Selection count chips#Chip in a card header]]
    it("shows the number of selected tasks, subtasks included, in the card header", async () => {
      const h = await setup(opts({ Home: "- [ ] p\n  - [ ] s\n- [ ] q", Work: "- [ ] w" }));
      await h.click(h.$(".qx-chevron", h.row("p"))!);
      await h.click(h.button("Batch"));
      await h.click(line(h.row("p")));
      expect(text(h.$(".qx-list-section[data-list='Home'] .qx-batch-chip"))).toBe("1 task selected");
      await h.click(line(h.row("s")));
      expect(text(h.$(".qx-list-section[data-list='Home'] .qx-list-sec-head .qx-batch-chip"))).toBe("2 tasks selected");
      expect(h.$(".qx-list-section[data-list='Work'] .qx-batch-chip")).toBeNull();
    });

    // @tg: verifies:: [[openspec:task-rows#Selection count chips#Chip in a task row]]
    it("shows the number of selected subtasks in their parent's row", async () => {
      const h = await setup(opts({ Home: "- [ ] p\n  - [ ] s1\n  - [ ] s2\n    - [ ] deep" }));
      await h.click(h.$(".qx-chevron", h.row("p"))!);
      await h.click(h.button("Batch"));
      await h.click(line(h.row("s1")));
      await h.click(line(h.row("s2")));
      expect(text(rowChip(h.row("p")))).toBe("2 tasks selected");
      expect(rowChip(h.row("s1"))).toBeNull();
      // the parent's own selection doesn't count
      await h.click(line(h.row("p")));
      expect(text(rowChip(h.row("p")))).toBe("2 tasks selected");
      await h.click(h.$(".qx-chevron", h.row("p"))!);
      expect(text(rowChip(h.row("p")))).toBe("2 tasks selected");
    });

    // @tg: verifies:: [[openspec:task-rows#Selection count chips#No chip without a selection]]
    it("shows no chip while nothing is selected or outside batch mode", async () => {
      const h = await setup(opts({ Home: "- [ ] p\n  - [ ] s" }));
      await h.click(h.$(".qx-chevron", h.row("p"))!);
      await h.click(h.button("Batch"));
      expect(h.$(".qx-batch-chip")).toBeNull();
      await h.click(line(h.row("s")));
      expect(h.$$(".qx-batch-chip")).toHaveLength(2);
      await h.click(h.button("Exit batch"));
      expect(h.$(".qx-batch-chip")).toBeNull();
    });
  });

  describe("completion date from the task menu", () => {
    const opts = (home: string) => ({ files: { Home: home }, settings: { defaultSection: "all" as const, hideDoneByView: { tasks: false, plan: true, month: false } } });
    const openMenu = async (h: Harness, title: string) => {
      if (!h.queryRow(title)) await h.click(h.$(".qx-done-head")!);
      await h.contextmenu(line(h.row(title)));
    };
    const select = async (h: Harness, ...titles: string[]) => {
      if (!h.queryRow(titles.at(-1)!)) await h.click(h.$(".qx-done-head")!);
      await h.click(h.button("Batch"));
      for (const t of titles) await h.click(line(h.row(t)));
    };

    // @tg: verifies:: [[openspec:task-rows#Completion date from the task menu#Move a completed task to yesterday]]
    it("sets yesterday as the completion date and keeps the date", async () => {
      const h = await setup(opts("- [x] a 📅 2026-12-03 ✅ 2026-12-05"));
      await openMenu(h, "a");
      await h.chooseMenu("Move to yesterday");
      expect(h.lines("Home")).toEqual(["- [x] a 📅 2026-12-03 ✅ 2026-12-04"]);
      expect(h.notices.at(-1)).toBe("Completion date set to 2026-12-04");
    });

    // @tg: verifies:: [[openspec:task-rows#Completion date from the task menu#Move a completed task to today]]
    it("sets today for a failed task, and changes nothing when it has that date", async () => {
      const h = await setup(opts("- [-] a ❌ 2026-12-01"));
      await openMenu(h, "a");
      await h.chooseMenu("Move to today");
      expect(h.lines("Home")).toEqual(["- [-] a ❌ 2026-12-05"]);
      expect(h.notices.at(-1)).toBe("Completion date set to 2026-12-05");
      const n = h.notices.length;
      await openMenu(h, "a");
      await h.chooseMenu("Move to today");
      expect(h.notices).toHaveLength(n);
      await h.press("z", { ctrl: true }, h.root);
      expect(h.store.canUndo).toBe(false);
    });

    // @tg: verifies:: [[openspec:task-rows#Completion date from the task menu#No postponing of a completed task]]
    it("disables Postpone one week for a completed task, not for an open one", async () => {
      const h = await setup(opts("- [ ] a\n- [x] b ✅ 2026-12-05"));
      await openMenu(h, "b");
      expect(h.menuItem("Postpone one week").disabled).toBe(true);
      expect(h.menu.titles()).not.toContain("Move to tomorrow");
      await openMenu(h, "a");
      expect(h.menuItem("Postpone one week").disabled).toBe(false);
      expect(h.menu.titles()).not.toContain("Move to yesterday");
    });

    // @tg: verifies:: [[openspec:task-rows#Completion date from the task menu#Undo a changed completion date]]
    it("restores the completion date with one undo", async () => {
      const h = await setup(opts("- [x] a ✅ 2026-12-01"));
      await openMenu(h, "a");
      await h.chooseMenu("Move to yesterday");
      await h.press("z", { ctrl: true }, h.root);
      expect(h.lines("Home")).toEqual(["- [x] a ✅ 2026-12-01"]);
    });

    // @tg: verifies:: [[openspec:task-rows#Completion date from the task menu]]
    it("shows the message with Undo on touch devices", async () => {
      const h = await setup({ ...opts("- [x] a ✅ 2026-12-01"), coarse: true });
      await h.click(h.$(".qx-done-head")!);
      await h.touch(line(h.row("a")), { x: 200, y: 100 }, { x: 200, y: 100 }, 600);
      await h.chooseMenu("Move to today");
      expect(text(h.undoNotice!.messageEl.querySelector(".qx-undo-notice-text"))).toBe("Completion date set to 2026-12-05");
      await h.click(h.undoNotice!.messageEl.querySelector(".qx-undo-notice-btn")!);
      expect(h.lines("Home")).toEqual(["- [x] a ✅ 2026-12-01"]);
    });

    // @tg: verifies:: [[openspec:task-rows#Completion date from the task menu#Selection of open and completed tasks]]
    it("sets the date of open and the completion date of completed tasks from Today in the batch bar", async () => {
      const before = ["- [ ] a 📅 2026-12-03", "- [x] b 📅 2026-12-03 ✅ 2026-12-03"];
      const h = await setup({ ...opts(before.join("\n")), settings: { ...opts("").settings, autoPostpone: false } });
      await select(h, "a", "b");
      await h.click(h.button("Today", h.$(".qx-batchbar")!));
      expect(h.lines("Home").map((l) => l.replace(/ \[postponed::\d+\]/, ""))).toEqual(["- [ ] a 📅 2026-12-05", "- [x] b 📅 2026-12-03 ✅ 2026-12-05"]);
      expect(h.notices.at(-1)).toBe("Moved 2 tasks to today");
      await h.press("z", { ctrl: true }, h.root);
      expect(h.lines("Home")).toEqual(before);
    });

    // @tg: verifies:: [[openspec:task-rows#Completion date from the task menu#Later days skip completed tasks]]
    it("moves only the open tasks of a selection to tomorrow", async () => {
      const h = await setup(opts("- [ ] a\n- [x] b ✅ 2026-12-03"));
      await select(h, "a", "b");
      await h.contextmenu(line(h.row("a")));
      await h.chooseMenu("Move to tomorrow");
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-06", "- [x] b ✅ 2026-12-03"]);
      expect(h.notices.at(-1)).toBe("Moved 1 task to tomorrow");
    });

    // @tg: verifies:: [[openspec:task-rows#Completion date from the task menu#Only completed tasks selected]]
    it("offers no later day for a selection of completed tasks", async () => {
      const h = await setup(opts("- [x] a ✅ 2026-12-03\n- [-] b ❌ 2026-12-02"));
      await select(h, "a", "b");
      expect((h.button("Tomorrow", h.$(".qx-batchbar")!) as HTMLButtonElement).disabled).toBe(true);
      expect((h.button("Today", h.$(".qx-batchbar")!) as HTMLButtonElement).disabled).toBe(false);
      await h.contextmenu(line(h.row("a")));
      expect(h.menu.titles()).toContain("Move to today");
      expect(h.menu.titles()).not.toContain("Move to tomorrow");
      expect(h.menuItem("Postpone one week").disabled).toBe(true);
      await h.chooseMenu("Move to yesterday");
      expect(h.lines("Home")).toEqual(["- [x] a ✅ 2026-12-04", "- [-] b ❌ 2026-12-04"]);
      expect(h.notices.at(-1)).toBe("Completion date set to 2026-12-04");
      await h.press("z", { ctrl: true }, h.root);
      expect(h.lines("Home")).toEqual(["- [x] a ✅ 2026-12-03", "- [-] b ❌ 2026-12-02"]);
    });
  });

  describe("task menu of a batch selection", () => {
    const opts = (files: Record<string, string>) => ({ files, settings: { defaultSection: "all" as const, hideDoneByView: { tasks: false, plan: true, month: false } } });
    const select = async (h: Harness, ...titles: string[]) => {
      await h.click(h.button("Batch"));
      for (const t of titles) await h.click(line(h.row(t)));
    };

    // @tg: verifies:: [[openspec:task-rows#Task menu#No Save as template for a batch selection]]
    it("offers no Save as template in the menu of a batch selection", async () => {
      const h = await setup(opts({ Home: "- [ ] a\n- [ ] b" }));
      await select(h, "a", "b");
      await h.contextmenu(line(h.row("a")));
      expect(h.menu.titles()).not.toContain("Save as template…");
    });

    // @tg: verifies:: [[openspec:task-rows#Task menu of a batch selection#Reschedule the selection from a row's menu]]
    it("reschedules every selected task from a selected row's menu", async () => {
      const h = await setup(opts({ Home: "- [ ] a\n- [ ] b\n- [ ] c" }));
      await select(h, "a", "c");
      await h.contextmenu(line(h.row("a")));
      await h.chooseMenu("Move to tomorrow");
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-06", "- [ ] b", "- [ ] c 📅 2026-12-06"]);
      expect(h.notices).toContain("Moved 2 tasks to tomorrow");
      expect(h.ctx.batchMode).toBe(true);
      expect(h.ctx.batchIds.size).toBe(2);
    });

    // @tg: verifies:: [[openspec:task-rows#Task menu of a batch selection#Duplicate the selection from a row's menu]]
    it("duplicates every selected task from a selected row's menu", async () => {
      const h = await setup(opts({ Home: "- [ ] a\n- [ ] b\n- [ ] c" }));
      await select(h, "a", "c");
      await h.contextmenu(line(h.row("a")));
      await h.chooseMenu("Duplicate");
      expect(h.lines("Home")).toEqual(["- [ ] a", "- [ ] a", "- [ ] b", "- [ ] c", "- [ ] c"]);
      expect(h.notices).toContain("Duplicated 2 tasks");
      expect(h.ctx.batchMode).toBe(true);
    });

    // @tg: verifies:: [[openspec:task-rows#Task menu of a batch selection#Copy the selection from a row's menu]]
    it("copies every selected task from a selected row's menu and keeps batch mode", async () => {
      const h = await setup(opts({ Home: "- [ ] a\n- [ ] b\n- [ ] c" }));
      await select(h, "a", "c");
      await h.contextmenu(line(h.row("a")));
      await h.chooseMenu("Copy (Ctrl+C)");
      expect(h.clipboard.text).toBe("- [ ] a\n- [ ] c");
      expect(h.notices).toContain("Copied 2 tasks");
      expect(h.ctx.batchMode).toBe(true);
      expect(h.ctx.batchIds.size).toBe(2);
    });

    // @tg: verifies:: [[openspec:task-rows#Task menu of a batch selection#Menu items of a batch selection]]
    it("offers the actions that apply to several tasks", async () => {
      const h = await setup(opts({ Home: "- [ ] a\n- [x] b ✅ 2026-12-01", Work: "- [ ] c" }));
      await h.click(h.$(".qx-done-head")!);
      await select(h, "a", "b");
      await h.contextmenu(line(h.row("b")));
      expect(h.menu.titles()).toEqual(["Mark complete", "Mark failed", "Reopen", "Status", "Move to today", "Move to tomorrow", "Postpone one week", "Modify tags…", "Move to list…", "Duplicate", "Edit details", "Cut (Ctrl+X)", "Copy (Ctrl+C)", "Delete"]);
    });

    // @tg: verifies:: [[openspec:task-rows#Task menu of a batch selection#Move the selection to a picked list]]
    it("moves every selected task to the picked list", async () => {
      const h = await setup(opts({ Home: "- [ ] a\n- [x] b ✅ 2026-12-01", Work: "- [ ] c" }));
      await h.click(h.$(".qx-done-head")!);
      await select(h, "a", "b");
      await h.contextmenu(line(h.row("b")));
      await h.chooseMenu("Move to list…");
      // Home holds every selected task, so it is left out
      expect(h.picker.shownTexts).toEqual(["Work"]);
      expect(h.modal.modalEl.querySelector(".prompt-instructions")!.textContent).toBe("Moving 2 tasks · shift ↵to create a new list");
      await h.press("Enter", {}, h.picker.inputEl);
      expect(h.lines("Home")).toEqual([]);
      expect(h.lines("Work")).toEqual(["- [ ] c", "- [ ] a", "- [x] b ✅ 2026-12-01"]);
      expect(h.notices).toContain('Moved 2 tasks to "Work"');
    });

    // @tg: verifies:: [[openspec:task-rows#Task menu of a batch selection#Mark the selection as failed in one undo step]]
    it("marks every selected task as failed in one undo step", async () => {
      const h = await setup(opts({ Home: "- [ ] a\n- [ ] b" }));
      await select(h, "a", "b");
      await h.contextmenu(line(h.row("a")));
      await h.chooseMenu("Mark failed");
      expect(h.lines("Home")).toEqual(["- [-] a ❌ 2026-12-05", "- [-] b ❌ 2026-12-05"]);
      expect(h.notices).toContain("Marked 2 tasks as failed");
      await h.press("z", { ctrl: true }, h.root);
      expect(h.lines("Home")).toEqual(["- [ ] a", "- [ ] b"]);
    });

    // @tg: verifies:: [[openspec:task-rows#Task menu of a batch selection#Menu of a row outside the selection]]
    it("acts only on an unselected row and keeps the selection", async () => {
      const h = await setup(opts({ Home: "- [ ] a\n- [ ] b" }));
      await select(h, "a");
      await h.contextmenu(line(h.row("b")));
      expect(h.menu.titles()).toContain("Edit details");
      await h.chooseMenu("Move to tomorrow");
      expect(h.lines("Home")).toEqual(["- [ ] a", "- [ ] b 📅 2026-12-06"]);
      expect(h.ctx.batchMode).toBe(true);
      expect([...h.ctx.batchIds]).toEqual([h.row("a").dataset.id]);
    });

    // @tg: verifies:: [[openspec:task-rows#Task menu of a batch selection#Menu of the only selected row]]
    it("shows the usual menu for the only selected row and stays in batch mode", async () => {
      const h = await setup(opts({ Home: "- [ ] a\n- [ ] b" }));
      await select(h, "a");
      await h.contextmenu(line(h.row("a")));
      expect(h.menu.titles()).toContain("Edit details");
      expect(h.menu.titles()).toContain("Open file");
      await h.chooseMenu("Move to tomorrow");
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-06", "- [ ] b"]);
      expect(h.ctx.batchMode).toBe(true);
      expect(text(h.$(".qx-batch-count"))).toBe("1 selected");
      // a deleted task drops out of the selection, and batch mode stays on
      await h.contextmenu(line(h.row("a")));
      await h.chooseMenu("Delete");
      expect(h.lines("Home")).toEqual(["- [ ] b"]);
      expect(h.ctx.batchMode).toBe(true);
      expect(text(h.$(".qx-batch-count"))).toBe("0 selected");
    });
  });

  describe("edit details in batch mode", () => {
    const opts = { files: { Home: "- [ ] a\n- [ ] b\n- [ ] c" }, settings: { defaultSection: "list" as const } };
    const select = async (h: Harness, ...titles: string[]) => {
      await h.click(h.button("Batch"));
      for (const t of titles) await h.click(line(h.row(t)));
    };
    const selected = (h: Harness) => h.$$(".qx-task.is-selected").map((el) => text(el.querySelector(".qx-task-title")));

    // @tg: verifies:: [[openspec:task-rows#Edit details in batch mode#Edit details of an unselected row]]
    it("opens the drawer for an unselected row and keeps the selection", async () => {
      const h = await setup(opts);
      await select(h, "a", "c");
      await h.contextmenu(line(h.row("b")));
      await h.chooseMenu("Edit details");
      expect((h.$(".qx-detail textarea[data-focus-key=title]") as HTMLTextAreaElement).value).toBe("b");
      expect(h.ctx.batchMode).toBe(true);
      expect(text(h.$(".qx-batch-count"))).toBe("2 selected");
      // only the batch selection is highlighted, not the task open in the drawer
      expect(selected(h)).toEqual(["a", "c"]);
    });

    // @tg: verifies:: [[openspec:task-rows#Edit details in batch mode#Edit details of the only selected row]]
    it("opens the drawer for the only selected row", async () => {
      const h = await setup(opts);
      await select(h, "a");
      await h.contextmenu(line(h.row("a")));
      await h.chooseMenu("Edit details");
      expect((h.$(".qx-detail textarea[data-focus-key=title]") as HTMLTextAreaElement).value).toBe("a");
      expect([...h.ctx.batchIds]).toEqual([h.row("a").dataset.id]);
    });

    // @tg: verifies:: [[openspec:task-rows#Edit details in batch mode#Close the drawer in batch mode]]
    it("returns to batch mode when the drawer closes", async () => {
      const h = await setup(opts);
      await select(h, "a");
      await h.contextmenu(line(h.row("b")));
      await h.chooseMenu("Edit details");
      await h.click(h.$(".qx-detail button[data-focus-key=close]")!);
      expect(h.$(".qx-detail")).toBeNull();
      expect(h.ctx.batchMode).toBe(true);
      expect([...h.ctx.batchIds]).toEqual([h.row("a").dataset.id]);
    });
  });

  describe("row frame", () => {
    // The row's own element: its border, the glow's hit ring (a pseudo-element, which events target it with) and the
    // space around its subtasks. jsdom has no layout, so tests click the element itself.
    const frame = (row: HTMLElement) => row;

    // @tg: verifies:: [[openspec:task-rows#Row frame#Open the drawer from the frame]]
    it("opens the drawer when the row's border is clicked", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b" }, settings: { defaultSection: "all" } });
      await h.click(frame(h.row("b")));
      expect(h.detail).not.toBeNull();
      expect(h.row("b").classList).toContain("is-selected");
    });

    // @tg: verifies:: [[openspec:task-rows#Row frame#Select in batch mode from the frame]]
    it("toggles and range-selects rows from their frames in batch mode", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b\n- [ ] c\n- [ ] d\n- [ ] e" }, settings: { defaultSection: "all" } });
      const box = (x: string) => h.$(".qx-batch-chk", h.row(x)) as HTMLInputElement;
      const checked = () => ["a", "b", "c", "d", "e"].filter((x) => box(x).checked);
      await h.click(h.button("Batch"));
      await h.click(line(h.row("a")));
      await h.click(frame(h.row("a")));
      expect(checked()).toEqual([]);
      await h.click(frame(h.row("b")));
      expect(checked()).toEqual(["b"]);
      const down = new MouseEvent("mousedown", { bubbles: true, cancelable: true, shiftKey: true });
      frame(h.row("d")).dispatchEvent(down);
      expect(down.defaultPrevented).toBe(true); // no text selection
      await h.click(frame(h.row("d")), { shiftKey: true });
      expect(checked()).toEqual(["b", "c", "d"]);
      expect(text(h.$(".qx-batch-count"))).toBe("3 selected");
    });

    // @tg: verifies:: [[openspec:task-rows#Row frame#Space around subtasks]]
    it("acts on the parent when the space beside its subtasks is clicked, and on a subtask when it is clicked", async () => {
      const h = await setup({ files: { Home: "- [ ] parent\n  - [ ] child" }, settings: { defaultSection: "all" } });
      await h.click(h.$(".qx-chevron", h.row("parent"))!);
      await h.click(frame(h.row("parent")));
      expect(h.row("parent").classList).toContain("is-selected");
      expect(h.row("child").classList).not.toContain("is-selected");
      await h.click(frame(h.row("child")));
      expect(h.row("child").classList).toContain("is-selected");
      expect(h.row("parent").classList).not.toContain("is-selected");
    });

    // @tg: verifies:: [[openspec:task-rows#Row frame#Glow is clickable]]
    it("gives a selected row a hit ring over its border and glow", async () => {
      await setup({ files: { Home: "- [ ] a" }, settings: { defaultSection: "all" }, width: 1200 });
      const rules = [...document.styleSheets].flatMap((sh) => [...sh.cssRules]) as CSSStyleRule[];
      const ring = rules.find((r) => r.selectorText === ".qx-task.is-selected::after");
      const sel = rules.find((r) => r.selectorText === ".qx-task.is-selected");
      expect(ring).toBeDefined();
      expect(sel!.style.boxShadow).toMatch(/\b0(px)? 0(px)? 0(px)? 2px\b/);
      // the ring reaches past the 1px border and the 2px glow...
      expect(ring!.style.position).toBe("absolute");
      expect(ring!.style.inset || ring!.style.top).toBe("-3px");
      // ...and is hollow, so the row's content stays clickable
      expect(ring!.cssText).toMatch(/clip-path:\s*polygon\(evenodd/);
    });
  });

  describe("batch range selection", () => {
    const FIVE = { files: { Home: "- [ ] a\n- [ ] b\n- [ ] c\n- [ ] d\n- [ ] e" }, settings: { defaultSection: "all" as const } };
    const SHIFT = { shiftKey: true };
    const CTRL = { ctrlKey: true };
    const CTRL_SHIFT = { ctrlKey: true, shiftKey: true };
    const box = (h: Harness, title: string) => h.$(".qx-batch-chk", h.row(title)) as HTMLInputElement;
    const checked = (h: Harness) => ["a", "b", "c", "d", "e"].filter((x) => box(h, x).checked);
    async function batch() {
      const h = await setup(FIVE);
      await h.click(h.button("Batch"));
      return h;
    }

    // @tg: verifies:: [[openspec:task-rows#Batch range selection#Select a range]]
    it("selects the rows from the anchor to the Shift-clicked row", async () => {
      const h = await batch();
      await h.click(line(h.row("b")));
      await h.click(line(h.row("d")), SHIFT);
      expect(checked(h)).toEqual(["b", "c", "d"]);
      expect(text(h.$(".qx-batch-count"))).toBe("3 selected");
    });

    // @tg: verifies:: [[openspec:task-rows#Batch range selection#Range upwards]]
    it("selects a range above the anchor", async () => {
      const h = await batch();
      await h.click(line(h.row("d")));
      await h.click(line(h.row("b")), SHIFT);
      expect(checked(h)).toEqual(["b", "c", "d"]);
    });

    // @tg: verifies:: [[openspec:task-rows#Batch range selection#Shift+click replaces the selection]]
    it("deselects the rows outside the range on Shift+click", async () => {
      const h = await batch();
      await h.click(line(h.row("a")));
      await h.click(line(h.row("e")));
      await h.click(line(h.row("c")));
      await h.click(line(h.row("d")), SHIFT);
      expect(checked(h)).toEqual(["c", "d"]);
      expect(text(h.$(".qx-batch-count"))).toBe("2 selected");
    });

    // @tg: verifies:: [[openspec:task-rows#Batch range selection#Shift+click again from the same anchor]]
    it("keeps the anchor on Shift+click, so a second Shift+click replaces the first range", async () => {
      const h = await batch();
      await h.click(line(h.row("a")));
      await h.click(line(h.row("e")), SHIFT);
      expect(checked(h)).toEqual(["a", "b", "c", "d", "e"]);
      await h.click(line(h.row("c")), SHIFT);
      expect(checked(h)).toEqual(["a", "b", "c"]);
    });

    // @tg: verifies:: [[openspec:task-rows#Batch range selection#Ctrl+click toggles like a click]]
    it("toggles a row and moves the anchor on Ctrl+click and on Cmd+click", async () => {
      const h = await batch();
      await h.click(line(h.row("a")));
      await h.click(line(h.row("a")), CTRL);
      await h.click(line(h.row("c")), CTRL);
      expect(checked(h)).toEqual(["c"]);
      await h.click(line(h.row("e")), SHIFT);
      expect(checked(h)).toEqual(["c", "d", "e"]);
      // Cmd on macOS
      await h.click(line(h.row("a")), { metaKey: true });
      expect(checked(h)).toEqual(["a", "c", "d", "e"]);
      await h.click(line(h.row("b")), { metaKey: true, shiftKey: true });
      expect(checked(h)).toEqual(["a", "b", "c", "d", "e"]);
    });

    // @tg: verifies:: [[openspec:task-rows#Batch range selection#Ctrl+Shift+click adds a range]]
    it("adds a range to the selection on Ctrl+Shift+click", async () => {
      const h = await batch();
      await h.click(line(h.row("a")));
      await h.click(line(h.row("c")));
      await h.click(line(h.row("e")), CTRL_SHIFT);
      expect(checked(h)).toEqual(["a", "c", "d", "e"]);
      expect(text(h.$(".qx-batch-count"))).toBe("4 selected");
    });

    // @tg: verifies:: [[openspec:task-rows#Batch range selection#Ctrl+Shift+click removes a range]]
    it("removes a range from the selection on Ctrl+Shift+click when the anchor is deselected", async () => {
      const h = await batch();
      for (const x of ["a", "b", "c", "d", "e"]) await h.click(line(h.row(x)));
      await h.click(line(h.row("b")));
      await h.click(line(h.row("d")), CTRL_SHIFT);
      expect(checked(h)).toEqual(["a", "e"]);
      // the anchor stays b: extending the other way removes a too
      await h.click(line(h.row("a")), CTRL_SHIFT);
      expect(checked(h)).toEqual(["e"]);
    });

    // @tg: verifies:: [[openspec:task-rows#Batch range selection#Range with the checkboxes]]
    it("selects a range with Shift+click on the checkboxes", async () => {
      const h = await batch();
      await h.click(box(h, "a"));
      await h.click(box(h, "c"), SHIFT);
      expect(checked(h)).toEqual(["a", "b", "c"]);
      await h.click(box(h, "b"), SHIFT);
      expect(checked(h)).toEqual(["a", "b"]);
      await h.click(box(h, "e"), CTRL_SHIFT);
      expect(checked(h)).toEqual(["a", "b", "c", "d", "e"]);
      expect(text(h.$(".qx-batch-count"))).toBe("5 selected");
    });

    // @tg: verifies:: [[openspec:task-rows#Batch range selection#Shift+click without an anchor]]
    it("toggles only the clicked row without an anchor, also after re-entering batch mode", async () => {
      const h = await batch();
      await h.click(line(h.row("c")), SHIFT);
      expect(checked(h)).toEqual(["c"]);
      await h.click(h.button("Exit batch"));
      await h.click(h.button("Batch"));
      await h.click(line(h.row("e")), CTRL_SHIFT);
      expect(checked(h)).toEqual(["e"]);
      // e became the anchor
      await h.click(line(h.row("c")), SHIFT);
      expect(checked(h)).toEqual(["c", "d", "e"]);
    });

    // @tg: verifies:: [[openspec:task-rows#Batch range selection#Click selects only one task]]
    it("selects only the clicked row with the single-selection setting, while Ctrl+click and checkboxes still toggle", async () => {
      const h = await setup({ ...FIVE, settings: { ...FIVE.settings, batchClickSelectsOnly: "on" } });
      await h.click(h.button("Batch"));
      await h.click(line(h.row("a")));
      await h.click(line(h.row("b")), CTRL);
      expect(checked(h)).toEqual(["a", "b"]);
      await h.click(line(h.row("d")));
      expect(checked(h)).toEqual(["d"]);
      await h.click(line(h.row("b")), CTRL);
      expect(checked(h)).toEqual(["b", "d"]);
      await h.click(box(h, "e"));
      expect(checked(h)).toEqual(["b", "d", "e"]);
      await h.click(box(h, "e"));
      expect(checked(h)).toEqual(["b", "d"]);
      // the click made d the anchor, the Ctrl+click b, the checkbox e; ranges start there
      await h.click(line(h.row("c")), SHIFT);
      expect(checked(h)).toEqual(["c", "d", "e"]);
      // clicking a selected row keeps only it
      await h.click(line(h.row("d")));
      expect(checked(h)).toEqual(["d"]);
      expect(text(h.$(".qx-batch-count"))).toBe("1 selected");
    });

    // @tg: verifies:: [[openspec:task-rows#Batch range selection#Click beside the checkbox]]
    it("treats a click between the checkbox and the start of the title as a click on the checkbox", async () => {
      const h = await setup({ ...FIVE, settings: { ...FIVE.settings, batchClickSelectsOnly: "on" } });
      await h.click(h.button("Batch"));
      // jsdom has no layout: give each line a 44px high row, its checkbox 17px at 14px from the left, the title text at 42px
      const rect = (left: number, top: number, width: number, height: number) =>
        ({ left, top, width, height, right: left + width, bottom: top + height, x: left, y: top, toJSON() {} }) as DOMRect;
      for (const x of ["a", "b", "c", "d", "e"]) {
        const l = line(h.row(x));
        l.getBoundingClientRect = () => rect(0, 0, 400, 44);
        box(h, x).getBoundingClientRect = () => rect(14, 13.5, 17, 17);
        l.querySelector<HTMLElement>(".qx-task-text")!.getBoundingClientRect = () => rect(42, 9, 300, 26);
        l.querySelector<HTMLElement>(".qx-title-text")!.getBoundingClientRect = () => rect(42, 12, 60, 20);
      }
      await h.click(line(h.row("a")));
      expect(checked(h)).toEqual(["a"]);
      // left of c's checkbox, and right up to 20px into its title text: toggles c like the checkbox would
      await h.click(line(h.row("c")), { clientX: 4, clientY: 40 });
      expect(checked(h)).toEqual(["a", "c"]);
      await h.click(line(h.row("c")), { clientX: 61, clientY: 4 });
      expect(checked(h)).toEqual(["a"]);
      // further into the title text: a plain click, which selects only that row
      await h.click(line(h.row("d")), { clientX: 62, clientY: 22 });
      expect(checked(h)).toEqual(["d"]);
    });

    describe("entering batch mode with Shift+click or Ctrl+click", () => {
      // @tg: verifies:: [[openspec:task-rows#Enter batch mode with Shift+click or Ctrl+click#Shift+click starts batch mode]]
      it("turns batch mode on, closes the drawer and selects only the clicked row", async () => {
        const h = await setup(FIVE);
        await h.click(line(h.row("a")));
        expect(h.detail).not.toBeNull();
        const down = new MouseEvent("mousedown", { bubbles: true, cancelable: true, shiftKey: true });
        line(h.row("b")).dispatchEvent(down);
        expect(down.defaultPrevented).toBe(true); // no text selection
        await h.click(line(h.row("b")), SHIFT);
        expect(h.ctx.batchMode).toBe(true);
        expect(h.detail).toBeNull();
        expect(checked(h)).toEqual(["b"]);
        expect(text(h.$(".qx-batch-count"))).toBe("1 selected");
      });

      // @tg: verifies:: [[openspec:task-rows#Enter batch mode with Shift+click or Ctrl+click#The row becomes the anchor]]
      it("makes the clicked row the anchor of later ranges", async () => {
        const h = await setup(FIVE);
        await h.click(h.row("b"), SHIFT); // the frame
        await h.click(line(h.row("d")), SHIFT);
        expect(checked(h)).toEqual(["b", "c", "d"]);
      });

      // @tg: verifies:: [[openspec:task-rows#Enter batch mode with Shift+click or Ctrl+click#Shift+click on a subtask]]
      it("turns batch mode on with a Shift+click on a subtask and makes it the anchor", async () => {
        const h = await setup({ files: { Home: "- [ ] parent\n  - [ ] child\n  - [ ] other\n  - [ ] last" }, settings: { defaultSection: "all" } });
        await h.click(h.$(".qx-chevron", h.row("parent"))!);
        const down = new MouseEvent("mousedown", { bubbles: true, cancelable: true, shiftKey: true });
        line(h.row("child")).dispatchEvent(down);
        expect(down.defaultPrevented).toBe(true); // no text selection
        await h.click(line(h.row("child")), SHIFT);
        expect(h.ctx.batchMode).toBe(true);
        expect(h.detail).toBeNull();
        const isChecked = (t: string) => (h.$(".qx-batch-chk", line(h.row(t))) as HTMLInputElement).checked;
        expect(["parent", "child", "other", "last"].filter(isChecked)).toEqual(["child"]);
        await h.click(line(h.row("last")), SHIFT);
        expect(["parent", "child", "other", "last"].filter(isChecked)).toEqual(["child", "other", "last"]);
      });

      // @tg: verifies:: [[openspec:task-rows#Enter batch mode with Shift+click or Ctrl+click#Ctrl+click starts batch mode]]
      it.each([["Ctrl", CTRL], ["Cmd", { metaKey: true }]])("turns batch mode on with %s+click, on the title too", async (_, mods) => {
        const h = await setup(FIVE);
        await h.click(line(h.row("a")));
        // a real click (`detail` 1), which without the key would wait for a double-click
        await h.click(h.$(".qx-title-text", h.row("b"))!, { ...mods, detail: 1 });
        expect(h.ctx.batchMode).toBe(true);
        expect(h.detail).toBeNull();
        expect(checked(h)).toEqual(["b"]);
        await h.click(line(h.row("d")), mods);
        expect(checked(h)).toEqual(["b", "d"]);
      });

      it("still filters by a Ctrl+clicked tag", async () => {
        const h = await setup({ files: { Home: "- [ ] a #x\n- [ ] b" }, settings: { defaultSection: "all" } });
        await h.click(h.$(".qx-task-tag", h.row("a"))!, CTRL);
        expect(h.ctx.batchMode).toBe(false);
        expect(h.ctx.filters.length).toBe(1);
      });
    });

    // @tg: verifies:: [[openspec:task-rows#Batch range selection]]
    it("doesn't start a text selection on Shift+click", async () => {
      const h = await batch();
      await h.click(line(h.row("a")));
      const down = new MouseEvent("mousedown", { bubbles: true, cancelable: true, shiftKey: true });
      line(h.row("c")).dispatchEvent(down);
      expect(down.defaultPrevented).toBe(true);
    });
  });

  describe("batch selection of subtasks", () => {
    const TREE = { files: { Home: "- [ ] a\n- [ ] p\n  - [ ] s1\n  - [ ] s2\n- [ ] b\n  - [ ] t" }, settings: { defaultSection: "all" as const } };
    const ALL = ["a", "p", "s1", "s2", "b", "t"];
    const box = (h: Harness, title: string) => h.$(".qx-batch-chk", line(h.row(title))) as HTMLInputElement;
    const shown = (h: Harness) => h.$$(".qx-task").map((r) => text(h.$(".qx-title-text", r)));
    const checked = (h: Harness) => ALL.filter((x) => shown(h).includes(x) && box(h, x).checked);
    async function batch(expand = ["p", "b"]) {
      const h = await setup(TREE);
      for (const t of expand) await h.click(h.$(".qx-chevron", h.row(t))!);
      await h.click(h.button("Batch"));
      return h;
    }

    // @tg: verifies:: [[openspec:task-rows#Batch selection of subtasks#Select a subtask]]
    it("selects a clicked subtask on its own", async () => {
      const h = await batch();
      await h.click(line(h.row("s1")));
      expect(checked(h)).toEqual(["s1"]);
      expect(text(h.$(".qx-batch-count"))).toBe("1 selected");
      await h.click(box(h, "s2"));
      expect(checked(h)).toEqual(["s1", "s2"]);
      await h.click(line(h.row("s1")), { ctrlKey: true });
      expect(checked(h)).toEqual(["s2"]);
    });

    // @tg: verifies:: [[openspec:task-rows#Batch selection of subtasks#Range between top-level rows skips subtasks]]
    it("leaves subtasks out of a range between top-level rows", async () => {
      const h = await batch();
      await h.click(line(h.row("a")));
      await h.click(line(h.row("b")), { shiftKey: true });
      expect(checked(h)).toEqual(["a", "p", "b"]);
    });

    // @tg: verifies:: [[openspec:task-rows#Batch selection of subtasks#Range from a top-level row to a subtask includes both]]
    it("includes top-level rows and subtasks in a range from a top-level row to a subtask", async () => {
      const h = await batch();
      await h.click(line(h.row("a")));
      await h.click(line(h.row("s2")), { shiftKey: true });
      expect(checked(h)).toEqual(["a", "p", "s1", "s2"]);
      const down = new MouseEvent("mousedown", { bubbles: true, cancelable: true, shiftKey: true });
      line(h.row("s1")).dispatchEvent(down);
      expect(down.defaultPrevented).toBe(true); // no text selection
    });

    // @tg: verifies:: [[openspec:task-rows#Batch selection of subtasks#Range between subtasks skips top-level rows]]
    it("takes in only subtasks in a range between two subtasks", async () => {
      const h = await batch();
      await h.click(line(h.row("s1")));
      await h.click(line(h.row("t")), { shiftKey: true });
      expect(checked(h)).toEqual(["s1", "s2", "t"]);
      // Ctrl+Shift+click between subtasks changes subtasks only too: b stays selected while the range is removed
      await h.click(line(h.row("b")));
      await h.click(line(h.row("s1")));
      await h.click(line(h.row("t")), { ctrlKey: true, shiftKey: true });
      expect(checked(h)).toEqual(["b"]);
    });

    // @tg: verifies:: [[openspec:task-rows#Batch selection of subtasks#Range from a subtask to a top-level row includes both]]
    it("includes top-level rows and subtasks in a range from a subtask to a top-level row", async () => {
      const h = await batch();
      await h.click(line(h.row("s2")));
      await h.click(line(h.row("a")), { shiftKey: true });
      expect(checked(h)).toEqual(["a", "p", "s1", "s2"]);
      // Ctrl+Shift+click from the subtask anchor to a top-level row below adds every row in between
      await h.click(line(h.row("b")), { ctrlKey: true, shiftKey: true });
      expect(checked(h)).toEqual(["a", "p", "s1", "s2", "b"]);
    });

    // @tg: verifies:: [[openspec:task-rows#Batch selection of subtasks]]
    it("skips the subtasks of collapsed tasks and keeps a selected subtask when its parent collapses", async () => {
      const h = await batch(["p"]);
      await h.click(line(h.row("s1")));
      await h.click(line(h.row("b")), { shiftKey: true });
      expect(checked(h)).toEqual(["s1", "s2", "b"]);
      await h.click(h.$(".qx-chevron", h.row("p"))!);
      expect(text(h.$(".qx-batch-count"))).toBe("3 selected");
    });

    // @tg: verifies:: [[openspec:task-rows#Batch selection of subtasks#Select all leaves subtasks alone]]
    it("leaves subtasks alone when selecting a whole card", async () => {
      const h = await batch();
      await h.click(h.$(".qx-list-sec-head > .qx-batch-all")!);
      expect(checked(h)).toEqual(["a", "p", "b"]);
      await h.click(line(h.row("t")));
      expect((h.$(".qx-list-sec-head > .qx-batch-all") as HTMLInputElement).checked).toBe(true);
      await h.click(h.$(".qx-list-sec-head > .qx-batch-all")!);
      expect(checked(h)).toEqual(["t"]);
    });
  });

  describe("select all tasks of a card", () => {
    const all = (head: Element) => head.querySelector<HTMLInputElement>(":scope > .qx-batch-all");
    const checked = (h: Harness, root: ParentNode) =>
      h
        .$$(".qx-task", root)
        .filter((r) => (h.$(".qx-batch-chk", line(r)) as HTMLInputElement | null)?.checked)
        .map((r) => text(h.$(".qx-title-text", r)));
    const dayCard = (h: Harness, title: RegExp) => h.$$(".qx-day-card").find((c) => title.test(text(h.$(".qx-day-card-title", c))))!;
    const listHead = (h: Harness, list: string) => h.$(`.qx-list-section[data-list='${list}'] > .qx-list-sec-head`)!;

    // @tg: verifies:: [[openspec:task-rows#Select all from a card's menu#Start batch mode with a card's rows]]
    it("turns batch mode on and selects a day card's rows from its menu, then deselects them", async () => {
      const h = await setup({
        files: { Home: "- [ ] a 📅 2026-12-06\n\t- [ ] sub\n- [ ] b 📅 2026-12-06\n- [ ] d 📅 2026-12-05" },
        settings: { defaultSection: "week", autoPostpone: false },
      });
      const more = () => h.click(h.$(".qx-sec-more-btn", dayCard(h, /^Sun/))!);
      await more();
      await h.chooseMenu("Select all");
      expect(h.ctx.batchMode).toBe(true);
      expect(checked(h, h.root)).toEqual(["a", "b"]);
      expect(text(h.$(".qx-batch-count"))).toBe("2 selected");
      await more();
      await h.chooseMenu("Deselect all");
      expect(h.ctx.batchMode).toBe(true);
      expect(checked(h, h.root)).toEqual([]);
    });

    // @tg: verifies:: [[openspec:task-rows#Select all from a card's menu#Add a card to the selection]]
    it("adds a list's rows to the selection from its menu", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b", Work: "- [ ] w" }, settings: { defaultSection: "all" } });
      await h.click(h.button("Batch"));
      await h.click(line(h.row("w")));
      await h.click(line(h.row("a")));
      await h.click(h.$(".qx-sec-more-btn", listHead(h, "Home"))!);
      await h.chooseMenu("Select all");
      expect(text(h.$(".qx-batch-count"))).toBe("3 selected");
    });

    // @tg: verifies:: [[openspec:task-rows#Select all from a card's menu#Card without rows]]
    it("disables Select all for a card without rows", async () => {
      const h = await setup({ files: { Home: "", Work: "- [ ] w" }, settings: { defaultSection: "all", hideEmptyLists: false } });
      const item = () => h.menu.items.find((i) => i.title === "Select all")!;
      await h.click(h.$(".qx-sec-more-btn", listHead(h, "Home"))!);
      expect(item().disabled).toBe(true);
      await h.click(h.$(".qx-sec-more-btn", listHead(h, "Work"))!);
      expect(item().disabled).toBe(false);
    });

    // @tg: verifies:: [[openspec:task-rows#Select all from a card's menu#Completed tasks out of sight]]
    it("leaves the rows of a collapsed completed group out", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [x] done ✅ 2026-12-04" }, settings: { defaultSection: "all", hideDoneByView: { tasks: false, plan: true, month: false } } });
      await h.click(h.$(".qx-sec-more-btn", listHead(h, "Home"))!);
      await h.chooseMenu("Select all");
      expect(text(h.$(".qx-batch-count"))).toBe("1 selected");
    });

    // @tg: verifies:: [[openspec:task-rows#Select all from a card's menu#Title of a list's page]]
    it.each(["list", "board", "matrix"] as const)("selects the rows of a list's page from the title's menu in the %s layout", async (layout) => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b [important::yes]", Work: "- [ ] w" }, settings: { defaultSection: "all", listLayouts: { Home: { layout } } } });
      await h.click(h.railItem("Home"));
      expect(h.ctx.boardLayout()).toBe(layout === "board" ? "kanban" : layout);
      await h.click(h.$(".qx-title-more")!);
      await h.chooseMenu("Select all");
      expect(checked(h, h.root).sort()).toEqual(["a", "b"]);
      expect(text(h.$(".qx-batch-count"))).toBe("2 selected");
    });

    // @tg: verifies:: [[openspec:task-rows#Select all from a card's menu#Columns by status]]
    it("selects the rows of a status column and of the All column of the board", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [/] b", Work: "- [ ] w" }, settings: { defaultSection: "all", boardLayout: "kanban" } });
      const col = (name: string) => h.$$(".qx-col").find((c) => text(c.querySelector(".qx-col-name")) === name)!;
      await h.click(h.$(".qx-col-head .qx-sec-more-btn", col("All"))!);
      expect(h.menu.layout()).toEqual(["Select all"]);
      await h.chooseMenu("Select all");
      expect(text(h.$(".qx-batch-count"))).toBe("3 selected");
      await h.click(h.button("Exit batch"));
      await h.click(h.button("By list"));
      await h.click(h.$(".qx-col-head .qx-sec-more-btn", col("In progress"))!);
      expect(h.menu.layout()).toEqual(["New task", "---", "Select all"]);
      await h.chooseMenu("Select all");
      expect(checked(h, h.root)).toEqual(["b"]);
    });

    // @tg: verifies:: [[openspec:task-rows#Select all tasks of a card#Select a whole day]]
    it("selects every row of a day card and only those", async () => {
      const h = await setup({
        files: { Home: "- [ ] a 📅 2026-12-06\n- [ ] b 📅 2026-12-06\n- [ ] c 📅 2026-12-06\n- [ ] d 📅 2026-12-05" },
        settings: { defaultSection: "week", autoPostpone: false },
      });
      await h.click(h.button("Batch"));
      const sunday = dayCard(h, /^Sun/);
      const saturday = dayCard(h, /^Sat/);
      await h.toggle(all(h.$(".qx-day-card-head", sunday)!)!);
      expect(checked(h, sunday)).toEqual(["a", "b", "c"]);
      expect(checked(h, saturday)).toEqual([]);
      expect(all(h.$(".qx-day-card-head", sunday)!)!.checked).toBe(true);
      expect(all(h.$(".qx-day-card-head", saturday)!)!.checked).toBe(false);
      expect(text(h.$(".qx-batch-count"))).toBe("3 selected");
    });

    // @tg: verifies:: [[openspec:task-rows#Select all tasks of a card#Select all shelved tasks]]
    it("selects every row of the shelved tasks card and keeps it expanded", async () => {
      const h = await setup({
        files: { Home: "- [ ] a 📑\n- [ ] b 📅 2026-12-06 📑\n- [ ] c 📅 2026-12-05" },
        settings: { defaultSection: "day", autoPostpone: false },
      });
      await h.click(h.button("Batch"));
      const shelf = dayCard(h, /^Shelved tasks$/);
      const box = all(h.$(".qx-day-card-head", shelf)!)!;
      await h.toggle(box);
      expect(h.$(".qx-day-card-body", shelf)).not.toBeNull();
      expect(checked(h, shelf).sort()).toEqual(["a", "b"]);
      expect(checked(h, dayCard(h, /^Today/))).toEqual([]);
      expect(box.checked).toBe(true);
      expect(text(h.$(".qx-batch-count"))).toBe("2 selected");
    });

    // @tg: verifies:: [[openspec:task-rows#Select all tasks of a card#Deselect a whole card]]
    it("deselects all rows of a card whose rows are all selected", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b", Work: "- [ ] w" }, settings: { defaultSection: "all" } });
      await h.click(h.button("Batch"));
      await h.click(line(h.row("w")));
      await h.toggle(all(listHead(h, "Home"))!);
      expect(text(h.$(".qx-batch-count"))).toBe("3 selected");
      await h.toggle(all(listHead(h, "Home"))!);
      expect(checked(h, h.root)).toEqual(["w"]);
      expect(all(listHead(h, "Home"))!.checked).toBe(false);
      expect(all(listHead(h, "Work"))!.checked).toBe(true);
    });

    // @tg: verifies:: [[openspec:task-rows#Select all tasks of a card#Partly selected card]]
    it("shows a partly selected card as indeterminate and completes the selection on click", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b" }, settings: { defaultSection: "all" } });
      await h.click(h.button("Batch"));
      const box = () => all(listHead(h, "Home"))!;
      expect(box().indeterminate).toBe(false);
      await h.click(line(h.row("a")));
      expect(box().indeterminate).toBe(true);
      expect(box().checked).toBe(false);
      await h.toggle(box());
      expect(box().indeterminate).toBe(false);
      expect(box().checked).toBe(true);
      expect(checked(h, h.root)).toEqual(["a", "b"]);
      await h.click(line(h.row("b")));
      expect(box().indeterminate).toBe(true);
    });

    // @tg: verifies:: [[openspec:task-rows#Select all tasks of a card#Selection across cards]]
    it("reflects a task selected in one day card in the other cards that show it", async () => {
      const h = await setup({
        files: { Home: "- [ ] trip 🛫 2026-12-08 📅 2026-12-09\n- [ ] solo 📅 2026-12-08" },
        settings: { defaultSection: "week" },
      });
      await h.click(h.railItem("My month"));
      await h.click(h.button("Batch"));
      const card = (d: string) => h.$(`.qx-month-day-card[data-date='${d}']`)!;
      await h.toggle(all(h.$(".qx-day-card-head", card("2026-12-08"))!)!);
      expect(checked(h, card("2026-12-08")).sort()).toEqual(["solo", "trip"]);
      expect(checked(h, card("2026-12-09"))).toEqual(["trip"]);
      expect(all(h.$(".qx-day-card-head", card("2026-12-09"))!)!.checked).toBe(true);
      expect(text(h.$(".qx-batch-count"))).toBe("2 selected");
    });

    // @tg: verifies:: [[openspec:task-rows#Select all tasks of a card#Hidden rows stay unselected]]
    it("skips completed tasks in a collapsed group and doesn't collapse the section", async () => {
      const h = await setup({
        files: { Home: "- [ ] a\n- [ ] b\n- [x] done ✅ 2026-12-04" },
        settings: { defaultSection: "all", hideDoneByView: { tasks: false, plan: true, month: false } },
      });
      await h.click(h.button("Batch"));
      await h.toggle(all(listHead(h, "Home"))!);
      expect(h.$(".qx-list-section[data-list='Home'] > .qx-list-sec-body")).not.toBeNull();
      expect(text(h.$(".qx-batch-count"))).toBe("2 selected");
      expect(all(listHead(h, "Home"))!.checked).toBe(true);
      // once the completed group is open, its rows count too
      await h.click(h.$(".qx-done-head")!);
      expect(all(listHead(h, "Home"))!.indeterminate).toBe(true);
      await h.toggle(all(listHead(h, "Home"))!);
      expect(checked(h, h.root)).toEqual(["a", "b", "done"]);
    });

    // @tg: verifies:: [[openspec:task-rows#Select all tasks of a card#Collapsed card]]
    it("keeps the checkbox of a collapsed day card, and clicking it neither expands nor collapses the card", async () => {
      const h = await setup({
        files: { Home: "- [ ] a 📅 2026-12-06\n- [ ] b 📅 2026-12-05" },
        settings: { defaultSection: "day", daySpan: 3, autoPostpone: false },
      });
      await h.click(h.button("Batch"));
      const tomorrow = () => dayCard(h, /^Tomorrow/);
      const box = () => all(h.$(".qx-day-card-head", tomorrow())!)!;
      await h.toggle(box());
      expect(h.$(".qx-day-card-body", tomorrow())).not.toBeNull();
      expect(checked(h, tomorrow())).toEqual(["a"]);
      await h.toggle(box());
      // collapse the card: the checkbox stays and still selects the card's task
      await h.click(h.$(".qx-day-card-title", tomorrow())!);
      expect(h.$(".qx-day-card-body", tomorrow())).toBeNull();
      expect(box().checked).toBe(false);
      await h.toggle(box());
      expect(h.$(".qx-day-card-body", tomorrow())).toBeNull();
      expect(box().checked).toBe(true);
      expect(text(h.$(".qx-batch-count"))).toBe("1 selected");
      await h.click(h.$(".qx-day-card-title", tomorrow())!);
      expect(checked(h, tomorrow())).toEqual(["a"]);
    });

    // @tg: verifies:: [[openspec:task-rows#Select all tasks of a card#Collapsed card]]
    it("keeps the checkbox of a collapsed list section", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b" }, settings: { defaultSection: "all" } });
      await h.click(h.button("Batch"));
      await h.click(h.$(".qx-col-name", listHead(h, "Home"))!);
      expect(h.$(".qx-list-section[data-list='Home'] > .qx-list-sec-body")).toBeNull();
      await h.toggle(all(listHead(h, "Home"))!);
      expect(h.$(".qx-list-section[data-list='Home'] > .qx-list-sec-body")).toBeNull();
      expect(text(h.$(".qx-batch-count"))).toBe("2 selected");
    });

    describe("entering batch mode from a card header", () => {
      const TOMORROW = { files: { Home: "- [ ] a 📅 2026-12-06" }, settings: { defaultSection: "day" as const, daySpan: 3 as const, autoPostpone: false } };

      // @tg: verifies:: [[openspec:task-rows#Enter batch mode from a card header#Ctrl+click on a list section's header]]
      it.each([["Ctrl", { ctrlKey: true }], ["Cmd", { metaKey: true }], ["Shift", { shiftKey: true }]])("selects the rows of a list section with %s+click", async (_, mods) => {
        const h = await setup({ files: { Home: "- [ ] a\n- [ ] b", Work: "- [ ] w" }, settings: { defaultSection: "all" } });
        await h.click(line(h.row("w")));
        const name = h.$(".qx-col-name", listHead(h, "Home"))!;
        const down = new MouseEvent("mousedown", { bubbles: true, cancelable: true, ...mods });
        name.dispatchEvent(down);
        expect(down.defaultPrevented).toBe("shiftKey" in mods); // no text selection
        await h.click(name, mods);
        expect(h.ctx.batchMode).toBe(true);
        expect(h.detail).toBeNull();
        expect(checked(h, h.root)).toEqual(["a", "b"]);
        expect(all(listHead(h, "Home"))!.checked).toBe(true);
        expect(text(h.$(".qx-batch-count"))).toBe("2 selected");
        // in batch mode the header collapses its section again, whatever key is held
        await h.click(name, mods);
        expect(h.$(".qx-list-section[data-list='Home'] > .qx-list-sec-body")).toBeNull();
        expect(text(h.$(".qx-batch-count"))).toBe("2 selected");
      });

      // @tg: verifies:: [[openspec:task-rows#Enter batch mode from a card header#Shift+click on a collapsed card]]
      it("selects the rows of a collapsed card and keeps it collapsed", async () => {
        const h = await setup(TOMORROW);
        const title = () => h.$(".qx-day-card-title", dayCard(h, /^Tomorrow/))!;
        await h.click(title());
        await h.click(title(), { shiftKey: true });
        expect(text(h.$(".qx-batch-count"))).toBe("1 selected");
        expect(h.$(".qx-day-card-body", dayCard(h, /^Tomorrow/))).toBeNull();
      });

      // @tg: verifies:: [[openspec:task-rows#Enter batch mode from a card header#Controls in the header]]
      it("leaves clicks on the header's buttons and list icon alone", async () => {
        const h = await setup({ files: { Home: "- [ ] a" }, settings: { defaultSection: "all" } });
        await h.click(h.$(".qx-list-ic", listHead(h, "Home"))!, { ctrlKey: true });
        expect(h.ctx.batchMode).toBe(false);
        const add = vi.spyOn(h.ctx, "openContextAddModal").mockImplementation(() => {});
        await h.click(h.$(".qx-sec-add-btn", listHead(h, "Home"))!, { ctrlKey: true });
        expect(add).toHaveBeenCalledOnce();
        expect(h.ctx.batchMode).toBe(false);
      });

      // @tg: verifies:: [[openspec:task-rows#Enter batch mode from a card header#Card without tasks]]
      it("only collapses a card without tasks", async () => {
        const h = await setup({ ...TOMORROW, files: { Home: "- [ ] a 📅 2026-12-05" } });
        await h.click(h.$(".qx-day-card-title", dayCard(h, /^Tomorrow/))!, { shiftKey: true });
        expect(h.ctx.batchMode).toBe(false);
        expect(h.$(".qx-day-card-body", dayCard(h, /^Tomorrow/))).toBeNull();
      });

      // @tg: verifies:: [[openspec:task-rows#Enter batch mode from a card header#Shelf in the timeline]]
      it("only collapses the shelf of the timeline, which has no batch mode", async () => {
        const h = await setup({ files: { Home: "- [ ] s 📑" }, settings: { defaultSection: "day", dayLayout: "board" } });
        await h.click(h.$(".qx-shelf-card .qx-day-card-head")!, { ctrlKey: true });
        expect(h.ctx.batchMode).toBe(false);
        expect(h.$(".qx-shelf-card .qx-day-card-body")).toBeNull();
      });

      // @tg: verifies:: [[openspec:task-rows#Enter batch mode from a card header]]
      it.each([
        ["day cards", { defaultSection: "day" }, ".qx-day-card-head"],
        ["week cards", { defaultSection: "week" }, ".qx-day-card-head"],
        ["month cards", { defaultSection: "month" }, ".qx-day-card-head"],
        ["the shelf", { defaultSection: "day" }, ".qx-shelf-card .qx-day-card-head"],
        ["kanban columns", { defaultSection: "all", boardLayout: "kanban" }, ".qx-col-all .qx-col-head"],
        ["the kanban column of a list", { defaultSection: "all", boardLayout: "kanban" }, ".qx-col[data-list] .qx-col-head"],
        ["recurring columns", { defaultSection: "recurring" }, ".qx-col-head"],
        ["matrix quadrants", { defaultSection: "matrix" }, ".qx-quad-head"],
        ["people", { defaultSection: "waiting" }, ".qx-waiting-card-head"],
        ["the schedule's all-day section", { defaultSection: "schedule" }, ".qx-timeline-allday-head"],
      ] as const)("works in %s", async (_, settings, headSel) => {
        const h = await setup({
          files: { Home: "- [ ] a 📅 2026-12-05\n- [ ] r 📅 2026-12-05 🔁 every day\n- [ ] w 📅 2026-12-05 [waiting::Alice]\n- [ ] s 📑" },
          settings: { ...settings, autoPostpone: false },
        });
        const card = h.$$(headSel).map((x) => x.parentElement!).find((c) => h.$(".qx-task", c))!;
        await h.click(h.$(headSel.split(" ").pop()!, card)!, { ctrlKey: true });
        const titles = h.titles(card);
        expect(titles.length).toBeGreaterThan(0);
        expect(checked(h, card)).toEqual(titles);
        expect(text(h.$(".qx-batch-count"))).toBe(`${titles.length} selected`);
      });
    });

    // @tg: verifies:: [[openspec:task-rows#Select all tasks of a card]]
    it.each([
      ["kanban columns", { defaultSection: "all", boardLayout: "kanban" }, null, ".qx-col-head", 2],
      ["unscheduled list sections", { defaultSection: "unscheduled" }, null, ".qx-list-sec-head", 1],
      ["recurring columns", { defaultSection: "recurring" }, null, ".qx-col-head", 1],
      ["matrix quadrants", { defaultSection: "matrix" }, null, ".qx-quad-head", 1],
      // the schedule has no Batch button: batch mode stays on when switching from another board
      ["the schedule's all-day section", { defaultSection: "day" }, "Schedule", ".qx-timeline-allday-head", 1],
    ] as const)("shows the checkbox in %s", async (_, settings, switchTo, headSel, n) => {
      const h = await setup({
        files: { Home: "- [ ] a 📅 2026-12-05\n- [ ] r 📅 2026-12-05 🔁 every day\n- [ ] u" },
        settings: { ...settings, autoPostpone: false },
      });
      await h.click(h.button("Batch"));
      if (switchTo) await h.click(h.railItem(switchTo));
      const heads = h.$$(headSel).filter((x) => all(x) && !all(x)!.disabled);
      expect(heads.length).toBe(n);
      await h.toggle(all(heads[0])!);
      const card = heads[0].parentElement!;
      const titles = h.titles(card);
      expect(titles.length).toBeGreaterThan(0);
      expect(checked(h, card)).toEqual(titles);
      expect(text(h.$(".qx-batch-count"))).toBe(`${titles.length} selected`);
    });

    // @tg: verifies:: [[openspec:task-rows#Select all tasks of a card#Not outside batch mode]]
    it("shows no checkbox outside batch mode or for a card without tasks", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, settings: { defaultSection: "week", autoPostpone: false } });
      expect(h.$(".qx-batch-all")).toBeNull();
      await h.click(h.button("Batch"));
      expect(h.$$(".qx-batch-all")).toHaveLength(1);
      expect(all(h.$(".qx-day-card-head", dayCard(h, /^Sat/))!)).not.toBeNull();
      await h.click(h.button("Exit batch"));
      expect(h.$(".qx-batch-all")).toBeNull();
    });
  });

  describe("batch checkbox layout", () => {
    // Obsidian draws checkboxes itself and gives them a right margin; the plugin's rules have to win over it
    const obsidianCheckboxRule = () => {
      const style = document.createElement("style");
      style.textContent = "input[type=checkbox] { width: 16px; height: 16px; margin: 0 6px 0 0; }";
      document.head.prepend(style);
    };
    const box = (el: Element) => {
      const s = css(el);
      return { width: s.width, height: s.height, margin: [s.marginTop, s.marginRight, s.marginBottom, s.marginLeft].join(" "), grid: s.gridArea };
    };
    const px = (v: string) => parseFloat(v) || 0;
    const inset = (el: Element) => {
      const s = css(el);
      return px(s.marginLeft) + px(s.borderLeftWidth) + px(s.paddingLeft);
    };

    // @tg: verifies:: [[openspec:task-rows#Batch mode#Rows keep their layout]]
    it.each([
      ["desktop", 1200],
      ["phone", 700],
    ])("gives the row checkbox the circle's size and margins (%s)", async (_, width) => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: { defaultSection: "all" }, width });
      obsidianCheckboxRule();
      const circle = box(h.$(".qx-circle", h.row("a"))!);
      await h.click(h.button("Batch"));
      expect(box(h.$(".qx-batch-chk", h.row("a"))!)).toEqual(circle);
    });

    // @tg: verifies:: [[openspec:task-rows#Batch mode#Subtasks keep their layout]]
    it.each([
      ["desktop", 1200],
      ["phone", 700],
    ])("gives a subtask's checkbox the size and margins of its smaller circle (%s)", async (_, width) => {
      const h = await setup({ files: { Home: "- [ ] a\n  - [ ] s" }, settings: { defaultSection: "all" }, width });
      obsidianCheckboxRule();
      await h.click(h.$(".qx-chevron", h.row("a"))!);
      const circle = box(h.$(".qx-circle", h.row("s"))!);
      await h.click(h.button("Batch"));
      const chk = box(h.$(".qx-batch-chk", h.row("s"))!);
      expect(chk).toEqual(circle);
      expect(chk.width).not.toBe(box(h.$(".qx-batch-chk", line(h.row("a")))!).width);
    });

    // @tg: verifies:: [[openspec:task-rows#Select all tasks of a card#Lined up with the rows]]
    it.each([
      ["desktop", 1200],
      ["phone", 700],
    ])("lines the header checkbox up with the row checkboxes (%s)", async (_, width) => {
      const boards = [
        [{ defaultSection: "week" }, null, "qx-day-card-head"],
        [{ defaultSection: "all" }, null, "qx-list-sec-head"],
        [{ defaultSection: "all", boardLayout: "kanban" }, null, "qx-col-head"],
        [{ defaultSection: "matrix" }, null, "qx-quad-head"],
        [{ defaultSection: "day" }, "Schedule", "qx-timeline-allday-head"],
      ] as const;
      for (const [settings, switchTo, headClass] of boards) {
        const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05 [important::yes]" }, settings: { ...settings, autoPostpone: false }, width });
        obsidianCheckboxRule();
        await h.click(h.button("Batch"));
        if (switchTo) await h.click(h.railItem(switchTo));
        const all = h.$(`.${headClass} > .qx-batch-all:not(:disabled)`)!;
        const head = all.parentElement!;
        const card = head.parentElement!;
        const rowBox = h.$(".qx-batch-chk", card)!;
        // Horizontal distance from the card's content edge to the row checkbox, and to the header checkbox
        let rowLeft = 0;
        for (let el: Element | null = rowBox.parentElement; el && el !== card; el = el.parentElement) rowLeft += inset(el);
        expect(inset(head) + px(css(all).marginLeft), headClass).toBe(rowLeft);
        expect([css(all).width, css(all).height], headClass).toEqual([css(rowBox).width, css(rowBox).height]);
        // Space after the checkbox: the row's gap (on phones its grid column is wider than the checkbox), and the
        // header's gap plus the checkbox's right margin (the all-day header has no gap)
        const row = css(rowBox.parentElement!);
        const firstColumn = row.display === "grid" ? px(row.gridTemplateColumns.split(" ")[0]) - px(css(rowBox).width) : 0;
        expect(px(css(head).columnGap) + px(css(all).marginRight), headClass).toBe(firstColumn + px(row.columnGap));
        expect(px(css(all).marginRight), headClass).toBeGreaterThan(0);
      }
    });
  });
});

describe("deadline mark", () => {
  const mark = (h: Harness, title: string) => h.$(".qx-meta-deadline", h.row(title));
  const boot = (content: string, now = "2026-12-05", settings: Record<string, unknown> = {}) =>
    setup({ files: { Home: content }, now: `${now}T10:00`, settings: { defaultSection: "all", autoPostpone: false, ...settings } });

  // @tg: verifies:: [[openspec:task-rows#Deadline mark#Deadline far ahead]]
  it("shows the date and the deadline, not highlighted", async () => {
    const h = await boot("- [ ] Report 📅 2026-12-08 🗓️ 2026-12-11");
    expect(text(h.$(".qx-meta-due", h.row("Report")))).toBe("Tue");
    expect(text(mark(h, "Report"))).toBe("Due Fri");
    expect(mark(h, "Report")!.classList).not.toContain("is-warn");
    expect(mark(h, "Report")!.classList).not.toContain("is-overdue");
  });

  // @tg: verifies:: [[openspec:task-rows#Deadline mark#Deadline close]]
  it("highlights a deadline within the warning period", async () => {
    const h = await boot("- [ ] Report 📅 2026-12-09 🗓️ 2026-12-11", "2026-12-09");
    expect(text(mark(h, "Report"))).toBe("Due Fri");
    expect(mark(h, "Report")!.classList).toContain("is-warn");
  });

  // @tg: verifies:: [[openspec:task-rows#Deadline mark#Warning turned off]]
  it("does not highlight with the warning set to 0", async () => {
    const h = await boot("- [ ] Report 📅 2026-12-11 🗓️ 2026-12-11", "2026-12-11", { deadlineWarnDays: 0 });
    expect(text(mark(h, "Report"))).toBe("Due today");
    expect(mark(h, "Report")!.classList).not.toContain("is-warn");
  });

  // @tg: verifies:: [[openspec:task-rows#Deadline mark#Deadline passed]]
  it("reads Overdue N days once the deadline has passed", async () => {
    const h = await boot("- [ ] Report 📅 2026-12-14 🗓️ 2026-12-11 [postponed::6]", "2026-12-14");
    expect(text(h.$(".qx-meta-od", h.row("Report")))).toBe("Postponed 6 days");
    expect(text(mark(h, "Report"))).toBe("Overdue 3 days");
    expect(mark(h, "Report")!.classList).toContain("is-overdue");
  });

  // @tg: verifies:: [[openspec:task-rows#Deadline mark#Planned after the deadline]]
  it("highlights a deadline before the task's date", async () => {
    const h = await boot("- [ ] Report 📅 2026-12-20 🗓️ 2026-12-18");
    expect(text(mark(h, "Report"))).toBe("Due 12/18 Fri");
    expect(mark(h, "Report")!.classList).toContain("is-warn");
  });

  // @tg: verifies:: [[openspec:task-rows#Deadline mark#Deadline-only task]]
  it("shows the mark in place of a date, with the full date as its tooltip", async () => {
    const h = await boot("- [ ] Tax return 🗓️ 2026-12-31");
    expect(h.$(".qx-meta-due", h.row("Tax return"))).toBeNull();
    expect(text(mark(h, "Tax return"))).toBe("Due 12/31 Thu");
    expect(mark(h, "Tax return")!.getAttribute("aria-label")).toBe("Deadline: 2026-12-31");
  });

  // @tg: verifies:: [[openspec:task-rows#Deadline mark#Completed task]]
  it("shows no mark on a completed task", async () => {
    const h = await boot("- [x] Report 📅 2026-12-08 🗓️ 2026-12-11 ✅ 2026-12-09", "2026-12-05", { hideDoneByView: { tasks: false, plan: false, month: false } });
    await h.click(h.$(".qx-done-head")!);
    expect(mark(h, "Report")).toBeNull();
  });
});
