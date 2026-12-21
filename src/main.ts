import { Notice, Plugin, TAbstractFile, WorkspaceLeaf } from "obsidian";
import type { Command } from "obsidian";
import { normalizeContexts, validChoice, validContextSort } from "./contexts";
import { setQuickAddLanguages } from "./parser/quickAdd";
import { setStableSuggestPopups } from "./view/suggest/placement";
import { applyLanguage, lang, toLanguageChoice, tr, type LanguageChoice } from "./i18n";
import { today } from "./parser/dates";
import { AddTaskModal } from "./view/modals/addTask";
import { buildDailyMarkdownReport } from "./stats";
import { DEFAULT_SETTINGS, ShixuSettings, resolveInitialSettings, toPlatformChoice } from "./settings";
import {
  DAY_EMOJIS,
  TaskStore,
  isInFolder,
  setDayEmoji,
  setEmojiShorthands,
  setInsertSpaceAfterDateEmoji,
  setFieldNames,
} from "./store";
import { ShixuSettingTab } from "./settings-view";
import { ShixuView, VIEW_TYPE_SHIXU } from "./view/view";
import { savingNotice } from "./savingNotice";
import { registerMissingIcons, unregisterIcons } from "./icons";
import type { Section } from "./view/sections";

export default class ShixuPlugin extends Plugin {
  settings: ShixuSettings = { ...DEFAULT_SETTINGS };
  store!: TaskStore;
  private reloadTimer: number | null = null;
  /** The first load of the task lists, with its automatic postponing; null until it starts */
  private firstLoad: Promise<void> | null = null;
  /** The date the day rollover last saw */
  private currentDay = today();
  /** Bundled Lucide icons this plugin added to Obsidian's icon set on load, removed again on unload */
  private addedIcons: string[] = [];
  /** The ribbon button that opens the view */
  private ribbonEl: HTMLElement | null = null;
  /** The ids of the commands `addCommands` added */
  private commandIds: string[] = [];

