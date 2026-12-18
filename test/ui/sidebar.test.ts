// @vitest-environment jsdom
// UI tests for openspec/specs/sidebar/spec.md
import { describe, expect, it } from "vitest";
import { Harness, setup, text } from "./harness";

/** Text of an entry's count badge, or null */
const badge = (el: HTMLElement) => el.querySelector(".sx-rail-badge")?.textContent ?? null;

describe("sidebar", () => {
  describe("header", () => {
    // @tg: verifies:: [[openspec:sidebar#Sidebar header#Quick add from the sidebar]]
    it("opens the New task dialog from the + next to the plugin's name", async () => {
      const h = await setup({ files: { Home: "- [ ] a", Work: "- [ ] b" } });
      expect(text(h.$(".sx-logo"))).toBe("Shixu");
      await h.click(h.$(".sx-logo-add")!);
      expect(h.modal.titleEl.textContent).toBe("New task");
    });

    // @tg: verifies:: [[openspec:sidebar#Sidebar header]]
    it("presets the shown list", async () => {
      const h = await setup({ files: { Home: "- [ ] a", Work: "- [ ] b" } });
      await h.click(h.railItem("Work"));
      await h.click(h.$(".sx-logo-add")!);
      expect((h.modal.contentEl.querySelector(".sx-field-list") as HTMLSelectElement).value).toBe("Work");
    });
  });

  describe("section entries", () => {
    // @tg: verifies:: [[openspec:sidebar#Section entries and counts#Switch section]]
    it("shows the clicked section and marks its entry active", async () => {
      const h = await setup();
      expect(h.railItem("My day").classList).toContain("is-active");
      await h.click(h.railItem("Matrix"));
      expect(h.$(".sx-quad-grid")).not.toBeNull();
      expect(h.railItem("Matrix").classList).toContain("is-active");
      expect(h.$$(".sx-rail .sx-rail-item.is-active")).toHaveLength(1);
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
          "Shixu/Memos/a.md": "memo",
          "Shixu/Memos/Ideas/b.md": "memo",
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
      const ic = home.querySelector(".sx-list-ic")!;
      expect(ic.classList).toContain("c-teal");
      expect(ic.getAttribute("data-icon")).toBe("home");
      expect(badge(home)).toBe("2");
      expect(badge(h.railItem("Work"))).toBeNull();
      expect(home.querySelector(".sx-rail-pin")).not.toBeNull();
      expect(home.querySelector(".sx-rail-more")).not.toBeNull();

      await h.click(ic);
      expect(h.modal.titleEl.textContent).toBe("List appearance");
      h.modal.close();
      expect(h.$(".sx-title")?.textContent).toBe("My day"); // the icon click doesn't open the list

      await h.contextmenu(home);
      expect(h.menu.titles()).toContain("Rename list");
      await h.click(h.railItem("Home").querySelector(".sx-rail-more")!);
      expect(h.menu.titles()).toContain("Delete list");

      // The group header has buttons for search, tree display and "New list"
      const head = h.byText(".sx-rail-group-row", "My lists");
      expect(h.$$("button", head).map((b) => b.title)).toEqual(["Collapse", "Search", "View as tree", "New list"]);
    });

    // @tg: verifies:: [[openspec:sidebar#My lists]]
    it("reorders lists by dragging and moves tasks dropped on a list", async () => {
      const h = await setup({ files: { A: "- [ ] a1", B: "- [ ] b1", C: "- [ ] c1" } });
      await h.drag(h.railItem("C"), h.railItem("A"));
      expect(h.railLabels(".sx-rail-lists .sx-rail-item")).toEqual(["C", "A", "B"]);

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
  });

  describe("list tree display", () => {
    // @tg: verifies:: [[openspec:sidebar#List tree display#Tree of nested lists]]
    it("shows lists before folders, with nested lists indented below their folder", async () => {
      const h = await setup({
        files: { "Work/Projects": "- [ ] p", "Work/Admin": "- [ ] a\n- [ ] b", Inbox: "" },
        settings: { listOrder: ["Work/Projects", "Inbox", "Work/Admin"], listTreeView: true },
      });
      const rows = h.$$(".sx-rail-lists .sx-rail-item");
      expect(rows.map((r) => r.querySelector(".sx-rail-label")?.textContent)).toEqual(["Inbox", "Work", "Projects", "Admin"]);
      expect(rows[1].classList).toContain("sx-rail-folder-item");
      const depth = (r: HTMLElement) => r.querySelector<HTMLElement>(".sx-rail-left")!.style.getPropertyValue("--sx-depth");
      expect(rows.map(depth)).toEqual(["0", "0", "1", "1"]);
    });

    // @tg: verifies:: [[openspec:sidebar#List tree display]]
    it("counts a folder's open tasks, collapses it for the session and is saved as a setting", async () => {
      const h = await setup({ files: { "Work/Projects": "- [ ] p", "Work/Admin": "- [ ] a\n- [ ] b", Inbox: "" } });
      expect(h.railLabels(".sx-rail-lists .sx-rail-item")).toEqual(["Inbox", "Work/Admin", "Work/Projects"]);
      await h.click(h.$(".sx-rail-tree-toggle")!);
      expect(h.saved.listTreeView).toBe(true);
      const folder = h.$(".sx-rail-folder-item")!;
      expect(badge(folder)).toBe("3");
      await h.click(folder);
      expect(h.railLabels(".sx-rail-lists .sx-rail-item")).toEqual(["Inbox", "Work"]);
      await h.closeView();
      await h.openView();
      expect(h.railLabels(".sx-rail-lists .sx-rail-item")).toEqual(["Inbox", "Work", "Admin", "Projects"]);
    });
  });

  describe("tags", () => {
    // @tg: verifies:: [[openspec:sidebar#Tags group#Tag counts]]
    it("sorts tags by open count and hides a zero count", async () => {
      const h = await setup({ files: { Home: "- [x] old #b ✅ 2026-12-01\n- [ ] one #a\n- [ ] two #a" } });
      const tags = h.$$(".sx-rail-tags .sx-rail-item");
      expect(tags.map((t) => t.querySelector(".sx-rail-label")?.textContent)).toEqual(["a", "b"]);
      expect(tags.map(badge)).toEqual(["2", null]);
    });

    // @tg: verifies:: [[openspec:sidebar#Tags group]]
    it("includes subtask tags, shows a hint without tags and offers pin and ⋯ menu", async () => {
      const empty = await setup({ files: { Home: "- [ ] a" } });
      expect(text(empty.$(".sx-rail-tags"))).toBe("No tags yet (type #tag in a task)");

      const h = await setup({ files: { Home: "- [ ] a\n  - [ ] sub #deep" } });
      const tag = h.railItem("deep");
      expect(badge(tag)).toBe("1");
      expect(tag.querySelector(".sx-rail-pin")).not.toBeNull();
      await h.click(tag.querySelector(".sx-rail-more")!);
      expect(h.menu.titles()).toEqual(["Pin to favorites"]);
      await h.chooseMenu("Pin to favorites");
      await h.contextmenu(h.$(".sx-rail-tags .sx-rail-item")!);
      expect(h.menu.titles()).toEqual(["Unpin from favorites"]);
    });
  });

  describe("tag tree display", () => {
    // @tg: verifies:: [[openspec:sidebar#Tag tree display#Nested tags]]
    it("shows a group row for an unused parent path with its tags below", async () => {
      const h = await setup({ files: { Home: "- [ ] a #project/a\n- [ ] b #project/b" }, settings: { tagTreeView: true } });
      const rows = h.$$(".sx-rail-tags .sx-rail-item");
      expect(rows.map((r) => r.querySelector(".sx-rail-label")?.textContent)).toEqual(["project", "a", "b"]);
      expect(rows[0].classList).toContain("sx-rail-tag-group");
      expect(rows[0].dataset.railKey).toBeUndefined(); // not a tag itself
      expect(rows[1].querySelector<HTMLElement>(".sx-rail-left")!.style.getPropertyValue("--sx-depth")).toBe("1");
    });

    // @tg: verifies:: [[openspec:sidebar#Tag tree display]]
    it("puts tags without children before groups and collapses groups", async () => {
      const h = await setup({ files: { Home: "- [ ] a #area/x\n- [ ] b #solo\n- [ ] c #area/y" }, settings: { tagTreeView: true } });
      const labels = () => h.$$(".sx-rail-tags .sx-rail-item").map((r) => r.querySelector(".sx-rail-label")?.textContent);
      expect(labels()).toEqual(["solo", "area", "x", "y"]);
      await h.click(h.$(".sx-rail-tag-chevron")!);
      expect(labels()).toEqual(["solo", "area"]);
    });
  });

  describe("my favorites", () => {
    // @tg: verifies:: [[openspec:sidebar#My favorites#Pinned tag no longer in use]]
    it("hides a pinned tag no task uses, but keeps it pinned", async () => {
      const h = await setup({ files: { Home: "- [ ] a #old" }, settings: { pinnedTags: ["old"] } });
      const favLabels = () => favorites(h).map((r) => r.querySelector(".sx-rail-label")?.textContent);
      expect(favLabels()).toEqual(["old"]);
      await h.vault.externalModify("Shixu/Tasks/Home.md", "# Home\n\n- [ ] a\n");
      await h.store.load(false);
      h.ctx.render();
      expect(favLabels()).toEqual([]);
      expect(h.settings.pinnedTags).toEqual(["old"]);
    });

    // @tg: verifies:: [[openspec:sidebar#My favorites]]
    it("shows pinned lists, then pinned tags, in pin order, and a hint when nothing is pinned", async () => {
      const h = await setup({ files: { A: "- [ ] x #t1 #t2", B: "", C: "" } });
      expect(text(h.byText(".sx-rail-empty-tag", /Nothing pinned yet/))).toMatch(/Nothing pinned yet/);
      await h.click(h.railItem("t2").querySelector(".sx-rail-pin")!);
      await h.click(h.railItem("C").querySelector(".sx-rail-pin")!);
      await h.click(h.railItem("A").querySelector(".sx-rail-pin")!);
      await h.click(h.railItem("t1").querySelector(".sx-rail-pin")!);
      expect(favorites(h).map((r) => r.querySelector(".sx-rail-label")?.textContent)).toEqual(["C", "A", "t2", "t1"]);
      expect(h.saved.pinnedLists).toEqual(["C", "A"]);
      // favorites behave like the entries in My lists and Tags
      await h.click(favorites(h)[0]);
      expect(h.$(".sx-title")?.textContent).toBe("C");
      await h.click(favorites(h)[2]);
      expect(h.ctx.activeTag).toBe("t2");
    });
  });

  /** Entries of "My favorites" (between its heading and the "My lists" heading) */
  function favorites(h: Harness): HTMLElement[] {
    const out: HTMLElement[] = [];
    let el = h.byText(".sx-rail-group-row", "My favorites").nextElementSibling as HTMLElement | null;
    while (el && !el.classList.contains("sx-rail-group-row")) {
      if (el.classList.contains("sx-rail-item")) out.push(el);
      el = el.nextElementSibling as HTMLElement | null;
    }
    return out;
  }

  describe("collapsible groups", () => {
    // @tg: verifies:: [[openspec:sidebar#Collapsible groups#Collapse tags]]
    it("hides the tags when the heading is clicked, also after a restart", async () => {
      const h = await setup({ files: { Home: "- [ ] a #x" } });
      await h.click(h.byText(".sx-rail-group-toggle", "Tags"));
      expect(h.$(".sx-rail-tags")).toBeNull();
      expect(h.saved.collapsedRailGroups.tags).toBe(true);
      await h.restart();
      expect(h.$(".sx-rail-tags")).toBeNull();
      await h.click(h.byText(".sx-rail-group-toggle", "Tags"));
      expect(h.$(".sx-rail-tags")).not.toBeNull();
    });

    // @tg: verifies:: [[openspec:sidebar#Collapsible groups]]
    it("collapses My favorites and My lists", async () => {
      const h = await setup({ files: { Home: "- [ ] a" }, settings: { pinnedLists: ["Home"] } });
      expect(favorites(h)).toHaveLength(1);
      await h.click(h.byText(".sx-rail-group-toggle", "My favorites"));
      expect(favorites(h)).toHaveLength(0);
      await h.click(h.byText(".sx-rail-group-toggle", "My lists"));
      expect(h.$(".sx-rail-lists")).toBeNull();
      expect(h.saved.collapsedRailGroups).toMatchObject({ favorites: true, lists: true });
    });
  });

  describe("search", () => {
    // @tg: verifies:: [[openspec:sidebar#Sidebar search#Filter lists]]
    it("filters lists by name, case-insensitively, keeping the focus in the box", async () => {
      const h = await setup({ files: { Projects: "", "Side PROjects": "", Home: "" } });
      await h.click(h.byText(".sx-rail-group-row", "My lists").querySelector(".sx-rail-search-toggle")!);
      const input = h.$(".sx-rail-search[data-rail-search='lists'] input") as HTMLInputElement;
      expect(document.activeElement).toBe(input);
      await h.type(input, "pro");
      expect(h.railLabels(".sx-rail-lists .sx-rail-item")).toEqual(["Projects", "Side PROjects"]);
      expect(document.activeElement).toBe(input);
    });

    // @tg: verifies:: [[openspec:sidebar#Sidebar search]]
    it("expands a collapsed group when its search opens and filters tags too", async () => {
      const h = await setup({ files: { Home: "- [ ] a #alpha #beta" }, settings: { collapsedRailGroups: { favorites: false, lists: false, tags: true } } });
      await h.click(h.byText(".sx-rail-group-row", "Tags").querySelector(".sx-rail-search-toggle")!);
      expect(h.saved.collapsedRailGroups.tags).toBe(false);
      await h.type(h.$(".sx-rail-search[data-rail-search='tags'] input") as HTMLInputElement, "ALP");
      expect(h.$$(".sx-rail-tags .sx-rail-item").map((r) => r.querySelector(".sx-rail-label")?.textContent)).toEqual(["alpha"]);
    });
  });

  describe("search results", () => {
    // @tg: verifies:: [[openspec:sidebar#Sidebar search results#No match]]
    it("shows a No matching lists row", async () => {
      const h = await setup({ files: { Home: "" } });
      await h.click(h.byText(".sx-rail-group-row", "My lists").querySelector(".sx-rail-search-toggle")!);
      await h.type(h.$(".sx-rail-search input") as HTMLInputElement, "zzz");
      const row = h.$(".sx-rail-lists .sx-rail-no-match")!;
      expect(text(row)).toBe("No matching lists");
      expect(row.classList).toContain("sx-rail-item");
    });

    // @tg: verifies:: [[openspec:sidebar#Sidebar search results]]
    it("shows matches at their place in the tree with folders expanded; Escape closes the box and clears the filter", async () => {
      const h = await setup({
        files: { "Work/Projects": "", "Work/Admin": "", Inbox: "" },
        settings: { listTreeView: true },
      });
      await h.click(h.$(".sx-rail-folder-item")!); // collapse Work
      expect(h.railLabels(".sx-rail-lists .sx-rail-item")).toEqual(["Inbox", "Work"]);
      await h.click(h.byText(".sx-rail-group-row", "My lists").querySelector(".sx-rail-search-toggle")!);
      const input = h.$(".sx-rail-search input") as HTMLInputElement;
      await h.type(input, "proj");
      expect(h.railLabels(".sx-rail-lists .sx-rail-item")).toEqual(["Work", "Projects"]);
      await h.press("Escape", {}, input);
      expect(h.$(".sx-rail-search")).toBeNull();
      expect(h.railLabels(".sx-rail-lists .sx-rail-item")).toEqual(["Inbox", "Work"]);

      const tags = await setup({ files: { Home: "- [ ] a #x" } });
      await tags.click(tags.byText(".sx-rail-group-row", "Tags").querySelector(".sx-rail-search-toggle")!);
      await tags.type(tags.$(".sx-rail-search input") as HTMLInputElement, "nope");
      expect(text(tags.$(".sx-rail-tags .sx-rail-no-match"))).toBe("No matching tags");
      // the search button closes the box too
      await tags.click(tags.byText(".sx-rail-group-row", "Tags").querySelector(".sx-rail-search-toggle")!);
      expect(tags.$(".sx-rail-search")).toBeNull();
      expect(tags.$$(".sx-rail-tags .sx-rail-item")).toHaveLength(1);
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
        const rail = h.$(".sx-rail")!;
        rail.scrollTop = 600;
        const entry = () => h.$(`[data-rail-key="lists:list:L25"]`)!;
        const before = entry().getBoundingClientRect().top;
        await h.click(entry().querySelector(".sx-rail-pin")!);
        expect(favorites(h)).toHaveLength(2); // "My favorites" grew by one row
        expect(entry().getBoundingClientRect().top).toBe(before);
        expect(h.$(".sx-rail")!.scrollTop).toBe(630);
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
      const rail = this.closest(".sx-rail") as HTMLElement | null;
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
        return this.classList.contains("sx-rail") ? this.children.length * 30 : 0;
      },
    });
    Object.defineProperty(HTMLElement.prototype, "clientHeight", {
      configurable: true,
      get(this: HTMLElement) {
        return this.classList.contains("sx-rail") ? 300 : 0;
      },
    });
    return () => {
      proto.getBoundingClientRect = orig;
      if (sh) Object.defineProperty(HTMLElement.prototype, "scrollHeight", sh);
      if (ch) Object.defineProperty(HTMLElement.prototype, "clientHeight", ch);
    };
  }

  describe("resizable", () => {
    // @tg: verifies:: [[openspec:sidebar#Resizable sidebar#Reset the width]]
    it("restores the default width of 196 pixels on double-click", async () => {
      const h = await setup({ settings: { railWidth: 300 } });
      expect(h.root.style.getPropertyValue("--sx-rail-width")).toBe("300px");
      await h.dblclick(h.$(".sx-rail-resizer")!);
      expect(h.root.style.getPropertyValue("--sx-rail-width")).toBe("196px");
      expect(h.saved.railWidth).toBe(196);
    });

    // @tg: verifies:: [[openspec:sidebar#Resizable sidebar]]
    it("resizes between 150 and 480 pixels by dragging and saves the width", async () => {
      const h = await setup();
      const rail = h.$(".sx-rail")!;
      rail.getBoundingClientRect = () => ({ width: 196, height: 600, top: 0, left: 0, right: 196, bottom: 600, x: 0, y: 0, toJSON() {} }) as DOMRect;
      const handle = h.$(".sx-rail-resizer")!;
      const pointer = (type: string, clientX: number) => {
        const ev = new MouseEvent(type, { clientX, button: 0, bubbles: true, cancelable: true });
        Object.defineProperty(ev, "pointerId", { value: 1 });
        handle.dispatchEvent(ev);
      };
      pointer("pointerdown", 196);
      pointer("pointermove", 296);
      expect(h.root.style.getPropertyValue("--sx-rail-width")).toBe("296px");
      pointer("pointermove", 1000);
      expect(h.root.style.getPropertyValue("--sx-rail-width")).toBe("480px");
      pointer("pointermove", 0);
      expect(h.root.style.getPropertyValue("--sx-rail-width")).toBe("150px");
      pointer("pointermove", 246);
      pointer("pointerup", 246);
      await h.press("Shift", {}, h.root); // let pending saves run
      expect(h.saved.railWidth).toBe(246);
    });
  });

  describe("settings button", () => {
    // @tg: verifies:: [[openspec:sidebar#Settings button#Open the settings]]
    it("opens Obsidian's settings on the plugin's tab", async () => {
      const h = await setup();
      await h.click(h.$(".sx-rail-foot .sx-rail-settings")!);
      expect(h.app.setting.opened).toBe(true);
      expect(h.app.setting.tabId).toBe("shixu");
    });
  });
});
