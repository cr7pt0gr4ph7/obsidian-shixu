// @vitest-environment jsdom
// UI tests for the backups of the settings file (openspec/specs/settings/spec.md)
import { afterEach, describe, expect, it, vi } from "vitest";
import { toBackupCount } from "#obsidian-plugin/settings/backups";
import { BASE_SETTINGS, setup, settle, text, type Harness } from "./harness";

const FOLDER = ".obsidian/plugins/quiet-tasks";
const DATA = `${FOLDER}/data.json`;
const HOUR = 60 * 60 * 1000;
const backup = (n: number) => `${DATA}.backup${n}`;
/** Daily goals in the backups, by number: what tells them apart in these tests */
const goals = (h: Harness) =>
  Object.fromEntries([1, 2, 3, 4, 5, 6, 7, 8, 9].filter((n) => h.vault.hiddenText(backup(n)) !== undefined).map((n) => [n, JSON.parse(h.vault.hiddenText(backup(n))!).dailyGoal]));

/** Start the plugin and drop the backup made by the first save on start */
async function start(settings: Record<string, unknown> = {}): Promise<Harness> {
  const h = await setup({ files: { Home: "" }, settings });
  await h.vault.adapter.remove(backup(1));
  return h;
}

async function save(h: Harness, dailyGoal: number) {
  h.settings.dailyGoal = dailyGoal;
  await h.plugin.saveSettings();
}
/** Move the clock without running the plugin's timers in between */
const pass = (ms: number) => vi.setSystemTime(Date.now() + ms);

function countSetting(h: Harness) {
  const tab = h.app.__settingTabs[0];
  document.body.appendChild(tab.containerEl);
  tab.display();
  return [...tab.containerEl.querySelectorAll<HTMLElement>(".setting-item")].find((x) => text(x.querySelector(".setting-item-name")) === "Backups of the settings file")!.querySelector("select")!;
}

/** Start the plugin again with this result of reading data.json and these backups */
async function restartWith(data: unknown, backups: Record<number, string>, opts: { corrupt?: boolean; locked?: boolean } = {}) {
  const h = await setup({ files: { Home: "" }, open: false });
  for (const n of [1, 2, 3]) await h.vault.adapter.remove(backup(n));
  for (const [n, content] of Object.entries(backups)) h.vault.seedHidden(backup(Number(n)), content);
  if (opts.corrupt || opts.locked) h.vault.seedHidden(DATA, "{ broken");
  if (opts.locked) {
    const read = h.vault.adapter.read;
    h.vault.adapter.read = async (p) => {
      if (p === DATA) throw new Error("EBUSY");
      return read(p);
    };
  }
  h.data.value = data;
  h.notices.length = 0;
  pass(HOUR);
  await h.restart(false);
  await settle();
  return h;
}
const settingsWith = (dailyGoal: number) => JSON.stringify({ ...BASE_SETTINGS, dailyGoal });

