// @vitest-environment jsdom
// UI tests for openspec/specs/sidebar/spec.md
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Platform } from "obsidian";
import { Harness, settle, setup, text } from "./harness";
import { setViewWidth } from "./dom";
import { activityButton } from "./history";

/** Text of an entry's count badge, or null */
const badge = (el: HTMLElement) => el.querySelector(".qx-rail-badge")?.textContent ?? null;
/** List selector of the open "New task" dialog */
const listField = (h: Harness) => h.modal.contentEl.querySelector(".qx-field-list") as HTMLInputElement;
/** Label of a sidebar entry */
const label = (el: Element) => el.querySelector(".qx-rail-label")?.textContent ?? "";
/** Labels of the entries in "My lists" and in "Tags" */
const lists = (h: Harness) => h.$$(".qx-rail-lists .qx-rail-item").map(label);
const tags = (h: Harness) => h.$$(".qx-rail-tags .qx-rail-item").map(label);
/** Entry of a list in "My lists" (not its copy in "My favorites") */
const listItem = (h: Harness, name: string) => h.$(`.qx-rail-lists [data-rail-key="lists:list:${name}"]`)!;
/** Search button and filter box of a group ("My lists" or "Tags") */
const searchToggle = (h: Harness, group: string) => h.byText(".qx-rail-group-row", group).querySelector(".qx-rail-search-toggle")!;
const searchInput = (h: Harness, key: "lists" | "tags") => h.$(`.qx-rail-search[data-rail-search='${key}'] input`) as HTMLInputElement | null;

