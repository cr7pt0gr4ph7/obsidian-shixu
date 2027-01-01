import type { App } from "obsidian";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { guarded } from "#obsidian-plugin/extensions/guard";
import { SubPluginHost } from "#obsidian-plugin/extensions/host";
import type { SectionExtension, SidebarGroupExtension, SubPlugin, SubPluginContext } from "#obsidian-plugin/extensions/types";
import type { TaskStore } from "#obsidian-plugin/store";

const group = (id: string, order?: number) => ({ id, order, content: null }) as unknown as SidebarGroupExtension;
const section = (id: string) => ({ id }) as unknown as SectionExtension;
const plugin = (id: string, setup: (ctx: SubPluginContext) => void): SubPlugin => ({ id, name: () => id, setup });

let failed: string[];
let errors: ReturnType<typeof vi.spyOn>;
const makeHost = () => new SubPluginHost({} as App, {} as TaskStore, (p) => failed.push(p.id));
const groupIds = (host: SubPluginHost) => host.extensions.all("sidebar-group").map((g) => g.id);

beforeEach(() => {
  failed = [];
  errors = vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => errors.mockRestore());

describe("loading sub-plugins", () => {
  const plugins = [
    plugin("a", ({ register }) => void (register("sidebar-group", group("late", 300)), register("sidebar-group", group("same-b", 100)))),
    plugin("b", ({ register }) => void register("sidebar-group", group("same-a", 100))),
    plugin("c", ({ register }) => void (register("sidebar-group", group("first")), register("section", section("memos")))),
  ];
  const orders = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];

  it.each(orders)("publishes the same lists in the load order %i %i %i", (...order) => {
    const host = makeHost();
    host.load(order.map((i) => plugins[i]));
    expect(groupIds(host)).toEqual(["first", "same-a", "same-b", "late"]);
    expect(host.extensions.get("section", "memos")).toBeDefined();
  });

  it("publishes once, after every setup, and hides the extensions of one load from its setups", () => {
    const host = makeHost();
    const seen: string[][] = [];
    const changes: string[][] = [];
    host.extensions.onChange((keys) => changes.push([...keys].sort()));
    host.load(plugins.map((p) => plugin(p.id, (ctx) => (p.setup(ctx), seen.push(ctx.extensions.all("sidebar-group").map((g) => g.id))))));
    expect(seen).toEqual([[], [], []]);
    expect(changes).toEqual([["section", "sidebar-group"]]);
  });

  it("returns the same array until the point changes", () => {
    const host = makeHost();
    host.load([plugins[0]]);
    const before = host.extensions.all("sidebar-group");
    host.load([plugin("other", ({ register }) => void register("section", section("memos")))]);
    expect(host.extensions.all("sidebar-group")).toBe(before);
    host.load([plugins[1]]);
    expect(host.extensions.all("sidebar-group")).not.toBe(before);
  });

  it("runs onReady once the lists are loaded, also for sub-plugins loaded later", () => {
    const host = makeHost();
    const ran: string[] = [];
    const p = (id: string) => plugin(id, ({ onReady }) => onReady(() => ran.push(id)));
    host.load([p("early")]);
    expect(ran).toEqual([]);
    host.ready();
    host.ready();
    expect(ran).toEqual(["early"]);
    host.load([p("later")]);
    expect(ran).toEqual(["early", "later"]);
  });

  it("refuses to register after setup", () => {
    const host = makeHost();
    let ctx!: SubPluginContext;
    host.load([plugin("a", (c) => void (ctx = c))]);
    expect(() => ctx.register("sidebar-group", group("x"))).toThrow(/after its setup/);
  });

  it("removes one extension early", () => {
    const host = makeHost();
    let dispose!: () => void;
    host.load([plugin("a", ({ register }) => void ((dispose = register("sidebar-group", group("x"))), register("sidebar-group", group("y"))))]);
    dispose();
    dispose();
    expect(groupIds(host)).toEqual(["y"]);
  });
});

