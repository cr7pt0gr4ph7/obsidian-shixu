import { beforeEach, describe, expect, it } from "vitest";
import { setLang } from "@quiet-tasks/i18n";
import { resolveInitialSettings } from "#obsidian-plugin/settings/index";
import { ENGLISH_FIELD_NAMES } from "@quiet-tasks/task-parser/fieldNames";

// The localized DEFAULT_SETTINGS follow the current interface language, which test/setup.ts sets to Chinese
beforeEach(() => setLang("en"));
const none = async () => false;

describe("resolveInitialSettings: defaults on first launch", () => {
  it("new users get the current language's default folders, field names and both quick-add languages", async () => {
    const r = await resolveInitialSettings({}, none);
    expect(r).toMatchObject({ folder: "Projects/Tasks", memoFolder: "Projects/Memos" });
    expect(r.fieldNames).toMatchObject({ important: "important", yes: "yes" });
    expect(r.quickAddLanguages).toEqual(["zh", "en"]);
  });

  it("existing users keep an existing Chinese folder and Chinese field names", async () => {
    const r = await resolveInitialSettings({}, async (p) => p === "时序/事项");
    expect(r).toMatchObject({ folder: "时序/事项", memoFolder: "Projects/Memos" });
    expect(r.fieldNames).toMatchObject({ important: "重要", yes: "是" });
    expect(r.quickAddLanguages).toEqual(["zh", "en"]);
  });

  it("leaves complete saved settings unchanged", async () => {
    const saved = {
      folder: "Work",
      memoFolder: "Notes",
      goalFolder: "Goals",
      templateFolder: "Templates",
      templateTaskFolderName: "T",
      templateListFolderName: "L",
      fieldNames: { important: "i", urgent: "u", shelved: "s", proposed: "x", postponed: "p", order: "o", goal: "g", blockedBy: "b", waiting: "w", since: "f", estimate: "e", spent: "t", link: "l", source: "c", created: "d1", start: "d2", scheduled: "d3", due: "d4", time: "d5", repeat: "d6", completion: "d7", cancelled: "d8", yes: "y" },
      goalNames: { period: "p", start: "s", end: "e", state: "st", target: "t", unit: "u", active: "a", reached: "r", dropped: "d" },
      quickAddLanguages: [],
      focusLogFile: "Focus.md",
      incomingTaskList: "In",
    };
    expect(await resolveInitialSettings(saved, async () => true)).toEqual({});
  });

  it("only fills in missing fields; existing data.json keeps Chinese field names", async () => {
    const r = await resolveInitialSettings({ folder: "Work" }, none);
    expect(r).not.toHaveProperty("folder");
    expect(r.memoFolder).toBe("Projects/Memos");
    expect(r.fieldNames).toMatchObject({ important: "重要", order: "排序" });
  });
});

describe("resolveInitialSettings: field names saved before the order field existed", () => {
  // The order field name is filled in using the language that matches the saved "yes" form
  const old = (names: object) =>
    resolveInitialSettings({ folder: "Work", memoFolder: "Notes", fieldNames: names as never, quickAddLanguages: [] }, none);

  it("completes English field names with order", async () => {
    const r = await old({ important: "important", urgent: "urgent", postponed: "postponed", yes: "yes" });
    expect(r.fieldNames).toEqual({ ...ENGLISH_FIELD_NAMES });
  });

  it("completes Chinese field names with 排序 (order)", async () => {
    const r = await old({ important: "重要", urgent: "紧急", postponed: "顺延", yes: "是" });
    expect(r.fieldNames).toMatchObject({ order: "排序", important: "重要" });
  });

  it("completes custom field names using the current language", async () => {
    const r = await old({ important: "i", urgent: "u", postponed: "p", yes: "y" });
    expect(r.fieldNames).toMatchObject({ order: "order", important: "i" });
  });

  it("does not reuse a name that is already taken", async () => {
    const r = await old({ important: "order", urgent: "u", postponed: "p", yes: "yes" });
    expect(r.fieldNames).toMatchObject({ order: "排序", important: "order" });
  });
});