  // @tg: implements:: [[openspec:task-lists#Sync with external changes]] {reviewed: "fp:74d61eb4ba27"}
  async onload() {
    this.addedIcons = registerMissingIcons();
    let loaded: Partial<ShixuSettings> = {};
    try {
      const raw: unknown = await this.loadData();
      if (raw && typeof raw === "object") {
        Object.assign(loaded, raw);
      }
    } catch (e) {
      console.error("[Shixu] Failed to parse data.json, falling back to defaults:", e);
    }

    // Before anything is translated, including the defaults below: the interface language the settings choose
    const language = toLanguageChoice(loaded.language);
    applyLanguage(language);
    this.settings = Object.assign({}, DEFAULT_SETTINGS, loaded);
    this.settings.language = language;
    this.settings.hideDoneByView = Object.assign({}, DEFAULT_SETTINGS.hideDoneByView, loaded.hideDoneByView || {});
    this.settings.collapsedRailGroups = Object.assign({}, DEFAULT_SETTINGS.collapsedRailGroups, loaded.collapsedRailGroups || {});
    this.settings.listColors = Object.assign({}, loaded.listColors || {});
    this.settings.listIcons = Object.assign({}, loaded.listIcons || {});
    this.settings.pinnedLists = Array.isArray(loaded.pinnedLists) ? [...loaded.pinnedLists] : [];
    this.settings.pinnedTags = Array.isArray(loaded.pinnedTags) ? [...loaded.pinnedTags] : [];
    // Was a toggle before it could be limited to desktop or mobile devices
    this.settings.batchClickSelectsOnly = toPlatformChoice(loaded.batchClickSelectsOnly, DEFAULT_SETTINGS.batchClickSelectsOnly);
    this.settings.checkingAnimation = toPlatformChoice(loaded.checkingAnimation, DEFAULT_SETTINGS.checkingAnimation);
    this.settings.stableSuggestPopups = toPlatformChoice(loaded.stableSuggestPopups, DEFAULT_SETTINGS.stableSuggestPopups);

    this.settings.fieldNames = Object.assign({}, loaded.fieldNames || DEFAULT_SETTINGS.fieldNames);
    this.settings.emojiShorthands = loaded.emojiShorthands === true;
    this.settings.groupTasks = loaded.groupTasks === true;
    this.settings.groupingRules = Array.isArray(loaded.groupingRules)
      ? loaded.groupingRules.filter((r) => r && typeof r === "object").map((r) => ({ enabled: r.enabled !== false, header: String(r.header ?? ""), match: String(r.match ?? "") }))
      : [];
    this.settings.contexts = normalizeContexts(loaded.contexts);
    this.settings.activeContext = validChoice(loaded.activeContext, this.settings.contexts);
    this.settings.contextSort = validContextSort(loaded.contextSort);
    this.settings.quickAddLanguages = [...(loaded.quickAddLanguages || DEFAULT_SETTINGS.quickAddLanguages)];

    // First launch: determine default folders and field names from the current UI language and save immediately; later changes of the Obsidian language won't change them
    const initial = await resolveInitialSettings(loaded, (p) => this.app.vault.adapter.exists(p));
    if (Object.keys(initial).length) {
      Object.assign(this.settings, initial);
      await this.saveSettings();
    }
    if (!DAY_EMOJIS.includes(this.settings.dayEmoji)) this.settings.dayEmoji = DEFAULT_SETTINGS.dayEmoji;
    setFieldNames(this.settings.fieldNames);
    setEmojiShorthands(this.settings.emojiShorthands);
    setInsertSpaceAfterDateEmoji(this.settings.insertSpaceAfterDateEmoji);
    setDayEmoji(this.settings.dayEmoji);
    setQuickAddLanguages(this.settings.quickAddLanguages);
    setStableSuggestPopups(this.settings.stableSuggestPopups);

    this.store = new TaskStore(this.app, () => this.settings);
    this.store.saveSettings = () => this.saveSettings();
    // "Saving changes to tasks…" while writes to the list files take long, also when the Shixu view is not open
    const showSaving = savingNotice();
    this.registerEvent(this.store.on("writing", (busy: boolean) => showSaving(busy)));
    this.register(() => showSaving(false));
    // A background save that failed or found its file changed: the store has undone the list's unsaved changes
    // @tg: implements:: [[openspec:task-lists#Failed saves]]
    this.registerEvent(
      this.store.on("save-failed", (list: string, conflict: boolean) => new Notice(tr(conflict ? "common.saveConflict" : "common.saveFailed", { list })))
    );

    this.registerView(
      VIEW_TYPE_SHIXU,
      (leaf) => new ShixuView(leaf, this.store, () => this.loadTasks(), () => this.saveSettings(), () => this.openSettings())
    );

    this.ribbonEl = this.addRibbonIcon("calendar-check", tr("command.openTaskPanel"), () => {
      void this.activate();
    });
    this.addCommands();

    const onVaultChange = (file: TAbstractFile, oldPath?: string) => {
      if (this.store.isSelfWrite(file.path) || (oldPath && this.store.isSelfWrite(oldPath))) return;
      const inTaskFolder = isInFolder(file.path, this.store.folder) || (oldPath ? isInFolder(oldPath, this.store.folder) : false);
      const inMemoFolder = isInFolder(file.path, this.store.memoFolder) || (oldPath ? isInFolder(oldPath, this.store.memoFolder) : false);
      if (!inTaskFolder && !inMemoFolder) return;
      this.scheduleReload(inTaskFolder);
    };

    this.registerEvent(this.app.vault.on("modify", (f) => onVaultChange(f)));
    this.registerEvent(this.app.vault.on("create", (f) => onVaultChange(f)));
    this.registerEvent(this.app.vault.on("delete", (f) => onVaultChange(f)));
    this.registerEvent(this.app.vault.on("rename", (f, oldPath) => onVaultChange(f, oldPath)));

    this.addSettingTab(new ShixuSettingTab(this.app, this));

    // Load the lists once the workspace is ready, so overdue tasks are postponed without opening the view,
    // and check for a new day every minute
    this.app.workspace.onLayoutReady(() => {
      void this.ensureTasksLoaded();
    });
    this.currentDay = today();
    this.registerInterval(window.setInterval(() => void this.checkDayRollover(), 60000));
  }

  /** The plugin's commands, with names in the interface language */
  private addCommands() {
    const add = (command: Command) => {
      this.commandIds.push(command.id);
      this.addCommand(command);
    };
    add({ id: "open", name: tr("command.openTaskPanel"), callback: () => void this.activate() });
    add({ id: "open-day", name: tr("command.openMyDay"), callback: () => void this.activate("day") });
    add({ id: "open-list", name: tr("command.openAllTasks"), callback: () => void this.activate("list") });
    add({ id: "open-quadrant", name: tr("command.openMatrix"), callback: () => void this.activate("quadrant") });
    add({ id: "open-week", name: tr("command.openMyWeek"), callback: () => void this.activate("week") });
    add({ id: "open-month", name: tr("command.openMyMonth"), callback: () => void this.activate("month") });
    add({ id: "open-schedule", name: tr("command.openSchedule"), callback: () => void this.activate("schedule") });
    add({ id: "open-stats", name: tr("command.openStatistics"), callback: () => void this.activate("stats") });
    add({
      id: "quick-add",
      name: tr("command.quickAddTask"),
      callback: () => {
        void (async () => {
          await this.ensureTasksLoaded();
          new AddTaskModal(this.app, this.store, {}).open();
        })();
      },
    });
    add({
      id: "copy-daily-report",
      name: tr("common.copyDailyReport"),
      callback: () => {
        void (async () => {
          await this.ensureTasksLoaded();
          try {
            await navigator.clipboard.writeText(buildDailyMarkdownReport(this.store));
            new Notice(tr("common.dailyReportCopiedToClipboard"));
          } catch {
            new Notice(tr("common.dailyReportGenerated"));
          }
        })();
      },
    });
  }