describe("settings backups", () => {
  afterEach(() => vi.restoreAllMocks());

  // @tg: verifies:: [[openspec:settings#Settings backups#First backup]]
  it("copies the saved settings to data.json.backup1", async () => {
    const h = await start();
    expect(goals(h)).toEqual({});
    await save(h, 3);
    expect(goals(h)).toEqual({ 1: 3 });
    expect(JSON.parse(h.vault.hiddenText(backup(1))!)).toEqual(h.saved);
  });

  // @tg: verifies:: [[openspec:settings#Settings backups#Saved again soon]]
  it("makes no new backup within 3 hours, also for saves at the same time", async () => {
    const h = await start();
    h.settings.dailyGoal = 1;
    await Promise.all([h.plugin.saveSettings(), h.plugin.saveSettings(), h.plugin.saveSettings()]);
    pass(3 * HOUR - 1000);
    await save(h, 2);
    expect(goals(h)).toEqual({ 1: 1 });
  });

  // @tg: verifies:: [[openspec:settings#Settings backups#Oldest backup replaced]]
  it("moves older backups up and drops the oldest", async () => {
    const h = await start();
    for (const goal of [1, 2, 3]) {
      await save(h, goal);
      pass(3 * HOUR);
    }
    expect(goals(h)).toEqual({ 1: 3, 2: 2 });
  });

  it("closes a gap in the numbers before it drops a backup", async () => {
    const h = await start();
    h.vault.seedHidden(backup(2), settingsWith(7));
    await save(h, 1);
    expect(goals(h)).toEqual({ 1: 1, 2: 7 });
  });

  it("makes a new backup when the newest one is from the future", async () => {
    const h = await start();
    await save(h, 1);
    pass(-48 * HOUR);
    await save(h, 2);
    expect(goals(h)).toEqual({ 1: 2, 2: 1 });
  });

  // @tg: verifies:: [[openspec:settings#Settings backups#Fewer backups]]
  it("deletes the oldest backups when fewer are kept, and all when off", async () => {
    const h = await start({ settingsBackups: 3 });
    for (const goal of [1, 2, 3]) {
      await save(h, goal);
      pass(3 * HOUR);
    }
    expect(goals(h)).toEqual({ 1: 3, 2: 2, 3: 1 });
    pass(-3 * HOUR);
    const select = countSetting(h);
    expect(select.value).toBe("3");
    expect([...select.options].map((o) => o.text)).toEqual(["Off", "1", "2", "3", "4", "5", "6", "7", "8", "9"]);
    await h.change(select, "1");
    expect(h.saved.settingsBackups).toBe(1);
    expect(goals(h)).toEqual({ 1: 3 });
    await h.change(countSetting(h), "0");
    expect(h.saved.settingsBackups).toBe(0);
    expect(goals(h)).toEqual({});
    pass(5 * HOUR);
    await save(h, 4);
    expect(goals(h)).toEqual({});
  });

  // @tg: verifies:: [[openspec:settings#Settings backups#Backup fails]]
  it("still saves the settings when the backup cannot be written", async () => {
    const h = await start();
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    h.vault.unwritable.add(backup(1));
    await save(h, 5);
    expect(h.saved.dailyGoal).toBe(5);
    expect(error).toHaveBeenCalled();
    h.vault.unwritable.clear();
    await save(h, 6);
    expect(goals(h)).toEqual({ 1: 6 });
  });

  it("reads anything but 0 to 9 as the default of 2", () => {
    expect([0, 9, 10, -1, 1.5, "3", undefined, NaN].map(toBackupCount)).toEqual([0, 9, 2, 2, 2, 2, 2, 2]);
  });
});

describe("restoring the settings from a backup", () => {
  afterEach(() => vi.restoreAllMocks());

  // @tg: verifies:: [[openspec:settings#Restoring the settings from a backup#Damaged settings file]]
  // @tg: verifies:: [[openspec:settings#Restoring the settings from a backup#Missing settings file]]
  it.each([
    ["damaged", undefined, true],
    ["missing", null, false],
    ["empty", {}, true],
  ])("restores the newest backup when data.json is %s", async (_, data, corrupt) => {
    const h = await restartWith(data, { 1: settingsWith(4), 2: settingsWith(5) }, { corrupt });
    expect(h.settings.dailyGoal).toBe(4);
    expect(h.saved.dailyGoal).toBe(4);
    expect(goals(h)).toEqual({ 1: 4, 2: 5 });
    expect(h.notices).toEqual([expect.stringContaining("restored from the backup of 2026-12-05 10:00")]);
  });

  // @tg: verifies:: [[openspec:settings#Restoring the settings from a backup#Damaged backup]]
  it("skips a damaged backup", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const h = await restartWith(null, { 1: '{ "dailyGoal": 4', 2: "{}", 3: settingsWith(6) });
    expect(h.settings.dailyGoal).toBe(6);
  });

  // @tg: verifies:: [[openspec:settings#Restoring the settings from a backup#Readable settings file]]
  it("leaves readable settings alone", async () => {
    const h = await restartWith({ ...BASE_SETTINGS, dailyGoal: 2 }, { 1: settingsWith(4) });
    expect(h.settings.dailyGoal).toBe(2);
    expect(h.notices).toEqual([]);
  });

  // @tg: verifies:: [[openspec:settings#Restoring the settings from a backup#Locked settings file]]
  it("restores nothing when data.json exists but cannot be opened", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const h = await restartWith(undefined, { 1: settingsWith(4) }, { locked: true });
    expect(h.settings.dailyGoal).toBe(0);
    expect(h.notices).toEqual([]);
    expect(error).toHaveBeenCalled();
  });

  // @tg: verifies:: [[openspec:settings#Restoring the settings from a backup#Backup before former data]]
  it("restores the backup rather than copying the settings of the former plugin again", async () => {
    const h = await setup({ files: { Home: "" }, open: false });
    h.vault.seedHidden(".obsidian/plugins/shixu/data.json", settingsWith(9));
    await save(h, 4);
    h.data.value = null;
    await h.restart(false);
    expect(h.settings.dailyGoal).toBe(4);
  });
});