describe("sidebar", () => {
  describe("header", () => {
    // @tg: verifies:: [[openspec:sidebar#Sidebar header#Quick add from the sidebar]]
    it("opens the New task dialog from the + next to the plugin's name", async () => {
      const h = await setup({ files: { Home: "- [ ] a", Work: "- [ ] b" } });
      expect(text(h.$(".qx-logo"))).toBe("Quiet Tasks");
      await h.click(h.$(".qx-logo-add")!);
      expect(h.modal.titleEl.textContent).toBe("New task");
    });

    // @tg: verifies:: [[openspec:sidebar#Sidebar header]]
    it("presets the shown list", async () => {
      const h = await setup({ files: { Home: "- [ ] a", Work: "- [ ] b" } });
      await h.click(h.railItem("Work"));
      await h.click(h.$(".qx-logo-add")!);
      expect((h.modal.contentEl.querySelector(".qx-field-list") as HTMLInputElement).value).toBe("Work");
    });

    // @tg: verifies:: [[openspec:sidebar#Sidebar header#Preset with the shown list]]
    it("opens the New task dialog with the shown list Home", async () => {
      const h = await setup({ files: { Inbox: "", Home: "- [ ] a" } });
      await h.click(h.railItem("Home"));
      await h.click(h.$(".qx-logo-add")!);
      expect(h.modal.titleEl.textContent).toBe("New task");
      expect(listField(h).value).toBe("Home");
    });

    // @tg: verifies:: [[openspec:sidebar#Sidebar header#Preset with the last list]]
    it("opens the New task dialog with the list of the previous new task when no list is shown", async () => {
      const h = await setup({ files: { Inbox: "", Errands: "" }, settings: { listOrder: ["Inbox", "Errands"] } });
      await h.click(h.railItem("Matrix"));
      await h.click(h.$(".qx-logo-add")!);
      expect(listField(h).value).toBe("Inbox");
      await h.change(listField(h), "Errands");
      await h.type(h.modal.contentEl.querySelector(".qx-add-title-inp") as HTMLInputElement, "milk");
      await h.click(h.button("Create task", h.modal.contentEl));
      expect(h.lines("Errands")).toEqual(["- [ ] milk"]);
      expect(h.modals).toHaveLength(0);

      await h.click(h.$(".qx-logo-add")!);
      expect(h.modal.titleEl.textContent).toBe("New task");
      expect(listField(h).value).toBe("Errands");
    });
  });

  describe("section entries", () => {
    // @tg: verifies:: [[openspec:sidebar#Section entries and counts#Switch section]]
    it("shows the clicked section and marks its entry active", async () => {
      const h = await setup();
      expect(h.railItem("My day").classList).toContain("is-active");
      await h.click(h.railItem("Matrix"));
      expect(h.$(".qx-quad-grid")).not.toBeNull();
      expect(h.railItem("Matrix").classList).toContain("is-active");
      expect(h.$$(".qx-rail .qx-rail-item.is-active")).toHaveLength(1);
    });

    // @tg: verifies:: [[openspec:sidebar#Section entries and counts#Group headings]]
    it("lists the sections under the headings Tasks, Notes, Planning and Insights", async () => {
      const h = await setup();
      const groups: Record<string, string[]> = {};
      let group = "";
      for (const el of h.$$(".qx-rail > *")) {
        if (el.classList.contains("qx-rail-group-row")) break; // "My favorites" and the groups below it
        if (el.classList.contains("qx-rail-group")) groups[(group = text(el))] = [];
        else if (el.classList.contains("qx-rail-item")) groups[group].push(label(el));
      }
      expect(groups).toEqual({
        Tasks: ["All", "Matrix", "Schedule", "Unscheduled", "Recurring", "Waiting for"],
        Notes: ["Memos"],
        Planning: ["My day", "My week", "My month"],
        Insights: ["Statistics", "Goals"],
      });
    });
  });

  describe("section counts", () => {
    // @tg: verifies:: [[openspec:sidebar#Section counts#Count of My day]]
    it("counts open tasks on today and overdue ones in My day", async () => {
      const h = await setup({
        files: {
          Home: [
            "- [ ] one 📅 2026-12-05",
            "- [ ] two 📅 2026-12-05",
            "- [ ] overdue 📅 2026-12-01",
            "- [x] done 📅 2026-12-05 ✅ 2026-12-05",
            "- [ ] tomorrow 📅 2026-12-06",
          ].join("\n"),
        },
        settings: { autoPostpone: false },
      });
      expect(badge(h.railItem("My day"))).toBe("3");
    });

    // @tg: verifies:: [[openspec:sidebar#Section counts]]
    it("counts open top-level tasks per section and hides zero counts", async () => {
      const h = await setup({
        files: {
          Home: [
            "- [ ] undated",
            "  - [ ] subtask",
            "- [ ] important 📅 2026-12-09 [important::yes]",
            "- [ ] urgent timed today 📅 2026-12-05 ⏰ 09:00 [urgent::yes]",
            "- [ ] daily 📅 2026-12-07 🔁 every day",
            "- [ ] starts later 🛫 2026-12-20",
            "- [x] done 📅 2026-12-05 ✅ 2026-12-05 [important::yes]",
          ].join("\n"),
          "Projects/Memos/a.md": "memo",
          "Projects/Memos/Ideas/b.md": "memo",
        },
      });
      expect(badge(h.railItem("All"))).toBe("5");
      expect(badge(h.railItem("Matrix"))).toBe("2");
      expect(badge(h.railItem("Schedule"))).toBe("1");
      expect(badge(h.railItem("Unscheduled"))).toBe("1");
      expect(badge(h.railItem("My day"))).toBe("1");
      expect(badge(h.railItem("Recurring"))).toBe("1");
      expect(badge(h.railItem("Memos"))).toBe("2");
      for (const s of ["My week", "My month", "Statistics"]) expect(badge(h.railItem(s)), s).toBeNull();

      const empty = await setup({ files: { Home: "- [x] done ✅ 2026-12-01" } });
      expect(badge(empty.railItem("All"))).toBeNull();
    });

    // @tg: verifies:: [[openspec:sidebar#Section counts#Counts of the task sections]]
    it("counts the open top-level tasks of All, Matrix, Schedule, Unscheduled and Recurring", async () => {
      const h = await setup({
        now: "2026-12-18T10:00",
        files: {
          Home: [
            "- [ ] A [important::yes]",
            "- [ ] B 📅 2026-12-18 ⏰ 09:00",
            "- [ ] C 📅 2026-12-20 🔁 every week",
            "- [ ] D 🛫 2026-12-22",
            "- [x] E ✅ 2026-12-17",
          ].join("\n"),
        },
      });
      const counts = Object.fromEntries(["All", "Matrix", "Schedule", "Unscheduled", "Recurring"].map((s) => [s, badge(h.railItem(s))]));
      expect(counts).toEqual({ All: "4", Matrix: "1", Schedule: "1", Unscheduled: "1", Recurring: "1" });
    });

    // @tg: verifies:: [[openspec:sidebar#Section counts#Overdue tasks in the count of Schedule]]
    it("counts overdue tasks with a time for Schedule, as the board shows them", async () => {
      const h = await setup({
        now: "2026-12-18T10:00",
        files: { Home: ["- [ ] late 📅 2026-12-16 ⏰ 09:00", "- [ ] now 📅 2026-12-18 ⏰ 11:00", "- [ ] untimed 📅 2026-12-16", "- [ ] free #off 📅 2026-12-16 ⏰ 12:00"].join("\n") },
        settings: { autoPostpone: false, dayOffTag: "off", defaultSection: "schedule" },
      });
      expect(badge(h.railItem("Schedule"))).toBe("2");
      expect(h.$$(".qx-tl-event .qx-tl-title").map((e) => text(e))).toEqual(["late", "now"]);
    });

    // @tg: verifies:: [[openspec:sidebar#Section counts#Subtasks are not counted]]
    it("counts a task with two open subtasks once in All", async () => {
      const h = await setup({ files: { Home: "- [ ] parent\n  - [ ] sub 1\n  - [ ] sub 2" } });
      expect(badge(h.railItem("All"))).toBe("1");
    });

    // @tg: verifies:: [[openspec:sidebar#Section counts#Memo count]]
    it("counts the memos of the memo folder", async () => {
      const h = await setup({ files: Object.fromEntries(["a", "b", "c", "Ideas/d", "Ideas/e"].map((n) => [`Projects/Memos/${n}.md`, "memo"])) });
      expect(badge(h.railItem("Memos"))).toBe("5");
    });

    // @tg: verifies:: [[openspec:sidebar#Section counts#Zero hidden]]
    it("shows no badge on Recurring when no open task repeats", async () => {
      const h = await setup({ files: { Home: "- [ ] once 📅 2026-12-07\n- [x] done 📅 2026-12-01 🔁 every day ✅ 2026-12-01" } });
      expect(badge(h.railItem("All"))).toBe("1");
      expect(h.railItem("Recurring").querySelector(".qx-rail-badge")).toBeNull();
    });

    // @tg: verifies:: [[openspec:sidebar#Section counts#Sections without a count]]
    it("never shows a badge on My week, My month, Statistics and Activity", async () => {
      const h = await setup({
        files: { Home: ["- [ ] today 📅 2026-12-05", "- [ ] this week 📅 2026-12-06", "- [ ] this month 📅 2026-12-20", "- [x] done 📅 2026-12-05 ✅ 2026-12-05"].join("\n") },
      });
      expect(badge(h.railItem("My day"))).toBe("1");
      for (const s of ["My week", "My month", "Statistics"]) expect(h.railItem(s).querySelector(".qx-rail-badge"), s).toBeNull();
      expect(text(activityButton(h))).toBe("");
    });
  });

  describe("my lists", () => {
    // @tg: verifies:: [[openspec:sidebar#My lists#Open a list]]
    it("shows the clicked list and marks its entry active", async () => {
      const h = await setup({ files: { Home: "- [ ] dishes", Work: "- [ ] report" } });
      await h.click(h.railItem("Home"));
      expect(h.titles()).toEqual(["dishes"]);
      expect(h.railItem("Home").classList).toContain("is-active");
      expect(h.railItem("Work").classList).not.toContain("is-active");
    });

    // @tg: verifies:: [[openspec:sidebar#My lists]]
    it("shows icon in the list's color, name, open count, pin and ⋯ buttons; icon, right-click and ⋯ open dialogs and menus", async () => {
      const h = await setup({ files: { Home: "- [ ] a\n- [ ] b\n- [x] c ✅ 2026-12-01", Work: "" }, settings: { listColors: { Home: "teal" } } });
      const home = h.railItem("Home");
      const ic = home.querySelector(".qx-list-ic")!;
      expect(ic.classList).toContain("c-teal");
      expect(ic.getAttribute("data-icon")).toBe("home");
      expect(badge(home)).toBe("2");
      expect(badge(h.railItem("Work"))).toBeNull();
      expect(home.querySelector(".qx-rail-pin")).not.toBeNull();
      expect(home.querySelector(".qx-rail-more")).not.toBeNull();

      await h.click(ic);
      expect(h.modal.titleEl.textContent).toBe("Edit list");
      h.modal.close();
      expect(h.$(".qx-title")?.textContent).toBe("My day"); // the icon click doesn't open the list

      await h.contextmenu(home);
      expect(h.menu.titles()).toContain("Edit list");
      await h.click(h.railItem("Home").querySelector(".qx-rail-more")!);
      expect(h.menu.titles()).toContain("Delete list");

      // The group header has buttons for search, tree display, the sort order and "New list"
      const head = h.byText(".qx-rail-group-row", "My lists");
      expect(h.$$("button", head).map((b) => b.getAttribute("aria-label"))).toEqual(["Collapse", "Search", "View as tree", "Order: manual. Click to sort by name", "New list"]);
    });

    // @tg: verifies:: [[openspec:sidebar#My lists]]
    it("reorders lists by dragging and moves tasks dropped on a list", async () => {
      const h = await setup({ files: { A: "- [ ] a1", B: "- [ ] b1", C: "- [ ] c1" } });
      await h.drag(h.railItem("C"), h.railItem("A"));
      expect(h.railLabels(".qx-rail-lists .qx-rail-item")).toEqual(["C", "A", "B"]);

      await h.click(h.railItem("All"));
      await h.drag(h.row("a1"), h.railItem("B"));
      expect(h.lines("B")).toEqual(["- [ ] b1", "- [ ] a1"]);
      expect(h.lines("A")).toEqual([]);
    });

    // @tg: verifies:: [[openspec:sidebar#My lists]]
    it("highlights a list while a task is dragged over it", async () => {
      const h = await setup({ files: { A: "- [ ] a1", B: "" } });
      await h.click(h.railItem("A"));
      const finish = await h.dragOver(h.row("a1"), h.railItem("B"));
      expect(h.railItem("B").classList).toContain("is-drag-over");
      await finish();
    });

    // @tg: verifies:: [[openspec:sidebar#My lists#List entry]]
    it("shows the list's icon in its color, its name and its open count; pin and ⋯ appear on hover", async () => {
      const h = await setup({
        files: { Work: "- [ ] a\n- [ ] b\n- [ ] c\n  - [ ] sub\n- [x] done ✅ 2026-12-01" },
        settings: { listColors: { Work: "red" }, listIcons: { Work: "briefcase" } },
        width: 1200,
      });
      const work = listItem(h, "Work");
      const ic = work.querySelector(".qx-list-ic")!;
      expect(ic.classList).toContain("c-red");
      expect(ic.getAttribute("data-icon")).toBe("briefcase");
      expect(label(work)).toBe("Work");
      expect(badge(work)).toBe("3");
      // jsdom has no :hover; the buttons are hidden until the entry is hovered or has the focus
      const pin = work.querySelector<HTMLElement>(".qx-rail-pin")!;
      const more = work.querySelector<HTMLElement>(".qx-rail-more")!;
      expect(getComputedStyle(pin).display).toBe("none");
      expect(getComputedStyle(more).visibility).toBe("hidden");
      more.focus();
      expect(getComputedStyle(pin).display).not.toBe("none");
      expect(getComputedStyle(more).visibility).toBe("visible");
    });

    // @tg: verifies:: [[openspec:sidebar#My lists#Pinned entry shows its pin]]
    it("shows the pin of a pinned list without hovering", async () => {
      const h = await setup({ files: { Work: "", Home: "" }, settings: { pinnedLists: ["Work"] }, width: 1200 });
      const work = listItem(h, "Work");
      expect(work.classList).toContain("is-pinned");
      expect(getComputedStyle(work.querySelector(".qx-rail-pin")!).display).not.toBe("none");
      expect(getComputedStyle(listItem(h, "Home").querySelector(".qx-rail-pin")!).display).toBe("none");
    });

    // @tg: verifies:: [[openspec:sidebar#My lists#Icon opens Edit list]]
    it("opens Edit list for Work when its icon is clicked", async () => {
      const h = await setup({ files: { Home: "", Work: "" } });
      await h.click(listItem(h, "Work").querySelector(".qx-list-ic")!);
      expect(h.modal.titleEl.textContent).toBe("Edit list");
      expect(h.modal.contentEl.textContent).toContain("Work");
      expect(h.ctx.section).not.toBe("single-list");
    });

    // @tg: verifies:: [[openspec:sidebar#My lists#List menu]]
    it("opens the list menu of Work on right-click and from its ⋯ button", async () => {
      const h = await setup({ files: { Home: "", Work: "" } });
      await h.contextmenu(listItem(h, "Work"));
      const items = h.menu.titles();
      expect(items).toEqual(expect.arrayContaining(["New task", "Edit list", "Delete list"]));
      await h.click(listItem(h, "Work").querySelector(".qx-rail-more")!);
      expect(h.menu.titles()).toEqual(items);
      // the menu acts on Work
      await h.chooseMenu("New task");
      expect(listField(h).value).toBe("Work");
    });

    // @tg: verifies:: [[openspec:sidebar#My lists#Reorder lists]]
    it("moves Home before Inbox when dragged onto it, also in All", async () => {
      const h = await setup({ files: { Inbox: "- [ ] i", Work: "- [ ] w", Home: "- [ ] h" }, settings: { listOrder: ["Inbox", "Work", "Home"] } });
      await h.drag(listItem(h, "Home"), listItem(h, "Inbox"));
      expect(lists(h)).toEqual(["Home", "Inbox", "Work"]);
      expect(h.saved.listOrder).toEqual(["Home", "Inbox", "Work"]);
      await h.click(h.railItem("All"));
      expect(h.$$(".qx-list-section").map((s) => s.dataset.list)).toEqual(["Home", "Inbox", "Work"]);
    });

    // @tg: verifies:: [[openspec:sidebar#My lists#Drop a task on a list]]
    it("moves a task of Inbox dropped on Home in the sidebar to Home", async () => {
      const h = await setup({ files: { Inbox: "- [ ] call mum\n- [ ] stay", Home: "- [ ] dishes" } });
      await h.click(h.railItem("Inbox"));
      await h.drag(h.row("call mum"), listItem(h, "Home"));
      expect(h.lines("Inbox")).toEqual(["- [ ] stay"]);
      expect(h.lines("Home")).toEqual(["- [ ] dishes", "- [ ] call mum"]);
      expect(h.titles()).toEqual(["stay"]);
    });

    // @tg: verifies:: [[openspec:sidebar#My lists#Group header buttons]]
    it("has a search, a tree display, a sort and a New list button in the heading of My lists", async () => {
      const h = await setup({ files: { Home: "" } });
      const head = h.byText(".qx-rail-group-row", "My lists");
      const actions = h.$$(".qx-rail-group-actions button", head);
      expect(actions.map((b) => b.getAttribute("aria-label"))).toEqual(["Search", "View as tree", "Order: manual. Click to sort by name", "New list"]);
      expect(actions[0].classList).toContain("qx-rail-search-toggle");
      expect(actions[1].classList).toContain("qx-rail-tree-toggle");
      expect(actions[2].classList).toContain("qx-rail-list-sort");
      await h.click(actions[3]);
      expect(h.modal.titleEl.textContent).toBe("New list");
    });
  });

  describe("list tree display", () => {
    // @tg: verifies:: [[openspec:sidebar#List tree display#Tree of nested lists]]
    it("shows lists before folders, with nested lists indented below their folder", async () => {
      const h = await setup({
        files: { "Work/Projects": "- [ ] p", "Work/Admin": "- [ ] a\n- [ ] b", Inbox: "" },
        settings: { listOrder: ["Work/Projects", "Inbox", "Work/Admin"], listTreeView: true },
      });
      const rows = h.$$(".qx-rail-lists .qx-rail-item");
      expect(rows.map((r) => r.querySelector(".qx-rail-label")?.textContent)).toEqual(["Inbox", "Work", "Projects", "Admin"]);
      expect(rows[1].classList).toContain("qx-rail-folder-item");
      const depth = (r: HTMLElement) => r.querySelector<HTMLElement>(".qx-rail-left")!.style.getPropertyValue("--qx-depth");
      expect(rows.map(depth)).toEqual(["0", "0", "1", "1"]);
    });

    // @tg: verifies:: [[openspec:sidebar#List tree display]]
    it("counts a folder's open tasks, collapses it for the session and is saved as a setting", async () => {
      const h = await setup({ files: { "Work/Projects": "- [ ] p", "Work/Admin": "- [ ] a\n- [ ] b", Inbox: "" } });
      expect(h.railLabels(".qx-rail-lists .qx-rail-item")).toEqual(["Inbox", "Work/Admin", "Work/Projects"]);
      await h.click(h.$(".qx-rail-tree-toggle")!);
      expect(h.saved.listTreeView).toBe(true);
      const folder = h.$(".qx-rail-folder-item")!;
      expect(badge(folder)).toBe("3");
      await h.click(folder);
      expect(h.railLabels(".qx-rail-lists .qx-rail-item")).toEqual(["Inbox", "Work"]);
      await h.closeView();
      await h.openView();
      expect(h.railLabels(".qx-rail-lists .qx-rail-item")).toEqual(["Inbox", "Work", "Admin", "Projects"]);
    });

    // @tg: verifies:: [[openspec:sidebar#List tree display#Folder order]]
    it("shows lists without a folder first, then the folders in the order of their first list", async () => {
      const h = await setup({ files: { "B/x": "", "A/y": "", C: "" }, settings: { listOrder: ["B/x", "A/y", "C"], listTreeView: true } });
      expect(lists(h)).toEqual(["C", "B", "x", "A", "y"]);
      expect(h.$$(".qx-rail-lists .qx-rail-folder-item").map(label)).toEqual(["B", "A"]);
    });

    // @tg: verifies:: [[openspec:sidebar#List tree display#Folder count]]
    it("shows the open tasks of all lists below a folder on its row", async () => {
      const h = await setup({
        files: { "Work/Projects": "- [ ] p1\n- [ ] p2\n- [x] p3 ✅ 2026-12-01", "Work/Admin/Tax": "- [ ] t" },
        settings: { listTreeView: true },
      });
      const work = h.$$(".qx-rail-lists .qx-rail-folder-item").find((r) => label(r) === "Work")!;
      expect(badge(work)).toBe("3");
    });

    // @tg: verifies:: [[openspec:sidebar#List tree display#Collapse a folder]]
    it("hides and shows a folder's lists when its row is clicked", async () => {
      const h = await setup({ files: { "Work/Projects": "", "Work/Admin": "", Inbox: "" }, settings: { listTreeView: true } });
      expect(lists(h)).toEqual(["Inbox", "Work", "Admin", "Projects"]);
      await h.click(h.$(".qx-rail-folder-item")!);
      expect(lists(h)).toEqual(["Inbox", "Work"]);
      expect(h.ctx.section).not.toBe("single-list");
      await h.click(h.$(".qx-rail-folder-item")!);
      expect(lists(h)).toEqual(["Inbox", "Work", "Admin", "Projects"]);
    });

    // @tg: verifies:: [[openspec:sidebar#List tree display#Flat display]]
    it("shows the full list names in one flat list when tree display is off", async () => {
      const h = await setup({ files: { Inbox: "", "Work/Projects": "" }, settings: { listTreeView: false } });
      expect(lists(h)).toEqual(["Inbox", "Work/Projects"]);
      expect(h.$(".qx-rail-lists .qx-rail-folder-item")).toBeNull();
      const depth = (r: HTMLElement) => r.querySelector<HTMLElement>(".qx-rail-left")!.style.getPropertyValue("--qx-depth");
      expect(h.$$(".qx-rail-lists .qx-rail-item").map(depth)).toEqual(["0", "0"]);
    });

    // @tg: verifies:: [[openspec:sidebar#List tree display#Tree display is saved]]
    it("still shows the lists as a tree after a restart", async () => {
      const h = await setup({ files: { Inbox: "", "Work/Projects": "" } });
      await h.click(h.$(".qx-rail-tree-toggle")!);
      expect(lists(h)).toEqual(["Inbox", "Work", "Projects"]);
      await h.restart();
      expect(h.settings.listTreeView).toBe(true);
      expect(lists(h)).toEqual(["Inbox", "Work", "Projects"]);
    });
  });

  describe("tags", () => {
    // @tg: verifies:: [[openspec:sidebar#Tags group#Tag counts]]
    it("sorts tags by open count and hides a zero count", async () => {
      const h = await setup({ files: { Home: "- [x] old #b ✅ 2026-12-01\n- [ ] one #a\n- [ ] two #a" } });
      const tags = h.$$(".qx-rail-tags .qx-rail-item");
      expect(tags.map((t) => t.querySelector(".qx-rail-label")?.textContent)).toEqual(["a", "b"]);
      expect(tags.map(badge)).toEqual(["2", null]);
    });

    // @tg: verifies:: [[openspec:sidebar#Tags group]]
    it("includes subtask tags, shows a hint without tags and offers pin and ⋯ menu", async () => {
      const empty = await setup({ files: { Home: "- [ ] a" } });
      expect(text(empty.$(".qx-rail-tags"))).toBe("No tags yet (type #tag in a task)");

      const h = await setup({ files: { Home: "- [ ] a\n  - [ ] sub #deep" } });
      const tag = h.railItem("deep");
      expect(badge(tag)).toBe("1");
      expect(tag.querySelector(".qx-rail-pin")).not.toBeNull();
      await h.click(tag.querySelector(".qx-rail-more")!);
      expect(h.menu.titles()).toEqual(["Pin to favorites"]);
      await h.chooseMenu("Pin to favorites");
      await h.contextmenu(h.$(".qx-rail-tags .qx-rail-item")!);
      expect(h.menu.titles()).toEqual(["Unpin from favorites"]);
    });

    // @tg: verifies:: [[openspec:sidebar#Tags group#Tags of subtasks]]
    it("lists a tag used only by an open subtask with 1", async () => {
      const h = await setup({ files: { Home: "- [ ] parent\n  - [ ] child #deep" } });
      expect(tags(h)).toEqual(["deep"]);
      expect(badge(h.railItem("deep"))).toBe("1");
    });

    // @tg: verifies:: [[openspec:sidebar#Tags group#Order by count and name]]
    it("lists tags by open count, then by name", async () => {
      const h = await setup({ files: { Home: "- [ ] one #b\n- [ ] two #a\n- [ ] three #c\n- [ ] four #c" } });
      expect(tags(h)).toEqual(["c", "a", "b"]);
      expect(h.$$(".qx-rail-tags .qx-rail-item").map(badge)).toEqual(["2", "1", "1"]);
    });

    // @tg: verifies:: [[openspec:sidebar#Tags in different cases#One entry for two spellings]]
    it("lists a tag in different cases once, in the most used spelling", async () => {
      const h = await setup({ files: { Home: "- [ ] a #Work\n- [ ] b #work\n- [ ] c #work" }, settings: { defaultSection: "all" } });
      expect(tags(h)).toEqual(["work"]);
      expect(badge(h.railItem("work"))).toBe("3");
      expect(text(h.$(".qx-task-tag", h.row("a")))).toContain("Work");
    });

    // @tg: verifies:: [[openspec:sidebar#Tags in different cases#Same number of uses]]
    it("shows the first of two equally used spellings", async () => {
      const h = await setup({ files: { Home: "- [ ] a #Work\n- [ ] b #work" } });
      expect(tags(h)).toEqual(["Work"]);
      expect(badge(h.railItem("Work"))).toBe("2");
    });

    // @tg: verifies:: [[openspec:sidebar#Tags group#No tags]]
    it("shows a hint when no task has a tag", async () => {
      const h = await setup({ files: { Home: "- [ ] plain\n  - [ ] sub" } });
      expect(h.$$(".qx-rail-tags .qx-rail-item")).toHaveLength(0);
      expect(text(h.$(".qx-rail-tags"))).toBe("No tags yet (type #tag in a task)");
    });

    // @tg: verifies:: [[openspec:sidebar#Hidden tags#Tag hidden with its sub-tags]]
    // @tg: verifies:: [[openspec:sidebar#Hidden tags#Tag hidden without its sub-tags]]
    it.each([
      [true, ["home", "worker"]],
      [false, ["home", "Work/calls", "worker"]],
    ])("leaves out a hidden tag (including its sub-tags: %s)", async (includeSubtags, shown) => {
      const h = await setup({ files: { Home: "- [ ] a #Work #Work/calls #home #worker" }, settings: { hiddenTags: [{ tag: "work", includeSubtags }] } });
      expect(tags(h)).toEqual(shown);
    });

    // @tg: verifies:: [[openspec:sidebar#Hidden tags#Number of a group with hidden tags]]
    it("counts no task of a hidden tag on the group row above it", async () => {
      const h = await setup({
        files: { Home: "- [ ] one #project/a\n- [ ] two #project/b" },
        settings: { tagTreeView: true, hiddenTags: [{ tag: "project/b", includeSubtags: true }] },
      });
      expect(h.$$(".qx-rail-tags .qx-rail-item").map((r) => [label(r), badge(r)])).toEqual([["project", "1"], ["a", "1"]]);
    });

    // @tg: verifies:: [[openspec:sidebar#Hidden tags#All tags hidden]]
    it("says so when every tag is hidden", async () => {
      const h = await setup({ files: { Home: "- [ ] a #work" }, settings: { hiddenTags: [{ tag: "work", includeSubtags: true }] } });
      expect(text(h.$(".qx-rail-tags"))).toBe("All tags are hidden");
    });

    // @tg: verifies:: [[openspec:sidebar#Hidden tags#Hidden favorite]]
    it("keeps a hidden tag in My favorites", async () => {
      const h = await setup({ files: { Home: "- [ ] a #work #home" }, settings: { pinnedTags: ["work"], hiddenTags: [{ tag: "work", includeSubtags: true }] } });
      expect(tags(h)).toEqual(["home"]);
      expect(h.$$(".qx-rail-tag-item .qx-rail-label").map(text)).toEqual(["work", "home"]);
    });

    // @tg: verifies:: [[openspec:sidebar#Tags group#Pin a tag]]
    it("pins a tag with its pin button or its ⋯ menu and then offers Unpin from favorites", async () => {
      const h = await setup({ files: { Home: "- [ ] a #work #home" } });
      const tagItem = (name: string) => h.$(`.qx-rail-tags [data-rail-key="tags:tag:${name}"]`)!;

      await h.click(tagItem("work").querySelector(".qx-rail-pin")!);
      expect(favorites(h).map(label)).toEqual(["work"]);
      expect(h.saved.pinnedTags).toEqual(["work"]);
      await h.click(tagItem("work").querySelector(".qx-rail-more")!);
      expect(h.menu.titles()).toEqual(["Unpin from favorites"]);

      await h.click(tagItem("home").querySelector(".qx-rail-more")!);
      await h.chooseMenu("Pin to favorites");
      expect(favorites(h).map(label)).toEqual(["work", "home"]);
      await h.contextmenu(tagItem("home"));
      expect(h.menu.titles()).toEqual(["Unpin from favorites"]);
    });
  });

  describe("tag tree display", () => {
    // @tg: verifies:: [[openspec:sidebar#Tag tree display#Nested tags]]
    it("shows a group row for an unused parent path with its tags below", async () => {
      const h = await setup({ files: { Home: "- [ ] a #project/a\n- [ ] b #project/b" }, settings: { tagTreeView: true } });
      const rows = h.$$(".qx-rail-tags .qx-rail-item");
      expect(rows.map((r) => r.querySelector(".qx-rail-label")?.textContent)).toEqual(["project", "a", "b"]);
      expect(rows[0].classList).toContain("qx-rail-tag-group");
      expect(rows[0].dataset.railKey).toBeUndefined(); // not a tag itself
      expect(rows[1].querySelector<HTMLElement>(".qx-rail-left")!.style.getPropertyValue("--qx-depth")).toBe("1");
    });

    // @tg: verifies:: [[openspec:sidebar#Tags in different cases#Nested tags in different cases]]
    it("puts nested tags in different cases into one group", async () => {
      const h = await setup({ files: { Home: "- [ ] a #Work/a\n- [ ] b #work/b\n- [ ] c #work/B" }, settings: { tagTreeView: true, tagSort: "name" } });
      expect(h.$$(".qx-rail-tags .qx-rail-item").map((r) => [label(r), badge(r)])).toEqual([["work", "3"], ["a", "1"], ["b", "2"]]);
    });

    // @tg: verifies:: [[openspec:sidebar#Tag tree display#Number of a tag group]]
    it.each(["count", "name"] as const)("counts each open task of a group row once (sorted by %s)", async (tagSort) => {
      const h = await setup({
        files: { Home: "- [ ] one #project/a #project/b\n- [ ] two #project/b\n- [ ] three #home #home/garden\n- [x] four #project/a ✅ 2026-12-05" },
        settings: { tagTreeView: true, tagSort },
      });
      const counts = Object.fromEntries(h.$$(".qx-rail-tags .qx-rail-item").map((r) => [label(r), badge(r)]));
      expect(counts).toEqual({ project: "2", a: "1", b: "2", home: "1", garden: "1" });
    });

    // @tg: verifies:: [[openspec:sidebar#Names cut off in the sidebar#Tag group without a tag of its own]]
    it("gives a nested tag its path as tooltip and a group row without a tag none", async () => {
      const h = await setup({ files: { Home: "- [ ] a #project/a" }, settings: { tagTreeView: true } });
      expect(h.$$(".qx-rail-tags .qx-rail-item").map((r) => r.getAttribute("aria-label"))).toEqual([null, "#project/a"]);
    });

    // @tg: verifies:: [[openspec:sidebar#Names cut off in the sidebar#Long list name]]
    it("shows the full name of a list only while it is cut off", async () => {
      const h = await setup({ files: { "A list with a long name": "", Home: "" } });
      const [long, home] = h.$$(".qx-rail-lists .qx-rail-list-item");
      // jsdom has no layout
      const width = (row: HTMLElement, scroll: number) => {
        const el = row.querySelector(".qx-rail-label")!;
        Object.defineProperty(el, "scrollWidth", { value: scroll, configurable: true });
        Object.defineProperty(el, "clientWidth", { value: 80, configurable: true });
      };
      width(long, 140);
      width(home, 80);
      for (const row of [long, home]) row.dispatchEvent(new Event("pointerenter"));
      expect([long, home].map((r) => r.getAttribute("aria-label"))).toEqual(["A list with a long name", null]);
      width(long, 80);
      long.dispatchEvent(new Event("pointerenter"));
      expect(long.getAttribute("aria-label")).toBeNull();
    });

    // @tg: verifies:: [[openspec:sidebar#Tag tree display]]
    it("puts tags without children before groups and collapses groups", async () => {
      const h = await setup({ files: { Home: "- [ ] a #area/x\n- [ ] b #solo\n- [ ] c #area/y" }, settings: { tagTreeView: true } });
      const labels = () => h.$$(".qx-rail-tags .qx-rail-item").map((r) => r.querySelector(".qx-rail-label")?.textContent);
      expect(labels()).toEqual(["solo", "area", "x", "y"]);
      await h.click(h.$(".qx-rail-tag-chevron")!);
      expect(labels()).toEqual(["solo", "area"]);
    });

    // @tg: verifies:: [[openspec:sidebar#Tag tree display#Tags before groups]]
    it("shows tags without children before the groups", async () => {
      const h = await setup({ files: { Home: "- [ ] a #project/a\n- [ ] b #home\n- [ ] c #area/x" }, settings: { tagTreeView: true } });
      expect(tags(h)[0]).toBe("home");
      expect(h.$$(".qx-rail-tags .qx-rail-tag-group").map(label)).toEqual(["area", "project"]);
      expect(tags(h)).toEqual(["home", "area", "x", "project", "a"]);
    });

    // @tg: verifies:: [[openspec:sidebar#Tag tree display#Group order]]
    it("places a group by the open count of its first tag", async () => {
      const h = await setup({ files: { Home: "- [ ] a #area/x\n- [ ] b #project/a\n- [ ] c #project/a" }, settings: { tagTreeView: true } });
      expect(h.$$(".qx-rail-tags .qx-rail-tag-group").map(label)).toEqual(["project", "area"]);
      expect(tags(h)).toEqual(["project", "a", "area", "x"]);
    });

    // @tg: verifies:: [[openspec:sidebar#Tag tree display#Collapse a tag group]]
    it("hides and shows a group's tags when its row is clicked", async () => {
      const h = await setup({ files: { Home: "- [ ] a #project/a\n- [ ] b #project/b" }, settings: { tagTreeView: true } });
      expect(tags(h)).toEqual(["project", "a", "b"]);
      await h.click(h.$(".qx-rail-tags .qx-rail-tag-group")!);
      expect(tags(h)).toEqual(["project"]);
      expect(h.ctx.activeTag).toBeFalsy();
      await h.click(h.$(".qx-rail-tags .qx-rail-tag-group")!);
      expect(tags(h)).toEqual(["project", "a", "b"]);
    });

    // @tg: verifies:: [[openspec:sidebar#Tag tree display#Flat tags]]
    it("lists nested tags by their full names without a group row when tree display is off", async () => {
      const h = await setup({ files: { Home: "- [ ] a #project/a\n- [ ] b #project/b" }, settings: { tagTreeView: false } });
      expect(tags(h)).toEqual(["project/a", "project/b"]);
      expect(h.$(".qx-rail-tags .qx-rail-tag-group")).toBeNull();
    });
  });

  describe("list and tag sort order", () => {
    const listSort = (h: Harness) => h.$(".qx-rail-list-sort")!;
    const tagSort = (h: Harness) => h.$(".qx-rail-tag-sort")!;
    const sortIcon = (el: HTMLElement) => el.querySelector("[data-icon]")?.getAttribute("data-icon") ?? el.dataset.icon;

    // @tg: verifies:: [[openspec:sidebar#List and tag sort order#Cycle through the list orders]]
    it("cycles My lists manual → by name → by task count → manual", async () => {
      const h = await setup({ files: { Work: "- [ ] a", errands: "", Home: "- [ ] b\n- [ ] c" }, settings: { listOrder: ["Work", "errands", "Home"] } });
      expect(lists(h)).toEqual(["Work", "errands", "Home"]);
      await h.click(listSort(h));
      expect(h.saved.listSort).toBe("name");
      expect(lists(h)).toEqual(["errands", "Home", "Work"]);
      expect([sortIcon(listSort(h)), listSort(h).getAttribute("aria-label")]).toEqual(["arrow-down-a-z", "Order: by name. Click to sort by task count"]);
      await h.click(listSort(h));
      expect(h.saved.listSort).toBe("count");
      expect(lists(h)).toEqual(["Home", "Work", "errands"]);
      expect([sortIcon(listSort(h)), listSort(h).getAttribute("aria-label")]).toEqual(["arrow-down-1-0", "Order: by task count. Click for the manual order"]);
      await h.click(listSort(h));
      expect(h.saved.listSort).toBe("manual");
      expect(lists(h)).toEqual(["Work", "errands", "Home"]);
      expect(sortIcon(listSort(h))).toBe("arrow-down-m");
    });

    // @tg: verifies:: [[openspec:sidebar#List and tag sort order#Switch the tag order]]
    it("switches Tags between by task count and by name", async () => {
      const h = await setup({ files: { Home: "- [ ] one #b\n- [ ] two #a\n- [ ] three #c\n- [ ] four #c" } });
      expect(tags(h)).toEqual(["c", "a", "b"]);
      expect([sortIcon(tagSort(h)), tagSort(h).getAttribute("aria-label")]).toEqual(["arrow-down-1-0", "Order: by task count. Click to sort by name"]);
      await h.click(tagSort(h));
      expect(h.saved.tagSort).toBe("name");
      expect(tags(h)).toEqual(["a", "b", "c"]);
      expect(tagSort(h).getAttribute("aria-label")).toBe("Order: by name. Click to sort by task count");
      await h.click(tagSort(h));
      expect(h.saved.tagSort).toBe("count");
      expect(tags(h)).toEqual(["c", "a", "b"]);
    });

    // @tg: verifies:: [[openspec:sidebar#List and tag sort order#Orders kept after a restart]]
    it("keeps both orders after a restart, and All keeps the manual list order", async () => {
      const h = await setup({ files: { b: "- [ ] x #z", A: "- [ ] y #y\n- [ ] w #y", c: "" }, settings: { listOrder: ["c", "b", "A"] } });
      await h.click(listSort(h));
      await h.click(tagSort(h));
      await h.restart();
      expect(lists(h)).toEqual(["A", "b", "c"]);
      expect(tags(h)).toEqual(["y", "z"]);
      expect(h.saved.listOrder ?? ["c", "b", "A"]).toEqual(["c", "b", "A"]);
    });

    // @tg: verifies:: [[openspec:sidebar#List and tag sort order#No list dragging in a sorted order]]
    it("does not drag lists in a sorted order but still takes dropped tasks", async () => {
      const h = await setup({ files: { A: "- [ ] a1", B: "- [ ] b1\n- [ ] b2", C: "" }, settings: { listSort: "count" } });
      expect(lists(h)).toEqual(["B", "A", "C"]);
      expect(listItem(h, "A").getAttribute("draggable")).toBeNull();
      await h.drag(listItem(h, "C"), listItem(h, "B"));
      expect(lists(h)).toEqual(["B", "A", "C"]);
      await h.click(h.railItem("All"));
      await h.drag(h.row("a1"), listItem(h, "C"));
      expect(h.lines("C")).toEqual(["- [ ] a1"]);
    });

    // @tg: verifies:: [[openspec:sidebar#List and tag sort order#Folders by task count]]
    it("sorts folders by the open tasks of all lists below them", async () => {
      const h = await setup({
        files: { "A/x": "- [ ] 1", "B/y": "- [ ] 2", "B/z": "- [ ] 3", C: "" },
        settings: { listOrder: ["A/x", "B/y", "B/z", "C"], listTreeView: true, listSort: "count" },
      });
      expect(lists(h)).toEqual(["C", "B", "y", "z", "A", "x"]);
    });

    // @tg: verifies:: [[openspec:sidebar#List and tag sort order#Folders by name]]
    it("sorts lists and folders of each level by name", async () => {
      const h = await setup({ files: { "b/x": "", "A/y": "", c: "", B: "" }, settings: { listOrder: ["b/x", "A/y", "c", "B"], listTreeView: true, listSort: "name" } });
      expect(lists(h)).toEqual(["B", "c", "A", "y", "b", "x"]);
    });

    // @tg: verifies:: [[openspec:sidebar#List and tag sort order#Tag groups count each task once]]
    it("counts a task with several tags of one group once for that group", async () => {
      const h = await setup({
        files: { Home: "- [ ] t1 #area/x #area/y\n- [ ] t2 #area/x\n- [ ] t3 #project/a\n- [ ] t4 #project/b\n- [ ] t5 #project/a" },
        settings: { tagTreeView: true },
      });
      expect(h.$$(".qx-rail-tags .qx-rail-tag-group").map(label)).toEqual(["project", "area"]);
      expect(tags(h)).toEqual(["project", "a", "b", "area", "x", "y"]);
    });

    // @tg: verifies:: [[openspec:sidebar#List and tag sort order]]
    it("sorts tags and groups of each level by name in tree display", async () => {
      const h = await setup({ files: { Home: "- [ ] a #zeta\n- [ ] b #beta/q\n- [ ] c #beta/p\n- [ ] d #Alpha/r\n- [ ] e #beta/q" }, settings: { tagTreeView: true, tagSort: "name" } });
      expect(tags(h)).toEqual(["zeta", "Alpha", "r", "beta", "p", "q"]);
    });
  });

  describe("group heading menus", () => {
    const head = (h: Harness, group: string) => h.byText(".qx-rail-group-row", group);
    /** The open menu: "-" for a separator, "[…]" for a header and "✓" after a ticked entry */
    const entries = (h: Harness) => h.menu.items.map((i) => (i.isSeparator ? "-" : i.isLabel ? `[${i.title}]` : i.title + (i.checked ? " ✓" : "")));

    // @tg: verifies:: [[openspec:sidebar#Group heading menus#Menu of My lists]]
    it("offers New list, the sort orders and the tree display on My lists", async () => {
      const h = await setup({ files: { Work: "- [ ] a" } });
      await h.contextmenu(head(h, "My lists"));
      expect(entries(h)).toEqual(["New list", "-", "[Sort mode]", "Manual ✓", "Alphabetically", "Task count", "-", "View as tree"]);
      await h.chooseMenu("New list");
      expect(h.modal.titleEl.textContent).toBe("New list");
    });

    // @tg: verifies:: [[openspec:sidebar#Group heading menus#Choose an order]]
    it("sorts the lists by the chosen order and shows it on the sort button", async () => {
      const h = await setup({ files: { Work: "- [ ] a", errands: "", Home: "- [ ] b\n- [ ] c" }, settings: { listOrder: ["Work", "errands", "Home"] } });
      await h.contextmenu(head(h, "My lists"));
      await h.chooseMenu("Task count");
      expect(h.saved.listSort).toBe("count");
      expect(lists(h)).toEqual(["Home", "Work", "errands"]);
      expect(h.$(".qx-rail-list-sort")!.dataset.sort).toBe("count");
      await h.contextmenu(head(h, "My lists"));
      expect(entries(h)).toContain("Task count ✓");
    });

    // @tg: verifies:: [[openspec:sidebar#Group heading menus#Menu of Tags]]
    it("offers the two tag orders and switches the tree display on Tags", async () => {
      const h = await setup({ files: { Home: "- [ ] a #x/y" } });
      await h.contextmenu(head(h, "Tags"));
      expect(entries(h)).toEqual(["[Sort mode]", "Alphabetically", "Task count ✓", "-", "View as tree"]);
      await h.chooseMenu("View as tree");
      expect(h.saved.tagTreeView).toBe(true);
      expect(tags(h)).toEqual(["x", "y"]);
      await h.contextmenu(head(h, "Tags"));
      expect(entries(h)).toContain("View as tree ✓");
    });

    // @tg: verifies:: [[openspec:sidebar#Group heading menus#Menu of My contexts]]
    it("offers New context and the sort orders on My contexts", async () => {
      const contexts = ["Work", "Home"].map((name) => ({ name, tags: [], color: "blue", icon: "layers" }));
      const h = await setup({ files: { Home: "" }, settings: { contexts } });
      await h.contextmenu(head(h, "My contexts"));
      expect(entries(h)).toEqual(["New context", "-", "[Sort mode]", "Manual ✓", "Alphabetically", "Task count"]);
      await h.chooseMenu("Alphabetically");
      expect(h.saved.contextSort).toBe("name");
      expect(h.$$(".qx-rail-contexts .qx-rail-item").map(label)).toEqual(["Home", "Work", "Unassigned"]);
    });

    // @tg: verifies:: [[openspec:sidebar#Group heading menus#Menu without contexts]]
    it("offers only New context while there are no contexts", async () => {
      const h = await setup({ files: { Home: "" } });
      await h.contextmenu(head(h, "My contexts"));
      expect(entries(h)).toEqual(["New context"]);
    });

    // @tg: verifies:: [[openspec:sidebar#Group heading menus#Long press on a heading]]
    it("opens on a long press without collapsing the group", async () => {
      const h = await setup({ files: { Work: "" }, coarse: true });
      const el = head(h, "My lists").querySelector(".qx-rail-group-toggle")!;
      await h.touch(el, { x: 20, y: 20 }, undefined, 600);
      expect(entries(h)[0]).toBe("New list");
      expect(lists(h)).toEqual(["Work"]);
    });
  });

  describe("my favorites", () => {
    // @tg: verifies:: [[openspec:sidebar#My favorites#Pinned tag no longer in use]]
    it("hides a pinned tag no task uses, but keeps it pinned", async () => {
      const h = await setup({ files: { Home: "- [ ] a #old" }, settings: { pinnedTags: ["old"] } });
      const favLabels = () => favorites(h).map((r) => r.querySelector(".qx-rail-label")?.textContent);
      expect(favLabels()).toEqual(["old"]);
      await h.vault.externalModify("Projects/Tasks/Home.md", "# Home\n\n- [ ] a\n");
      await h.store.load();
      h.ctx.render();
      expect(favLabels()).toEqual([]);
      expect(h.settings.pinnedTags).toEqual(["old"]);
    });

    // @tg: verifies:: [[openspec:sidebar#Tags in different cases#Favorite pinned in another case]]
    it("shows a tag pinned in two cases once and unpins both", async () => {
      const h = await setup({ files: { Home: "- [ ] a #Work\n- [ ] b #work\n- [ ] c #work" }, settings: { pinnedTags: ["Work", "work"] } });
      expect(favorites(h).map(label)).toEqual(["work"]);
      await h.click(favorites(h)[0].querySelector(".qx-rail-pin")!);
      expect(favorites(h)).toEqual([]);
      expect(h.settings.pinnedTags).toEqual([]);
    });

    // @tg: verifies:: [[openspec:sidebar#My favorites]]
    it("shows pinned lists, then pinned tags, in pin order, and a hint when nothing is pinned", async () => {
      const h = await setup({ files: { A: "- [ ] x #t1 #t2", B: "", C: "" } });
      expect(text(h.byText(".qx-rail-empty-tag", /Nothing pinned yet/))).toMatch(/Nothing pinned yet/);
      await h.click(h.railItem("t2").querySelector(".qx-rail-pin")!);
      await h.click(h.railItem("C").querySelector(".qx-rail-pin")!);
      await h.click(h.railItem("A").querySelector(".qx-rail-pin")!);
      await h.click(h.railItem("t1").querySelector(".qx-rail-pin")!);
      expect(favorites(h).map((r) => r.querySelector(".qx-rail-label")?.textContent)).toEqual(["C", "A", "t2", "t1"]);
      expect(h.saved.pinnedLists).toEqual(["C", "A"]);
      // favorites behave like the entries in My lists and Tags
      await h.click(favorites(h)[0]);
      expect(h.$(".qx-title")?.textContent).toBe("C");
      await h.click(favorites(h)[2]);
      expect(h.ctx.activeTag).toBe("t2");
    });

    // @tg: verifies:: [[openspec:sidebar#My favorites#Lists before tags]]
    it("shows the pinned lists before the pinned tags", async () => {
      const h = await setup({ files: { Home: "- [ ] a #urgent", Work: "" } });
      await h.click(h.railItem("urgent").querySelector(".qx-rail-pin")!);
      await h.click(listItem(h, "Home").querySelector(".qx-rail-pin")!);
      await h.click(listItem(h, "Work").querySelector(".qx-rail-pin")!);
      expect(favorites(h).map(label)).toEqual(["Home", "Work", "urgent"]);
    });

    // @tg: verifies:: [[openspec:sidebar#My favorites#Favorite entries behave like the originals]]
    it("shows the list Home when its entry in My favorites is clicked", async () => {
      const h = await setup({ files: { Inbox: "- [ ] in", Home: "- [ ] dishes" }, settings: { pinnedLists: ["Home"] } });
      const fav = favorites(h)[0];
      expect(label(fav)).toBe("Home");
      await h.click(fav);
      expect(h.$(".qx-title")?.textContent).toBe("Home");
      expect(h.titles()).toEqual(["dishes"]);
      expect(favorites(h)[0].classList).toContain("is-active");
    });

    // @tg: verifies:: [[openspec:sidebar#My favorites#Deleted list]]
    it("no longer shows a pinned list after it is deleted", async () => {
      const h = await setup({ files: { Old: "- [ ] x", Home: "" }, settings: { pinnedLists: ["Old"] } });
      expect(favorites(h).map(label)).toEqual(["Old"]);
      await h.contextmenu(listItem(h, "Old"));
      await h.chooseMenu("Delete list");
      await h.click(h.button("Delete", h.modal.contentEl));
      expect(lists(h)).toEqual(["Home"]);
      expect(favorites(h)).toHaveLength(0);
    });

    // @tg: verifies:: [[openspec:sidebar#My favorites#Nothing pinned]]
    it("shows a hint when nothing is pinned", async () => {
      const h = await setup({ files: { Home: "- [ ] a #x" } });
      expect(favorites(h)).toHaveLength(0);
      expect(text(h.byText(".qx-rail-empty-tag", /Nothing pinned/))).toBe("Nothing pinned yet (right-click a list or tag → Pin to favorites)");
    });
  });

  /** Entries of "My favorites" (between its heading and the "My lists" heading) */
  function favorites(h: Harness): HTMLElement[] {
    const out: HTMLElement[] = [];
    let el = h.byText(".qx-rail-group-row", "My favorites").nextElementSibling as HTMLElement | null;
    while (el && !el.classList.contains("qx-rail-group-row")) {
      if (el.classList.contains("qx-rail-item")) out.push(el);
      el = el.nextElementSibling as HTMLElement | null;
    }
    return out;
  }

  describe("collapsible groups", () => {
    // @tg: verifies:: [[openspec:sidebar#Collapsible groups#Collapse tags]]
    it("hides the tags when the heading is clicked, also after a restart", async () => {
      const h = await setup({ files: { Home: "- [ ] a #x" } });
      await h.click(h.byText(".qx-rail-group-toggle", "Tags"));
      expect(h.$(".qx-rail-tags")).toBeNull();
      expect(h.saved.collapsedRailGroups.tags).toBe(true);
      await h.restart();
      expect(h.$(".qx-rail-tags")).toBeNull();
      await h.click(h.byText(".qx-rail-group-toggle", "Tags"));
      expect(h.$(".qx-rail-tags")).not.toBeNull();
    });

    // @tg: verifies:: [[openspec:sidebar#Collapsible groups]]
    it("collapses My favorites and My lists", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: { pinnedLists: ["Home"] } });
      expect(favorites(h)).toHaveLength(1);
      await h.click(h.byText(".qx-rail-group-toggle", "My favorites"));
      expect(favorites(h)).toHaveLength(0);
      await h.click(h.byText(".qx-rail-group-toggle", "My lists"));
      expect(h.$(".qx-rail-lists")).toBeNull();
      expect(h.saved.collapsedRailGroups).toMatchObject({ favorites: true, lists: true });
    });

    // @tg: verifies:: [[openspec:sidebar#Collapsible groups#Expand again]]
    it("shows the lists again when the heading of a collapsed My lists is clicked", async () => {
      const h = await setup({ files: { Home: "", Work: "" }, settings: { collapsedRailGroups: { favorites: false, lists: true, tags: false } } });
      expect(h.$(".qx-rail-lists")).toBeNull();
      await h.click(h.byText(".qx-rail-group-toggle", "My lists"));
      expect(lists(h)).toEqual(["Home", "Work"]);
      expect(h.saved.collapsedRailGroups.lists).toBe(false);
    });

    // @tg: verifies:: [[openspec:sidebar#Collapsible groups#Collapse favorites]]
    it("hides the favorites when the heading of My favorites is clicked", async () => {
      const h = await setup({ files: { Home: "- [ ] a #x" }, settings: { pinnedLists: ["Home"], pinnedTags: ["x"] } });
      expect(favorites(h).map(label)).toEqual(["Home", "x"]);
      await h.click(h.byText(".qx-rail-group-toggle", "My favorites"));
      expect(favorites(h)).toHaveLength(0);
      expect(h.$(".qx-rail-empty-tag")).toBeNull();
      expect(h.saved.collapsedRailGroups.favorites).toBe(true);
      expect(lists(h)).toEqual(["Home"]); // the other groups stay open
    });
  });

  describe("by keyboard", () => {
    const TREE = { listTreeView: true, tagTreeView: true, defaultSection: "all" as const };
    const focused = () => document.activeElement as HTMLElement;
    const focusedName = () => label(focused()) || text(focused());
    /** Press a key until the entry `name` has the focus, with a limit */
    async function moveTo(h: Harness, key: "ArrowDown" | "ArrowUp", name: string) {
      const seen: string[] = [];
      for (let i = 0; i < 40; i++) {
        await h.press(key);
        seen.push(focusedName());
        if (focusedName() === name) return seen;
      }
      throw new Error(`Never reached ${name}: ${seen.join(", ")}`);
    }
    const files = { Home: "- [ ] a #work\n- [ ] b #work/meetings", "Work/Projects": "- [ ] c" };
    const WORK = { name: "Office", tags: [{ tag: "work", includeSubtags: true }], color: "blue", icon: "briefcase" };

    // @tg: verifies:: [[openspec:sidebar#Sidebar by keyboard#Move and open with the keys]]
    it("moves through every entry with the arrow keys and opens a list with Enter", async () => {
      const h = await setup({ files, settings: { ...TREE, contexts: [WORK], pinnedTags: ["work"] } });
      h.railItem("All").focus();
      const seen = await moveTo(h, "ArrowDown", "Projects");
      const shown = h.$$(".qx-rail-group-toggle, .qx-rail-item").map((e) => label(e) || text(e));
      expect(seen).toEqual(shown.slice(1, shown.indexOf("Projects") + 1));
      expect(seen).toEqual(expect.arrayContaining(["Statistics", "My contexts", "Office", "Unassigned", "My favorites", "work", "My lists", "Home", "Work"]));
      expect(h.ctx.selectedId).toBeNull();
      await h.press("Enter");
      expect(text(h.$(".qx-title"))).toBe("Work/Projects");
      expect(focusedName()).toBe("Projects");
      expect(focused().getAttribute("aria-current")).toBe("page");
      await h.press("ArrowUp");
      expect(focusedName()).toBe("Work");
    });

    // @tg: verifies:: [[openspec:sidebar#Sidebar by keyboard#Ends of the sidebar]]
    it("stops at the first and the last entry", async () => {
      const h = await setup({ files, settings: TREE });
      const rows = h.$$(".qx-rail-item");
      rows.at(-1)!.focus();
      await h.press("ArrowDown");
      expect(focused()).toBe(rows.at(-1));
      rows[0].focus();
      await h.press("ArrowUp");
      expect(focused()).toBe(rows[0]);
      expect(h.ctx.selectedId).toBeNull();
    });

    // @tg: verifies:: [[openspec:sidebar#Sidebar by keyboard#Tag with tags below it]]
    it("expands a tag with Space and filters by it with Enter", async () => {
      const h = await setup({ files, settings: TREE });
      const work = h.$$(".qx-rail-tags .qx-rail-item").find((e) => label(e) === "work")!;
      work.focus();
      const before = work.getAttribute("aria-expanded");
      await h.press(" ");
      expect(work.getAttribute("aria-expanded")).not.toBe(before);
      await h.press(" ");
      expect(work.getAttribute("aria-expanded")).toBe(before);
      expect(h.ctx.activeTag).toBeNull();
      await h.press("Enter");
      expect(h.ctx.activeTag).toBe("work");
      expect(work.getAttribute("aria-expanded")).toBe(before);
      expect(work.getAttribute("role")).toBe("link");
    });

    // @tg: verifies:: [[openspec:sidebar#Sidebar by keyboard#Folder and heading]]
    it("collapses and expands a folder with Enter and Space, and a group from its heading", async () => {
      const h = await setup({ files, settings: TREE });
      const folder = h.$(".qx-rail-folder-item")!;
      folder.focus();
      expect(folder.getAttribute("role")).toBe("button");
      await h.press("Enter");
      expect(folder.getAttribute("aria-expanded")).toBe("false");
      expect(lists(h)).not.toContain("Projects");
      await h.press(" ");
      expect(folder.getAttribute("aria-expanded")).toBe("true");
      expect(lists(h)).toContain("Projects");
      await moveTo(h, "ArrowDown", "Tags");
      // A real button: the browser clicks it for Enter and Space, the sidebar leaves the keys to it
      expect(focused().tagName).toBe("BUTTON");
      await h.click(focused());
      expect(tags(h)).toEqual([]);
    });

    // @tg: verifies:: [[openspec:sidebar#Sidebar by keyboard#Context]]
    it("chooses a context with Space", async () => {
      const h = await setup({ files, settings: { ...TREE, contexts: [WORK] } });
      h.railItem("Office").focus();
      await h.press(" ");
      expect(h.saved.activeContext).toEqual({ kind: "context", name: "Office" });
      expect(h.railItem("Office").getAttribute("aria-current")).toBe("true");
    });

    // @tg: verifies:: [[openspec:sidebar#Sidebar by keyboard#Buttons of an entry]]
    it("leaves Enter and Space to the buttons of an entry, and moves on from them with the arrow keys", async () => {
      const h = await setup({ files: { Home: "", Work: "" }, settings: { defaultSection: "all" } });
      const more = listItem(h, "Home").querySelector<HTMLElement>(".qx-rail-more")!;
      more.focus();
      await h.press("Enter");
      await h.press(" ");
      expect(text(h.$(".qx-title"))).toBe("All");
      await h.press("ArrowDown");
      expect(focusedName()).toBe("Work");
    });

    // @tg: verifies:: [[openspec:sidebar#Sidebar by keyboard]]
    it("names the entries by their label and count, not by their buttons or tooltip", async () => {
      const h = await setup({ files, settings: { ...TREE, contexts: [WORK] } });
      const name = (el: HTMLElement) => el.getAttribute("aria-labelledby")!.split(" ").map((id) => text(document.getElementById(id))).filter(Boolean).join(" ");
      expect(name(h.railItem("All"))).toBe("All 3");
      expect(name(h.railItem("Office"))).toBe("Office 2");
      expect(name(h.railItem("Home"))).toBe("Home 2");
      expect(name(h.byText(".qx-rail-group-toggle", "My lists"))).toBe("My lists");
    });

    // @tg: verifies:: [[openspec:sidebar#Sidebar by keyboard#Click keeps the shortcuts]]
    it("gives the focus back to the view after a click", async () => {
      const h = await setup({ files, settings: { defaultSection: "all" } });
      const row = h.railItem("Home");
      // jsdom takes every focus for one by keyboard
      const matches = row.matches.bind(row);
      row.matches = (sel: string) => sel !== ":focus-visible" && matches(sel);
      row.focus();
      // Not while the button is pressed: Chromium would start no drag then
      expect(focused()).toBe(row);
      row.dispatchEvent(new MouseEvent("pointerup", { bubbles: true }));
      expect(focused()).toBe(h.ctx.contentEl);
      row.click();
      await settle();
      await h.press("ArrowDown");
      expect(h.ctx.selectedId).toBe(h.store.list("Home")!.tasks[0].id);
    });

    // @tg: verifies:: [[openspec:sidebar#Sidebar by keyboard#Closed drawer]]
    it("hides the closed drawer from Tab", async () => {
      const h = await setup({ files, coarse: true, width: 400 });
      const rail = h.$(".qx-rail")!;
      expect(getComputedStyle(rail).visibility).toBe("hidden");
      h.ctx.mobileNavOpen = true;
      await settle();
      expect(getComputedStyle(rail).visibility).toBe("visible");
      h.railItem("Home").focus();
      await h.press("Enter");
      expect(h.ctx.mobileNavOpen).toBe(false);
      expect(focused()).toBe(h.ctx.contentEl);
    });
  });

  describe("search", () => {
    // @tg: verifies:: [[openspec:sidebar#Sidebar search#Filter lists]]
    it("filters lists by name, case-insensitively, keeping the focus in the box", async () => {
      const h = await setup({ files: { Projects: "", "Side PROjects": "", Home: "" } });
      await h.click(h.byText(".qx-rail-group-row", "My lists").querySelector(".qx-rail-search-toggle")!);
      const input = h.$(".qx-rail-search[data-rail-search='lists'] input") as HTMLInputElement;
      expect(document.activeElement).toBe(input);
      await h.type(input, "pro");
      expect(h.railLabels(".qx-rail-lists .qx-rail-item")).toEqual(["Projects", "Side PROjects"]);
      expect(document.activeElement).toBe(input);
    });

    // @tg: verifies:: [[openspec:sidebar#Sidebar search]]
    it("expands a collapsed group when its search opens and filters tags too", async () => {
      const h = await setup({ files: { Home: "- [ ] a #alpha #beta" }, settings: { collapsedRailGroups: { favorites: false, lists: false, tags: true } } });
      await h.click(h.byText(".qx-rail-group-row", "Tags").querySelector(".qx-rail-search-toggle")!);
      expect(h.saved.collapsedRailGroups.tags).toBe(false);
      await h.type(h.$(".qx-rail-search[data-rail-search='tags'] input") as HTMLInputElement, "ALP");
      expect(h.$$(".qx-rail-tags .qx-rail-item").map((r) => r.querySelector(".qx-rail-label")?.textContent)).toEqual(["alpha"]);
    });

    // @tg: verifies:: [[openspec:sidebar#Sidebar search#Search in a collapsed group]]
    it("expands a collapsed Tags group and shows the filter box below its heading", async () => {
      const h = await setup({ files: { Home: "- [ ] a #x" }, settings: { collapsedRailGroups: { favorites: false, lists: false, tags: true } } });
      expect(h.$(".qx-rail-tags")).toBeNull();
      await h.click(searchToggle(h, "Tags"));
      expect(h.$(".qx-rail-tags")).not.toBeNull();
      expect(tags(h)).toEqual(["x"]);
      const box = h.$(".qx-rail-search[data-rail-search='tags']")!;
      expect(box.previousElementSibling).toBe(h.byText(".qx-rail-group-row", "Tags"));
      expect(document.activeElement).toBe(searchInput(h, "tags"));
    });

    // @tg: verifies:: [[openspec:sidebar#Sidebar search#Case-insensitive filter keeps focus]]
    it("shows only tags containing wor for WOR and keeps the focus in the box", async () => {
      const h = await setup({ files: { Home: "- [ ] a #work #homework #Worship #home" } });
      await h.click(searchToggle(h, "Tags"));
      const input = searchInput(h, "tags")!;
      await h.type(input, "WOR");
      expect(tags(h).sort()).toEqual(["Worship", "homework", "work"]);
      expect(document.activeElement).toBe(searchInput(h, "tags"));
      expect(searchInput(h, "tags")!.value).toBe("WOR");
    });
  });

  describe("search results", () => {
    // @tg: verifies:: [[openspec:sidebar#Sidebar search results#No match]]
    it("shows a No matching lists row", async () => {
      const h = await setup({ files: { Home: "" } });
      await h.click(h.byText(".qx-rail-group-row", "My lists").querySelector(".qx-rail-search-toggle")!);
      await h.type(h.$(".qx-rail-search input") as HTMLInputElement, "zzz");
      const row = h.$(".qx-rail-lists .qx-rail-no-match")!;
      expect(text(row)).toBe("No matching lists");
      expect(row.classList).toContain("qx-rail-item");
    });

    // @tg: verifies:: [[openspec:sidebar#Sidebar search results]]
    it("shows matches at their place in the tree with folders expanded; Escape closes the box and clears the filter", async () => {
      const h = await setup({
        files: { "Work/Projects": "", "Work/Admin": "", Inbox: "" },
        settings: { listTreeView: true },
      });
      await h.click(h.$(".qx-rail-folder-item")!); // collapse Work
      expect(h.railLabels(".qx-rail-lists .qx-rail-item")).toEqual(["Inbox", "Work"]);
      await h.click(h.byText(".qx-rail-group-row", "My lists").querySelector(".qx-rail-search-toggle")!);
      const input = h.$(".qx-rail-search input") as HTMLInputElement;
      await h.type(input, "proj");
      expect(h.railLabels(".qx-rail-lists .qx-rail-item")).toEqual(["Work", "Projects"]);
      await h.press("Escape", {}, input);
      expect(h.$(".qx-rail-search")).toBeNull();
      expect(h.railLabels(".qx-rail-lists .qx-rail-item")).toEqual(["Inbox", "Work"]);

      const tags = await setup({ files: { Home: "- [ ] a #x" } });
      await tags.click(tags.byText(".qx-rail-group-row", "Tags").querySelector(".qx-rail-search-toggle")!);
      await tags.type(tags.$(".qx-rail-search input") as HTMLInputElement, "nope");
      expect(text(tags.$(".qx-rail-tags .qx-rail-no-match"))).toBe("No matching tags");
      // the search button closes the box too
      await tags.click(tags.byText(".qx-rail-group-row", "Tags").querySelector(".qx-rail-search-toggle")!);
      expect(tags.$(".qx-rail-search")).toBeNull();
      expect(tags.$$(".qx-rail-tags .qx-rail-item")).toHaveLength(1);
    });

    // @tg: verifies:: [[openspec:sidebar#Sidebar search results#Matches in the tree]]
    it("shows a matching list below its folder, expanded although it was collapsed", async () => {
      const h = await setup({ files: { "Work/Projects": "", "Work/Admin": "", Inbox: "" }, settings: { listTreeView: true } });
      await h.click(h.$(".qx-rail-folder-item")!);
      expect(lists(h)).toEqual(["Inbox", "Work"]);
      await h.click(searchToggle(h, "My lists"));
      await h.type(searchInput(h, "lists")!, "proj");
      expect(lists(h)).toEqual(["Work", "Projects"]);
      const rows = h.$$(".qx-rail-lists .qx-rail-item");
      expect(rows[0].classList).toContain("qx-rail-folder-item");
      expect(rows[1].querySelector<HTMLElement>(".qx-rail-left")!.style.getPropertyValue("--qx-depth")).toBe("1");
    });

    // @tg: verifies:: [[openspec:sidebar#Sidebar search results#Matching tags in the tree]]
    it("shows only the matching tag below its expanded group", async () => {
      const h = await setup({ files: { Home: "- [ ] a #project/alpha #project/beta" }, settings: { tagTreeView: true } });
      await h.click(h.$(".qx-rail-tag-chevron")!); // collapse the group first
      expect(tags(h)).toEqual(["project"]);
      await h.click(searchToggle(h, "Tags"));
      await h.type(searchInput(h, "tags")!, "alp");
      expect(tags(h)).toEqual(["project", "alpha"]);
      expect(h.$$(".qx-rail-tags .qx-rail-item")[0].classList).toContain("qx-rail-tag-group");
    });

    // @tg: verifies:: [[openspec:sidebar#Sidebar search results#No matching tags]]
    it("shows a No matching tags row styled like a tag entry", async () => {
      const h = await setup({ files: { Home: "- [ ] a #x" }, width: 1200 });
      // jsdom has no layout: compare the styles that make up the height
      const box = (el: Element) => {
        const cs = getComputedStyle(el);
        return [cs.paddingTop, cs.paddingBottom, cs.fontSize, cs.lineHeight, cs.minHeight, cs.height];
      };
      const entryBox = box(h.$(".qx-rail-tags .qx-rail-item")!);
      await h.click(searchToggle(h, "Tags"));
      await h.type(searchInput(h, "tags")!, "nothing");
      const row = h.$(".qx-rail-tags .qx-rail-no-match")!;
      expect(text(row)).toBe("No matching tags");
      expect(h.$$(".qx-rail-tags .qx-rail-item")).toEqual([row]);
      expect(box(row)).toEqual(entryBox);
    });

    // @tg: verifies:: [[openspec:sidebar#Sidebar search results#Close the search]]
    it("closes the list search and shows all lists again on Escape or a click on the search button", async () => {
      const h = await setup({ files: { Projects: "", Home: "", Work: "" } });
      const all = lists(h);
      for (const close of ["Escape", "button"]) {
        await h.click(searchToggle(h, "My lists"));
        await h.type(searchInput(h, "lists")!, "pro");
        expect(lists(h), close).toEqual(["Projects"]);
        if (close === "Escape") await h.press("Escape", {}, searchInput(h, "lists")!);
        else await h.click(searchToggle(h, "My lists"));
        expect(searchInput(h, "lists"), close).toBeNull();
        expect(lists(h), close).toEqual(all);
      }
      // opening the search again starts with an empty box
      await h.click(searchToggle(h, "My lists"));
      expect(searchInput(h, "lists")!.value).toBe("");
      expect(lists(h)).toEqual(all);
    });
  });

  describe("stable position when favorites change", () => {
    // @tg: verifies:: [[openspec:sidebar#Stable position when favorites change#Pin from far down the list]]
    it("keeps the pinned entry at the same place on screen", async () => {
      const h = await setup({
        files: Object.fromEntries(Array.from({ length: 30 }, (_, i) => [`L${String(i).padStart(2, "0")}`, ""])),
        settings: { pinnedLists: ["L00"] },
      });
      const restore = fakeRailLayout();
      try {
        const rail = h.$(".qx-rail")!;
        rail.scrollTop = 600;
        const entry = () => h.$(`[data-rail-key="lists:list:L25"]`)!;
        const before = entry().getBoundingClientRect().top;
        await h.click(entry().querySelector(".qx-rail-pin")!);
        expect(favorites(h)).toHaveLength(2); // "My favorites" grew by one row
        expect(entry().getBoundingClientRect().top).toBe(before);
        expect(h.$(".qx-rail")!.scrollTop).toBe(630);
      } finally {
        restore();
      }
    });

    // @tg: verifies:: [[openspec:sidebar#Stable position when favorites change#Unpin from far down the list]]
    it("keeps the unpinned entry at the same place on screen", async () => {
      const h = await setup({
        files: Object.fromEntries(Array.from({ length: 30 }, (_, i) => [`L${String(i).padStart(2, "0")}`, ""])),
        settings: { pinnedLists: ["L00", "L25"] },
      });
      const restore = fakeRailLayout();
      try {
        const rail = h.$(".qx-rail")!;
        rail.scrollTop = 600;
        const entry = () => h.$(`.qx-rail-lists [data-rail-key="lists:list:L25"]`)!;
        const before = entry().getBoundingClientRect().top;
        await h.click(entry().querySelector(".qx-rail-pin")!);
        expect(favorites(h).map(label)).toEqual(["L00"]); // "My favorites" shrank by one row
        expect(entry().getBoundingClientRect().top).toBe(before);
        expect(h.$(".qx-rail")!.scrollTop).toBe(570);
      } finally {
        restore();
      }
    });
  });

  /**
   * jsdom has no layout: give every direct child of the sidebar a height of 30 px, stacked from the top, and make
   * the sidebar 300 px high and scrollable.
   */
  function fakeRailLayout() {
    const proto = Element.prototype;
    const orig = proto.getBoundingClientRect;
    proto.getBoundingClientRect = function (this: Element) {
      const rail = this.closest(".qx-rail") as HTMLElement | null;
      if (!rail || this === rail) return orig.call(this);
      let child: Element | null = this;
      while (child && child.parentElement !== rail) child = child.parentElement;
      const idx = child ? [...rail.children].indexOf(child) : 0;
      const top = idx * 30 - rail.scrollTop;
      return { top, bottom: top + 30, left: 0, right: 196, width: 196, height: 30, x: 0, y: top, toJSON() {} } as DOMRect;
    };
    const sh = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "scrollHeight");
    const ch = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "clientHeight");
    Object.defineProperty(HTMLElement.prototype, "scrollHeight", {
      configurable: true,
      get(this: HTMLElement) {
        return this.classList.contains("qx-rail") ? this.children.length * 30 : 0;
      },
    });
    Object.defineProperty(HTMLElement.prototype, "clientHeight", {
      configurable: true,
      get(this: HTMLElement) {
        return this.classList.contains("qx-rail") ? 300 : 0;
      },
    });
    return () => {
      proto.getBoundingClientRect = orig;
      if (sh) Object.defineProperty(HTMLElement.prototype, "scrollHeight", sh);
      if (ch) Object.defineProperty(HTMLElement.prototype, "clientHeight", ch);
    };
  }

  // @tg: verifies:: [[openspec:sidebar#Opened list in sight]]
  describe("opened list", () => {
    /** 30 lists, with a task of today in `L25` */
    const files = Object.fromEntries(Array.from({ length: 30 }, (_, i) => [`L${String(i).padStart(2, "0")}`, i === 25 ? "- [ ] a 📅 2026-12-05" : ""]));
    const favorite = '[data-rail-key="favorites:list:L25"]';

    /** jsdom has no layout: every entry with a key is 30 px high, stacked from the top, and the buttons at the bottom cover all below 270 px */
    beforeEach(() => {
      const orig = Element.prototype.getBoundingClientRect;
      vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
        if (this.matches(".qx-rail-foot")) return new DOMRect(0, 270, 196, 30);
        const rail = this.matches("[data-rail-key]") && this.closest(".qx-rail");
        if (!rail) return orig.call(this);
        return new DOMRect(0, [...rail.querySelectorAll("[data-rail-key]")].indexOf(this) * 30 - rail.scrollTop, 196, 30);
      });
    });
    afterEach(() => vi.restoreAllMocks());

    async function openFromRow(h: Harness, name = "L25") {
      await h.contextmenu(h.$(".qx-task-list", h.row("a"))!);
      await h.chooseMenu("Open list");
      expect(h.ctx.activeListName).toBe(name);
      return h.$(".qx-rail")!.scrollTop;
    }

    // @tg: verifies:: [[openspec:sidebar#Opened list in sight#Open a list further down]]
    it("scrolls the entry into sight, clear of the buttons at the bottom", async () => {
      const h = await setup({ files });
      expect(await openFromRow(h)).toBeGreaterThan(0);
      const { top, bottom } = listItem(h, "L25").getBoundingClientRect();
      expect([top, bottom]).toEqual([120, 150]);
      expect(listItem(h, "L25").classList.contains("is-active")).toBe(true);
    });

    // @tg: verifies:: [[openspec:sidebar#Opened list in sight#Entry already in sight]]
    it("does not scroll while the entry in My favorites is in sight", async () => {
      const h = await setup({ files, settings: { pinnedLists: ["L25"] } });
      expect(h.$(favorite)).not.toBeNull();
      expect(await openFromRow(h)).toBe(0);
    });

    // @tg: verifies:: [[openspec:sidebar#Opened list in sight#Collapsed lists]]
    it("expands My lists if it is collapsed", async () => {
      const h = await setup({ files, settings: { collapsedRailGroups: { lists: true } as never } });
      expect(listItem(h, "L25")).toBeNull();
      expect(await openFromRow(h)).toBeGreaterThan(0);
      expect(listItem(h, "L25").getBoundingClientRect().top).toBe(120);
      expect(h.saved.collapsedRailGroups?.lists).toBe(false);
    });

    // @tg: verifies:: [[openspec:sidebar#Opened list in sight#Collapsed folders]]
    it("expands only the folders around the list", async () => {
      const name = "Area/Deep/Work";
      const h = await setup({ files: { [name]: "- [ ] a 📅 2026-12-05", "Other/X": "" }, settings: { listTreeView: true } });
      for (const f of ["Area", "Area/Deep", "Other"]) h.ctx.collapsedListFolders.add(f);
      await settle();
      expect(listItem(h, name)).toBeNull();
      await openFromRow(h, name);
      expect(listItem(h, name)).not.toBeNull();
      expect([...h.ctx.collapsedListFolders]).toEqual(["Other"]);
    });

    // @tg: verifies:: [[openspec:sidebar#Opened list in sight#List left out by the search]]
    it("leaves the search alone", async () => {
      const h = await setup({ files });
      Object.assign(h.ctx.railSearch.lists, { open: true, query: "L01" });
      await settle();
      expect(await openFromRow(h)).toBe(0);
      expect(h.ctx.railSearch.lists.query).toBe("L01");
      expect(listItem(h, "L25")).toBeNull();
    });

    it("leaves a closed drawer alone", async () => {
      const h = await setup({ files, settings: { collapsedRailGroups: { lists: true } as never } });
      h.ctx.railDrawer = true;
      expect(await openFromRow(h)).toBe(0);
      expect(h.ctx.mobileNavOpen).toBe(false);
      expect(listItem(h, "L25")).toBeNull();
    });
  });

  describe("resizable", () => {
    // @tg: verifies:: [[openspec:sidebar#Resizable sidebar#Reset the width]]
    it("restores the default width of 196 pixels on double-click", async () => {
      const h = await setup({ settings: { railWidth: 300 } });
      expect(h.$(".qx-rail")!.style.getPropertyValue("--qx-rail-width")).toBe("300px");
      await h.dblclick(h.$(".qx-rail-resizer")!);
      expect(h.$(".qx-rail")!.style.getPropertyValue("--qx-rail-width")).toBe("196px");
      expect(h.saved.railWidth).toBe(196);
    });

    // @tg: verifies:: [[openspec:sidebar#Resizable sidebar]]
    it("resizes between 150 and 480 pixels by dragging and saves the width", async () => {
      const h = await setup();
      const pointer = railBorder(h);
      pointer("pointerdown", 196);
      pointer("pointermove", 296);
      expect(h.$(".qx-rail")!.style.getPropertyValue("--qx-rail-width")).toBe("296px");
      pointer("pointermove", 1000);
      expect(h.$(".qx-rail")!.style.getPropertyValue("--qx-rail-width")).toBe("480px");
      pointer("pointermove", 0);
      expect(h.$(".qx-rail")!.style.getPropertyValue("--qx-rail-width")).toBe("150px");
      pointer("pointermove", 246);
      pointer("pointerup", 246);
      await h.press("Shift", {}, h.root); // let pending saves run
      expect(h.saved.railWidth).toBe(246);
    });

    // @tg: verifies:: [[openspec:sidebar#Resizable sidebar#Resize within limits]]
    it("stops at 150 pixels when dragged to 100 and at 480 pixels when dragged to 600", async () => {
      const h = await setup();
      const pointer = railBorder(h);
      pointer("pointerdown", 196);
      pointer("pointermove", 100);
      expect(h.$(".qx-rail")!.style.getPropertyValue("--qx-rail-width")).toBe("150px");
      pointer("pointermove", 600);
      expect(h.$(".qx-rail")!.style.getPropertyValue("--qx-rail-width")).toBe("480px");
      pointer("pointerup", 600);
      await settle();
      expect(h.saved.railWidth).toBe(480);
    });

    // @tg: verifies:: [[openspec:sidebar#Resizable sidebar#Width is saved]]
    it("keeps a width of 260 pixels after a restart", async () => {
      const h = await setup();
      const pointer = railBorder(h);
      pointer("pointerdown", 196);
      pointer("pointermove", 260);
      pointer("pointerup", 260);
      await settle();
      expect(h.saved.railWidth).toBe(260);
      await h.restart();
      expect(h.$(".qx-rail")!.style.getPropertyValue("--qx-rail-width")).toBe("260px");
    });
  });

  /** Pointer events on the sidebar's right border, at a horizontal position (the sidebar starts at 0 and is 196 px wide) */
  function railBorder(h: Harness) {
    const rail = h.$(".qx-rail")!;
    rail.getBoundingClientRect = () => ({ width: 196, height: 600, top: 0, left: 0, right: 196, bottom: 600, x: 0, y: 0, toJSON() {} }) as DOMRect;
    const handle = h.$(".qx-rail-resizer")!;
    return (type: string, clientX: number) => {
      const ev = new MouseEvent(type, { clientX, button: 0, bubbles: true, cancelable: true });
      Object.defineProperty(ev, "pointerId", { value: 1 });
      handle.dispatchEvent(ev);
    };
  }

  describe("settings button", () => {
    // @tg: verifies:: [[openspec:sidebar#Settings button#Open the settings]]
    it("opens Obsidian's settings on the plugin's tab", async () => {
      const h = await setup();
      await h.click(h.$(".qx-rail-foot .qx-rail-settings")!);
      expect(h.app.setting.opened).toBe(true);
      expect(h.app.setting.tabId).toBe("quiet-tasks");
    });

    // @tg: verifies:: [[openspec:sidebar#Settings button#Always visible]]
    it("keeps the gear at the bottom of the sidebar below a long list of tags", async () => {
      const many = Array.from({ length: 60 }, (_, i) => `#tag${i}`).join(" ");
      const h = await setup({ files: { Home: `- [ ] a ${many}` }, width: 1200 });
      expect(h.$$(".qx-rail-tags .qx-rail-item")).toHaveLength(60);
      const rail = h.$(".qx-rail")!;
      const foot = h.$(".qx-rail-foot")!;
      expect(rail.lastElementChild).toBe(foot);
      expect(foot.querySelector(".qx-rail-settings")).not.toBeNull();
      // jsdom has no layout: the footer sticks to the bottom of the scrolling sidebar
      const cs = getComputedStyle(foot);
      expect(cs.position).toBe("sticky");
      expect(cs.bottom).toBe("-12px");
      expect(cs.zIndex).toBe("1");
      rail.scrollTop = 10000;
      await h.click(foot.querySelector(".qx-rail-settings")!);
      expect(h.app.setting.opened).toBe(true);
    });
  });

  describe("activity button", () => {
    // @tg: verifies:: [[openspec:sidebar#Activity button#Left of the gear]]
    it("stands left of the gear, without a label", async () => {
      const h = await setup();
      const buttons = h.$$(".qx-rail-foot button");
      expect(buttons.map((b) => b.getAttribute("aria-label"))).toEqual(["Activity", "Open settings"]);
      expect(buttons.map((b) => text(b))).toEqual(["", ""]);
    });

    // @tg: verifies:: [[openspec:sidebar#Activity button#Open Activity]]
    it("shows Activity and is marked active", async () => {
      const h = await setup();
      expect(activityButton(h).classList).not.toContain("is-active");
      await h.click(activityButton(h));
      expect(text(h.$(".qx-title"))).toBe("Activity");
      expect(activityButton(h).classList).toContain("is-active");
      expect(activityButton(h).getAttribute("aria-current")).toBe("page");
      expect(h.$$(".qx-rail-item.is-active")).toHaveLength(0);
    });
  });

  describe("goals entry", () => {
    // @tg: verifies:: [[openspec:sidebar#Section entries and counts#Open Goals]]
    it("shows the goals and marks the entry Goals", async () => {
      const h = await setup({ files: { Home: "", "Projects/Goals/Ship v2.md": "" } });
      await h.click(h.railItem("Goals"));
      expect(h.$(".qx-goals")).not.toBeNull();
      expect(h.railItem("Goals").classList.contains("is-active")).toBe(true);
    });
  });

  describe("goal count", () => {
    // @tg: verifies:: [[openspec:sidebar#Section counts#Goal count]]
    it("counts the active goals", async () => {
      const g = (n: string, fm = "") => [`Projects/Goals/${n}.md`, fm ? `---\n${fm}\n---\n` : ""];
      const h = await setup({ files: Object.fromEntries([g("A"), g("B"), g("C"), g("D", "state: reached"), g("E", "state: dropped")]) });
      expect(badge(h.railItem("Goals"))).toBe("3");
    });

    // @tg: verifies:: [[openspec:sidebar#Section counts#No active goal]]
    it("shows no badge without an active goal", async () => {
      const h = await setup({ files: { "Projects/Goals/D.md": "---\nstate: reached\n---\n" } });
      expect(badge(h.railItem("Goals"))).toBeNull();
    });
  });
});