  /**
   * Show the interface in the language the "Language" setting chooses, at once: the commands, the ribbon button's
   * tooltip, open Shixu views and the settings tab (which re-renders itself) get their texts again.
   */
  // @tg: implements:: [[openspec:localization#Language setting]]
  // @tg: implements:: [[decisions#Plugin language applies at once]]
  async setLanguage(choice: LanguageChoice) {
    this.settings.language = choice;
    await this.saveSettings();
    const before = lang();
    applyLanguage(choice);
    if (lang() === before) return;
    for (const id of this.commandIds.splice(0)) this.removeCommand(id);
    this.addCommands();
    this.ribbonEl?.setAttribute("aria-label", tr("command.openTaskPanel"));
    for (const leaf of this.app.workspace.getLeavesOfType(VIEW_TYPE_SHIXU)) {
      if (leaf.view instanceof ShixuView) await leaf.view.remount();
    }
  }

  /** Load the task lists the first time this is called and run automatic postponing; later calls wait for that load */
  ensureTasksLoaded(): Promise<void> {
    this.firstLoad ??= (async () => {
      await this.store.load();
      await this.autoPostpone();
    })();
    return this.firstLoad;
  }

  /** Load the task lists, e.g. when the view opens: the first time with automatic postponing, later again from disk */
  async loadTasks() {
    const first = this.firstLoad === null;
    await this.ensureTasksLoaded();
    if (!first) await this.store.load();
  }

  /**
   * Move overdue open tasks to today if the setting is on, and say how many were moved.
   * Returns the number of tasks moved.
   */
  // @tg: implements:: [[openspec:task-operations#Automatic postponing of overdue tasks]]
  async autoPostpone(): Promise<number> {
    if (this.settings.autoPostpone === false) return 0;
    const count = await this.store.applyAutoPostpone();
    if (count > 0) new Notice(tr("common.autoPostponed", { count }));
    return count;
  }

  /** On a new day, tell open views (the store's "day-change" event, with the previous and the new date) and postpone overdue tasks */
  // @tg: implements:: [[openspec:main-view#Day rollover]]
  private async checkDayRollover() {
    const cur = today();
    if (cur === this.currentDay) return;
    const prev = this.currentDay;
    this.currentDay = cur;
    await this.ensureTasksLoaded();
    this.store.trigger("day-change", prev, cur);
    await this.autoPostpone();
  }

  onunload() {
    unregisterIcons(this.addedIcons);
    this.addedIcons = [];
    this.store?.writes.dispose();
    if (this.reloadTimer !== null) {
      window.clearTimeout(this.reloadTimer);
      this.reloadTimer = null;
    }
  }

  private scheduleReload(reloadTasks: boolean) {
    if (this.reloadTimer !== null) window.clearTimeout(this.reloadTimer);
    this.reloadTimer = window.setTimeout(() => {
      this.reloadTimer = null;
      void (async () => {
        if (reloadTasks) await this.store.load();
        this.store.trigger("update");
      })();
    }, 250);
  }

  /** Open Obsidian's settings window on this plugin's tab. `app.setting` is not part of the public API. */
  openSettings() {
    const setting = (this.app as unknown as { setting?: { open(): void; openTabById(id: string): unknown } }).setting;
    if (!setting) return;
    setting.open();
    setting.openTabById(this.manifest.id);
  }

  // @tg: implements:: [[openspec:main-view#Opening the view]]
  private async activate(section?: Section) {
    const { workspace } = this.app;
    let leaf: WorkspaceLeaf | null = null;
    const leaves = workspace.getLeavesOfType(VIEW_TYPE_SHIXU);
    if (leaves.length) {
      leaf = leaves[0];
    } else {
      leaf = workspace.getLeaf("tab");
      await leaf.setViewState({ type: VIEW_TYPE_SHIXU, active: true });
    }
    await workspace.revealLeaf(leaf);
    // revealLeaf only brings the tab to the front; the active tab is still the previous one (e.g. a note):
    // pressing Escape then makes Obsidian switch back to that tab. Make this view active and focus it
    workspace.setActiveLeaf(leaf, { focus: true });
    if (section && leaf.view instanceof ShixuView) {
      leaf.view.setSection(section);
    }
  }

  async saveSettings() {
    await this.saveData(this.settings);
  }
}
