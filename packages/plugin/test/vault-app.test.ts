// @vitest-environment jsdom
// What the web app decides about a vault and how it treats its settings. docs/website/test/app.test.ts covers it together
// with the page
import { MemoryStorage } from "@quiet-tasks/obsidian-browser/vault/memory";
import { StorageError } from "@quiet-tasks/obsidian-browser/vault/storage";
import { describe, expect, it } from "vitest";
import { GuardedStorage } from "../dev/guardedStorage";
import { checkVault, compareVersions, hasUnknownFormat } from "../dev/vaultCheck";
import { VaultPlugin } from "../dev/vaultPlugin";
import { DEFAULT_SETTINGS } from "#obsidian-plugin/settings/index";

const DIR = ".obsidian/plugins/quiet-tasks";
const DATA = `${DIR}/data.json`;
const OWN = { id: "quiet-tasks", version: "5.4.4" };
const manifest = (version: string) => JSON.stringify({ id: "quiet-tasks", version });
const text = async (files: MemoryStorage, path = DATA) => ((await files.stat(path)) ? new TextDecoder().decode(await files.read(path)) : null);

// @tg: [[decisions#Web app keeps settings usable for the installed version]]
describe("looking at a vault", () => {
  const check = (files: Record<string, string>) => checkVault(new MemoryStorage(files), OWN);

  it("compares versions", () => {
    expect(["5.4.4", "5.4.3", "4.9.9", "5.5.0", "5.4.10", "6.0.0", "dev"].map((v) => compareVersions(v, "5.4.4"))).toEqual(["same", "older", "older", "newerMinor", "newerMinor", "newer", "unknownVersion"]);
  });

  it("allows changes with the same or a similar version, and only looking with a much newer or unknown one", async () => {
    const data = { [DATA]: JSON.stringify(DEFAULT_SETTINGS) };
    expect(await check({ ...data, [`${DIR}/manifest.json`]: manifest("5.4.4") })).toEqual({ dir: DIR, installed: "5.4.4", refusal: null, readOnly: null, warnings: [], settings: "some" });
    expect(await check({ ...data, [`${DIR}/manifest.json`]: manifest("5.0.0") })).toMatchObject({ readOnly: null, warnings: ["older"] });
    expect(await check({ ...data, [`${DIR}/manifest.json`]: manifest("6.0.0") })).toMatchObject({ readOnly: "newer" });
    expect(await check({ ...data, [`${DIR}/manifest.json`]: "{" })).toMatchObject({ readOnly: "unknownVersion" });
  });

  it("knows its own ways to write tasks, and no others", () => {
    expect(hasUnknownFormat(JSON.parse(JSON.stringify(DEFAULT_SETTINGS)))).toBe(false);
    expect(hasUnknownFormat({ fieldNames: { ...DEFAULT_SETTINGS.fieldNames, color: "color" } })).toBe(true);
    expect(hasUnknownFormat({ dayEmoji: "🗓️" })).toBe(true);
    expect(hasUnknownFormat({ taskStatuses: [{ id: "new", type: "paused", boxes: ["p"] }] })).toBe(true);
  });

  it("leaves settings that are damaged, or that the plugin would restore, to Obsidian", async () => {
    expect(await check({ [DATA]: "{ broken" })).toMatchObject({ refusal: null, readOnly: "settings" });
    expect(await check({ [DATA]: "{ broken", [`${DATA}.backup2`]: '{"folder":"T"}' })).toMatchObject({ refusal: "backup" });
    expect(await check({ ".obsidian/plugins/shixu/data.json": "{}" })).toMatchObject({ refusal: "formerPlugin" });
    expect(await check({ ".obsidian/app.json": "{}" })).toMatchObject({ refusal: null, readOnly: null, warnings: ["noSettings"] });
  });

  it("finds the plugin in a folder with another name", async () => {
    const other = ".obsidian/plugins/qt-beta";
    expect(await check({ [`${other}/manifest.json`]: manifest("5.4.4"), [`${other}/data.json`]: '{"folder":"T"}' })).toMatchObject({ dir: other, installed: "5.4.4" });
  });
});

describe("a guarded storage", () => {
  const data = new TextEncoder().encode("x");
  it("changes nothing in a vault that is only looked at", async () => {
    const files = new MemoryStorage({ "A.md": "a" });
    const guarded = new GuardedStorage(files, true);
    for (const change of [() => guarded.write("A.md", data), () => guarded.mkdir("B"), () => guarded.rename("A.md", "B.md"), () => guarded.remove("A.md"), () => guarded.trash("A.md")]) {
      await expect(change()).rejects.toMatchObject({ code: "denied" });
    }
    expect(await files.list("/")).toMatchObject([{ path: "A.md", size: 1 }]);
  });
  it("makes the first changes only after what has to come before them, and asks again if that failed", async () => {
    const files = new MemoryStorage();
    const guarded = new GuardedStorage(files, false);
    let runs = 0;
    guarded.beforeFirstChange = async () => {
      if (!runs++) throw new StorageError("denied", "settings");
      files.put("settings", "");
    };
    await expect(guarded.write("A.md", data)).rejects.toMatchObject({ path: "settings" });
    expect(await files.stat("A.md")).toBeNull();
    await Promise.all([guarded.write("A.md", data), guarded.write("B.md", data)]);
    await guarded.write("A.md", data);
    expect(runs).toBe(2);
  });
});

