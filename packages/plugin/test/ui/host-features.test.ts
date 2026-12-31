// @vitest-environment jsdom
// UI tests for openspec/specs/host-features/spec.md
import { afterEach, describe, expect, it, vi } from "vitest";
import { requestUrlMock, type PluginSettingTab, type SettingDefinitionItem } from "obsidian";
import { HOST_FEATURES, setHostFeatures, type HostFeature } from "#obsidian-plugin/hostFeatures";
import QxPlugin from "#obsidian-plugin/main";
import { tr } from "@quiet-tasks/i18n";
import { VIEW_TYPE_TODAY } from "#obsidian-plugin/view/panel/view";
import { COMMAND_IDS } from "../fixtures/command-ids";
import { provideNode, undoNode } from "./appClient";
import { GOALS, type Harness, MEMOS, settle, setup, type SetupOptions, teardown, text } from "./harness";
import { ALL, line, openDrawer } from "./helpers";
import { openSettings } from "./settings-page";

const NOW = "2026-12-21T10:00"; // a Monday
const FEED = { id: "feed-1", name: "Team", source: "https://example.com/team.ics", color: "#3b82f6", enabled: true };

/** The commands of each feature */
const COMMANDS: Record<HostFeature, string[]> = {
  noteEditor: ["capture-selection", "capture-note"],
  openNotes: ["open-template", "task-open-in-file"],
  obsidianLinks: [],
  bases: ["create-list-dashboard"],
  pluginApi: [],
  externalApps: [],
  calendars: ["refresh-calendars"],
  statusBar: [],
  sidebars: ["open-today-panel"],
  vaultFiles: ["update-list-figures"],
  notifications: [],
};

/** Boot in a host with only these features, on a computer that could run the local server */
async function bootWith(features: readonly HostFeature[], opts: SetupOptions = {}) {
  provideNode();
  setHostFeatures(features);
  const h = await setup({ now: NOW, ...opts, settings: { ...ALL, ...(opts.settings ?? {}) } });
  await settle();
  return h;
}
const without = (feature: HostFeature) => HOST_FEATURES.filter((f) => f !== feature);
const commandIds = (h: Harness) => h.app.__commands.map((c) => c.id);

/** A menu has entries, and no separator at its start, its end or after another one */
function expectTidyMenu(h: Harness) {
  const layout = h.menu.layout();
  expect(layout.length).toBeGreaterThan(0);
  expect(layout[0]).not.toBe("---");
  expect(layout.at(-1)).not.toBe("---");
  expect(layout.join("|")).not.toContain("---|---");
}

type Definition = SettingDefinitionItem & { type?: string; id?: string; name?: string; heading?: string; desc?: string | DocumentFragment; items?: Definition[]; emptyState?: unknown };

/** Every setting, group and page of the settings, nested pages included */
function definitions(h: Harness): Definition[] {
  const all = (items: Definition[]): Definition[] => items.flatMap((x) => [x, ...all(x.items ?? [])]);
  return all((h.app.__settingTabs[0] as unknown as PluginSettingTab).getSettingDefinitions() as Definition[]);
}
const names = (h: Harness) => definitions(h).map((d) => d.heading ?? d.name);
const descriptions = (h: Harness) => definitions(h).map((d) => (typeof d.desc === "string" ? d.desc : (d.desc?.textContent ?? "")));
/** The groups and pages without a setting in them; a list of the user's entries may be empty */
const emptyOnes = (h: Harness) =>
  definitions(h)
    .filter((d) => (d.type === "group" || d.type === "page") && !(d.items ?? []).some((x) => x.type || x.name || x.id))
    .map((d) => d.heading ?? d.name);

afterEach(async () => {
  await teardown();
  undoNode();
  vi.restoreAllMocks();
});

