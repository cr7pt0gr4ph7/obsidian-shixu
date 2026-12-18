import { Notice, Plugin, TAbstractFile, WorkspaceLeaf } from "obsidian";
import { setQuickAddLanguages } from "./parser/quickAdd";
import { tr } from "./i18n";
import { AddTaskModal } from "./view/modals/addTask";
import { buildDailyMarkdownReport } from "./stats";
import { DEFAULT_SETTINGS, ShixuSettings, resolveInitialSettings } from "./settings";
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
import type { Section } from "./view/sections";

export default class ShixuPlugin extends Plugin {
  settings: ShixuSettings = { ...DEFAULT_SETTINGS };
  store!: TaskStore;
  private reloadTimer: number | null = null;

  // @tg: implements:: [[openspec:task-lists#Sync with external changes]] {reviewed: "fp:7a040f33b227"}
  async onload() {
    let loaded: Partial<ShixuSettings> = {};
    try {
      const raw: unknown = await this.loadData();
      if (raw && typeof raw === "object") {
        Object.assign(loaded, raw);
      }
    } catch (e) {
      console.error("[Shixu] Failed to parse data.json, falling back to defaults:", e);
    }

    this.settings = Object.assign({}, DEFAULT_SETTINGS, loaded);
    this.settings.hideDoneByView = Object.assign({}, DEFAULT_SETTINGS.hideDoneByView, loaded.hideDoneByView || {});
    this.settings.collapsedRailGroups = Object.assign({}, DEFAULT_SETTINGS.collapsedRailGroups, loaded.collapsedRailGroups || {});
    this.settings.listColors = Object.assign({}, loaded.listColors || {});
    this.settings.listIcons = Object.assign({}, loaded.listIcons || {});
    this.settings.pinnedLists = Array.isArray(loaded.pinnedLists) ? [...loaded.pinnedLists] : [];
    this.settings.pinnedTags = Array.isArray(loaded.pinnedTags) ? [...loaded.pinnedTags] : [];

    this.settings.fieldNames = Object.assign({}, loaded.fieldNames || DEFAULT_SETTINGS.fieldNames);
    this.settings.emojiShorthands = loaded.emojiShorthands === true;
    this.settings.groupTasks = loaded.groupTasks === true;
    this.settings.groupingRules = Array.isArray(loaded.groupingRules)
      ? loaded.groupingRules.filter((r) => r && typeof r === "object").map((r) => ({ enabled: r.enabled !== false, header: String(r.header ?? ""), match: String(r.match ?? "") }))
      : [];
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

    this.store = new TaskStore(this.app, () => this.settings);
    this.store.saveSettings = () => this.saveSettings();

    this.registerView(VIEW_TYPE_SHIXU, (leaf) => new ShixuView(leaf, this.store, () => this.saveSettings(), () => this.openSettings()));

    this.addRibbonIcon("calendar-check", tr("command.openTaskPanel"), () => {
      void this.activate();
    });
    this.addCommand({ id: "open", name: tr("command.openTaskPanel"), callback: () => void this.activate() });
    this.addCommand({ id: "open-day", name: tr("command.openMyDay"), callback: () => void this.activate("day") });
    this.addCommand({ id: "open-list", name: tr("command.openAllTasks"), callback: () => void this.activate("list") });
    this.addCommand({ id: "open-quadrant", name: tr("command.openMatrix"), callback: () => void this.activate("quadrant") });
    this.addCommand({ id: "open-week", name: tr("command.openMyWeek"), callback: () => void this.activate("week") });
    this.addCommand({ id: "open-month", name: tr("command.openMyMonth"), callback: () => void this.activate("month") });
    this.addCommand({ id: "open-schedule", name: tr("command.openSchedule"), callback: () => void this.activate("schedule") });
    this.addCommand({ id: "open-stats", name: tr("command.openStatistics"), callback: () => void this.activate("stats") });
    this.addCommand({
      id: "quick-add",
      name: tr("command.quickAddTask"),
      callback: () => {
        void (async () => {
          if (!this.store.lists.length) await this.store.load();
          new AddTaskModal(this.app, this.store, {}).open();
        })();
      },
    });
    this.addCommand({
      id: "copy-daily-report",
      name: tr("common.copyDailyReport"),
      callback: () => {
        void (async () => {
          if (!this.store.lists.length) await this.store.load();
          try {
            await navigator.clipboard.writeText(buildDailyMarkdownReport(this.store));
            new Notice(tr("common.dailyReportCopiedToClipboard"));
          } catch {
            new Notice(tr("common.dailyReportGenerated"));
          }
        })();
      },
    });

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
  }

  onunload() {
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
        if (reloadTasks) await this.store.load(false);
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