// @tg: [[decisions#Web app writes only the settings that changed]]
describe("the settings of a vault", () => {
  async function plugin(files: MemoryStorage, readOnly = false) {
    let failures = 0;
    const app = { vault: { adapter: {} }, workspace: {} };
    const made = new VaultPlugin(app as never, { id: "quiet-tasks", name: "", version: "5.4.4", dir: DIR }, { files, readOnly, onNotSaved: () => failures++ });
    // Without the views: only what is read and written
    const settings = structuredClone({ ...DEFAULT_SETTINGS, ...((await made.loadData()) ?? {}) });
    Object.assign(made, { settings, known: Object.fromEntries(Object.entries(settings).map(([key, value]) => [key, JSON.stringify(value)])) });
    Object.assign(made, { onExternalSettingsChange: async () => {} });
    return { made, settings, failures: () => failures };
  }

  it("are saved once the user does something, and only what changed", async () => {
    const own = { folder: "T", unknown: [1], dailyGoal: 3 };
    const files = new MemoryStorage({ [DATA]: JSON.stringify(own) });
    const { made, settings } = await plugin(files);
    settings.groupTasks = "none";
    settings.showEvents = !settings.showEvents;
    await made.saveData(settings);
    expect(await text(files)).toBe(JSON.stringify(own));
    expect(made.hasUnsavedSettings).toBe(false);
    // Another program changes one meanwhile
    files.put(DATA, JSON.stringify({ ...own, dailyGoal: 5 }));
    made.used();
    await made.savePending();
    expect(JSON.parse((await text(files))!)).toEqual({ ...own, dailyGoal: 5, showEvents: settings.showEvents, ...("none" === DEFAULT_SETTINGS.groupTasks ? {} : { groupTasks: "none" }) });
    expect(made.hasUnsavedSettings).toBe(false);
  });

  it("are all written before the first change in a vault without them, and not for what the plugin does itself", async () => {
    const files = new MemoryStorage({ ".obsidian/app.json": "{}" });
    const { made, settings } = await plugin(files);
    made.used();
    settings.hints = { ...settings.hints, seen: true } as never;
    await made.saveData(settings);
    expect(await text(files)).toBeNull();
    await made.saveInitialSettings();
    expect(JSON.parse((await text(files))!)).toMatchObject({ folder: settings.folder, fieldNames: settings.fieldNames, dayEmoji: settings.dayEmoji });
  });

  it("stay as they are if they can't be read or written, and are tried again", async () => {
    const files = new MemoryStorage({ [DATA]: '{"folder":"T"}' });
    const { made, settings, failures } = await plugin(files);
    made.used();
    files.put(DATA, "{ half");
    settings.dailyGoal = 9;
    await made.saveData(settings);
    expect([await text(files), failures(), made.hasUnsavedSettings]).toEqual(["{ half", 1, true]);
    files.put(DATA, '{"folder":"T","x":1}');
    await made.savePending();
    expect(JSON.parse((await text(files))!)).toEqual({ folder: "T", x: 1, dailyGoal: 9 });
  });

  it("are never written in a vault that is only looked at", async () => {
    const files = new MemoryStorage({ [DATA]: '{"folder":"T"}' });
    const { made, settings } = await plugin(files, true);
    made.used();
    settings.dailyGoal = 9;
    await made.saveData(settings);
    await made.saveInitialSettings();
    expect(await text(files)).toBe('{"folder":"T"}');
  });

  it("stop the start if they can't be read any more, instead of the defaults", async () => {
    const load = async (files: MemoryStorage, settings: "some" | "none" | "unreadable") => {
      const made = new VaultPlugin({ vault: { adapter: { exists: async () => false } }, workspace: {} } as never, { id: "quiet-tasks", name: "", version: "5.4.4", dir: DIR }, { files, readOnly: false, onNotSaved: () => {}, settings });
      await (made as unknown as { loadSettings(): Promise<unknown> }).loadSettings();
      return made.settings.folder;
    };
    expect(await load(new MemoryStorage({ [DATA]: '{"folder":"T"}' }), "some")).toBe("T");
    expect(await load(new MemoryStorage({}), "none")).toBe(DEFAULT_SETTINGS.folder);
    for (const files of [{ [DATA]: '{"fold' }, { [DATA]: "" }, { [DATA]: "null" }, {}]) await expect(load(new MemoryStorage(files as never), "some")).rejects.toThrow();
  });

  // @tg: [[decisions#Web app keeps settings usable for the installed version]]
  it("are no longer changed once another program saved an unknown way to write tasks", async () => {
    const files = new MemoryStorage({ [DATA]: '{"folder":"T"}' });
    const { made, settings } = await plugin(files);
    made.used();
    const newer = '{"folder":"T","dayEmoji":"🗓️"}';
    files.put(DATA, newer);
    settings.dailyGoal = 9;
    await made.saveData(settings);
    files.put(DATA, newer);
    await made.savePending();
    expect(await text(files)).toBe(newer);
    expect(made.hasUnsavedSettings).toBe(false);
  });

  it("keep a change that is saved while those of another program are read", async () => {
    const files = new MemoryStorage({ [DATA]: '{"folder":"T"}' });
    const { made, settings } = await plugin(files);
    made.used();
    let go = () => {};
    const write = files.write.bind(files);
    files.write = async (...args) => {
      await new Promise<void>((resolve) => (go = resolve));
      return write(...args);
    };
    settings.dailyGoal = 9;
    const saved = made.saveData(settings);
    await new Promise((resolve) => setTimeout(resolve, 10));
    expect(await made.loadData()).toEqual({ folder: "T", dailyGoal: 9 });
    go();
    await saved;
    expect(JSON.parse((await text(files))!)).toEqual({ folder: "T", dailyGoal: 9 });
  });
});
