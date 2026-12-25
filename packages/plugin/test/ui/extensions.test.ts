// @vitest-environment jsdom
// The extension system in the running plugin; its units are tested in test/extensions/
import { afterEach, describe, expect, it, vi } from "vitest";
import type { SubPluginHost } from "#obsidian-plugin/extensions/host";
import { extensions } from "#obsidian-plugin/extensions/index";
import type { SubPlugin } from "#obsidian-plugin/extensions/types";
import RailTagsGroup from "#obsidian-plugin/view/rail/RailTagsGroup.svelte";
import { setup, settle, type Harness } from "./harness";

afterEach(() => vi.restoreAllMocks());

const hostOf = (h: Harness) => (h.plugin as unknown as { subPlugins: SubPluginHost }).subPlugins;
const tagGroups = (h: Harness) => h.$$('.qx-rail [class*="qx-rail-group"]').filter((e) => e.textContent?.includes("Tags")).length;

describe("extension system in the plugin", () => {
  it("draws the open view again when a sub-plugin is loaded and switched off", async () => {
    const h = await setup({ files: { Home: "- [ ] a #x" } });
    const before = tagGroups(h);
    const ready = vi.fn();
    const plugin: SubPlugin = {
      id: "extra",
      name: () => "Extra",
      setup({ register, onReady }) {
        register("sidebar-group", { id: "extra", order: 500, content: RailTagsGroup });
        onReady(ready);
      },
    };
    hostOf(h).load([plugin]);
    await settle();
    expect(before).toBeGreaterThan(0);
    expect(tagGroups(h)).toBe(before * 2);
    // The lists are loaded, so it starts at once
    expect(ready).toHaveBeenCalledOnce();
    await hostOf(h).switchOff("extra");
    await settle();
    expect(tagGroups(h)).toBe(before);
  });

  it("names a sub-plugin that fails in a notice and keeps working", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const h = await setup({ files: { Home: "- [ ] a" } });
    hostOf(h).load([{ id: "bad", name: () => "Broken feature", setup: () => { throw new Error("broken"); } }]);
    expect(h.notices.at(-1)).toContain('"Broken feature" could not be started');
    expect(h.$(".qx-title")?.textContent).toBe("My day");
  });

  it("publishes nothing any more once the plugin is unloaded", async () => {
    const h = await setup();
    expect(extensions().all("section")).toHaveLength(15);
    h.plugin.onunload();
    expect(extensions().all("section")).toEqual([]);
  });
});
