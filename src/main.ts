import { App, Notice, Plugin, PluginSettingTab, SearchComponent, Setting, TAbstractFile, WorkspaceLeaf } from "obsidian";
import { QUICK_ADD_LANGS, quickAddLanguageDesc, setQuickAddLanguages } from "./parser/quickAdd";
import { resources, tr } from "./i18n";
import { AddTaskModal } from "./view/modals/addTask";
import { ConfirmModal } from "./view/modals/confirm";
import { buildDailyMarkdownReport } from "./stats";
import {
  DEFAULT_SETTINGS,
  DayEmoji,
  FieldNames,
  NAMED_FIELDS,
  ShixuSettings,
  SortMode,
  isValidFieldName,
  resolveInitialSettings,
  isValidPropertyName,
  LIST_PROPERTY_KEYS,
  ListPropertyKey,
} from "./settings";
import {
  DAY_EMOJIS,
  TaskStore,
  getFieldNames,
  isInFolder,
  setDayEmoji,
  setEmojiShorthands,
  setInsertSpaceAfterDateEmoji,
  setFieldNames,
} from "./store";
import { parseGroupMatch } from "./grouping";
import { FolderSuggest } from "./view/suggest/folder";
import { TagSuggest } from "./view/suggest/tag";
import { ShixuView, VIEW_TYPE_SHIXU } from "./view/view";
import type { Section } from "./view/sections";

export default class ShixuPlugin extends Plugin {
  settings: ShixuSettings = { ...DEFAULT_SETTINGS };
  store!: TaskStore;
  private reloadTimer: number | null = null;

