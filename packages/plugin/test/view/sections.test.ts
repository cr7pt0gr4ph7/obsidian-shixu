// @vitest-environment jsdom
import { render } from "@testing-library/svelte";
import { afterEach, describe, expect, it, vi } from "vitest";
import { setActiveExtensions, extensions } from "#obsidian-plugin/extensions/index";
import { ExtensionRegistry } from "#obsidian-plugin/extensions/registry";
import type { SectionExtension } from "#obsidian-plugin/extensions/types";
import { BUNDLED_ICONS } from "#obsidian-plugin/icons";
import Rail from "#obsidian-plugin/view/rail/Rail.svelte";
import { SECTION_NAMES, adjacentSection, footSections, sectionEntry, sectionGroups, sectionTraits } from "#obsidian-plugin/view/sections";
import { makeContext } from "./context";

/** The published extensions, with the sections changed by `change` */
function withSections(change: (sections: SectionExtension[]) => SectionExtension[]) {
  const registry = new ExtensionRegistry();
  registry.change([
    ...change([...extensions().all("section")]).map((extension) => ({ key: "section" as const, extension })),
    ...extensions().all("sidebar-group").map((extension) => ({ key: "sidebar-group" as const, extension })),
  ]);
  setActiveExtensions(registry);
}

afterEach(() => {
  setActiveExtensions(null);
  vi.restoreAllMocks();
});

describe("sections from the extension point", () => {
  it("groups them in the sidebar's order", () => {
    makeContext({});
    expect(sectionGroups().map((g) => [g.key, ...g.items.map((s) => s.id)])).toEqual([
      ["tasks", "all", "matrix", "schedule", "unscheduled", "recurring", "waiting"],
      ["notes", "memos"],
      ["planning", "day", "week", "month"],
      ["insights", "stats", "goals"],
    ]);
    expect(footSections().map((s) => s.id)).toEqual(["activity"]);
    expect(sectionEntry("deleted")?.id).toBe("activity");
  });

  it("has an extension for every name that can be the default view, and no others in the cycle", () => {
    makeContext({});
    const main = extensions().all("section").filter((s) => s.traits.main).map((s) => s.id);
    expect([...main].sort()).toEqual([...SECTION_NAMES].sort());
  });

  it("uses only bundled icons", () => {
    makeContext({});
    expect(extensions().all("section").map((s) => s.icon).filter((id) => !(id in BUNDLED_ICONS))).toEqual([]);
  });

  it("leaves a section that is not there out of the sidebar and the cycle, with its empty heading", () => {
    makeContext({});
    withSections((all) => all.filter((s) => s.id !== "memos"));
    expect(sectionGroups().map((g) => g.key)).toEqual(["tasks", "planning", "insights"]);
    expect(adjacentSection("waiting", 1)).toBe("day");
    expect(sectionTraits("memos").main).toBe(false);
  });

  it("shows the sidebar without the number of a section whose count fails", () => {
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    const { ctx } = makeContext({ Work: "- [ ] A" });
    withSections((all) => all.map((s) => (s.id === "all" ? { ...s, count: () => { throw new Error("broken"); } } : s)));
    const { container } = render(Rail, { ctx });
    const entries = [...container.querySelectorAll(".qx-rail-item")].map((e) => e.textContent?.trim());
    expect(entries[0]).toBe("全部");
    expect(container.querySelector(".qx-rail-lists")).not.toBeNull();
    expect(errors).toHaveBeenCalledOnce();
  });
});