describe("sidebar: hiding", () => {
  const shownRail = (h: Harness) => !!h.$(".qx-rail");
  const handle = (h: Harness) => h.$(".qx-rail-handle");

  // @tg: verifies:: [[openspec:sidebar#Hiding the sidebar#Hide and show on desktop]]
  it("hides the sidebar on desktop and shows it again with its previous width", async () => {
    const h = await setup({ files: { Home: "- [ ] a" }, settings: { railWidth: 260 } });
    expect(shownRail(h)).toBe(true);
    await h.runCommand("Toggle sidebar");
    expect(shownRail(h)).toBe(false);
    expect(h.$(".qx-rail-resizer")).toBeNull();
    expect(handle(h)).not.toBeNull();
    // the board takes the rest of the width
    expect(h.root.firstElementChild).toBe(handle(h));
    expect(h.saved.sidebarHidden).toBe(true);
    await h.runCommand("Toggle sidebar");
    expect(shownRail(h)).toBe(true);
    expect(handle(h)).toBeNull();
    expect(h.$(".qx-rail")!.style.getPropertyValue("--qx-rail-width")).toBe("260px");
    expect(h.saved.sidebarHidden).toBe(false);
  });

  // @tg: verifies:: [[openspec:sidebar#Hiding the sidebar#Show from the edge handle]]
  it("shows the sidebar again when the edge handle is clicked", async () => {
    const h = await setup({ files: { Home: "- [ ] a" }, settings: { sidebarHidden: true } });
    expect(shownRail(h)).toBe(false);
    expect(handle(h)!.getAttribute("aria-label")).toBe("Show sidebar");
    await h.click(handle(h)!);
    expect(shownRail(h)).toBe(true);
    expect(h.saved.sidebarHidden).toBe(false);
  });

  // @tg: verifies:: [[openspec:sidebar#Hiding the sidebar#Remembered]]
  it("keeps the sidebar hidden after a restart", async () => {
    const h = await setup({ files: { Home: "- [ ] a" } });
    await h.runCommand("Toggle sidebar");
    await h.restart();
    expect(shownRail(h)).toBe(false);
    expect(handle(h)).not.toBeNull();
  });

  // @tg: verifies:: [[openspec:sidebar#Hiding the sidebar#Phone layout]]
  it("opens and closes the drawer in the phone layout and saves nothing", async () => {
    const h = await setup({ files: { Home: "- [ ] a" }, coarse: true, width: 400 });
    const saves = h.data.saves;
    expect(h.$(".qx-rail")!.classList).not.toContain("is-mobile-open");
    await h.runCommand("Toggle sidebar");
    expect(h.$(".qx-rail")!.classList).toContain("is-mobile-open");
    await h.runCommand("Toggle sidebar");
    expect(h.$(".qx-rail")!.classList).not.toContain("is-mobile-open");
    expect(h.data.saves).toBe(saves);
  });

  // @tg: verifies:: [[openspec:sidebar#Hiding the sidebar#Hidden state does not affect the phone layout]]
  it("ignores the hidden state in the phone layout", async () => {
    const h = await setup({ files: { Home: "- [ ] a" }, settings: { sidebarHidden: true } });
    expect(handle(h)).not.toBeNull();
    // the view becomes 400 pixels wide
    setViewWidth(400);
    h.ctx.refresh();
    await settle();
    expect(handle(h)).toBeNull();
    expect(shownRail(h)).toBe(true);
    await h.click(h.$(".qx-mobile-menu-btn")!);
    expect(h.$(".qx-rail")!.classList).toContain("is-mobile-open");
  });
});