  // @tg: implements:: [[openspec:task-lists#Sync with external changes]]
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

class ShixuSettingTab extends PluginSettingTab {
  plugin: ShixuPlugin;
  constructor(app: App, plugin: ShixuPlugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  /**
   * Folder input: while typing only offer completion suggestions; save and reload only on blur, Enter or picking a suggestion,
   * to avoid creating half-typed folders by saving on every keystroke.
   */
  // @tg: implements:: [[openspec:settings#Folder settings]]
  private bindFolderInput(search: SearchComponent, key: "folder" | "memoFolder") {
    const save = () => {
      const value = search.getValue().trim() || DEFAULT_SETTINGS[key];
      if (value === this.plugin.settings[key]) return;
      this.plugin.settings[key] = value;
      void (async () => {
        await this.plugin.saveSettings();
        // Changing the memo folder also affects list lookup (recursion skips memo folders nested in the list folder)
        await this.plugin.store.load(key === "folder");
        this.plugin.store.trigger("update");
      })();
    };
    search.setPlaceholder(DEFAULT_SETTINGS[key]).setValue(this.plugin.settings[key]);
    new FolderSuggest(this.app, search.inputEl, save);
    search.inputEl.addEventListener("change", save);
  }

  // @tg: implements:: [[openspec:settings#General settings]] {reviewed: "fp:540466ff641a"}
  // @tg: implements:: [[openspec:settings#Markdown format settings]] {reviewed: "fp:540466ff641a"}
  // @tg: implements:: [[openspec:settings#View preferences]] {reviewed: "fp:540466ff641a"}
  display(): void {
    const { containerEl } = this;
    containerEl.empty();
    containerEl.addClass("sx-settings");

    new Setting(containerEl).setName(tr("settings.general")).setHeading();

    new Setting(containerEl)
      .setName(tr("settings.defaultView"))
      .setDesc(tr("settings.defaultViewDesc"))
      .addDropdown((d) => {
        d.addOption("day", tr("common.myDay"))
          .addOption("list", tr("common.all"))
          .addOption("quadrant", tr("common.matrix"))
          .addOption("schedule", tr("common.schedule"))
          .addOption("week", tr("common.myWeek"))
          .addOption("month", tr("common.myMonth"))
          .addOption("undated", tr("common.unscheduled"))
          .addOption("repeat", tr("common.recurring"))
          .addOption("memo", tr("common.memos"))
          .addOption("stats", tr("common.statistics"));
        d.setValue(this.plugin.settings.defaultSection || "day");
        d.onChange((v) => {
          this.plugin.settings.defaultSection = v;
          void this.plugin.saveSettings();
        });
      });

    new Setting(containerEl)
      .setName(tr("settings.taskFolder"))
      .setDesc(tr("settings.taskFolderDesc"))
      .addSearch((t) => this.bindFolderInput(t, "folder"));

    new Setting(containerEl)
      .setName(tr("settings.memoFolder"))
      .setDesc(tr("settings.memoFolderDesc"))
      .addSearch((t) => this.bindFolderInput(t, "memoFolder"));

    new Setting(containerEl)
      .setName(tr("settings.defaultSortOrder"))
      .setDesc(
        tr("settings.sortOrderDesc")
      )
      .addDropdown((d) => {
        d.addOption("smart", tr("common.priorityFirst")).addOption("time", tr("common.dateFirst")).addOption("manual", tr("common.manual"));
        d.setValue(this.plugin.settings.sortMode || "smart");
        d.onChange((v) => {
          this.plugin.settings.sortMode = v as SortMode;
          void (async () => {
            await this.plugin.saveSettings();
            this.plugin.store.trigger("update");
          })();
        });
      });

    new Setting(containerEl)
      .setName(tr("settings.autoPostponeOverdueTasks"))
      .setDesc(
        tr("settings.autoPostponeDesc")
      )
      .addToggle((t) => {
        t.setValue(this.plugin.settings.autoPostpone !== false);
        t.onChange((v) => {
          this.plugin.settings.autoPostpone = v;
          void this.plugin.saveSettings();
        });
      });

    new Setting(containerEl)
      .setName(tr("settings.setCreatedDate"))
      .setDesc(tr("settings.setCreatedDateDesc"))
      .addToggle((toggle) => {
        toggle.setValue(this.plugin.settings.setCreatedDate);
        toggle.onChange((v) => {
          this.plugin.settings.setCreatedDate = v;
          void this.plugin.saveSettings();
        });
      });

    this.displayCustomizations(containerEl);
    this.displayGroupingSettings(containerEl);
    this.displayFieldSettings(containerEl);
    this.displayKeywordSettings(containerEl);

    new Setting(containerEl).setName(tr("settings.helpQuickSyntax")).setHeading();
    const help = containerEl.createDiv("sx-help-box");

    const addSection = (title: string, items: string[]) => {
      help.createDiv("sx-help-title").setText(title);
      const ul = help.createEl("ul");
      for (const it of items) ul.createEl("li", { text: it });
    };

    for (const sec of tr("help.sections", { returnObjects: true })) addSection(sec.title, sec.items);
  }

  /** Markdown inline field name settings: committed only on leaving the input (change event), rewriting affected list files */
  // @tg: implements:: [[openspec:settings#Markdown field settings]]
  private displayFieldSettings(containerEl: HTMLElement) {
    new Setting(containerEl).setName(tr("settings.fieldsHeading")).setDesc(tr("settings.fieldsDesc")).setHeading();

    const inputs: Partial<Record<keyof FieldNames, HTMLInputElement>> = {};
    const defaults = DEFAULT_SETTINGS.fieldNames;
    const defaultList = [defaults.important, defaults.urgent, defaults.postponed, defaults.yes, DEFAULT_SETTINGS.listIconField, DEFAULT_SETTINGS.listColorField].join(
      tr("common.listSeparator")
    );
    const propInputs: Partial<Record<ListPropertyKey, HTMLInputElement>> = {};
    new Setting(containerEl)
      .setName(tr("settings.fieldsReset"))
      .setDesc(tr("settings.fieldsResetDesc", { names: defaultList }))
      .addButton((button) =>
        button.setButtonText(tr("settings.fieldsResetButton")).setIcon("rotate-ccw").onClick(() => {
          new ConfirmModal(this.app, {
            title: tr("settings.fieldsReset"),
            message: tr("settings.fieldsResetConfirm", { names: defaultList }),
            confirmText: tr("settings.fieldsResetButton"),
            onConfirm: () => this.resetFieldNames(inputs, propInputs),
          }).open();
        })
      );
    const rows: { key: keyof FieldNames; name: string; desc: string }[] = [
      { key: "important", name: tr("settings.fieldImportant"), desc: tr("settings.fieldImportantDesc") },
      { key: "urgent", name: tr("settings.fieldUrgent"), desc: tr("settings.fieldUrgentDesc") },
      { key: "postponed", name: tr("settings.fieldPostponed"), desc: tr("settings.fieldPostponedDesc") },
      { key: "order", name: tr("settings.fieldOrder"), desc: tr("settings.fieldOrderDesc") },
      { key: "yes", name: tr("settings.fieldYes"), desc: tr("settings.fieldYesDesc") },
    ];
    for (const row of rows) {
      const defaults = tr("settings.fieldDefaults", {
        en: resources.en.translation.defaults.fields[row.key],
        zh: resources.zh.translation.defaults.fields[row.key],
      });
      new Setting(containerEl).setName(row.name).setDesc(`${row.desc} ${defaults}`).addText((text) => {
        text.setPlaceholder(DEFAULT_SETTINGS.fieldNames[row.key]).setValue(this.plugin.settings.fieldNames[row.key]);
        inputs[row.key] = text.inputEl;
        text.inputEl.addEventListener("change", () => {
          void this.commitFieldName(row.key, text.inputEl);
        });
      });
    }

    const props: { key: ListPropertyKey; name: string; desc: string }[] = [
      { key: "listIconField", name: tr("settings.listIconField"), desc: tr("settings.listIconFieldDesc") },
      { key: "listColorField", name: tr("settings.listColorField"), desc: tr("settings.listColorFieldDesc") },
    ];
    for (const row of props) {
      const desc = `${row.desc} ${tr("settings.propertyDefault", { name: DEFAULT_SETTINGS[row.key] })}`;
      new Setting(containerEl).setName(row.name).setDesc(desc).addText((text) => {
        text.setPlaceholder(DEFAULT_SETTINGS[row.key]).setValue(this.plugin.settings[row.key] || DEFAULT_SETTINGS[row.key]);
        propInputs[row.key] = text.inputEl;
        text.inputEl.addEventListener("change", () => {
          void this.commitPropertyName(row.key, text.inputEl);
        });
      });
    }

    new Setting(containerEl)
      .setName(tr("settings.emojiShorthands"))
      .setDesc(tr("settings.emojiShorthandsDesc"))
      .addToggle((toggle) => {
        toggle.setValue(this.plugin.settings.emojiShorthands);
        toggle.onChange(async (on) => {
          this.plugin.settings.emojiShorthands = on;
          await this.plugin.saveSettings();
          await this.plugin.store.applyFieldFormat({ emoji: on });
        });
      });

    new Setting(containerEl)
      .setName(tr("settings.insertSpaceAfterDateEmoji"))
      .setDesc(tr("settings.insertSpaceAfterDateEmojiDesc"))
      .addToggle((toggle) => {
        toggle.setValue(this.plugin.settings.insertSpaceAfterDateEmoji);
        toggle.onChange((v) => {
          this.plugin.settings.insertSpaceAfterDateEmoji = v;
          setInsertSpaceAfterDateEmoji(v);
          void this.plugin.saveSettings();
        });
      });

    new Setting(containerEl)
      .setName(tr("settings.dayEmoji"))
      .setDesc(tr("settings.dayEmojiDesc"))
      .addDropdown((d) => {
        for (const e of DAY_EMOJIS) d.addOption(e, tr(e === "📅" ? "settings.dayEmojiDue" : "settings.dayEmojiScheduled"));
        d.setValue(this.plugin.settings.dayEmoji);
        d.onChange((v) => {
          this.plugin.settings.dayEmoji = v as DayEmoji;
          void (async () => {
            await this.plugin.saveSettings();
            await this.plugin.store.applyDayEmoji(v as DayEmoji);
          })();
        });
      });

    new Setting(containerEl)
      .setName(tr("settings.storeListAppearanceInFrontmatter"))
      .setDesc(tr("settings.storeListAppearanceInFrontmatterDesc"))
      .addToggle((toggle) => {
        toggle.setValue(this.plugin.settings.storeListAppearanceInFrontmatter === true);
        toggle.onChange(async (on) => {
          this.plugin.settings.storeListAppearanceInFrontmatter = on;
          await this.plugin.saveSettings();
          this.plugin.store.trigger("update");
        });
      });
  }

  private async resetFieldNames(
    inputs: Partial<Record<keyof FieldNames, HTMLInputElement>>,
    propInputs: Partial<Record<ListPropertyKey, HTMLInputElement>> = {}
  ) {
    const next: FieldNames = { ...DEFAULT_SETTINGS.fieldNames };
    for (const key of Object.keys(next) as (keyof FieldNames)[]) {
      const input = inputs[key];
      if (input) input.value = next[key];
    }
    let propsChanged = false;
    for (const key of LIST_PROPERTY_KEYS) {
      const input = propInputs[key];
      if (input) input.value = DEFAULT_SETTINGS[key];
      if (this.plugin.settings[key] !== DEFAULT_SETTINGS[key]) {
        this.plugin.settings[key] = DEFAULT_SETTINGS[key];
        propsChanged = true;
      }
    }
    if (propsChanged) {
      await this.plugin.saveSettings();
      this.plugin.store.trigger("update");
    }
    const current = getFieldNames();
    if ((Object.keys(next) as (keyof FieldNames)[]).every((k) => next[k] === current[k])) return;
    this.plugin.settings.fieldNames = next;
    await this.plugin.saveSettings();
    await this.plugin.store.applyFieldFormat({ names: next });
  }

  // @tg: implements:: [[openspec:settings#Validating field names]]
  private async commitFieldName(key: keyof FieldNames, input: HTMLInputElement) {
    const current = getFieldNames();
    const value = input.value.trim() || DEFAULT_SETTINGS.fieldNames[key];
    if (value === current[key]) {
      input.value = value;
      return;
    }
    const next: FieldNames = { ...current, [key]: value };
    const names = NAMED_FIELDS.map((k) => next[k].toLowerCase());
    if (!isValidFieldName(value) || new Set(names).size !== names.length) {
      new Notice(tr("settings.fieldInvalid"));
      input.value = current[key];
      return;
    }
    input.value = value;
    this.plugin.settings.fieldNames = next;
    await this.plugin.saveSettings();
    await this.plugin.store.applyFieldFormat({ names: next });
  }

  /** Optional changes to how the view reacts to input */
  // @tg: implements:: [[openspec:settings#Customizations]]
  private displayCustomizations(containerEl: HTMLElement) {
    new Setting(containerEl).setName(tr("settings.customizations")).setDesc(tr("settings.customizationsDesc")).setHeading();

    new Setting(containerEl)
      .setName(tr("settings.batchClickSelectsOnly"))
      .setDesc(tr("settings.batchClickSelectsOnlyDesc"))
      .addToggle((toggle) => {
        toggle.setValue(this.plugin.settings.batchClickSelectsOnly);
        toggle.onChange((v) => {
          this.plugin.settings.batchClickSelectsOnly = v;
          void this.plugin.saveSettings();
        });
      });
  }

  /** List icon / color property name: committed on leaving the input; existing files are not rewritten, the view re-reads the lists' appearance */
  // @tg: implements:: [[openspec:settings#List property names]]
  private async commitPropertyName(key: ListPropertyKey, input: HTMLInputElement) {
    const s = this.plugin.settings;
    const current = s[key] || DEFAULT_SETTINGS[key];
    const value = input.value.trim() || DEFAULT_SETTINGS[key];
    if (value === current) {
      input.value = value;
      return;
    }
    const other = LIST_PROPERTY_KEYS.find((k) => k !== key)!;
    if (!isValidPropertyName(value) || value.toLowerCase() === (s[other] || DEFAULT_SETTINGS[other]).toLowerCase()) {
      new Notice(tr("settings.propertyInvalid"));
      input.value = current;
      return;
    }
    input.value = value;
    s[key] = value;
    await this.plugin.saveSettings();
    this.plugin.store.trigger("update");
  }

  /** Save the settings and redraw the view after a change to the grouping rules */
  private saveGroupingRules() {
    void (async () => {
      await this.plugin.saveSettings();
      this.plugin.store.trigger("update");
    })();
  }

  /**
   * Grouping rules: one row per rule with its header, match expression, an "Enabled" toggle and buttons to move or
   * delete it, then an "Add group" button. Texts are saved as they are typed; rows are redrawn when rules are added,
   * moved or deleted.
   */
  // @tg: implements:: [[openspec:settings#Grouping rule settings]]
  private displayGroupingSettings(containerEl: HTMLElement) {
    new Setting(containerEl).setName(tr("settings.groupsHeading")).setDesc(tr("settings.groupsDesc")).setHeading();
    const rules = this.plugin.settings.groupingRules;
    const redraw = () => {
      this.saveGroupingRules();
      this.display();
    };

    rules.forEach((rule, i) => {
      // No visible name: the fields start at the left edge. Screen readers still hear the rule's number.
      const row = new Setting(containerEl).setClass("sx-group-rule");
      row.settingEl.setAttr("role", "group");
      row.settingEl.setAttr("aria-label", tr("settings.groupRuleName", { n: i + 1 }));
      // The hint is a line of its own below the fields, always shown and only turned red for an unsupported match, so
      // the row keeps its layout. (Obsidian's own `.setting-item.is-invalid` would rewrap the controls, so the row itself
      // is never marked.)
      const hint = row.settingEl.createDiv({ cls: "sx-group-hint", text: tr("settings.groupMatchHint") });
      const showValidity = (input: HTMLInputElement) => {
        const bad = !!rule.match.trim() && !parseGroupMatch(rule.match);
        input.toggleClass("is-invalid", bad);
        hint.toggleClass("is-invalid", bad);
      };
      row.addText((text) => {
        text.setPlaceholder(tr("settings.groupHeaderPlaceholder")).setValue(rule.header);
        text.inputEl.setAttr("aria-label", tr("settings.groupHeader"));
        text.inputEl.addClass("sx-group-header-input");
        text.onChange((v) => {
          rule.header = v;
          this.saveGroupingRules();
        });
      });
      row.addText((text) => {
        text.setPlaceholder(tr("settings.groupMatchPlaceholder")).setValue(rule.match);
        text.inputEl.setAttr("aria-label", tr("settings.groupMatch"));
        text.inputEl.addClass("sx-group-match-input");
        const setMatch = (v: string) => {
          rule.match = v;
          showValidity(text.inputEl);
          this.saveGroupingRules();
        };
        text.onChange(setMatch);
        showValidity(text.inputEl);
        // Suggest the tags of the tasks (and their parents, which match nested tags too); picking one fills in `#tag`.
        // The rule is updated directly: a synthetic "input" event would reach the closing suggester and keep it from
        // suggesting again.
        new TagSuggest(this.app, text.inputEl, this.plugin.store, {
          multi: false,
          parents: true,
          onPick: (tag) => {
            text.setValue(`#${tag}`);
            setMatch(`#${tag}`);
          },
        });
      });
      row.addToggle((toggle) => {
        toggle.setValue(rule.enabled).setTooltip(tr("settings.groupEnabled"));
        toggle.onChange((v) => {
          rule.enabled = v;
          this.saveGroupingRules();
        });
      });
      const move = (to: number) => {
        rules.splice(i, 1);
        rules.splice(to, 0, rule);
        redraw();
      };
      row.addButton((b) => {
        b.setIcon("arrow-up").setTooltip(tr("settings.groupMoveUp")).onClick(() => move(i - 1));
        b.setDisabled(i === 0);
      });
      row.addButton((b) => {
        b.setIcon("arrow-down").setTooltip(tr("settings.groupMoveDown")).onClick(() => move(i + 1));
        b.setDisabled(i === rules.length - 1);
      });
      row.addButton((b) =>
        b
          .setIcon("trash-2")
          .setTooltip(tr("settings.groupDelete"))
          .onClick(() => {
            rules.splice(i, 1);
            redraw();
          })
      );
    });

    new Setting(containerEl)
      .setName(tr("settings.groupAdd"))
      .setDesc(tr("settings.groupAddDesc"))
      .addButton((b) =>
        b
          .setButtonText(tr("settings.groupAdd"))
          .onClick(() => {
            rules.push({ enabled: true, header: "", match: "" });
            redraw();
            const inputs = this.containerEl.querySelectorAll<HTMLInputElement>(".sx-group-header-input");
            inputs[inputs.length - 1]?.focus();
          })
      );
  }

  /** Quick-add parsing languages: one toggle per language; the description lists that language's recognized keywords and forms */
  // @tg: implements:: [[openspec:quick-add-parsing#Keyword help in the settings]]
  // @tg: implements:: [[openspec:settings#Quick add settings and help]]
  private displayKeywordSettings(containerEl: HTMLElement) {
    new Setting(containerEl).setName(tr("settings.quickAddHeading")).setDesc(tr("settings.quickAddDesc")).setHeading();

    for (const l of QUICK_ADD_LANGS) {
      new Setting(containerEl)
        .setName(tr(`settings.quickAddLang.${l}`))
        .setDesc(quickAddLanguageDesc(l))
        .addToggle((toggle) => {
          toggle.setValue(this.plugin.settings.quickAddLanguages.includes(l));
          toggle.onChange((on) => {
            const set = new Set(this.plugin.settings.quickAddLanguages);
            if (on) set.add(l);
            else set.delete(l);
            this.plugin.settings.quickAddLanguages = QUICK_ADD_LANGS.filter((x) => set.has(x));
            setQuickAddLanguages(this.plugin.settings.quickAddLanguages);
            void this.plugin.saveSettings();
          });
        });
    }
  }

}