describe("host features", () => {
  describe("commands", () => {
    // @tg: verifies:: [[openspec:host-features#Features of the host#Nothing said]]
    it("registers every command in a host that says nothing", async () => {
      provideNode();
      const h = await setup({ now: NOW, open: false });
      expect(commandIds(h)).toEqual(COMMAND_IDS.map(([id]) => id));
      expect(h.plugin.api).toBeDefined();
      expect(h.plugin.queries).toBeDefined();
      expect(h.plugin.externalApps).not.toBeNull();
      expect(h.plugin.calendar).not.toBeNull();
    });

    // @tg: verifies:: [[openspec:host-features#Features of the host#One feature missing]]
    it.each(HOST_FEATURES)("lacks only the commands of %s when that is missing", async (feature) => {
      const h = await bootWith(without(feature), { open: false });
      expect(commandIds(h)).toEqual(COMMAND_IDS.map(([id]) => id).filter((id) => !COMMANDS[feature].includes(id)));
    });

    // @tg: verifies:: [[openspec:host-features#Nothing left of a missing feature#Commands]]
    it("lacks the commands of every feature, also after the language changed", async () => {
      const h = await bootWith([], { open: false });
      const gone = Object.values(COMMANDS).flat();
      const left = COMMAND_IDS.map(([id]) => id).filter((id) => !gone.includes(id));
      expect(commandIds(h)).toEqual(left);
      await h.plugin.setLanguage("zh");
      expect(commandIds(h)).toEqual(left);
    });
  });

  describe("handlers and timers", () => {
    const run = async (features: readonly HostFeature[]) => {
      const listened = vi.spyOn(document, "addEventListener");
      const refreshChecks = vi.spyOn(QxPlugin.prototype as unknown as { refreshCalendarsIfDue(viewOnly: boolean): void }, "refreshCalendarsIfDue");
      const h = await bootWith(features, {
        files: { Home: "- [ ] a 📅 2026-12-21" },
        settings: { calendarFeeds: [FEED], calendarRefreshInterval: "15m" } as never,
      });
      const handlers = (h.app.workspace as unknown as { _events: { name: string }[] })._events;
      const events = ["editor-menu", "editor-drop", "file-menu", "window-open"].filter((name) => handlers.some((x) => x.name === name));
      await h.advance(60 * 60000);
      return {
        h,
        events,
        documentEvents: ["dragover", "visibilitychange"].filter((type) => listened.mock.calls.some(([t]) => t === type)),
        refreshTimer: refreshChecks.mock.calls.some(([viewOnly]) => viewOnly),
        links: [...h.app.__protocolHandlers.keys()],
        requests: requestUrlMock.calls.length,
      };
    };

    it("has them all in a host with every feature", async () => {
      const r = await run(HOST_FEATURES);
      expect(r.events).toEqual(["editor-menu", "editor-drop", "file-menu", "window-open"]);
      expect(r.documentEvents).toEqual(["dragover", "visibilitychange"]);
      expect(r.refreshTimer).toBe(true);
      expect(r.links).toEqual(["quiet-tasks"]);
      expect(r.requests).toBeGreaterThan(0);
      expect(r.h.statusText).toBe("0/1 today");
    });

    // @tg: verifies:: [[openspec:host-features#Nothing left of a missing feature#Handlers and timers]]
    it("has none in a host without the features", async () => {
      const r = await run([]);
      expect(r).toMatchObject({ events: [], documentEvents: [], refreshTimer: false, links: [], requests: 0 });
      expect(r.h.app.__statusBar?.children).toHaveLength(0);
      expect(r.h.plugin.api).toBeUndefined();
      expect(r.h.plugin.queries).toBeUndefined();
      expect(r.h.plugin.externalApps).toBeNull();
      expect(r.h.plugin.calendar).toBeNull();
    });

    it("runs the focus timer without a status bar item", async () => {
      const h = await bootWith([], { files: { Home: "- [ ] a 📅 2026-12-21" } });
      h.plugin.focus.start(h.store.list("Home")!.tasks[0].id);
      await h.advance(61000);
      expect(h.$(".qx-focus-chip")).not.toBeNull();
      expect(h.app.__statusBar?.children).toHaveLength(0);
    });
  });

  describe("settings", () => {
    const PAGES = ["External apps", "External calendars", "One-time questions"];
    const GROUPS = ["Adding tasks from the outside", "Status bar"];

    it("has every page and group in a host with every feature", async () => {
      const h = await bootWith(HOST_FEATURES, { open: false });
      expect(names(h)).toEqual(expect.arrayContaining([...PAGES, ...GROUPS]));
      expect(emptyOnes(h)).toEqual([]);
    });

    // @tg: verifies:: [[openspec:host-features#Nothing left of a missing feature#Settings]]
    it("has nothing of the features in a host without them", async () => {
      const h = await bootWith([], { open: false });
      for (const name of [...PAGES, ...GROUPS, "Default list for incoming tasks", "Replace selection with link", "Show timer in status bar"]) expect(names(h)).not.toContain(name);
      expect(emptyOnes(h)).toEqual([]);
      expect(descriptions(h).filter((d) => /obsidian:\/\/|status bar|Bases file|Links and notes|External apps|copies of your settings/i.test(d))).toEqual([]);
    });

    it("words the buttons for list figures without the dashboard", async () => {
      const h = await bootWith(["vaultFiles"], { open: false });
      // The buttons below "Write list figures to frontmatter"
      const page = openSettings(h, "Folders & files");
      expect([...page.querySelectorAll(".qx-list-figures-actions button")].map(text)).toEqual(["Update all lists", "Remove from all lists"]);
    });

    // @tg: verifies:: [[openspec:host-features#Nothing left of a missing feature#Files out of reach]]
    it("keeps the statuses and how long the history is kept where the files are out of reach", async () => {
      const h = await bootWith(without("vaultFiles"), { open: false });
      for (const name of ["Folders & files", "Special files", "Markdown format", "Field names", "Focus log file", "Deleted tasks file", "Activity log file", "Backups"]) expect(names(h)).not.toContain(name);
      expect(names(h)).toEqual(expect.arrayContaining(["Task statuses", "History", "Keep deleted tasks", "Keep activity log"]));
      expect(openSettings(h, "Task statuses").querySelectorAll(".qx-status-row").length).toBeGreaterThan(0);
      h.settings.weekStartsOn = "sunday";
      await h.plugin.saveSettings();
      expect(await h.app.vault.adapter.exists(`${h.app.vault.configDir}/plugins/${h.plugin.manifest.id}/data.json.backup1`)).toBe(false);
    });

    // @tg: verifies:: [[openspec:host-features#Nothing left of a missing feature#Notifications]]
    it.each([true, false])("asks for notifications only where the host has them (%s)", async (on) => {
      const requestPermission = vi.fn(() => Promise.resolve("denied"));
      vi.stubGlobal("Notification", Object.assign(vi.fn(), { permission: "default", requestPermission }));
      try {
        const h = await bootWith(on ? HOST_FEATURES : without("notifications"), { files: { Home: "- [ ] a 📅 2026-12-21" } });
        h.plugin.focus.start(h.store.list("Home")!.tasks[0].id);
        expect(requestPermission).toHaveBeenCalledTimes(on ? 1 : 0);
        expect(names(h).includes(tr("settings.focusNotification"))).toBe(on);
      } finally {
        vi.unstubAllGlobals();
      }
    });

    it.each(HOST_FEATURES)("has no empty group when only %s is missing or only it is there", async (feature) => {
      for (const features of [without(feature), [feature]]) {
        const h = await bootWith(features, { open: false });
        expect(emptyOnes(h)).toEqual([]);
      }
    });

    // @tg: verifies:: [[openspec:host-features#Settings of a missing feature stay#Saved values]]
    it("keeps the stored values of the features", async () => {
      const stored = {
        calendarFeeds: [FEED],
        calendarRefreshInterval: "1h",
        showEvents: false,
        statusBarProgress: false,
        statusBarClick: "day",
        focusStatusBar: false,
        incomingTaskList: "From outside",
        addFromLinksWithoutAsking: true,
        replaceSelectionWithLink: true,
        dialogs: { addingFromLinks: "add" },
      };
      const kept = async (features: readonly HostFeature[]) => {
        const h = await bootWith(features, { open: false, settings: structuredClone(stored) as never });
        h.settings.weekStartsOn = "sunday";
        await h.plugin.saveSettings();
        expect(h.saved.weekStartsOn).toBe("sunday");
        return Object.fromEntries(Object.keys(stored).map((k) => [k, h.saved[k]]));
      };
      const inObsidian = await kept(HOST_FEATURES);
      expect(inObsidian).toEqual(stored);
      expect(await kept([])).toEqual(stored);
    });
  });

  describe("view", () => {
    // @tg: verifies:: [[openspec:host-features#Nothing left of a missing feature#Menus]]
    it.each([true, false])("opens notes from the menus only where the host can (%s)", async (on) => {
      const h = await bootWith(on ? HOST_FEATURES : [], {
        files: { Home: "- [ ] a", Work: "- [ ] b", [`${GOALS}/Ship.md`]: "", [`${MEMOS}/m.md`]: "memo" },
      });
      const check = (title: string) => {
        expectTidyMenu(h);
        expect(h.menu.titles().includes(title)).toBe(on);
      };
      await h.contextmenu(line(h.row("a")));
      check("Open file");
      await h.contextmenu(h.railItem("Work"));
      check("Open file");
      h.ctx.setSection("goals");
      await settle();
      await h.contextmenu(h.$(".qx-goal-card")!);
      check("Open note");
      expect(h.$(".qx-goal-name")!.getAttribute("role")).toBe(on ? "link" : null);
      h.ctx.setSection("memos");
      await settle();
      await h.contextmenu(h.$(".qx-memo-item")!);
      check("Open note");
      await h.click(h.$(".qx-memo-item")!);
      expect(h.queryByText(".qx-memo-foot button", "Open note") !== null).toBe(on);
    });

    // @tg: verifies:: [[openspec:host-features#Nothing left of a missing feature#Today panel]]
    it.each([true, false])("offers the Today panel only where the host has sidebars (%s)", async (on) => {
      const h = await bootWith(on ? HOST_FEATURES : without("sidebars"), { files: { Home: "- [ ] a 📅 2026-12-21" }, settings: { defaultSection: "all" } });
      await h.contextmenu((h.plugin as unknown as { ribbonEl: HTMLElement }).ribbonEl);
      expect(h.menu.titles().includes("Open Today panel")).toBe(on);
      expect(names(h).includes(tr("settings.statusBarClick"))).toBe(on);
      const item = h.app.__statusBar!.querySelector<HTMLElement>(".qx-status-bar")!;
      await h.click(item);
      await settle();
      expect(h.app.workspace.getLeavesOfType(VIEW_TYPE_TODAY)).toHaveLength(on ? 1 : 0);
      expect(h.ctx.section).toBe(on ? "all" : "day");
    });

    // @tg: verifies:: [[openspec:host-features#Nothing left of a missing feature#Events button]]
    it.each([true, false])("offers calendar events only where the host has calendars (%s)", async (on) => {
      const h = await bootWith(on ? HOST_FEATURES : without("calendars"), { settings: { defaultSection: "week", calendarFeeds: [FEED] } as never });
      expect(h.$(".qx-events-btn") !== null).toBe(on);
    });

    // @tg: verifies:: [[openspec:host-features#Links without opening notes#Wikilink in a title]]
    it("shows a wikilink as its text where notes cannot be opened", async () => {
      const h = await bootWith([], { files: { Home: "- [ ] Read [[Plan|the plan]]" } });
      expect(h.titles()).toEqual(["Read the plan"]);
      expect(h.$(".qx-wikilink")).toBeNull();
    });

    // @tg: verifies:: [[openspec:host-features#Links without opening notes#Links in the task details]]
    it.each([true, false])("opens notes from the task details only where the host can (%s)", async (on) => {
      const h = await bootWith(on ? HOST_FEATURES : [], {
        files: {
          Home: "- [ ] a [goal::[[Ship]]] [link::[[Plan]], [Site](https://example.com)] [waiting::[[People/Alice|Al]]] [blockedBy::[[Notes/Other#^x]], [[Home#^b]]]\n- [ ] b ^b",
          [`${GOALS}/Ship.md`]: "",
          "People/Alice.md": "",
          "Notes/Other.md": "- [ ] other ^x",
        },
      });
      const win = vi.spyOn(window, "open").mockReturnValue(null);
      const opened = () => [...h.app.workspace.openedLinks.map((l) => l.link), ...h.app.workspace.leaves.flatMap((l) => l.opened.map((o) => o.path))];
      const d = await openDrawer(h, "a");
      expect(h.queryByText("button", "Open file", d) !== null).toBe(on);
      const [note, site] = h.$$(".qx-link-label", d);
      expect([note.tagName, site.tagName]).toEqual([on ? "BUTTON" : "SPAN", "BUTTON"]);
      await h.contextmenu(note);
      expect(h.menu.titles().includes("Open link")).toBe(on);
      await h.contextmenu(site);
      expect(h.menu.titles()).toContain("Open link");
      await h.click(site);
      expect(win).toHaveBeenCalledWith("https://example.com", "_blank");
      await h.click(note);
      expect(opened()).toEqual(on ? ["Plan"] : []);
      await h.click(h.$(".qx-deps-people .qx-dep-chip-label", d)!);
      expect(opened()).toEqual(on ? ["Plan", "People/Alice.md"] : []);
      expect(h.$(".qx-goal-pill-name", d)!.classList.contains("is-link")).toBe(on);
      const [other, own] = h.$$(".qx-deps-blockers .qx-dep-chip", d);
      expect(other.classList.contains("is-plain")).toBe(!on);
      if (!on) {
        await h.click(h.$(".qx-dep-chip-label", other)!);
        await h.click(h.$(".qx-goal-pill-name", d)!);
        expect(opened()).toEqual([]);
        // A blocker in the lists still opens in the drawer
        await h.click(h.$(".qx-dep-chip-label", own)!);
        expect(h.store.find(h.ctx.selectedId!)!.task.title).toBe("b");
      }
    });

    it("names a person of \"Waiting for\" without a link where notes cannot be opened", async () => {
      const h = await bootWith([], { files: { "People/Alice.md": "", Home: "- [ ] a [waiting::[[Alice]]]" }, settings: { defaultSection: "waiting" } });
      expect(h.$(".qx-waiting-person")!.tagName).toBe("SPAN");
    });
  });
});
