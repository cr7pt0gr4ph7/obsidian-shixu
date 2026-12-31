// @vitest-environment jsdom
// UI tests for openspec/specs/shixu-migration/spec.md (temporary, see src/features/migration/shixu.ts)
import { afterEach, describe, expect, it, vi } from "vitest";
import { setup, type Harness } from "./harness";
import { EMOJIS, FIELDS } from "../emojiFields";
import { DEFAULT_DELETED, DEFAULT_LOG } from "./history";

const OLD = ".obsidian/plugins/shixu";
const SETTINGS = { folder: "Shixu/Tasks", memoFolder: "Shixu/Memos", goalFolder: "Shixu/Goals", dailyGoal: 4 };

/** Start the plugin again as if for the first time, with files of the old plugin and optionally saved settings */
async function firstStart(old: Record<string, string>, opts: { saved?: unknown; timer?: unknown; unwritable?: string } = {}): Promise<Harness> {
  const h = await setup({ files: {}, open: false });
  await h.vault.adapter.mkdir(OLD);
  for (const [name, text] of Object.entries(old)) await h.vault.adapter.write(`${OLD}/${name}`, text);
  if (opts.timer) h.app.__localStorage.set("shixu-focus", opts.timer);
  if (opts.unwritable) h.vault.unwritable.add(opts.unwritable);
  h.data.value = opts.saved ?? null;
  await h.restart(false);
  return h;
}

describe("data of the former plugin", () => {
  afterEach(() => vi.restoreAllMocks());

  // @tg: verifies:: [[openspec:shixu-migration#Data of the former plugin#First start after the rename]]
  it("copies the settings and the history files and leaves the old ones as they are", async () => {
    const data = JSON.stringify(SETTINGS);
    const h = await firstStart({ "data.json": data, "deleted-tasks.md": "# Deleted tasks\n", "activity-log.md": "# Activity log\n" });
    expect(h.saved).toMatchObject(SETTINGS);
    expect(h.settings).toMatchObject(SETTINGS);
    expect(h.vault.hiddenText(DEFAULT_DELETED)).toBe("# Deleted tasks\n");
    expect(h.vault.hiddenText(DEFAULT_LOG)).toBe("# Activity log\n");
    expect(h.vault.hiddenText(`${OLD}/data.json`)).toBe(data);
    expect(h.vault.hiddenText(`${OLD}/deleted-tasks.md`)).toBe("# Deleted tasks\n");
  });

  // @tg: verifies:: [[openspec:shixu-migration#Data of the former plugin#Focus timer on this device]]
  it("carries over the focus timer of this device", async () => {
    const timer = { session: null, pendingBreak: null, last: null, count: { day: "2026-12-05", n: 3 } };
    const h = await firstStart({ "data.json": "{}" }, { timer });
    expect(h.app.__localStorage.get("quiet-tasks-focus")).toMatchObject({ count: { n: 3 } });
  });

  // @tg: verifies:: [[openspec:shixu-migration#Data of the former plugin#Settings already saved]]
  it("copies nothing once settings are saved under the new id", async () => {
    const h = await firstStart({ "data.json": JSON.stringify(SETTINGS), "activity-log.md": "# Activity log\n" }, { saved: { folder: "Work" } });
    expect(h.saved.folder).toBe("Work");
    expect(h.vault.hiddenText(DEFAULT_LOG)).toBeUndefined();
  });

  // @tg: verifies:: [[openspec:shixu-migration#Data of the former plugin#Never used before]]
  it("starts with the defaults without data of the old plugin", async () => {
    const h = await firstStart({});
    expect(h.saved.folder).toBe("Projects/Tasks");
  });

  // @tg: verifies:: [[openspec:shixu-migration#Data of the former plugin#Unreadable old settings]]
  it("starts with the defaults when the old settings cannot be read", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const h = await firstStart({ "data.json": "{ broken" });
    expect(h.saved.folder).toBe("Projects/Tasks");
    expect(error).toHaveBeenCalled();
  });

  // @tg: verifies:: [[openspec:shixu-migration#Data of the former plugin]]
  it("still carries over the settings when a history file cannot be copied", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const h = await firstStart({ "data.json": JSON.stringify(SETTINGS), "activity-log.md": "x" }, { unwritable: DEFAULT_LOG });
    expect(h.saved.folder).toBe("Shixu/Tasks");
  });
});

describe("emoji shorthands of the former plugin", () => {
  // @tg: verifies:: [[openspec:shixu-migration#Emoji shorthands of the former plugin#Shorthands turned off]]
  it("turns off the emojis of the fields the old setting applied to, and keeps those of dates", async () => {
    const h = await firstStart({ "data.json": JSON.stringify({ ...SETTINGS, emojiShorthands: false }) });
    expect(h.saved.emojiFields).toEqual(FIELDS);
    expect(h.saved).not.toHaveProperty("emojiShorthands");
  });

  // @tg: verifies:: [[openspec:shixu-migration#Emoji shorthands of the former plugin#Shorthands turned on]]
  it.each([{ emojiShorthands: true }, {}])("writes every field as its emoji with %j", async (old) => {
    const h = await firstStart({ "data.json": JSON.stringify({ ...SETTINGS, ...old }) });
    expect(h.settings.emojiFields).toEqual(EMOJIS);
    expect(h.saved).not.toHaveProperty("emojiShorthands");
  });
});