describe("deadline-only tasks in the section counts", () => {
  // @tg: verifies:: [[openspec:sidebar#Section counts#Deadline-only tasks in the counts]]
  it("counts deadline-only tasks in My day by their deadline and not in Unscheduled", async () => {
    const h = await setup({ files: { Home: "- [ ] a 🗓️ 2026-12-18\n- [ ] b 🗓️ 2026-12-15\n- [ ] c 🗓️ 2026-12-31" }, now: "2026-12-18T10:00" });
    expect(badge(h.railItem("My day"))).toBe("2");
    expect(badge(h.railItem("Unscheduled"))).toBeNull();
  });
});

describe("filtering from the sidebar", () => {
  const FILES = { Home: "- [ ] a #x #y 📅 2026-12-05\n- [ ] b #x 📅 2026-12-05", Work: "- [ ] c #y 📅 2026-12-05\n- [ ] d 📅 2026-12-05", Errands: "- [ ] e 📅 2026-12-05" };
  const SHIFT = { shiftKey: true };
  const CTRL = { ctrlKey: true };
  const tagItem = (h: Harness, tag: string) => h.$(`.qx-rail-tags [data-rail-key="tags:tag:${tag}"]`)!;
  const filters = (h: Harness) => h.ctx.filters.map((f) => (f.negated ? "-" : "") + (f.kind === "tag" ? "#" : "") + f.value);
  const open = (defaultSection = "day") => setup({ files: FILES, now: "2026-12-05T10:00", settings: { defaultSection: defaultSection as "day" } });
  const marked = (h: Harness, cls: string) => h.$$(`.qx-rail-lists .qx-rail-item.${cls}, .qx-rail-tags .qx-rail-item.${cls}`).map(label);

  // @tg: verifies:: [[openspec:sidebar#Filtering from the sidebar#Add a list with Shift]]
  it("adds a list to the filters with Shift+click", async () => {
    const h = await open("all");
    await h.click(listItem(h, "Work"), SHIFT);
    await h.click(listItem(h, "Home"), SHIFT);
    expect(h.ctx.section).toBe("all");
    expect(h.titles().sort()).toEqual(["a", "b", "c", "d"]);
    expect(marked(h, "is-active").sort()).toEqual(["Home", "Work"]);
  });

  // @tg: verifies:: [[openspec:sidebar#Filtering from the sidebar#Add a tag with Shift]]
  it("narrows by a second tag with Shift+click and removes one with another", async () => {
    const h = await open();
    await h.click(tagItem(h, "x"));
    await h.click(tagItem(h, "y"), SHIFT);
    expect(h.titles()).toEqual(["a"]);
    expect(marked(h, "is-active").sort()).toEqual(["x", "y"]);
    await h.click(tagItem(h, "x"), SHIFT);
    expect(filters(h)).toEqual(["#y"]);
  });

  // @tg: verifies:: [[openspec:sidebar#Filtering from the sidebar#Hide with Ctrl]]
  it("adds negative filters with Ctrl+click and marks their entries", async () => {
    const h = await open();
    await h.click(tagItem(h, "x"));
    await h.click(listItem(h, "Work"), CTRL);
    await h.click(tagItem(h, "y"), { metaKey: true });
    expect(filters(h)).toEqual(["#x", "-Work", "-#y"]);
    expect(marked(h, "is-negated")).toEqual(["-Work", "-y"]);
    expect(h.titles()).toEqual(["b"]);
  });

  // @tg: verifies:: [[openspec:sidebar#Filtering from the sidebar#Opposite replaced]]
  it("replaces a negative filter by the positive one", async () => {
    const h = await open();
    await h.click(tagItem(h, "x"), CTRL);
    await h.click(tagItem(h, "x"), SHIFT);
    expect(filters(h)).toEqual(["#x"]);
  });

  // @tg: verifies:: [[openspec:sidebar#Filtering from the sidebar#Add a list on the page of another]]
  it("goes from a list's page to All with both lists on Shift+click", async () => {
    const h = await open();
    await h.click(listItem(h, "Work"));
    await h.click(listItem(h, "Home"), SHIFT);
    expect(h.ctx.section).toBe("all");
    expect(filters(h)).toEqual(["Work", "Home"]);
  });

  // @tg: verifies:: [[openspec:sidebar#Filtering from the sidebar#Hide a list on the page of another]]
  it("goes from a list's page to All without the list on Ctrl+click", async () => {
    const h = await open();
    await h.click(listItem(h, "Work"));
    await h.click(listItem(h, "Home"), CTRL);
    expect(h.ctx.section).toBe("all");
    expect(filters(h)).toEqual(["-Home"]);
    expect(h.titles().sort()).toEqual(["c", "d", "e"]);
  });

  // @tg: verifies:: [[openspec:sidebar#Filtering from the sidebar#A click selects only one]]
  it("selects only the clicked tag or list without a modifier", async () => {
    const h = await open("all");
    for (const el of [listItem(h, "Work"), listItem(h, "Home"), tagItem(h, "x")]) await h.click(el, SHIFT);
    await h.click(tagItem(h, "y"));
    expect(filters(h)).toEqual(["#y"]);
    await h.click(listItem(h, "Home"), SHIFT);
    await h.click(listItem(h, "Work"));
    expect(h.ctx.section).toBe("single-list");
    expect(filters(h)).toEqual(["#y"]);
    expect(h.titles()).toEqual(["c"]);
  });

  // @tg: verifies:: [[openspec:sidebar#Filtering from the sidebar#From a board without filters]]
  it("shows All when a filter is added on Memos, but stays in Statistics", async () => {
    const h = await open();
    await h.click(h.railItem("Memos"));
    await h.click(tagItem(h, "x"), CTRL);
    expect(h.ctx.section).toBe("all");
    expect(h.titles().sort()).toEqual(["c", "d", "e"]);
    await h.click(h.railItem("Statistics"));
    await h.click(listItem(h, "Work"), SHIFT);
    expect(h.ctx.section).toBe("stats");
  });
});

