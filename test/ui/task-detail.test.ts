// @vitest-environment jsdom
// UI tests for openspec/specs/task-detail/spec.md
import { describe, expect, it } from "vitest";
import type { Harness } from "./harness";
import { setup, text } from "./harness";

const ALL = { defaultSection: "list" as const };
const line = (row: HTMLElement) => row.querySelector<HTMLElement>(":scope > .sx-task-line")!;

async function open(h: Harness, title: string) {
  await h.click(line(h.row(title)));
  expect(h.detail).not.toBeNull();
  return h.detail!;
}
const d = (h: Harness) => h.detail!;
const field = <T extends HTMLElement = HTMLInputElement>(h: Harness, key: string) => h.$(`[data-focus-key="${key}"]`, d(h)) as unknown as T;

describe("task detail", () => {
  describe("opening and closing", () => {
    // @tg: verifies:: [[openspec:task-detail#Opening and closing#Close with the backdrop]]
    it("saves the note and closes when the backdrop is clicked", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: ALL });
      await open(h, "a");
      const note = field<HTMLTextAreaElement>(h, "note");
      await h.type(note, "remember");
      await h.click(h.$(".sx-drawer-backdrop")!);
      expect(h.detail).toBeNull();
      expect(h.lines("Home")).toEqual(["- [ ] a", "  > remember"]);
    });

    // @tg: verifies:: [[openspec:task-detail#Opening and closing]]
    it("opens over the board and closes with the close button, Escape, Back and a swipe to the right", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b" }, settings: ALL });
      await open(h, "a");
      expect(h.$(".sx-board")).not.toBeNull();
      await h.click(h.$("button[data-focus-key=close]", d(h))!);
      expect(h.detail).toBeNull();

      await open(h, "a");
      const title = field<HTMLTextAreaElement>(h, "title");
      title.focus();
      await h.press("Escape", {}, title); // first leaves the text field (main-view "Escape key")
      expect(h.detail).not.toBeNull();
      await h.press("Escape", {}, document.body);
      expect(h.detail).toBeNull();

      await open(h, "a");
      await h.click(h.$(".sx-mobile-back-btn", d(h))!);
      expect(h.detail).toBeNull();

      await open(h, "a");
      await h.touch(d(h), { x: 50, y: 100 }, { x: 200, y: 110 });
      expect(h.detail).toBeNull();
      await open(h, "a");
      await h.touch(d(h), { x: 50, y: 100 }, { x: 80, y: 300 }); // vertical scroll: stays open
      expect(h.detail).not.toBeNull();
    });

    // @tg: verifies:: [[openspec:task-detail#Opening and closing]]
    it("does not open in batch mode, and closes when the task disappears", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b" }, settings: ALL });
      await h.click(h.button("Batch"));
      await h.click(line(h.row("a")));
      expect(h.detail).toBeNull();
      await h.click(h.button("Exit batch"));

      await open(h, "a");
      await h.vault.externalModify("Shixu/Tasks/Home.md", "# Home\n\n- [ ] b\n");
      await h.advance(300);
      expect(h.detail).toBeNull();
    });
  });

  describe("list selector", () => {
    // @tg: verifies:: [[openspec:task-detail#List selector#Move from the drawer]]
    it("moves the task and keeps it open in the drawer", async () => {
      const h = await setup({ files: { Work: "- [ ] report", Home: "" }, settings: ALL });
      await open(h, "report");
      const sel = field<HTMLSelectElement>(h, "list");
      expect(sel.value).toBe("Work");
      await h.type(field<HTMLTextAreaElement>(h, "note"), "pending note");
      await h.change(field<HTMLSelectElement>(h, "list"), "Home");
      expect(h.lines("Work")).toEqual([]);
      expect(h.lines("Home")).toEqual(["- [ ] report", "  > pending note"]);
      expect(h.detail).not.toBeNull();
      expect(field<HTMLSelectElement>(h, "list").value).toBe("Home");
      expect((field<HTMLTextAreaElement>(h, "title")).value).toBe("report");
      expect(h.notices.at(-1)).toContain("Home");
    });

    // @tg: verifies:: [[openspec:task-detail#List selector]]
    it("shows the list pill in the list's color with its icon", async () => {
      const h = await setup({ files: { Work: "- [ ] report" }, settings: { ...ALL, listColors: { Work: "red" }, listIcons: { Work: "briefcase" } } });
      await open(h, "report");
      const pill = h.$(".sx-detail-listpill", d(h))!;
      expect(pill.classList).toContain("c-red");
      expect(h.$(".sx-list-ic", pill)!.getAttribute("data-icon")).toBe("briefcase");
    });
  });

  describe("title and note", () => {
    // @tg: verifies:: [[openspec:task-detail#Title and note#Note lines]]
    it("saves each non-empty note line as one note line", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: ALL });
      await open(h, "a");
      await h.type(field<HTMLTextAreaElement>(h, "note"), "first\n\nsecond");
      await h.advance(600);
      expect(h.lines("Home")).toEqual(["- [ ] a", "  > first", "  > second"]);
    });

    // @tg: verifies:: [[openspec:task-detail#Title and note]]
    it("turns line breaks in the title into spaces, saves it on leaving and reverts an empty title", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: ALL });
      await open(h, "a");
      const title = field<HTMLTextAreaElement>(h, "title");
      await h.type(title, "two\nlines");
      expect(title.value).toBe("two lines");
      expect(h.lines("Home")).toEqual(["- [ ] a"]);
      title.dispatchEvent(new Event("change"));
      await h.blur(title);
      expect(h.lines("Home")).toEqual(["- [ ] two lines"]);

      const t2 = field<HTMLTextAreaElement>(h, "title");
      await h.change(t2, "   ");
      expect(field<HTMLTextAreaElement>(h, "title").value).toBe("two lines");
      expect(h.lines("Home")).toEqual(["- [ ] two lines"]);
    });

    // @tg: verifies:: [[openspec:task-detail#Title and note]]
    it("saves the note 600 ms after typing stops, or when leaving it", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b" }, settings: ALL });
      await open(h, "a");
      await h.type(field<HTMLTextAreaElement>(h, "note"), "x");
      await h.advance(500);
      expect(h.lines("Home")).toEqual(["- [ ] a", "- [ ] b"]);
      await h.advance(100);
      expect(h.lines("Home")).toEqual(["- [ ] a", "  > x", "- [ ] b"]);

      await open(h, "b");
      const note = field<HTMLTextAreaElement>(h, "note");
      await h.type(note, "y");
      await h.blur(note);
      expect(h.lines("Home")).toEqual(["- [ ] a", "  > x", "- [ ] b", "  > y"]);
    });
  });

  describe("subtasks", () => {
    // @tg: verifies:: [[openspec:task-detail#Subtasks in the drawer#Add several subtasks]]
    it("adds subtasks on Enter and keeps the focus in the input", async () => {
      const h = await setup({ files: { Home: "- [ ] Paint room" }, settings: ALL });
      await open(h, "Paint room");
      let inp = field(h, "sub-add");
      await h.type(inp, "Buy paint");
      await h.press("Enter", {}, inp);
      inp = field(h, "sub-add");
      expect(document.activeElement).toBe(inp);
      await h.type(inp, "Paint wall");
      await h.press("Enter", {}, inp);
      expect(h.lines("Home")).toEqual(["- [ ] Paint room", "  - [ ] Buy paint", "  - [ ] Paint wall"]);
      expect(document.activeElement).toBe(field(h, "sub-add"));
      expect(field(h, "sub-add").value).toBe("");
    });

    // @tg: verifies:: [[openspec:task-detail#Subtasks in the drawer]]
    it("completes, renames and deletes subtasks, hides completed ones behind a toggle and counts them", async () => {
      const h = await setup({ files: { Home: "- [ ] p\n  - [ ] s1\n  - [x] s2 ✅ 2026-12-01\n  - [ ] s3" }, settings: ALL });
      await open(h, "p");
      expect(text(h.$(".sx-detail-subhead", d(h)))).toContain("1/3");
      const subTitles = () => h.$$(".sx-subtask input[type=text]", d(h)).map((i) => (i as HTMLInputElement).value);
      expect(subTitles()).toEqual(["s1", "s3"]);
      expect(text(h.$(".sx-sub-done-toggle", d(h)))).toBe("Completed subtasks (1)");
      await h.click(h.$(".sx-sub-done-toggle", d(h))!);
      expect(subTitles()).toEqual(["s1", "s3", "s2"]);

      await h.toggle(h.$$(".sx-subtask input[type=checkbox]", d(h))[0] as HTMLInputElement);
      expect(h.lines("Home")[1]).toBe("  - [x] s1 ✅ 2026-12-05");

      const s3 = h.$$(".sx-subtask input[type=text]", d(h)).find((i) => (i as HTMLInputElement).value === "s3") as HTMLInputElement;
      await h.change(s3, "renamed");
      const renamed = h.$$(".sx-subtask input[type=text]", d(h)).find((i) => (i as HTMLInputElement).value === "renamed") as HTMLInputElement;
      await h.change(renamed, "");
      expect(h.lines("Home")).toContain("  - [ ] renamed");

      const row = h.$$(".sx-subtask", d(h)).find((r) => (r.querySelector("input[type=text]") as HTMLInputElement).value === "renamed")!;
      await h.click(h.byText("button", "×", row));
      expect(h.lines("Home").some((l) => l.includes("renamed"))).toBe(false);
    });
  });

  describe("dates, time and repeat", () => {
    // @tg: verifies:: [[openspec:task-detail#Dates, time and repeat#Start date on an undated task]]
    it("sets the date to the start date on an undated task", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: ALL });
      await open(h, "a");
      await h.change(field(h, "start"), "2026-12-08");
      expect(h.lines("Home")).toEqual(["- [ ] a 🛫 2026-12-08 📅 2026-12-08"]);
    });

    // @tg: verifies:: [[openspec:task-detail#Dates, time and repeat]]
    it("shows the inputs with captions and N days for multi-day tasks", async () => {
      const h = await setup({ files: { Home: "- [ ] trip 🛫 2026-12-06 📅 2026-12-08 ⏰ 07:30 🔁 every month" }, settings: ALL });
      await open(h, "trip");
      // The caption reads "Start date (optional, multi-day)" rather than the spec's "(optional, for multi-day)"
      expect(text(d(h))).toContain("Start date (optional, multi-day)");
      expect(field(h, "start").title).toBe("Start date (optional, for multi-day tasks)");
      expect(field(h, "start").value).toBe("2026-12-06");
      expect(field(h, "due").value).toBe("2026-12-08");
      expect(field(h, "time").value).toBe("07:30");
      expect(field<HTMLSelectElement>(h, "repeat").value).toBe("every month");
      expect(text(h.$(".sx-add-span-badge", d(h)))).toBe("3 days");
    });
  });

  describe("saving date and time inputs", () => {
    // @tg: verifies:: [[openspec:task-detail#Saving date and time inputs#Typing a date]]
    it("saves only the complete date, once, when the input is left", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: ALL });
      await open(h, "a");
      const due = field(h, "due");
      due.focus();
      const writes = h.vault.writes.length;
      for (const partial of ["0002-01-01", "0020-01-01", "0202-01-01", "2026-01-01", "2026-12-01", "2026-12-09"]) {
        await h.change(due, partial);
      }
      expect(h.vault.writes.length).toBe(writes);
      await h.press("Tab", {}, due);
      await h.blur(due);
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-09"]);
      expect(h.vault.writes.length).toBe(writes + 1);
    });

    // @tg: verifies:: [[openspec:task-detail#Saving date and time inputs]]
    it("saves the repeat selector immediately and a focused time input when the drawer closes", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05" }, settings: ALL });
      await open(h, "a");
      await h.change(field<HTMLSelectElement>(h, "repeat"), "every week");
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-05 🔁 every week"]);
      const time = field(h, "time");
      time.focus();
      await h.change(time, "18:00");
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-05 🔁 every week"]);
      await h.click(h.$(".sx-drawer-backdrop")!);
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-05 ⏰ 18:00 🔁 every week"]);
    });
  });

  describe("quick date buttons", () => {
    const quick = (h: Harness) => h.$$(".sx-detail-quick button", d(h));

    // @tg: verifies:: [[openspec:task-detail#Quick date buttons#Clear dates]]
    it("removes start date and date with Clear", async () => {
      const h = await setup({ files: { Home: "- [ ] trip 🛫 2026-12-06 📅 2026-12-08" }, settings: ALL });
      await open(h, "trip");
      await h.click(h.byText(".sx-detail-quick button", "Clear", d(h)));
      expect(h.lines("Home")).toEqual(["- [ ] trip"]);
      expect(h.queryByText(".sx-detail-quick button", "Clear", d(h))).toBeNull();
    });

    // @tg: verifies:: [[openspec:task-detail#Quick date buttons]]
    it("offers Today, Tomorrow, Weekend, Next week, Next month and Clear for open tasks only", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2027-01-31\n- [ ] b\n- [x] c ✅ 2026-12-01" }, settings: { ...ALL, hideDoneByView: { tasks: false, plan: true, month: false } } });
      await open(h, "b");
      expect(quick(h).map(text)).toEqual(["Today", "Tomorrow", "Weekend", "Next week", "Next month"]);
      await h.click(h.byText(".sx-detail-quick button", "Next week", d(h)));
      expect(h.lines("Home")[1]).toBe("- [ ] b 📅 2026-12-12");
      await h.click(h.byText(".sx-detail-quick button", "Tomorrow", d(h)));
      expect(h.lines("Home")[1]).toBe("- [ ] b 📅 2026-12-06");
      await open(h, "a");
      expect(quick(h).map(text)).toEqual(["Today", "Tomorrow", "Weekend", "Next week", "Next month", "Clear"]);
      await h.click(h.byText(".sx-detail-quick button", "Today", d(h)));
      expect(h.lines("Home")[0]).toBe("- [ ] a 📅 2026-12-05");
      await h.click(h.$(".sx-done-head")!);
      await open(h, "c");
      expect(quick(h)).toHaveLength(0);
    });

    // @tg: verifies:: [[openspec:task-detail#Quick date buttons]]
    it("moves to the coming Saturday with Weekend", async () => {
      const h = await setup({ files: { Home: "- [ ] fri\n- [ ] sat" }, settings: ALL, now: "2026-12-04T10:00" });
      await open(h, "fri");
      await h.click(h.byText(".sx-detail-quick button", "Weekend", d(h)));
      expect(h.lines("Home")[0]).toBe("- [ ] fri 📅 2026-12-05");
    });

    // Fails on the current implementation: on a Saturday, "Weekend" adds `0 || 6` days and picks the
    // next Friday instead of a Saturday.
    // @tg: verifies:: [[openspec:task-detail#Quick date buttons]]
    it("picks a Saturday with Weekend when today is a Saturday", async () => {
      const s = await setup({ files: { Home: "- [ ] sat" }, settings: ALL }); // Saturday 2026-12-05
      await open(s, "sat");
      await s.click(s.byText(".sx-detail-quick button", "Weekend", d(s)));
      expect(s.lines("Home")[0]).toBe("- [ ] sat 📅 2026-12-12");
    });

    // @tg: verifies:: [[openspec:task-detail#Quick date buttons]]
    it("moves to the same day next month, clamped to the month's last day", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: ALL, now: "2027-01-31T10:00" });
      await open(h, "a");
      await h.click(h.byText(".sx-detail-quick button", "Next month", d(h)));
      expect(h.lines("Home")[0]).toBe("- [ ] a 📅 2027-02-28");
    });

    // Fails on the current implementation: TaskDetail never adds the quick buttons to the array it
    // passes to ToolbarGroup.init, so every button is its own Tab stop and the arrow keys do nothing.
    // @tg: verifies:: [[openspec:task-detail#Quick date buttons]]
    it("forms one Tab stop navigable with the arrow keys, Home and End", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-09" }, settings: ALL });
      await open(h, "a");
      expect(quick(h).filter((b) => b.tabIndex === 0)).toHaveLength(1);
      quick(h)[0].focus();
      await h.press("ArrowRight", {}, quick(h)[0]);
      expect(document.activeElement).toBe(quick(h)[1]);
      await h.press("End", {}, quick(h)[1]);
      expect(document.activeElement).toBe(quick(h)[5]);
      await h.press("Home", {}, quick(h)[5]);
      expect(document.activeElement).toBe(quick(h)[0]);
    });

  });

  describe("priority and postponed badge", () => {
    // @tg: verifies:: [[openspec:task-detail#Priority and postponed badge#Keyboard choice]]
    it("makes the task important and not urgent with the key 2", async () => {
      const h = await setup({ files: { Home: "- [ ] a [urgent::yes]" }, settings: ALL });
      await open(h, "a");
      const pills = h.$$(".sx-pri-pill", d(h));
      pills[2].focus();
      await h.press("2", {}, pills[2]);
      expect(h.lines("Home")).toEqual(["- [ ] a [important::yes]"]);
      expect(h.$(".sx-pri-pill.is-active, .sx-pri-pill[aria-checked=true]", d(h))!.textContent).toContain("Important");
    });

    // @tg: verifies:: [[openspec:task-detail#Priority and postponed badge]]
    it("shows four pills with the current one selected, saves a click, selects Normal with 0 and shows the postponed badge", async () => {
      const h = await setup({ files: { Home: "- [ ] a 📅 2026-12-05 [important::yes] [urgent::yes] [postponed::3]" }, settings: ALL });
      await open(h, "a");
      const labels = h.$$(".sx-pri-pill .sx-pill-label", d(h)).map(text);
      expect(labels).toEqual(["Important & urgent", "Important", "Urgent", "Normal"]);
      expect(h.$$(".sx-pri-pill", d(h))[0].getAttribute("aria-checked")).toBe("true");
      expect(text(h.$(".sx-detail-od-badge", d(h)))).toBe("Postponed 3 days");
      await h.click(h.$$(".sx-pri-pill", d(h))[2]);
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-05 [urgent::yes] [postponed::3]"]);
      const p = h.$$(".sx-pri-pill", d(h))[2];
      p.focus();
      await h.press("0", {}, p);
      expect(h.lines("Home")).toEqual(["- [ ] a 📅 2026-12-05 [postponed::3]"]);
    });
  });

  describe("tags", () => {
    // @tg: verifies:: [[openspec:task-detail#Tags in the drawer#Invalid tag]]
    it("shows a notice for an invalid tag and does not add it", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: ALL });
      await open(h, "a");
      const inp = field(h, "tag-input");
      inp.value = "123";
      await h.press("Enter", {}, inp);
      expect(h.notices.at(-1)).toMatch(/^A tag cannot consist of digits only or contain punctuation/);
      expect(h.lines("Home")).toEqual(["- [ ] a"]);
    });

    // @tg: verifies:: [[openspec:task-detail#Tags in the drawer]]
    it("adds a tag without # and whitespace, ignores duplicates and removes tags with ×", async () => {
      const h = await setup({ files: { Home: "- [ ] a #old" }, settings: ALL });
      await open(h, "a");
      let inp = field(h, "tag-input");
      inp.value = " #new ";
      await h.press("Enter", {}, inp);
      expect(h.lines("Home")).toEqual(["- [ ] a #old #new"]);
      inp = field(h, "tag-input");
      inp.value = "old";
      await h.press("Enter", {}, inp);
      expect(h.lines("Home")).toEqual(["- [ ] a #old #new"]);
      expect(h.$$(".sx-detail-tag-pill", d(h)).map((p) => text(p.querySelector("span")))).toEqual(["#old", "#new"]);
      await h.click(h.$(".sx-detail-tag-pill .sx-tag-rm", d(h))!);
      expect(h.lines("Home")).toEqual(["- [ ] a #new"]);
    });
  });

  describe("tag suggestions", () => {
    const suggestions = () => [...document.querySelectorAll(".suggestion-container .suggestion-item")].map((e) => text(e));

    // @tg: verifies:: [[openspec:task-detail#Tag suggestions#Suggest by prefix]]
    it("suggests prefix matches before other matches", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] x #homework #walk #work" }, settings: ALL });
      await open(h, "a");
      await h.type(field(h, "tag-input"), "w");
      const s = suggestions();
      expect(s.indexOf("#homework")).toBeGreaterThan(Math.max(s.indexOf("#work"), s.indexOf("#walk")));
      expect(s).toHaveLength(3);
    });

    // @tg: verifies:: [[openspec:task-detail#Tag suggestions]]
    it("lists all other tags for #, adds a picked suggestion and keeps Enter and Escape in the list", async () => {
      const h = await setup({ files: { Home: "- [ ] a #mine\n- [ ] x #mine #one #two" }, settings: ALL });
      await open(h, "a");
      const inp = field(h, "tag-input");
      await h.type(inp, "#");
      expect(suggestions().sort()).toEqual(["#one", "#two"]);
      await h.press("Escape", {}, inp);
      expect(h.detail).not.toBeNull();
      expect(document.querySelector(".suggestion-container")).toBeNull();

      await h.type(field(h, "tag-input"), "tw");
      await h.press("Enter", {}, field(h, "tag-input"));
      expect(h.lines("Home")[0]).toBe("- [ ] a #mine #two");
      expect(h.detail).not.toBeNull();
    });
  });

  describe("keyboard saving", () => {
    // @tg: verifies:: [[openspec:task-detail#Keyboard saving#Save and complete]]
    it("saves the title, completes the task and closes with Ctrl+Shift+Enter", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: ALL });
      await open(h, "a");
      const title = field<HTMLTextAreaElement>(h, "title");
      await h.type(title, "edited");
      await h.press("Enter", { ctrl: true, shift: true }, title);
      expect(h.lines("Home")).toEqual(["- [x] edited ✅ 2026-12-05"]);
      expect(h.detail).toBeNull();
    });

    // @tg: verifies:: [[openspec:task-detail#Keyboard saving]]
    it("saves and closes on Enter in the title or a date input, but not in the subtask or tag input, and with Ctrl+Enter in the note", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b #t1\n- [ ] c" }, settings: ALL });
      await open(h, "a");
      let title = field<HTMLTextAreaElement>(h, "title");
      await h.type(title, "a2");
      await h.press("Enter", {}, title);
      expect(h.detail).toBeNull();
      expect(h.lines("Home")[0]).toBe("- [ ] a2");

      await open(h, "c");
      const due = field(h, "due");
      due.focus();
      await h.change(due, "2026-12-09");
      await h.press("Enter", {}, due);
      expect(h.detail).toBeNull();
      expect(h.lines("Home")[2]).toBe("- [ ] c 📅 2026-12-09");

      await open(h, "c");
      await h.type(field(h, "sub-add"), "sub");
      await h.press("Enter", {}, field(h, "sub-add"));
      expect(h.detail).not.toBeNull();
      const tag = field(h, "tag-input");
      tag.value = "zz";
      await h.press("Enter", {}, tag);
      expect(h.detail).not.toBeNull();

      const note = field<HTMLTextAreaElement>(h, "note");
      await h.type(note, "n");
      await h.press("Enter", { ctrl: true }, note);
      expect(h.detail).toBeNull();
      expect(h.lines("Home").slice(2)).toEqual(["- [ ] c #zz 📅 2026-12-09", "  > n", "  - [ ] sub"]);

      // also while the tag suggestions are open
      await open(h, "a2");
      title = field<HTMLTextAreaElement>(h, "title");
      await h.type(field(h, "tag-input"), "t");
      expect(document.querySelector(".suggestion-container")).not.toBeNull();
      await h.press("Enter", { ctrl: true, shift: true }, field(h, "tag-input"));
      expect(h.detail).toBeNull();
      expect(h.lines("Home")[0]).toBe("- [x] a2 ✅ 2026-12-05");
    });
  });

  describe("drawer footer", () => {
    // @tg: verifies:: [[openspec:task-detail#Drawer footer#Mark failed]]
    it("saves the task as failed and shows Reopen", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: { ...ALL, hideDoneByView: { tasks: false, plan: true, month: false } } });
      await open(h, "a");
      await h.click(h.button("Failed", d(h)));
      expect(h.lines("Home")).toEqual(["- [-] a ❌ 2026-12-05"]);
      expect(h.$$(".sx-detail-btns button", d(h)).map(text)).toEqual(["Reopen", "Open file", "Delete"]);
    });

    // @tg: verifies:: [[openspec:task-detail#Drawer footer]]
    it("completes, opens the file after saving and deletes without confirmation", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b" }, settings: ALL });
      await open(h, "a");
      expect(h.$$(".sx-detail-btns button", d(h)).map(text)).toEqual(["Complete", "Failed", "Open file", "Delete"]);
      await h.type(field<HTMLTextAreaElement>(h, "note"), "saved first");
      await h.click(h.button("Open file", d(h)));
      expect(h.lines("Home")).toEqual(["- [ ] a", "  > saved first", "- [ ] b"]);
      expect((h.app.workspace.activeLeaf!.view as unknown as { file: { path: string } }).file.path).toBe("Shixu/Tasks/Home.md");

      await h.openView();
      await open(h, "b");
      await h.click(h.button("Delete", d(h)));
      expect(h.modals).toHaveLength(0);
      expect(h.detail).toBeNull();
      expect(h.lines("Home")).toEqual(["- [ ] a", "  > saved first"]);
    });
  });
});