describe("unloading sub-plugins", () => {
  function loaded() {
    const host = makeHost();
    const log: string[] = [];
    const a = plugin("a", ({ register, lifetime, onSwitchOff }) => {
      register("sidebar-group", group("x"));
      lifetime.register(() => log.push(`unload:${groupIds(host).join()}`));
      onSwitchOff(async () => {
        await Promise.resolve();
        log.push(`off:${groupIds(host).join()}`);
      });
    });
    host.load([a, plugin("b", ({ register }) => void register("sidebar-group", group("y")))]);
    return { host, log, a };
  }

  it("runs onSwitchOff before its extensions go away, and can be loaded again", async () => {
    const { host, log, a } = loaded();
    await host.switchOff("a");
    expect(log).toEqual(["off:x,y", "unload:y"]);
    host.load([a]);
    expect(groupIds(host)).toEqual(["x", "y"]);
  });

  it("switches off even if onSwitchOff fails", async () => {
    const host = makeHost();
    host.load([plugin("a", ({ register, onSwitchOff }) => void (register("sidebar-group", group("x")), onSwitchOff(() => Promise.reject(new Error("no"))))) ]);
    await host.switchOff("a");
    expect(groupIds(host)).toEqual([]);
    expect(errors).toHaveBeenCalledOnce();
  });

  it("leaves nothing behind and switches nothing off when the plugin is unloaded", () => {
    const { host, log } = loaded();
    host.dispose();
    expect(groupIds(host)).toEqual([]);
    // Everything is withdrawn at once, before the lifetimes end
    expect(log).toEqual(["unload:"]);
  });

  it("unloads once if the plugin is unloaded while a feature is being switched off", async () => {
    const { host, log } = loaded();
    const off = host.switchOff("a");
    host.dispose();
    await off;
    expect(log.filter((l) => l.startsWith("unload"))).toHaveLength(1);
  });
});

describe("a sub-plugin that fails", () => {
  it("publishes nothing of one whose setup throws, releases what it holds and loads the others", () => {
    const host = makeHost();
    const released = vi.fn();
    host.load([
      plugin("bad", ({ register, lifetime }) => {
        register("sidebar-group", group("x"));
        lifetime.register(released);
        throw new Error("broken");
      }),
      plugin("good", ({ register }) => void register("sidebar-group", group("y"))),
    ]);
    expect(groupIds(host)).toEqual(["y"]);
    expect(released).toHaveBeenCalledOnce();
    expect(failed).toEqual(["bad"]);
    expect(host.failed.get("bad")?.message).toBe("broken");
  });

  it("removes one whose onReady throws", () => {
    const host = makeHost();
    host.load([plugin("bad", ({ register, onReady }) => void (register("sidebar-group", group("x")), onReady(() => { throw new Error("broken"); })))]);
    host.ready();
    expect(groupIds(host)).toEqual([]);
    expect(failed).toEqual(["bad"]);
  });

  it.each([[["a", "b"]], [["b", "a"]]])("leaves out both sub-plugins with the same id at a point, loaded as %j", (ids) => {
    const host = makeHost();
    host.load([...ids, "c"].map((id) => plugin(id, ({ register }) => void register("sidebar-group", group(id === "c" ? "other" : "same")))));
    expect(groupIds(host)).toEqual(["other"]);
    expect([...failed].sort()).toEqual(["a", "b"]);
  });

  it("leaves out a later one whose id is taken", () => {
    const host = makeHost();
    const p = (id: string) => plugin(id, ({ register }) => void register("sidebar-group", group("same")));
    host.load([p("first")]);
    host.load([p("second")]);
    expect(failed).toEqual(["second"]);
    expect(groupIds(host)).toEqual(["same"]);
  });

  it("logs a failing call of an extension once and uses the fallback", () => {
    const ext = { id: "x" };
    const call = () => guarded<number>(ext, () => { throw new Error("broken"); }, 7);
    expect([call(), call()]).toEqual([7, 7]);
    expect(errors).toHaveBeenCalledOnce();
  });
});