describe("show and hide in the menus on phones and tablets", () => {
  const WORK = { name: "Work", tags: [{ tag: "x", includeSubtags: true }], color: "blue", icon: "briefcase" };
  const open = () => setup({ files: { Home: "- [ ] a #x\n- [ ] b", Work: "- [ ] c" }, settings: { defaultSection: "all", contexts: [WORK] } });
  const entry = (h: Harness, key: string) => h.$(`.qx-rail [data-rail-key="${key}"]`)!;
  const menuEnd = async (h: Harness, key: string, n: number) => {
    await h.contextmenu(entry(h, key));
    return h.menu.items.map((i) => (i.isSeparator ? "---" : i.title)).slice(-n);
  };
  const was = Platform.isMobile;
  beforeEach(() => {
    Platform.isMobile = true;
  });
  afterEach(() => {
    Platform.isMobile = was;
  });

  // @tg: verifies:: [[openspec:sidebar#Show and hide in the menus on phones and tablets#End of a list's menu]]
  it("ends the menu of a list with Show, Hide and Delete, and adds the list to the filters", async () => {
    const h = await open();
    expect(await menuEnd(h, "lists:list:Work", 5)).toEqual(["---", "Show tasks from this list", "Hide tasks from this list", "---", "Delete list"]);
    await h.chooseMenu("Show tasks from this list");
    expect(h.titles()).toEqual(["c"]);
  });

  // @tg: verifies:: [[openspec:sidebar#Show and hide in the menus on phones and tablets#End of a context's menu]]
  it("ends the menu of a context with Show, Hide and Delete, and hides the context", async () => {
    const h = await open();
    expect(await menuEnd(h, "contexts:Work", 5)).toEqual(["---", "Show tasks in this context", "Hide tasks in this context", "---", "Delete context"]);
    await h.chooseMenu("Hide tasks in this context");
    expect(h.titles().sort()).toEqual(["b", "c"]);
  });

  // @tg: verifies:: [[openspec:sidebar#Show and hide in the menus on phones and tablets#Hide a tag from its menu]]
  it("hides a tag from its menu, closes the drawer and ticks the entry", async () => {
    const h = await open();
    h.ctx.mobileNavOpen = true;
    expect(await menuEnd(h, "tags:tag:x", 3)).toEqual(["---", "Show tasks with this tag", "Hide tasks with this tag"]);
    await h.chooseMenu("Hide tasks with this tag");
    expect(h.ctx.mobileNavOpen).toBe(false);
    expect(h.titles().sort()).toEqual(["b", "c"]);
    await h.contextmenu(entry(h, "tags:tag:x"));
    expect(h.menuItem("Hide tasks with this tag").checked).toBe(true);
    expect(h.menuItem("Show tasks with this tag").checked).toBe(false);
    await h.chooseMenu("Hide tasks with this tag");
    expect(h.ctx.filters).toEqual([]);
  });

  // @tg: verifies:: [[openspec:sidebar#Show and hide in the menus on phones and tablets#Not on computers]]
  it("leaves the menus on computers without them", async () => {
    Platform.isMobile = false;
    const h = await open();
    for (const key of ["lists:list:Work", "tags:tag:x", "contexts:Work"]) {
      expect((await menuEnd(h, key, 99)).filter((t) => /^(Show|Hide) tasks/.test(t))).toEqual([]);
    }
  });
});
