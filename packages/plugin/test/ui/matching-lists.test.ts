// @vitest-environment jsdom
// UI tests for the lists a search finds: openspec/specs/main-view/spec.md ("Matching lists") and the list search of the
// sidebar (openspec/specs/sidebar/spec.md, "Sidebar search")
import { Menu } from "obsidian";
import { describe, expect, it } from "vitest";
import { setup, text, type Harness } from "./harness";

const search = (h: Harness) => h.$(".qx-header .qx-search") as HTMLInputElement;
const railSearch = (h: Harness) => h.$('.qx-rail-search[data-rail-search="lists"] input') as HTMLInputElement | null;
const section = (h: Harness) => h.$(".qx-matching-lists");
const names = (h: Harness) => h.$$(".qx-matching-lists .qx-other-match-title").map(text);
const count = (h: Harness) => text(h.$(".qx-matching-lists .qx-other-matches-count"));
const entry = (h: Harness, name: string) => h.$(`.qx-matching-lists [data-list="${name}"]`)!;
const railLists = (h: Harness) => h.$$(".qx-rail-lists .qx-rail-list-item .qx-rail-label").map(text);

const FILES = {
  Work: "- [ ] Call bank\n- [ ] Send invoice #billing\n- [x] Old ✅ 2026-12-01",
  "Projects/Tasks/Work/Projects.md": "- [x] Done ✅ 2026-12-01",
  Home: "- [ ] Fix network",
};

describe("matching lists", () => {
  // @tg: verifies:: [[openspec:main-view#Matching lists#Lists by name]]
  it("shows the lists whose name matches below the other matches, with their open tasks", async () => {
    const h = await setup({ files: FILES });
    await h.type(search(h), "work");
    expect(names(h).sort()).toEqual(["Work", "Work/Projects"]);
    expect(count(h)).toBe("2");
    expect(text(entry(h, "Work").querySelector(".qx-other-match-meta"))).toBe("2 open tasks");
    expect(entry(h, "Work/Projects").querySelector(".qx-other-match-meta")).toBeNull();
    expect(h.$(".qx-stream-wrap > .qx-other-matches:not(.qx-matching-lists) + .qx-matching-lists:last-child")).not.toBeNull();
    expect(section(h)!.getAttribute("aria-label")).toBe("Matching lists");
  });

  it("is in one strip with the other matches below boards without a stream of cards", async () => {
    const h = await setup({ files: FILES });
    h.ctx.setSection("recurring");
    await h.type(search(h), "work");
    expect(h.$(".qx-body > .qx-below-board > .qx-matching-lists")).not.toBeNull();
    expect(h.$$(".qx-below-board > .qx-other-matches")).toHaveLength(2);
  });

  // @tg: verifies:: [[openspec:main-view#Matching lists#No matching list]]
  it("isn't shown when no list matches, nor on boards without tasks", async () => {
    const h = await setup({ files: FILES });
    await h.type(search(h), "invoice");
    expect(h.$(".qx-other-matches")).not.toBeNull();
    expect(section(h)).toBeNull();
    await h.type(search(h), "work");
    expect(section(h)).not.toBeNull();
    h.ctx.setSection("stats");
    await h.advance(0);
    expect(section(h)).toBeNull();
  });

  // @tg: verifies:: [[openspec:main-view#Matching lists#Other operators are ignored]]
  it("ignores the operators that are not about lists", async () => {
    const h = await setup({ files: FILES });
    await h.type(search(h), "home status:open");
    expect(names(h)).toEqual(["Home"]);
    for (const q of ["status:open", "-work"]) {
      await h.type(search(h), q);
      expect(section(h), q).toBeNull();
    }
  });

  // @tg: verifies:: [[openspec:main-view#Matching lists#List operators]]
  it("finds lists with list:", async () => {
    const h = await setup({ files: FILES });
    await h.type(search(h), "list:Work");
    expect(names(h)).toEqual(["Work"]);
  });

  // @tg: verifies:: [[openspec:main-view#Matching lists#List on the board]]
  it("also shows the list that is open", async () => {
    const h = await setup({ files: FILES });
    h.ctx.showList("Home");
    await h.type(search(h), "home");
    expect(names(h)).toEqual(["Home"]);
  });

  // @tg: verifies:: [[openspec:main-view#Matching lists#Many matching lists]]
  it("shows the first 5 of many lists, then more on a click", async () => {
    const h = await setup({ files: Object.fromEntries(Array.from({ length: 12 }, (_, i) => [`Project ${i + 1}`, "- [ ] a"])) });
    await h.type(search(h), "project");
    expect(count(h)).toBe("12");
    expect(names(h)).toHaveLength(5);
    const more = h.$(".qx-matching-lists .qx-other-matches-more")!;
    expect(text(more)).toBe("and 7 more");
    await h.click(more);
    expect(names(h)).toHaveLength(12);
  });

  // @tg: verifies:: [[openspec:main-view#Matching lists#Open a matching list]]
  it("opens a list without the search and the filters", async () => {
    const h = await setup({ files: FILES });
    h.ctx.filters = [{ kind: "tag", value: "billing", negated: false }];
    await h.type(search(h), "work");
    await h.click(entry(h, "Work"));
    expect(h.ctx.section).toBe("single-list");
    expect(h.ctx.activeListName).toBe("Work");
    expect(search(h).value).toBe("");
    expect(h.ctx.filters).toEqual([]);
    expect(h.titles()).toEqual(expect.arrayContaining(["Call bank", "Send invoice"]));
    expect(section(h)).toBeNull();
  });

  // @tg: verifies:: [[openspec:main-view#Matching lists#Menu of a matching list]]
  it("opens the list's menu on a right-click", async () => {
    const h = await setup({ files: FILES });
    await h.type(search(h), "home");
    await h.contextmenu(entry(h, "Home"));
    expect(Menu.last!.items.map((i) => i.title)).toContain("Edit list");
  });

  // @tg: verifies:: [[openspec:main-view#Matching lists#Search the sidebar for lists]]
  it("searches My lists in the sidebar from the header", async () => {
    const h = await setup({ files: FILES, settings: { sidebarHidden: true, collapsedRailGroups: { lists: true } as never } });
    await h.type(search(h), "home status:open");
    await h.click(h.$(".qx-matching-lists .qx-other-matches-head")!);
    expect(h.ctx.sidebarShown()).toBe(true);
    expect(railSearch(h)!.value).toBe("home status:open");
    expect(document.activeElement).toBe(railSearch(h));
    expect(railLists(h)).toEqual(["Home"]);
    expect(search(h).value).toBe("home status:open");
  });

  // @tg: verifies:: [[openspec:sidebar#Sidebar search#Filter lists with a search query]]
  it("understands a search query in the list search of the sidebar", async () => {
    const h = await setup({ files: { Work: "- [ ] a", Home: "- [ ] b", Garden: "- [ ] c" } });
    await h.click(h.$(".qx-rail-search-toggle")!);
    await h.type(railSearch(h)!, "work OR home");
    expect(railLists(h).sort()).toEqual(["Home", "Work"]);
  });
});
