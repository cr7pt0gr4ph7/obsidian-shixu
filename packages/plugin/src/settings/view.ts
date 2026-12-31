import { App, ButtonComponent, Notice, Platform, PluginSettingTab, SearchComponent, type Setting, type TextComponent, normalizePath, requireApiVersion, setTooltip } from "obsidian";
import type { SettingDefinition, SettingDefinitionGroup, SettingDefinitionItem, SettingDefinitionPage } from "obsidian";
import { QUICK_ADD_LANGS, QuickAddLang, setQuickAddLanguages } from "@quiet-tasks/task-parser/quickAdd/quickAdd";
import { quickAddLanguageDesc } from "./quickAddHelp";
import { LANG_NAMES, LANGS, obsidianLang, resources, toLanguageChoice, tr } from "@quiet-tasks/i18n";
import { ConfirmModal } from "@quiet-tasks/ui-obsidian/modals/confirm";
import { DEFAULT_SETTINGS, isValidPropertyName, LIST_PROPERTY_KEYS, ListPropertyKey, isValidStateWord, FOCUS_RANGES, FocusNumberKey, CHINESE_FOCUS_LOG_FILE, LEGACY_DEFAULT_FOLDERS, MAX_DAILY_GOAL, toDailyGoal, toRestDays, ONE_TIME_DIALOGS, type DialogAnswers, TASK_GROUPS_PAGE } from ".";
import { PLATFORM_CHOICES, type PlatformChoice } from "@quiet-tasks/ui-obsidian/platform";
import { GOAL_PROPERTY_KEYS, GOAL_STATE_KEYS, GoalNames } from "@quiet-tasks/task-store/settings";
import { DayEmoji, SubtaskIndent, DAY_EMOJIS, EMOJI_BLOCKED_BY, EMOJI_DEADLINE, EMOJI_GOAL, EMOJI_IMPORTANT, EMOJI_LINK, EMOJI_SHELVED, EMOJI_SOURCE, EMOJI_URGENT, getFieldNames, setInsertSpaceAfterDateEmoji, setSubtaskIndent, SUBTASK_INDENTS } from "@quiet-tasks/task-parser/format/options";
import { allEmojis, EMOJI_FIELDS, type EmojiChoices, type EmojiField, FieldNames, NAMED_FIELDS, isValidFieldName } from "@quiet-tasks/task-parser/fieldNames";
import { isValidTag } from "@quiet-tasks/task-parser/text/tags";
import { GroupingRule, parseGroupMatch } from "@quiet-tasks/task-views/grouping";
import { hiddenTagProblem, validHiddenTags, type HiddenTag } from "@quiet-tasks/task-views/hiddenTags";
import { cleanContextTag } from "@quiet-tasks/task-views/contexts";
import { DURATION_TAG_MINUTES, durationTagProblem, type DurationTag } from "@quiet-tasks/task-views/whatNow";
import { FolderSuggest } from "@quiet-tasks/ui-obsidian/suggest/folder";
import { TagSuggest } from "#obsidian-plugin/view/suggest/tag";
import { ListSuggest } from "#obsidian-plugin/view/suggest/list";
import { walkTasks } from "@quiet-tasks/task-parser/tree";
import {
  FIXED_STATUS_IDS,
  STATUS_TYPES,
  formatBoxes,
  isSvgSymbol,
  parseBoxes,
  sanitizeSvg,
  setTaskStatuses,
  statusLabel,
  statusProblem,
  statusTypeLabel,
  type TaskStatusDef,
} from "#obsidian-plugin/statuses";
import { statusMark } from "#obsidian-plugin/view/task/statusMenu";
import { MAX_SETTINGS_BACKUPS, toBackupCount } from "./backups";
import { groupDescription, renderSettingPages } from "./compat";
import { dateChipPages } from "./chips";
import { setStableSuggestPopups } from "@quiet-tasks/ui-obsidian/suggest/placement";
import { html } from "#obsidian-plugin/utilities/html-fragments";
import { CALENDAR_REFRESH_INTERVALS, refreshIntervalLabel, refreshIntervalMs } from "#obsidian-plugin/calendar/refreshInterval";
import { tabIndentsHere } from "#obsidian-plugin/view/inlineKeys";
import {
  BREAK_MINUTES_RANGE,
  DEFAULT_BREAK_MINUTES,
  DEFAULT_TASK_MINUTES,
  DEFAULT_WORKING_HOURS,
  TASK_MINUTES_RANGE,
  normalizeWorkingHours,
  parseMinutes,
  planningOptions,
} from "#obsidian-plugin/features/planning/planning";
import { WEEKDAYS } from "@quiet-tasks/expression-parser";
import type { CalendarStore } from "#obsidian-plugin/calendar/store";
import { hostSupports } from "#obsidian-plugin/hostFeatures";
import type QxPlugin from "#obsidian-plugin/main";
import { normalizeFilePath, retentionDays, type Retention } from "@quiet-tasks/task-store/history/file";
import { CalendarFeedModal } from "#obsidian-plugin/view/modals/calendarFeed";
import { hostOf, newFeedId, nextFeedColor, secretName, sourceKind, type CalendarFeed } from "@quiet-tasks/calendar/feeds";
import { fmtDate, fmtTime, today } from "@quiet-tasks/utilities/dates";
import { humanDate } from "@quiet-tasks/task-views/dateLabels";
import { moveItem } from "@quiet-tasks/utilities/collections";

/** Locale keys of the choices of "Subtask indentation" */
/** The emoji each field is written as; the date has the emoji of the setting "Date emoji" */
const FIELD_EMOJIS: Record<Exclude<EmojiField, "scheduled">, string> = {
  created: "➕",
  start: "🛫",
  due: EMOJI_DEADLINE,
  time: "⏰",
  repeat: "🔁",
  important: EMOJI_IMPORTANT,
  urgent: EMOJI_URGENT,
  shelved: EMOJI_SHELVED,
  goal: EMOJI_GOAL,
  blockedBy: EMOJI_BLOCKED_BY,
  source: EMOJI_SOURCE,
  link: EMOJI_LINK,
  completion: "✅",
  cancelled: "❌",
};
const isEmojiField = (key: string): key is EmojiField => (EMOJI_FIELDS as readonly string[]).includes(key);

const SUBTASK_INDENT_LABELS = {
  obsidian: "settings.subtaskIndentObsidian",
  "2-spaces": "settings.subtaskIndentTwoSpaces",
  "4-spaces": "settings.subtaskIndentFourSpaces",
  tab: "settings.subtaskIndentTab",
} as const satisfies Record<SubtaskIndent, string>;

/**
 * A translated setting description whose markup (`<code>` around literal syntax) is rendered. Interpolated values
 * are escaped, so a custom name shows as text.
 */
function trHtml(key: string, options?: Record<string, unknown>): DocumentFragment {
  const translate = tr as (key: string, options?: Record<string, unknown>) => string;
  return html`${html.raw(translate(key, { ...options, interpolation: { escapeValue: true } }))}`;
}

/** Prefix of the control keys of the quick-add language toggles, e.g. `quickAddLang.en` */
const QUICK_ADD_LANG_KEY = "quickAddLang.";

export class QxSettingTab extends PluginSettingTab {
  plugin: QxPlugin;
  constructor(app: App, plugin: QxPlugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  /**
   * Folder input: while typing only offer completion suggestions; save and reload only on blur, Enter or picking a suggestion,
   * to avoid creating half-typed folders by saving on every keystroke.
   */
  // @tg: implements:: [[openspec:settings#Folder settings]]
  // @tg: implements:: [[openspec:settings#Goal folder setting]]
  // @tg: implements:: [[openspec:settings#Template folder setting]]
  private bindFolderInput(search: SearchComponent, key: "folder" | "memoFolder" | "goalFolder" | "templateFolder") {
    const save = () => {
      const value = search.getValue().trim() || DEFAULT_SETTINGS[key];
      if (value === this.plugin.settings[key]) return;
      const s = this.plugin.settings;
      const norm = (f: string) => f.replace(/^\/+|\/+$/g, "") || "/";
      const current = (k: "folder" | "memoFolder" | "goalFolder") => s[k] || DEFAULT_SETTINGS[k];
      // The goal folder must differ from the task and memo folders, the template folder from all three
      const clash =
        key === "templateFolder"
          ? (["folder", "memoFolder", "goalFolder"] as const).some((k) => norm(current(k)) === norm(value))
          : key === "goalFolder"
            ? [current("folder"), current("memoFolder")].some((f) => norm(f) === norm(value))
            : norm(value) === norm(current("goalFolder"));
      if (clash) {
        new Notice(tr(key === "templateFolder" ? "settings.templateFolderClash" : "settings.goalFolderClash"));
        search.setValue(s[key]);
        return;
      }
      this.plugin.settings[key] = value;
      void (async () => {
        await this.plugin.saveSettings();
        // Changing the memo folder also affects list lookup (recursion skips memo folders nested in the list folder)
        await this.plugin.store.load();
        this.plugin.store.trigger("update");
        if (key === "folder") await this.plugin.autoPostpone();
      })();
    };
    search.setPlaceholder(DEFAULT_SETTINGS[key]).setValue(this.plugin.settings[key]);
    new FolderSuggest(this.app, search.inputEl, save);
    search.inputEl.addEventListener("change", save);
  }

  /** The list input of "Default list for incoming tasks": empty means the default, a list that does not exist yet stays shown */
  // @tg: implements:: [[openspec:settings#Capture settings]]
  private bindIncomingTaskList(text: TextComponent) {
    const { store } = this.plugin;
    // The suggestions need the lists, which are read only once something shows tasks. Not `ensureTasksLoaded`: opening the
    // settings must not postpone overdue tasks
    if (!store.lists.length)
      void store.load().then(() => {
        if (text.inputEl.ownerDocument.activeElement !== text.inputEl) text.setValue(store.incomingList);
      });
    text.setPlaceholder(DEFAULT_SETTINGS.incomingTaskList).setValue(store.incomingList);
    new ListSuggest(this.app, text.inputEl, store, {
      current: () => store.incomingList,
      optional: true,
      onPick: (name) => {
        this.plugin.settings.incomingTaskList = name || DEFAULT_SETTINGS.incomingTaskList;
        text.setValue(store.incomingList);
        void this.plugin.saveSettings();
      },
    });
  }

  /** Control keys that do more than save the setting when they change; run after saving */
  private readonly controlEffects: Partial<Record<string, (value: unknown) => void | Promise<void>>> = {
    dayEmoji: (v) => this.plugin.store.applyDayEmoji(v as DayEmoji),
    storeListAppearanceInFrontmatter: () => this.plugin.store.trigger("update"),
    // The buttons under the toggle follow it; switching asks before changing any file
    listFiguresInFrontmatter: (on) => {
      this.refresh();
      return on ? this.plugin.confirmUpdateListFigures(true) : this.plugin.confirmRemoveListFigures(true);
    },
    stableSuggestPopups: (v) => setStableSuggestPopups(v as PlatformChoice),
    // Open views clear their batch selection when they see the new scope (see `QxViewContext.refresh`)
    batchSelectionScope: () => this.plugin.store.trigger("update"),
    focusStatusBar: () => this.plugin.refreshFocusStatusBar(),
    showDayComplete: () => this.plugin.store.trigger("update"),
    allowMissedDay: () => this.plugin.store.trigger("update"),
    streakReminder: () => this.plugin.store.trigger("update"),
    dailyGoal: () => this.plugin.store.trigger("update"),
    keepDeletedTasks: () => this.plugin.store.trigger("update"),
    keepActivityLog: () => this.plugin.store.trigger("update"),
    // An open "What now?" screen picks its suggestion again
    whatNowManualOrder: () => this.plugin.store.trigger("update"),
    // Open views attach or drop their row swipes when they see the change (see `Body.svelte`)
    swipeActions: () => this.plugin.store.trigger("update"),
    // The description of "Refresh calendars" names the interval
    calendarRefreshInterval: () => this.refresh(),
    // The usage hints about them are not needed any more
    tabIndents: () => this.plugin.hints.events.trigger("keys.tabIndents", { on: tabIndentsHere(this.plugin.settings) }),
    autoPostpone: (on) => this.plugin.hints.events.trigger("autoPostpone.changed", { on: on as boolean }),
  };

  getControlValue(key: string): unknown {
    const s = this.plugin.settings;
    if (key.startsWith(QUICK_ADD_LANG_KEY)) return s.quickAddLanguages.includes(key.slice(QUICK_ADD_LANG_KEY.length) as QuickAddLang);
    switch (key) {
      case "defaultSection":
        return s.defaultSection || "day";
      case "autoPostpone":
        return s.autoPostpone !== false;
      case "swipeActions":
        return s.swipeActions !== false;
      case "storeListAppearanceInFrontmatter":
        return s.storeListAppearanceInFrontmatter === true;
      case "listFiguresInFrontmatter":
        return s.listFiguresInFrontmatter === true;
      case "dailyGoal":
        return String(toDailyGoal(s.dailyGoal));
      case "settingsBackups":
        return String(s.settingsBackups);
    }
    return (s as unknown as Record<string, unknown>)[key];
  }

  async setControlValue(key: string, value: unknown): Promise<void> {
    const s = this.plugin.settings;
    if (key.startsWith(QUICK_ADD_LANG_KEY)) {
      const lang = key.slice(QUICK_ADD_LANG_KEY.length) as QuickAddLang;
      const set = new Set(s.quickAddLanguages);
      if (value) set.add(lang);
      else set.delete(lang);
      s.quickAddLanguages = QUICK_ADD_LANGS.filter((x) => set.has(x));
      setQuickAddLanguages(s.quickAddLanguages);
      await this.plugin.saveSettings();
      return;
    }
    if (key === "language") {
      // Saves the setting and translates the plugin's other texts; the tab shows its own again
      await this.plugin.setLanguage(toLanguageChoice(value));
      this.refresh();
      return;
    }
    if (key === "dailyGoal") value = toDailyGoal(Number(value));
    if (key === "settingsBackups") value = toBackupCount(Number(value));
    (s as unknown as Record<string, unknown>)[key] = value;
    if (key === "insertSpaceAfterDateEmoji") setInsertSpaceAfterDateEmoji(value as boolean);
    if (key === "subtaskIndent") setSubtaskIndent(value as SubtaskIndent);
    await this.plugin.saveSettings();
    await this.controlEffects[key]?.(value);
  }

  /**
   * Render the tab again after a change to the definitions themselves (rules added, moved or deleted, field names
   * reset). Obsidian 1.13 and later render the definitions and re-read them on `update()`; older versions call
   * `display()`.
   */
  private refresh() {
    if (requireApiVersion("1.13.0")) this.update();
    else this.display();
  }

  /**
   * Show a change made outside the tab (a synced data.json, the connected applications). Obsidian 1.13 and later gets it
   * also while the tab is closed or one of its pages is open: it keeps the definitions it read last, and `containerEl` is
   * not in the document while a page is shown. Older versions draw the tab when it opens
   */
  // @tg: implements:: [[openspec:settings#Settings changed outside the plugin]]
  // @tg: [[constraints#Settings tab rendering by Obsidian version]]
  refreshIfShown() {
    if (requireApiVersion("1.13.0")) this.update();
    else if (this.containerEl.isConnected) this.display();
  }

  /**
   * Focus the last input matching `selector`, for a row that was just added with `button`. Looks in the whole window:
   * in Obsidian 1.13 and later, the rows of an open page are not in `containerEl`
   */
  // @tg: [[constraints#Settings tab rendering by Obsidian version]]
  private focusLast(button: HTMLElement, selector: string) {
    const inputs = button.ownerDocument.querySelectorAll<HTMLInputElement>(selector);
    inputs[inputs.length - 1]?.focus();
  }

  // @tg: implements:: [[decisions#Settings tab from setting definitions]]
  /**
   * Compatibility rendering for Obsidian before 1.13, which calls `display()` instead of rendering
   * `getSettingDefinitions()` itself: the same definitions, rendered as `new Setting(...)` rows. A page (such as
   * the field names) is a link row that replaces the tab's content with the page and a "Back" button.
   */
  display(): void {
    const { containerEl } = this;
    for (const cleanup of this.cleanups.splice(0)) cleanup();
    containerEl.empty();
    containerEl.addClass("qx-settings");
    this.cleanups = renderSettingPages(this, containerEl, this.getSettingDefinitions(), this.compatPath, {
      labels: { moveUp: tr("settings.groupMoveUp"), moveDown: tr("settings.groupMoveDown"), delete: tr("settings.groupDelete") },
      back: tr("settings.back"),
      navigate: (path) => {
        const from = this.compatPath;
        const opened = path.length > from.length;
        this.compatPath = path;
        this.display();
        // Keyboard users go on where they were: on the "Back" button of an opened page, or on the link of a closed one
        const link = [...containerEl.querySelectorAll<HTMLElement>(".qx-settings-page-link")].find((el) => el.dataset.page === from[path.length]);
        if (opened) containerEl.scrollTop = 0;
        (opened ? containerEl.querySelector<HTMLElement>(".qx-settings-back") : link?.querySelector("button"))?.focus();
      },
    });
  }

  /** Before Obsidian 1.13: show the page with this id, after the tab was opened. Later versions open their pages themselves */
  showCompatPage(id: string) {
    if (requireApiVersion("1.13.0")) return;
    this.compatPath = [id];
    this.display();
  }

  hide(): void {
    for (const cleanup of this.cleanups.splice(0)) cleanup();
    // The tab opens on its main page the next time
    this.compatPath = [];
    super.hide();
  }

  private cleanups: (() => void)[] = [];

  /** "Usage hints" with the "Reset hints" button next to its toggle, which asks before resetting */
  // @tg: implements:: [[openspec:settings#Usage hint settings]]
  // @tg: implements:: [[decisions#Setting row with a toggle and a reset button]]
  private hintDefinition(): SettingDefinition {
    return {
      id: "hints",
      name: tr("settings.usageHints"),
      desc: tr("settings.usageHintsDesc"),
      render: (setting) => {
        setting.addButton((button) =>
          button.setButtonText(tr("settings.resetHints")).onClick(() => {
            new ConfirmModal(this.app, {
              title: tr("settings.resetHintsTitle"),
              message: tr("settings.resetHintsConfirm"),
              confirmText: tr("view.reset"),
              onConfirm: () => this.plugin.hints.reset(),
            }).open();
          })
        );
        setting.addToggle((toggle) => toggle.setValue(this.plugin.settings.hints.enabled).onChange((on) => this.plugin.hints.setEnabled(on)));
      },
    };
  }

  /** Before Obsidian 1.13: the ids of the pages that lead to the one shown by `display()`; empty on the tab's main page */
  private compatPath: string[] = [];

  // @tg: implements:: [[decisions#Settings tab from setting definitions]] {reviewed: "fp:0cba24551f69"}
  // @tg: implements:: [[openspec:settings#General settings]] {reviewed: "fp:d9eaa6c83cb8"}
  // @tg: implements:: [[openspec:settings#Markdown format settings]] {reviewed: "fp:0cba24551f69"}
  // @tg: implements:: [[openspec:settings#Week start setting]]
  // @tg: implements:: [[openspec:settings#View preferences]] {reviewed: "fp:0cba24551f69"}
  // @tg: implements:: [[openspec:settings#Date emoji hint for deadlines]] {reviewed: "fp:0cba24551f69"}
  getSettingDefinitions(): SettingDefinitionItem[] {
    return [
      {
        type: "group",
        heading: tr("settings.general"),
        cls: "qx-wrapped-values",
        items: [
          {
            name: tr("settings.language"),
            desc: tr("settings.languageDesc"),
            control: {
              type: "dropdown",
              key: "language",
              defaultValue: "obsidian",
              options: {
                obsidian: tr("settings.languageObsidian", { language: LANG_NAMES[obsidianLang()] }),
                ...Object.fromEntries(LANGS.map((l) => [l, LANG_NAMES[l]])),
              },
            },
          },
          this.quickAddLanguagesPage(),
          {
            name: tr("settings.defaultView"),
            desc: tr("settings.defaultViewDesc"),
            control: {
              type: "dropdown",
              key: "defaultSection",
              defaultValue: "day",
              options: {
                day: tr("common.myDay"),
                all: tr("common.all"),
                matrix: tr("common.matrix"),
                schedule: tr("common.schedule"),
                week: tr("common.myWeek"),
                month: tr("common.myMonth"),
                unscheduled: tr("common.unscheduled"),
                recurring: tr("common.recurring"),
                waiting: tr("view.waitingFor"),
                memos: tr("common.memos"),
                goals: tr("goals.goals"),
                stats: tr("common.statistics"),
              },
            },
          },
          {
            name: tr("settings.weekStartsOn"),
            desc: trHtml("settings.weekStartsOnDesc"),
            control: {
              type: "dropdown",
              key: "weekStartsOn",
              defaultValue: "monday",
              options: Object.fromEntries(WEEKDAYS.map((day, i) => [day, tr("settings.weekdays", { returnObjects: true })[i]])),
            },
          },
          {
            name: tr("settings.autoPostponeOverdueTasks"),
            desc: tr("settings.autoPostponeDesc"),
            control: { type: "toggle", key: "autoPostpone" },
          },
          // The only question so far is about `obsidian://` links
          ...(hostSupports("obsidianLinks") ? [this.dialogsPage()] : []),
          this.hintDefinition(),
        ],
      },
      this.pageLinks(),
      this.quirkDefinitions(),
      {
        type: "group",
        heading: tr("settings.helpQuickSyntax"),
        items: [
          {
            name: tr("settings.helpQuickSyntax"),
            render: (setting) => {
              // The help is one box spanning the row, in place of the row's name and controls
              setting.settingEl.empty();
              setting.settingEl.addClass("qx-help-item");
              const help = setting.settingEl.createDiv("qx-help-box");
              for (const sec of tr("help.sections", { returnObjects: true })) {
                help.createDiv("qx-help-title").setText(sec.title);
                const ul = help.createEl("ul");
                for (const it of sec.items) ul.createEl("li", { text: it });
              }
            },
          },
        ],
      },
    ];
  }

  /**
   * The links to the pages that each hold the settings of one area. The heading of a page's only group would repeat the
   * page's name, so it has none
   */
  // @tg: implements:: [[openspec:settings#Settings pages]]
  // @tg: implements:: [[decisions#One page per settings area]]
  private pageLinks(): SettingDefinitionGroup {
    const capture = this.captureDefinitions();
    const files = hostSupports("vaultFiles");
    return {
      type: "group",
      heading: tr("settings.morePages"),
      cls: "qx-page-links",
      items: [
        {
          type: "page",
          id: "accessibility",
          name: tr("settings.accessibilityPage"),
          desc: tr("settings.accessibilityPageDesc"),
          items: this.accessibilityDefinitions(),
        },
        // The statuses are also in menus and on the board, so they stay without the page they are linked from
        files
          ? {
              type: "page",
              id: "files",
              name: tr("settings.filesPage"),
              desc: tr("settings.filesPageDesc"),
              displayValue: () => this.folderSummary(),
              items: [this.folderDefinitions(), this.specialFileDefinitions(), ...this.fieldDefinitions()],
            }
          : this.taskStatusesPage(),
        {
          type: "page",
          id: "history",
          name: tr(files ? "settings.historyPage" : "settings.history"),
          desc: tr(files ? "settings.historyPageDesc" : "settings.historyPageDescNoFiles"),
          displayValue: () => this.historySummary(),
          items: [this.historyDefinitions(), ...(files ? [this.backupDefinitions()] : [])],
        },
        {
          type: "page",
          id: "tasks",
          name: tr("settings.tasksPage"),
          desc: tr(capture.length ? "settings.tasksPageDesc" : "settings.tasksPageDescNoCapture"),
          items: [...capture, this.dateChipDefinitions(), ...this.interactionDefinitions()],
        },
        {
          type: "page",
          id: "planning",
          name: tr("settings.planningPage"),
          desc: tr(hostSupports("statusBar") ? "settings.planningPageDesc" : "settings.planningPageDescNoStatusBar"),
          items: [this.reminderDefinitions(), this.dayPlanningDefinitions(), ...this.whatNowDefinitions(), this.focusDefinitions(), ...this.motivationDefinitions(), ...this.statusBarDefinitions()],
        },
        {
          type: "page",
          id: TASK_GROUPS_PAGE,
          name: tr("settings.groupsHeading"),
          desc: tr("settings.groupsPageDesc"),
          displayValue: () => tr("settings.groupsCount", { count: this.plugin.settings.groupingRules.length }),
          items: this.groupingDefinitions(),
        },
        {
          type: "page",
          id: "hidden-tags",
          name: tr("settings.hiddenTagsPage"),
          desc: tr("settings.hiddenTagsPageDesc"),
          displayValue: () => tr("settings.hiddenTagsCount", { count: validHiddenTags(this.plugin.settings.hiddenTags).length }),
          items: this.hiddenTagDefinitions(),
        },
        // On computers only, and only where the host allows a server
        ...(this.plugin.externalApps
          ? [
            {
              type: "page" as const,
              id: "external-apps",
              name: tr("externalApps.heading"),
              desc: tr("settings.externalAppsPageDesc"),
              displayValue: () => this.externalAppsSummary(),
              items: this.externalAppsDefinitions(),
            },
          ]
          : []),
        ...(this.plugin.calendar
          ? [
            {
              type: "page" as const,
              id: "calendars",
              name: tr("calendar.heading"),
              desc: tr("settings.calendarsPageDesc"),
              displayValue: () => tr("calendar.feedCount", { count: this.plugin.settings.calendarFeeds.length }),
              items: this.calendarDefinitions(),
            },
          ]
          : []),
      ],
    };
  }

  /** The group "Folders", first on the page "Folders & files" */
  // @tg: implements:: [[openspec:settings#Folder settings]]
  private folderDefinitions(): SettingDefinitionGroup {
    return {
      type: "group",
      heading: tr("settings.foldersHeading"),
      items: [
        groupDescription(trHtml("settings.foldersDesc")),
        {
          id: "folder",
          name: tr("settings.taskFolder"),
          desc: trHtml("settings.taskFolderDesc"),
          render: (setting) => void setting.addSearch((t) => this.bindFolderInput(t, "folder")),
        },
        {
          id: "memoFolder",
          name: tr("settings.memoFolder"),
          desc: trHtml("settings.memoFolderDesc"),
          render: (setting) => void setting.addSearch((t) => this.bindFolderInput(t, "memoFolder")),
        },
        {
          id: "goalFolder",
          name: tr("settings.goalFolder"),
          desc: trHtml("settings.goalFolderDesc"),
          render: (setting) => void setting.addSearch((t) => this.bindFolderInput(t, "goalFolder")),
        },
        {
          id: "templateFolder",
          name: tr("settings.templateFolder"),
          desc: trHtml("settings.templateFolderDesc", {
            tasks: this.plugin.settings.templateTaskFolderName || DEFAULT_SETTINGS.templateTaskFolderName,
            lists: this.plugin.settings.templateListFolderName || DEFAULT_SETTINGS.templateListFolderName,
          }),
          render: (setting) => void setting.addSearch((t) => this.bindFolderInput(t, "templateFolder")),
        },
      ],
    };
  }

  /**
   * "Special files", after "Folders": the paths of the files the plugin writes itself, first the one kept among the
   * notes, then those in the plugin's folder by default. Each is also offered with the settings of its area
   */
  // @tg: implements:: [[openspec:settings#Special files]]
  // @tg: implements:: [[decisions#Paths of special files are shown twice]]
  private specialFileDefinitions(): SettingDefinitionGroup {
    return {
      type: "group",
      heading: tr("settings.specialFilesHeading"),
      items: [
        groupDescription(tr("settings.specialFilesDesc")),
        this.focusLogFileSetting(),
        this.activityLogFileSetting(),
        this.deletedTasksFileSetting(),
      ],
    };
  }

  private focusLogFileSetting(): SettingDefinition {
    return this.fileSetting(
      "focusLogFile",
      tr("settings.focusLogFile"),
      trHtml("settings.focusLogFileDesc"),
      () => this.initialFocusLogFile(),
      (v) => this.focusLogPath(v)
    );
  }

  private activityLogFileSetting(): SettingDefinition {
    return this.fileSetting(
      "activityLogFile",
      tr("settings.activityLogFile"),
      tr("settings.activityLogFileDesc"),
      () => this.plugin.store.activity.defaultPath,
      normalizeFilePath
    );
  }

  private deletedTasksFileSetting(): SettingDefinition {
    return this.fileSetting(
      "deletedTasksFile",
      tr("settings.deletedTasksFile"),
      tr("settings.deletedTasksFileDesc"),
      () => this.plugin.store.deleted.defaultPath,
      normalizeFilePath
    );
  }

  /**
   * A row with the path of a file. The path is saved only when the input is left or Enter is pressed; `clean` turns what
   * was typed into the path to save
   */
  private fileSetting(
    key: "focusLogFile" | "activityLogFile" | "deletedTasksFile",
    name: string,
    desc: string | DocumentFragment,
    placeholder: () => string,
    clean: (input: string) => string
  ): SettingDefinition {
    return {
      id: key,
      name,
      desc,
      render: (setting) =>
        void setting.addText((text) => {
          text.setPlaceholder(placeholder()).setValue(this.plugin.settings[key]);
          // The tooltip shows the whole path, which is often wider than the input. It sets `aria-label`, so the input is
          // named by its row instead
          setting.nameEl.id = `qx-setting-${key}`;
          text.inputEl.setAttribute("aria-labelledby", setting.nameEl.id);
          const showPath = () => setTooltip(text.inputEl, text.getValue() || placeholder());
          showPath();
          text.inputEl.addEventListener("input", showPath);
          const save = () => {
            const value = clean(text.getValue());
            text.setValue(value);
            showPath();
            if (value === this.plugin.settings[key]) return;
            this.plugin.settings[key] = value;
            void (async () => {
              await this.plugin.saveSettings();
              // The old file may have been a list or a memo, the new one no longer is: read the lists again
              await this.plugin.store.load();
              this.plugin.store.trigger("update");
            })();
          };
          text.inputEl.addEventListener("change", save);
          text.inputEl.addEventListener("keydown", (ev) => {
            if (ev.key === "Enter") save();
          });
        }),
    };
  }

  /** The task, memo, goal and template folder, one per line, for the link to "Folders & files" */
  // @tg: implements:: [[openspec:settings#Folder settings]]
  private folderSummary(): string {
    const s = this.plugin.settings;
    return (["folder", "memoFolder", "goalFolder", "templateFolder"] as const).map((key) => s[key] || DEFAULT_SETTINGS[key]).join("\n");
  }

  /**
   * The groups after "Special files" on the page "Folders & files": links to the pages with the statuses and the field names,
   * then how task lines are written and what is kept in list files
   */
  private fieldDefinitions(): SettingDefinitionGroup[] {
    return [
      { type: "group", heading: tr("settings.markdownFormatHeading"), items: [this.taskStatusesPage(), this.fieldNamesPage()] },
      {
        type: "group",
        heading: tr("settings.taskFormatHeading"),
        items: [
          groupDescription(tr("settings.taskFormatDesc")),
          {
            name: tr("settings.dayEmoji"),
            desc: trHtml("settings.dayEmojiDesc"),
            control: {
              type: "dropdown",
              key: "dayEmoji",
              options: Object.fromEntries(DAY_EMOJIS.map((e) => [e, tr(e === "📅" ? "settings.dayEmojiDue" : "settings.dayEmojiScheduled")])),
            },
          },
          {
            name: tr("settings.insertSpaceAfterDateEmoji"),
            desc: trHtml("settings.insertSpaceAfterDateEmojiDesc"),
            control: { type: "toggle", key: "insertSpaceAfterDateEmoji" },
          },
          {
            name: tr("settings.subtaskIndent"),
            desc: trHtml("settings.subtaskIndentDesc"),
            control: {
              type: "dropdown",
              key: "subtaskIndent",
              options: Object.fromEntries(SUBTASK_INDENTS.map((i) => [i, tr(SUBTASK_INDENT_LABELS[i])])),
            },
          },
          {
            name: tr("settings.setCreatedDate"),
            desc: trHtml("settings.setCreatedDateDesc"),
            control: { type: "toggle", key: "setCreatedDate" },
          },
        ],
      },
      {
        type: "group",
        heading: tr("settings.listFilesHeading"),
        items: [
          {
            name: tr("settings.storeListAppearanceInFrontmatter"),
            desc: tr("settings.storeListAppearanceInFrontmatterDesc"),
            control: { type: "toggle", key: "storeListAppearanceInFrontmatter" },
          },
          this.listFiguresToggle(),
          this.listFiguresActions(),
        ],
      },
    ];
  }

  /** "Write list figures to frontmatter", right after "Store list appearance in frontmatter" */
  // @tg: implements:: [[openspec:settings#List figures setting]]
  private listFiguresToggle(): SettingDefinition {
    return {
      name: tr("settings.listFiguresInFrontmatter"),
      desc: trHtml("settings.listFiguresInFrontmatterDesc"),
      control: { type: "toggle", key: "listFiguresInFrontmatter" },
    };
  }

  /** The buttons under "Write list figures to frontmatter": update and dashboard only while it is on, removing always */
  // @tg: implements:: [[openspec:settings#List figures setting]]
  private listFiguresActions(): SettingDefinition {
    return {
      name: tr("settings.listFiguresActions"),
      desc: tr(hostSupports("bases") ? "settings.listFiguresActionsDesc" : "settings.listFiguresActionsDescNoBases"),
      render: (setting) => {
        setting.setClass("qx-list-figures-actions");
        const on = this.plugin.settings.listFiguresInFrontmatter === true;
        setting.addButton((b) =>
          b
            .setButtonText(tr("settings.listFiguresUpdate"))
            .setDisabled(!on)
            .onClick(() => void this.plugin.confirmUpdateListFigures())
        );
        if (hostSupports("bases")) {
          setting.addButton((b) =>
            b
              .setButtonText(tr("settings.listFiguresDashboard"))
              .setDisabled(!on)
              .onClick(() => this.plugin.promptListDashboard())
          );
        }
        setting.addButton((b) => b.setButtonText(tr("settings.listFiguresRemove")).onClick(() => void this.plugin.confirmRemoveListFigures()));
      },
    };
  }

  /**
   * The page with the Markdown inline field names and the list property names, linked from "Folders & files". The link
   * shows how many names differ from their defaults. A name is committed only on leaving its input (change event).
   */
  // @tg: implements:: [[openspec:settings#Markdown field settings]] {reviewed: "fp:422772dee762"}
  private fieldNamesPage(): SettingDefinitionPage {
    const defaults = DEFAULT_SETTINGS.fieldNames;
    const rows: { key: keyof FieldNames; name: string; desc: DocumentFragment }[] = [
      { key: "created", name: tr("settings.fieldCreated"), desc: trHtml("settings.fieldCreatedDesc") },
      { key: "start", name: tr("settings.fieldStart"), desc: trHtml("settings.fieldStartDesc") },
      { key: "scheduled", name: tr("settings.fieldScheduled"), desc: trHtml("settings.fieldScheduledDesc") },
      { key: "due", name: tr("settings.fieldDue"), desc: trHtml("settings.fieldDueDesc") },
      { key: "time", name: tr("settings.fieldTime"), desc: trHtml("settings.fieldTimeDesc") },
      { key: "repeat", name: tr("settings.fieldRepeat"), desc: trHtml("settings.fieldRepeatDesc") },
      { key: "important", name: tr("settings.fieldImportant"), desc: trHtml("settings.fieldImportantDesc") },
      { key: "urgent", name: tr("settings.fieldUrgent"), desc: trHtml("settings.fieldUrgentDesc") },
      { key: "shelved", name: tr("settings.fieldShelved"), desc: trHtml("settings.fieldShelvedDesc") },
      { key: "proposed", name: tr("settings.fieldProposed"), desc: trHtml("settings.fieldProposedDesc") },
      { key: "postponed", name: tr("settings.fieldPostponed"), desc: trHtml("settings.fieldPostponedDesc") },
      { key: "order", name: tr("settings.fieldOrder"), desc: trHtml("settings.fieldOrderDesc") },
      { key: "blockedBy", name: tr("settings.fieldBlockedBy"), desc: trHtml("settings.fieldBlockedByDesc") },
      { key: "waiting", name: tr("settings.fieldWaiting"), desc: trHtml("settings.fieldWaitingDesc") },
      { key: "since", name: tr("settings.fieldSince"), desc: trHtml("settings.fieldSinceDesc") },
      { key: "estimate", name: tr("settings.fieldEstimate"), desc: trHtml("settings.fieldEstimateDesc") },
      { key: "spent", name: tr("settings.fieldSpent"), desc: trHtml("settings.fieldSpentDesc") },
      { key: "link", name: tr("settings.fieldLink"), desc: trHtml("settings.fieldLinkDesc") },
      { key: "source", name: tr("settings.fieldSource"), desc: trHtml("settings.fieldSourceDesc") },
      { key: "completion", name: tr("settings.fieldCompletion"), desc: trHtml("settings.fieldCompletionDesc") },
      { key: "cancelled", name: tr("settings.fieldCancelled"), desc: trHtml("settings.fieldCancelledDesc") },
      { key: "yes", name: tr("settings.fieldYes"), desc: trHtml("settings.fieldYesDesc") },
    ];
    const props: { key: ListPropertyKey; name: string; desc: DocumentFragment }[] = [
      { key: "listIconField", name: tr("settings.listIconField"), desc: trHtml("settings.listIconFieldDesc") },
      { key: "listColorField", name: tr("settings.listColorField"), desc: trHtml("settings.listColorFieldDesc") },
      { key: "listGoalField", name: tr("settings.listGoalField"), desc: trHtml("settings.listGoalFieldDesc") },
      { key: "listDefaultDateField", name: tr("settings.listDefaultDateField"), desc: trHtml("settings.listDefaultDateFieldDesc") },
      { key: "listDefaultTagsField", name: tr("settings.listDefaultTagsField"), desc: trHtml("settings.listDefaultTagsFieldDesc") },
      // @tg: implements:: [[openspec:settings#Layout property names]]
      { key: "listLayoutField", name: tr("settings.listLayoutField"), desc: trHtml("settings.listLayoutFieldDesc") },
      { key: "listListGroupingField", name: tr("settings.listListGroupingField"), desc: trHtml("settings.listListGroupingFieldDesc") },
      { key: "listBoardGroupingField", name: tr("settings.listBoardGroupingField"), desc: trHtml("settings.listBoardGroupingFieldDesc") },
    ];
    // The state words follow the state property directly
    const goalRows: { key: keyof GoalNames; name: string; desc: DocumentFragment }[] = [
      { key: "period", name: tr("settings.goalPeriod"), desc: trHtml("settings.goalPeriodDesc") },
      { key: "start", name: tr("settings.goalStart"), desc: trHtml("settings.goalStartDesc") },
      { key: "end", name: tr("settings.goalEnd"), desc: trHtml("settings.goalEndDesc") },
      { key: "state", name: tr("settings.goalState"), desc: trHtml("settings.goalStateDesc") },
      { key: "active", name: tr("settings.goalActive"), desc: trHtml("settings.goalActiveDesc") },
      { key: "reached", name: tr("settings.goalReached"), desc: trHtml("settings.goalReachedDesc") },
      { key: "dropped", name: tr("settings.goalDropped"), desc: trHtml("settings.goalDroppedDesc") },
      { key: "target", name: tr("settings.goalTarget"), desc: trHtml("settings.goalTargetDesc") },
      { key: "unit", name: tr("settings.goalUnit"), desc: trHtml("settings.goalUnitDesc") },
    ];
    // Every name the reset restores ("goal" is both a task field and a list property)
    const defaultNames = [...rows.map((r) => defaults[r.key]), defaults.goal, ...goalRows.map((r) => DEFAULT_SETTINGS.goalNames[r.key]), ...props.map((p) => DEFAULT_SETTINGS[p.key])];
    const defaultList = [...new Set(defaultNames)].join(tr("common.listSeparator"));
    const defaultsDesc = (desc: DocumentFragment, en: string, zh: string) => html`${html.fragment(desc)} ${html.fragment(en === zh ? trHtml("settings.fieldDefault", { name: en }) : trHtml("settings.fieldDefaults", { en, zh }))}`;
    return {
      type: "page",
      id: "field-names",
      name: tr("settings.fieldNames"),
      desc: tr("settings.fieldNamesDesc"),
      displayValue: () => {
        const count = this.customFieldNameCount();
        return count ? tr("settings.fieldNamesCustom", { count }) : tr("settings.fieldNamesDefault");
      },
      items: [
        {
          type: "group",
          items: [
            groupDescription(trHtml("settings.fieldsDesc")),
            {
              name: tr("settings.fieldsReset"),
              desc: tr("settings.fieldsResetDesc"),
              render: (setting) =>
                void setting.addButton((button) =>
                  button
                    .setButtonText(tr("settings.fieldsResetButton"))
                    .setIcon("rotate-ccw")
                    .onClick(() => {
                      new ConfirmModal(this.app, {
                        title: tr("settings.fieldsReset"),
                        message: tr("settings.fieldsResetConfirm", { names: defaultList }),
                        confirmText: tr("settings.fieldsResetButton"),
                        onConfirm: () => this.resetFieldNames(),
                      }).open();
                    })
                ),
            },
          ],
        },
        {
          type: "group",
          heading: tr("settings.fieldNamesTask"),
          items: [
            this.allEmojisDefinition(),
            ...rows.map(
              (row): SettingDefinition => ({
                id: `field-${row.key}`,
                name: row.name,
                desc: defaultsDesc(row.desc, resources.en.translation.defaults.fields[row.key], resources.zh.translation.defaults.fields[row.key]),
                render: (setting) => {
                  setting.addText((text) => {
                    text.setPlaceholder(DEFAULT_SETTINGS.fieldNames[row.key]).setValue(this.plugin.settings.fieldNames[row.key]);
                    text.inputEl.addEventListener("change", () => {
                      void this.commitFieldName(row.key, text.inputEl);
                    });
                  });
                  if (isEmojiField(row.key)) this.addEmojiToggle(setting, row.key);
                },
              })
            ),
          ],
        },
        {
          type: "group",
          heading: tr("settings.fieldNamesGoal"),
          items: [
            {
              id: "field-goal",
              name: tr("settings.fieldGoal"),
              desc: defaultsDesc(trHtml("settings.fieldGoalDesc"), resources.en.translation.defaults.fields.goal, resources.zh.translation.defaults.fields.goal),
              render: (setting) => {
                setting.addText((text) => {
                  text.setPlaceholder(DEFAULT_SETTINGS.fieldNames.goal).setValue(getFieldNames().goal);
                  text.inputEl.addEventListener("change", () => void this.commitFieldName("goal", text.inputEl));
                });
                this.addEmojiToggle(setting, "goal");
              },
            },
            ...goalRows.map(
              (row): SettingDefinition => ({
                id: `goal-${row.key}`,
                name: row.name,
                desc: defaultsDesc(row.desc, resources.en.translation.defaults.goal[row.key], resources.zh.translation.defaults.goal[row.key]),
                render: (setting) =>
                  void setting.addText((text) => {
                    text.setPlaceholder(DEFAULT_SETTINGS.goalNames[row.key]).setValue(this.plugin.store.goalNames()[row.key]);
                    text.inputEl.addEventListener("change", () => void this.commitGoalName(row.key, text.inputEl));
                  }),
              })
            ),
          ],
        },
        {
          type: "group",
          heading: tr("settings.fieldNamesList"),
          items: [
            groupDescription(tr("settings.fieldNamesListDesc")),
            ...props.map(
              (row): SettingDefinition => ({
                id: row.key,
                name: row.name,
                desc: html`${html.fragment(row.desc)} ${html.fragment(trHtml("settings.propertyDefault", { name: DEFAULT_SETTINGS[row.key] }))}`,
                render: (setting) =>
                  void setting.addText((text) => {
                    text.setPlaceholder(DEFAULT_SETTINGS[row.key]).setValue(this.plugin.settings[row.key] || DEFAULT_SETTINGS[row.key]);
                    text.inputEl.addEventListener("change", () => {
                      void this.commitPropertyName(row.key, text.inputEl);
                    });
                  }),
              })
            ),
          ],
        },
      ],
    };
  }

  /** "Use emoji shorthands" above the task fields: buttons that switch the toggles of all fields, goals included, on or off */
  // @tg: implements:: [[openspec:settings#Emoji choice per field]]
  // @tg: implements:: [[decisions#Emoji or field is chosen per field]]
  private allEmojisDefinition(): SettingDefinition {
    return {
      id: "all-emojis",
      name: tr("settings.emojiShorthands"),
      desc: trHtml("settings.emojiShorthandsDesc"),
      render: (setting) => {
        for (const on of [true, false]) {
          setting.addButton((b) =>
            b.setButtonText(tr(on ? "settings.emojiShorthandsEnableAll" : "settings.emojiShorthandsDisableAll")).onClick(async () => {
              await this.setEmojiChoices(allEmojis(on));
              this.refresh();
            })
          );
        }
      },
    };
  }

  /** The toggle of a field after its name, with the emoji it writes */
  // @tg: implements:: [[openspec:settings#Emoji choice per field]]
  private addEmojiToggle(setting: Setting, key: EmojiField) {
    const emoji = key === "scheduled" ? this.plugin.settings.dayEmoji : FIELD_EMOJIS[key];
    const label = tr("settings.emojiShorthandToggle", { emoji });
    setting.controlEl.createSpan({ cls: "qx-field-emoji", text: emoji, attr: { "aria-hidden": "true" } });
    setting.addToggle((toggle) => {
      toggle
        .setTooltip(label)
        .setValue(this.plugin.settings.emojiFields[key])
        .onChange((on) => this.setEmojiChoices({ ...this.plugin.settings.emojiFields, [key]: on }));
      toggle.toggleEl.setAttr("aria-label", label);
    });
  }

  private async setEmojiChoices(next: EmojiChoices) {
    this.plugin.settings.emojiFields = next;
    await this.plugin.saveSettings();
    await this.plugin.store.applyFieldFormat({ emoji: next });
  }

  /**
   * The page "Task statuses", linked above "Field names": one row per status in its order, with its symbol, label, ID,
   * boxes and type, buttons to move it and (except for `open`, `completed` and `failed`) to delete it, and "Add status".
   * A value is committed on leaving its input; an invalid one is rejected with a notice and the previous value comes back.
   * No list file is changed: the lists are read again with the new statuses
   */
  // @tg: implements:: [[openspec:task-statuses#Task statuses page]]
  // @tg: implements:: [[openspec:task-statuses#Status definitions]]
  private taskStatusesPage(): SettingDefinitionPage {
    const statuses = () => this.plugin.settings.taskStatuses;
    const counts = (): Map<string, number> => {
      const n = new Map<string, number>();
      for (const l of this.plugin.store.lists) walkTasks(l.tasks, (t) => n.set(t.status, (n.get(t.status) ?? 0) + 1));
      return n;
    };
    const rowDefinition = (st: TaskStatusDef, i: number): SettingDefinition => ({
      id: `status-${st.id}`,
      name: statusLabel(st),
      desc: "",
      render: (setting) => {
        setting.setClass("qx-status-row");
        setting.settingEl.setAttr("data-status-id", st.id);
        const fixed = FIXED_STATUS_IDS.includes(st.id);
        const mark = setting.nameEl.createSpan({ cls: "qx-status-symbol qx-circle" });
        statusMark(st.boxes[0])(mark);
        // Filled like the circle of a task that is done
        mark.toggleClass("is-done", st.type === "completed" || st.type === "failed");
        mark.toggleClass("is-fail", st.type === "failed");
        setting.nameEl.prepend(mark);
        const used = st.boxes.reduce((sum, b) => sum + (counts().get(b) ?? 0), 0);
        setting.setDesc(tr("settings.statusUsed", { count: used }));
        // The buttons stand beside the name, which leaves the line below it to the inputs
        const buttons = setting.settingEl.createDiv({ cls: "qx-status-buttons" });
        setting.infoEl.after(buttons);
        setting.addText((text) => {
          text.inputEl.addClass("qx-status-label");
          text.inputEl.setAttr("aria-label", tr("settings.statusLabel"));
          text.setPlaceholder(statusLabel({ ...st, label: undefined })).setValue(st.label ?? "");
          text.inputEl.addEventListener("change", () => void this.commitStatus(i, { label: text.inputEl.value.trim() || undefined }, text.inputEl, st.label ?? ""));
        });
        setting.addText((text) => {
          text.inputEl.addClass("qx-status-id");
          text.inputEl.setAttr("aria-label", tr("settings.statusId"));
          text.setValue(st.id);
          if (fixed) text.setDisabled(true);
          text.inputEl.addEventListener("change", () => void this.commitStatus(i, { id: text.inputEl.value.trim() }, text.inputEl, st.id));
        });
        setting.addText((text) => {
          text.inputEl.addClass("qx-status-boxes");
          text.inputEl.setAttr("aria-label", tr("settings.statusBoxes"));
          text.setValue(formatBoxes(st.boxes));
          text.inputEl.addEventListener("change", () => {
            const boxes = parseBoxes(text.inputEl.value);
            void this.commitStatus(i, { boxes: boxes ?? [] }, text.inputEl, formatBoxes(st.boxes));
          });
        });
        setting.addDropdown((dd) => {
          dd.selectEl.addClass("qx-status-type");
          dd.selectEl.setAttr("aria-label", tr("settings.statusType"));
          for (const type of STATUS_TYPES) dd.addOption(type, statusTypeLabel(type));
          dd.setValue(st.type);
          if (fixed) dd.setDisabled(true);
          dd.onChange((v) => void this.commitStatus(i, { type: v as TaskStatusDef["type"] }));
        });
        setting.addText((text) => {
          text.inputEl.addClass("qx-status-symbol-input");
          text.inputEl.setAttr("aria-label", tr("settings.statusSymbol"));
          text.setPlaceholder(tr("settings.statusSymbolPlaceholder")).setValue(isSvgSymbol(st.symbol) ? "" : st.symbol);
          if (isSvgSymbol(st.symbol)) text.setPlaceholder(tr("settings.statusSymbolSvg"));
          text.inputEl.addEventListener("change", () => {
            const v = text.inputEl.value.trim();
            void this.commitStatus(i, { symbol: isSvgSymbol(v) ? sanitizeSvg(v) : v });
          });
        });
        new ButtonComponent(buttons)
          .setIcon("upload")
          .setTooltip(tr("settings.statusLoadSvg"))
          .onClick(() => this.loadSvgSymbol(i));
        new ButtonComponent(buttons)
          .setIcon("arrow-up")
          .setTooltip(tr("settings.statusMoveUp"))
          .setDisabled(i === 0)
          .onClick(() => void this.moveStatus(i, -1));
        new ButtonComponent(buttons)
          .setIcon("arrow-down")
          .setTooltip(tr("settings.statusMoveDown"))
          .setDisabled(i === statuses().length - 1)
          .onClick(() => void this.moveStatus(i, 1));
        if (!fixed) {
          new ButtonComponent(buttons)
            .setIcon("trash-2")
            .setTooltip(tr("settings.statusDelete"))
            .onClick(() => void this.saveStatuses(statuses().filter((_, k) => k !== i)));
        }
        // Rendering again reuses the row, which only empties the elements of Obsidian's own
        return () => buttons.remove();
      },
    });
    return {
      type: "page",
      id: "task-statuses",
      name: tr("settings.taskStatuses"),
      desc: tr("settings.taskStatusesDesc"),
      displayValue: () => tr("settings.taskStatusesCount", { count: statuses().length }),
      items: [
        { type: "group", items: [groupDescription(trHtml("settings.taskStatusesHelp"))] },
        {
          type: "group",
          id: "task-status-rows",
          items: [
            ...statuses().map(rowDefinition),
            {
              id: "status-add",
              name: tr("settings.statusAdd"),
              desc: "",
              render: (setting) =>
                void setting.addButton((b) =>
                  b
                    .setButtonText(tr("settings.statusAdd"))
                    .setIcon("plus")
                    .onClick(() => void this.addStatus(b.buttonEl))
                ),
            },
          ],
        },
      ],
    };
  }

  /** Save a new list of statuses, use it and read the lists again; no list file is changed */
  private async saveStatuses(next: TaskStatusDef[]) {
    this.plugin.settings.taskStatuses = next;
    setTaskStatuses(next);
    this.refresh();
    await this.plugin.saveSettings();
    await this.plugin.store.load();
    this.plugin.store.trigger("update");
  }

  /** Change one value of the status at `i`; an invalid value is rejected with a notice and `input` gets `previous` back */
  private async commitStatus(i: number, change: Partial<TaskStatusDef>, input?: HTMLInputElement, previous?: string) {
    const list = this.plugin.settings.taskStatuses;
    const st = list[i];
    if (!st) return;
    const next = { ...st, ...change };
    if ("label" in change && !change.label) delete next.label;
    const problem = statusProblem(list, i, next);
    if (problem) {
      new Notice(tr(problem));
      if (input && previous !== undefined) input.value = previous;
      return;
    }
    // A built-in status keeps its translated label only under its own ID
    if (change.id && change.id !== st.id && !st.label) next.label = statusLabel(st);
    if (JSON.stringify(next) === JSON.stringify(st)) return;
    await this.saveStatuses(list.map((s, k) => (k === i ? next : s)));
  }

  private async moveStatus(i: number, by: number) {
    const list = [...this.plugin.settings.taskStatuses];
    const j = i + by;
    if (j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j], list[i]];
    await this.saveStatuses(list);
  }

  /** "Add status": a status of the type Open with a free ID and a free box, at the end */
  private async addStatus(button: HTMLElement) {
    const list = this.plugin.settings.taskStatuses;
    const taken = new Set(list.flatMap((s) => s.boxes));
    const box = [..."abcdefghijklmnopqrstuvwyz0123456789"].find((c) => !taken.has(c)) ?? "?";
    let n = list.length + 1;
    while (list.some((s) => s.id === `status-${n}`)) n++;
    await this.saveStatuses([...list, { id: `status-${n}`, boxes: [box], symbol: "", label: tr("settings.statusNew"), type: "open" }]);
    this.focusLast(button, ".qx-status-label");
  }

  /** Load an SVG file as the symbol of the status at `i`, without scripts, event handlers and outside references */
  private loadSvgSymbol(i: number) {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".svg,image/svg+xml";
    input.addEventListener("change", () => {
      const file = input.files?.[0];
      if (!file) return;
      void file.text().then((text) => {
        const svg = sanitizeSvg(text);
        if (!svg) {
          new Notice(tr("settings.statusSvgInvalid"));
          return;
        }
        void this.commitStatus(i, { symbol: svg });
      });
    });
    input.click();
  }

  /** How many field and list property names differ from their defaults */
  private customFieldNameCount(): number {
    const names = getFieldNames();
    const fields = (Object.keys(DEFAULT_SETTINGS.fieldNames) as (keyof FieldNames)[]).filter((k) => names[k] !== DEFAULT_SETTINGS.fieldNames[k]);
    const props = LIST_PROPERTY_KEYS.filter((k) => (this.plugin.settings[k] || DEFAULT_SETTINGS[k]) !== DEFAULT_SETTINGS[k]);
    const goalNames = this.plugin.store.goalNames();
    const goal = (Object.keys(DEFAULT_SETTINGS.goalNames) as (keyof GoalNames)[]).filter((k) => goalNames[k] !== DEFAULT_SETTINGS.goalNames[k]);
    return fields.length + props.length + goal.length;
  }

  /** Restore the default field and list property names, then show them in the inputs */
  private async resetFieldNames() {
    const next: FieldNames = { ...DEFAULT_SETTINGS.fieldNames };
    let propsChanged = false;
    for (const key of LIST_PROPERTY_KEYS) {
      if (this.plugin.settings[key] !== DEFAULT_SETTINGS[key]) {
        this.plugin.settings[key] = DEFAULT_SETTINGS[key];
        propsChanged = true;
      }
    }
    const current = getFieldNames();
    const namesChanged = !(Object.keys(next) as (keyof FieldNames)[]).every((k) => next[k] === current[k]);
    if (namesChanged) this.plugin.settings.fieldNames = next;
    const goalNames = this.plugin.store.goalNames();
    const goalChanged = !(Object.keys(DEFAULT_SETTINGS.goalNames) as (keyof GoalNames)[]).every((k) => goalNames[k] === DEFAULT_SETTINGS.goalNames[k]);
    if (goalChanged) this.plugin.settings.goalNames = { ...DEFAULT_SETTINGS.goalNames };
    this.refresh();
    if (propsChanged || namesChanged || goalChanged) await this.plugin.saveSettings();
    if (propsChanged) this.plugin.store.trigger("update");
    if (goalChanged && !namesChanged) await this.plugin.store.reloadGoals();
    if (namesChanged) await this.plugin.store.applyFieldFormat({ names: next });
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

  /**
   * A goal property name or state word: committed on leaving its input; empty means the default. Rejected with a notice
   * when it is invalid or equal to another property name (or state word). No file is rewritten; the goals are re-read.
   */
  // @tg: implements:: [[openspec:settings#Goal field and property name settings]]
  private async commitGoalName(key: keyof GoalNames, input: HTMLInputElement) {
    const current = this.plugin.store.goalNames();
    const value = input.value.trim() || DEFAULT_SETTINGS.goalNames[key];
    if (value === current[key]) {
      input.value = value;
      return;
    }
    const isWord = (GOAL_STATE_KEYS as readonly string[]).includes(key);
    const group: readonly (keyof GoalNames)[] = isWord ? GOAL_STATE_KEYS : GOAL_PROPERTY_KEYS;
    const taken = group.filter((k) => k !== key).map((k) => current[k].toLowerCase());
    const valid = isWord ? isValidStateWord(value) : isValidPropertyName(value);
    if (!valid || taken.includes(value.toLowerCase())) {
      new Notice(tr(isWord ? "settings.goalWordInvalid" : "settings.goalPropertyInvalid"));
      input.value = current[key];
      return;
    }
    input.value = value;
    this.plugin.settings.goalNames = { ...current, [key]: value };
    await this.plugin.saveSettings();
    await this.plugin.store.reloadGoals();
  }

  /**
   * A field for a whole number of days from 0 to `max`, saved on leaving it; other input is reset with a notice
   * ("Warn N days before deadline", "Mark goals as neglected after N days")
   */
  // @tg: implements:: [[openspec:settings#Deadline warning setting]]
  // @tg: implements:: [[openspec:settings#Neglected goals setting]]
  private addDaysField(setting: Setting, key: "goalNeglectDays" | "deadlineWarnDays", max: number, cls: string) {
    const current = () => this.plugin.settings[key] ?? DEFAULT_SETTINGS[key];
    setting.addText((text) => {
      const input = text.inputEl;
      input.type = "number";
      input.min = "0";
      input.max = String(max);
      input.addClass(cls);
      text.setValue(String(current()));
      input.addEventListener("change", () => {
        const raw = input.value.trim();
        const n = Number(raw);
        if (!/^\d+$/.test(raw) || n > max) {
          new Notice(tr(`settings.${key}Invalid`));
          input.value = String(current());
        } else if (n !== current()) {
          this.plugin.settings[key] = n;
          this.saveAndUpdate();
        }
      });
    });
  }

  /** Save the settings and redraw the views that follow them */
  private saveAndUpdate() {
    void this.plugin.saveSettings().then(() => this.plugin.store.trigger("update"));
  }

  /** What reordering and deleting do in a list with one row per item of the setting `items` */
  private listEdits(items: unknown[], changed: () => void) {
    return {
      onReorder: (from: number, to: number) => {
        moveItem(items, from, to);
        changed();
      },
      onDelete: (i: number) => {
        items.splice(i, 1);
        changed();
      },
    };
  }

  /** The button that adds a row to the list below, in the row that explains the list */
  private addRowButton(setting: Setting, name: string, add: (button: HTMLElement) => void) {
    setting.addButton((b) => b.setButtonText(name).onClick(() => add(b.buttonEl)));
  }

  /** Suggests the tags of the tasks and their parents in a field of the settings; `set` gets the picked `#tag` */
  private suggestTag(text: TextComponent, set: (tag: string) => void) {
    new TagSuggest(this.app, text.inputEl, this.plugin.store, {
      multi: false,
      parents: true,
      existingOnly: true,
      onPick: (tag) => {
        text.setValue(`#${tag}`);
        set(`#${tag}`);
      },
    });
  }

  /** "Status bar", last on its page: the status bar item; phones have no status bar, so there the group says so and both settings are disabled */
  // @tg: implements:: [[openspec:settings#Status bar settings]]
  private statusBarDefinitions(): SettingDefinitionGroup[] {
    if (!hostSupports("statusBar")) return [];
    const mobile = Platform.isMobile;
    return [{
      type: "group",
      heading: tr("settings.todayHeading"),
      items: [
        ...(mobile ? [groupDescription(tr("settings.statusBarMobileNote"))] : []),
        {
          name: tr("settings.statusBarProgress"),
          desc: tr("settings.statusBarProgressDesc"),
          control: { type: "toggle", key: "statusBarProgress", disabled: mobile },
        },
        ...(hostSupports("sidebars")
          ? [{
              name: tr("settings.statusBarClick"),
              control: {
                type: "dropdown",
                key: "statusBarClick",
                defaultValue: DEFAULT_SETTINGS.statusBarClick,
                options: { panel: tr("settings.statusBarClickPanel"), day: tr("settings.statusBarClickDay") },
                disabled: mobile,
              },
            } satisfies SettingDefinition]
          : []),
      ],
    }];
  }

  /** "Reminders", first on its page: from how many days before it a deadline is highlighted */
  // @tg: implements:: [[openspec:settings#Deadline warning setting]]
  private reminderDefinitions(): SettingDefinitionGroup {
    return {
      type: "group",
      heading: tr("settings.remindersHeading"),
      items: [
        {
          id: "deadlineWarnDays",
          name: tr("settings.deadlineWarnDays"),
          desc: tr("settings.deadlineWarnDaysDesc"),
          render: (setting) => this.addDaysField(setting, "deadlineWarnDays", 30, "qx-deadline-warn-days"),
        },
      ],
    };
  }

  /**
   * "Day planning": the working hours, the default task length and the break of "Fit my day". A value is committed on
   * leaving its input; an invalid one is rejected with a notice and the previous value restored, empty means the
   * default. List files are not touched.
   */
  // @tg: implements:: [[openspec:settings#Day planning settings]]
  private dayPlanningDefinitions(): SettingDefinitionGroup {
    const s = this.plugin.settings;
    const commit = async (input: HTMLInputElement, current: () => string, parse: (v: string) => string | null, invalid: string, save: (v: string) => void) => {
      const value = parse(input.value);
      if (value === null) {
        new Notice(invalid);
        input.value = current();
        return;
      }
      input.value = value;
      if (value === current()) return;
      save(value);
      await this.plugin.saveSettings();
      this.plugin.store.trigger("update");
    };
    const minutes = (key: "defaultTaskMinutes" | "breakMinutes", range: { min: number; max: number }, def: number): SettingDefinition => ({
      id: key,
      name: tr(`settings.${key}`),
      desc: tr(`settings.${key}Desc`),
      render: (setting) =>
        void setting.addText((text) => {
          const current = () => String(planningOptions(s)[key === "defaultTaskMinutes" ? "length" : "breakMinutes"]);
          text.setPlaceholder(String(def)).setValue(current());
          text.inputEl.type = "number";
          text.inputEl.min = String(range.min);
          text.inputEl.max = String(range.max);
          text.inputEl.addEventListener("change", () => {
            void commit(
              text.inputEl,
              current,
              (v) => {
                if (!v.trim()) return String(def);
                const n = parseMinutes(v, range);
                return n === null ? null : String(n);
              },
              tr("settings.minutesInvalid", range),
              (v) => (s[key] = Number(v))
            );
          });
        }),
    });
    return {
      type: "group",
      heading: tr("settings.dayPlanning"),
      items: [
        groupDescription(tr("settings.dayPlanningDesc")),
        {
          id: "workingHours",
          name: tr("settings.workingHours"),
          desc: trHtml("settings.workingHoursDesc"),
          render: (setting) =>
            void setting.addText((text) => {
              const current = () => normalizeWorkingHours(s.workingHours || "") ?? DEFAULT_WORKING_HOURS;
              text.setPlaceholder(DEFAULT_WORKING_HOURS).setValue(current());
              text.inputEl.addEventListener("change", () => {
                void commit(text.inputEl, current, normalizeWorkingHours, tr("settings.workingHoursInvalid"), (v) => (s.workingHours = v));
              });
            }),
        },
        minutes("defaultTaskMinutes", TASK_MINUTES_RANGE, DEFAULT_TASK_MINUTES),
        minutes("breakMinutes", BREAK_MINUTES_RANGE, DEFAULT_BREAK_MINUTES),
      ],
    };
  }

  /**
   * A setting shown on "Adding & editing tasks" and on "Accessibility": the same on both, with a paragraph on how it affects
   * screen readers and the use of the keyboard alone
   */
  // @tg: implements:: [[openspec:settings#Accessibility page]]
  private interactionSetting(key: "tabIndents" | "swipeActions" | "doubleClickOpensDetails" | "doubleClickEditsTitle" | "checkingAnimation" | "batchClickSelectsOnly"): SettingDefinition {
    return {
      name: tr(`settings.${key}`),
      desc: tr(`settings.${key}Note`, { defaultValue: ""}) ? html`${html.fragment(trHtml(`settings.${key}Desc`))} <p class="qx-setting-note">${tr(`settings.${key}Note`)}</p>` : trHtml(`settings.${key}Desc`),
      control:
        key === "swipeActions"
          ? { type: "toggle", key }
          : { type: "dropdown", key, defaultValue: DEFAULT_SETTINGS[key], options: platformChoiceOptions() },
    };
  }

  /** "Accessibility": the settings of other pages that can get in the way of screen readers or of the keyboard */
  // @tg: implements:: [[openspec:settings#Accessibility page]]
  // @tg: implements:: [[decisions#Accessibility settings are shown twice]]
  private accessibilityDefinitions(): SettingDefinitionItem[] {
    return [
      groupDescription(tr("settings.accessibilityPageDesc")),
      { type: "group", heading: tr("settings.keyboardHeading"), items: [this.interactionSetting("tabIndents")] },
      { type: "group", heading: tr("settings.motionHeading"), items: [this.interactionSetting("checkingAnimation")] },
      {
        type: "group",
        heading: tr("settings.pointerHeading"),
        items: [
          this.interactionSetting("swipeActions"),
          this.interactionSetting("doubleClickOpensDetails"),
          this.interactionSetting("doubleClickEditsTitle"),
          this.interactionSetting("batchClickSelectsOnly"),
        ],
      },
    ];
  }

  /** "Date chips": the links to the pages with the date chips of "New task" and of the task details */
  // @tg: implements:: [[openspec:settings#Date chip settings]]
  private dateChipDefinitions(): SettingDefinitionGroup {
    return { type: "group", heading: tr("settings.dateChipsHeading"), cls: "qx-wrapped-values", items: dateChipPages(this.plugin) };
  }

  /** "Task rows", "Task rows: Drag and drop" and "Task rows: Batch mode": how the view reacts to swipes, clicks, keys, drags and batch mode */
  // @tg: implements:: [[openspec:settings#Working with tasks]] {reviewed: "fp:be5d80d24e70"}
  private interactionDefinitions(): SettingDefinitionGroup[] {
    return [
      {
        type: "group",
        heading: tr("settings.taskRowsHeading"),
        items: [
          this.interactionSetting("swipeActions"),
          this.interactionSetting("doubleClickOpensDetails"),
          this.interactionSetting("doubleClickEditsTitle"),
          this.interactionSetting("tabIndents"),
          this.interactionSetting("checkingAnimation"),
        ],
      },
      {
        type: "group",
        heading: tr("settings.dragDropHeading"),
        items: [
          {
            name: tr("settings.dropRightHalfNests"),
            desc: tr("settings.dropRightHalfNestsDesc"),
            control: {
              type: "dropdown",
              key: "dropRightHalfNests",
              defaultValue: DEFAULT_SETTINGS.dropRightHalfNests,
              options: platformChoiceOptions(),
            },
          },
          {
            name: tr("settings.confirmSubtasksToTopLevel"),
            desc: tr("settings.confirmSubtasksToTopLevelDesc"),
            control: { type: "toggle", key: "confirmSubtasksToTopLevel" },
          },
        ],
      },
      {
        type: "group",
        heading: tr("settings.batchModeHeading"),
        items: [
          this.interactionSetting("batchClickSelectsOnly"),
          {
            name: tr("settings.batchSelectionScope"),
            desc: trHtml("settings.batchSelectionScopeDesc"),
            control: {
              type: "dropdown",
              key: "batchSelectionScope",
              defaultValue: DEFAULT_SETTINGS.batchSelectionScope,
              options: { view: tr("settings.batchSelectionScopeView"), global: tr("settings.batchSelectionScopeGlobal") },
            },
          },
        ],
      },
    ];
  }

  /**
   * "Focus timer": the mode and lengths of focus sessions and breaks, the sound and notification, the status bar item and the
   * focus log file. Numbers are checked against their ranges when the input is left. Changes apply to the next session.
   */
  // @tg: implements:: [[openspec:settings#Focus settings]]
  private focusDefinitions(): SettingDefinitionGroup {
    const number = (key: FocusNumberKey, name: string, desc: string): SettingDefinition => ({
      id: key,
      name,
      desc,
      render: (setting) =>
        void setting.addText((text) => {
          text.inputEl.type = "number";
          text.inputEl.min = String(FOCUS_RANGES[key][0]);
          text.inputEl.max = String(FOCUS_RANGES[key][1]);
          text.setValue(String(this.plugin.settings[key]));
          text.inputEl.addEventListener("change", () => void this.commitFocusNumber(key, text.inputEl));
        }),
    });
    const items: SettingDefinition[] = [
      groupDescription(tr("settings.focusDesc")),
      {
        name: tr("settings.focusMode"),
        desc: tr("settings.focusModeDesc"),
        control: {
          type: "dropdown",
          key: "focusMode",
          defaultValue: DEFAULT_SETTINGS.focusMode,
          options: { countdown: tr("settings.focusModeCountdown"), stopwatch: tr("settings.focusModeStopwatch") },
        },
      },
      number("focusLength", tr("settings.focusLength"), tr("settings.focusLengthDesc")),
      number("shortBreak", tr("settings.shortBreak"), tr("settings.shortBreakDesc")),
      number("longBreak", tr("settings.longBreak"), tr("settings.longBreakDesc")),
      number("longBreakAfter", tr("settings.longBreakAfter"), tr("settings.longBreakAfterDesc")),
      { name: tr("settings.autoStartBreaks"), desc: tr("settings.autoStartBreaksDesc"), control: { type: "toggle", key: "autoStartBreaks" } },
      { name: tr("settings.focusSound"), desc: tr("settings.focusSoundDesc"), control: { type: "toggle", key: "focusSound" } },
    ];
    // Phones have no status bar, and a plugin cannot notify while Obsidian's mobile app is in the background
    if (!Platform.isMobile) {
      if (hostSupports("notifications")) items.push({ name: tr("settings.focusNotification"), desc: tr("settings.focusNotificationDesc"), control: { type: "toggle", key: "focusNotification" } });
      if (hostSupports("statusBar")) items.push({ name: tr("settings.focusStatusBar"), desc: tr("settings.focusStatusBarDesc"), control: { type: "toggle", key: "focusStatusBar" } });
    }
    if (hostSupports("vaultFiles")) items.push(this.focusLogFileSetting());
    return { type: "group", heading: tr("settings.focusHeading"), items };
  }

  /**
   * "What now?": the day's manual order, then the duration tags as a list with one row per tag (a tag field with tag
   * suggestions and a number of minutes), added, moved and deleted like the grouping rules. A row whose tag is not a
   * valid tag or repeats an earlier one, or whose minutes are outside the range, is marked and ignored. The skips of
   * "Not now" and "Later today" are saved with the settings but not shown here.
   */
  // @tg: implements:: [[openspec:settings#What now settings]]
  private whatNowDefinitions(): SettingDefinitionItem[] {
    const rows = this.plugin.settings.durationTags;
    const changed = () => {
      this.saveAndUpdate();
      this.refresh();
    };
    const addTag = (button: HTMLElement) => {
      rows.push({ tag: "", minutes: 15 });
      changed();
      this.focusLast(button, ".qx-duration-tag-input");
    };
    const problemText = { tag: tr("settings.durationTagInvalid"), repeated: tr("settings.durationTagRepeated"), minutes: tr("settings.durationMinutesInvalid") };

    const rowDefinition = (row: DurationTag, i: number): SettingDefinition => ({
      id: `duration-tag-${i}`,
      name: "",
      searchable: false,
      render: (setting) => {
        setting.setClass("qx-duration-tag");
        setting.settingEl.setAttr("role", "group");
        setting.settingEl.setAttr("aria-label", tr("settings.durationTagRow", { n: i + 1 }));
        const hint = setting.settingEl.createDiv({ cls: "qx-group-hint qx-duration-hint" });
        const inputs: HTMLInputElement[] = [];
        // Every row is checked again: a change can make a later row a repeat, or stop it being one
        const showValidity = () => {
          const rowsEls = setting.settingEl.parentElement?.querySelectorAll<HTMLElement>(".qx-duration-tag");
          rowsEls?.forEach((el, k) => {
            const problem = k < rows.length ? durationTagProblem(rows, k) : null;
            el.querySelectorAll("input").forEach((input) => input.toggleClass("is-invalid", !!problem));
            const h = el.querySelector(".qx-duration-hint");
            h?.toggleClass("is-invalid", !!problem);
            if (h) h.textContent = problem ? problemText[problem] : "";
          });
        };
        setting.addText((text) => {
          text.setPlaceholder(tr("settings.durationTagPlaceholder")).setValue(row.tag);
          text.inputEl.setAttr("aria-label", tr("settings.durationTag"));
          text.inputEl.addClass("qx-duration-tag-input");
          inputs.push(text.inputEl);
          const setTag = (v: string) => {
            row.tag = v;
            showValidity();
            this.saveAndUpdate();
          };
          text.onChange(setTag);
          this.suggestTag(text, setTag);
        });
        setting.addText((text) => {
          text.inputEl.type = "number";
          text.inputEl.min = String(DURATION_TAG_MINUTES.min);
          text.inputEl.max = String(DURATION_TAG_MINUTES.max);
          text.inputEl.setAttr("aria-label", tr("settings.durationMinutes"));
          text.inputEl.addClass("qx-duration-minutes-input");
          text.setValue(String(row.minutes));
          inputs.push(text.inputEl);
          text.onChange((v) => {
            row.minutes = v.trim() === "" ? 0 : Number(v);
            showValidity();
            this.saveAndUpdate();
          });
        });
        window.setTimeout(showValidity);
        return () => hint.remove();
      },
    });

    return [
      {
        type: "group",
        heading: tr("settings.whatNowHeading"),
        items: [
          groupDescription(tr("settings.whatNowDesc")),
          {
            name: tr("settings.whatNowManualOrder"),
            desc: trHtml("settings.whatNowManualOrderDesc"),
            control: {
              type: "dropdown",
              key: "whatNowManualOrder",
              defaultValue: DEFAULT_SETTINGS.whatNowManualOrder,
              options: { tie: tr("settings.whatNowManualOrderTie"), first: tr("settings.whatNowManualOrderFirst") },
            },
          },
          {
            id: "durationTags",
            name: tr("settings.durationTags"),
            desc: tr("settings.durationTagsDesc"),
            render: (setting) => this.addRowButton(setting, tr("settings.durationTagAdd"), addTag),
          },
        ],
      },
      {
        type: "list",
        id: "duration-tags",
        cls: "qx-attached-list",
        items: rows.map(rowDefinition),
        ...this.listEdits(rows, changed),
      },
    ];
  }

  /** A focus length, break length or session count: within its range, else a notice and the previous value */
  private async commitFocusNumber(key: FocusNumberKey, input: HTMLInputElement) {
    const [min, max] = FOCUS_RANGES[key];
    const v = Number(input.value.trim());
    if (!Number.isInteger(v) || v < min || v > max) {
      new Notice(tr("settings.focusRangeInvalid", { min, max }));
      input.value = String(this.plugin.settings[key]);
      return;
    }
    if (v === this.plugin.settings[key]) return;
    this.plugin.settings[key] = v;
    await this.plugin.saveSettings();
  }

  /** The focus log path chosen on first launch: next to the Chinese folders where those are used */
  private initialFocusLogFile(): string {
    return this.plugin.settings.folder === LEGACY_DEFAULT_FOLDERS.folder ? CHINESE_FOCUS_LOG_FILE : DEFAULT_SETTINGS.focusLogFile;
  }

  /**
   * The focus log file typed in the settings: cleaned like a list name, with `.md` added if it has no extension; empty
   * restores the initial path. The old file is neither moved nor changed; statistics read the new one.
   */
  // @tg: implements:: [[openspec:settings#Focus log file setting]]
  private focusLogPath(input: string): string {
    const segments = input
      .split("/")
      .map((seg) => seg.trim().replace(/[\\:*?"<>|]/g, "_"))
      .filter((seg) => seg && seg !== "." && seg !== "..");
    const value = segments.length ? normalizePath(segments.join("/")) : this.initialFocusLogFile();
    return /\.[^/.]+$/.test(value) ? value : `${value}.md`;
  }

  /**
   * "Goals" and "Streak": optional encouragement in the view (the daily goal, "Day complete" and the mark of neglected goals,
   * then the streak's rest rules and evening reminder). Every change is saved at once and shown in an open view; no list file is rewritten.
   */
  // @tg: implements:: [[openspec:settings#Motivation settings]]
  // @tg: implements:: [[openspec:settings#Streak settings]]
  // @tg: implements:: [[openspec:settings#Daily goal setting]]
  private motivationDefinitions(): SettingDefinitionGroup[] {
    return [
      {
        type: "group",
        heading: tr("goals.goals"),
        items: [
          groupDescription(tr("settings.motivationDesc")),
          {
            name: tr("settings.dailyGoal"),
            desc: tr("settings.dailyGoalDesc"),
            control: {
              type: "dropdown",
              key: "dailyGoal",
              defaultValue: "0",
              options: {
                "0": tr("settings.dailyGoalOff"),
                ...Object.fromEntries(Array.from({ length: MAX_DAILY_GOAL }, (_, i) => [String(i + 1), tr("settings.dailyGoalCount", { count: i + 1 })])),
              },
            },
          },
          {
            name: tr("settings.showDayComplete"),
            desc: tr("settings.showDayCompleteDesc"),
            control: { type: "toggle", key: "showDayComplete" },
          },
          {
            id: "goalNeglectDays",
            name: tr("settings.goalNeglectDays"),
            desc: tr("settings.goalNeglectDaysDesc"),
            render: (setting) => this.addDaysField(setting, "goalNeglectDays", 365, "qx-neglect-days"),
          },
        ],
      },
      {
        type: "group",
        heading: tr("settings.streakHeading"),
        cls: "qx-wrapped-values",
        items: [
          groupDescription(tr("settings.streakDesc")),
          this.restDaysPage(),
          {
            id: "dayOffTag",
            name: tr("settings.dayOffTag"),
            desc: trHtml("settings.dayOffTagDesc"),
            render: (setting) =>
              void setting.addText((text) => {
                text.setValue(this.plugin.settings.dayOffTag);
                text.inputEl.addEventListener("change", () => void this.commitDayOffTag(text.inputEl));
                new TagSuggest(this.app, text.inputEl, this.plugin.store, {
                  multi: false,
                  parents: true,
                  existingOnly: true,
                  onPick: (tag) => {
                    text.setValue(tag);
                    void this.commitDayOffTag(text.inputEl);
                  },
                });
              }),
          },
          {
            name: tr("settings.allowMissedDay"),
            desc: tr("settings.allowMissedDayDesc"),
            control: { type: "toggle", key: "allowMissedDay" },
          },
          {
            name: tr("settings.streakReminder"),
            desc: tr("settings.streakReminderDesc"),
            control: { type: "toggle", key: "streakReminder" },
          },
        ],
      },
    ];
  }

  /** "Rest days": the link names the chosen weekdays; the page has one toggle per weekday, Monday to Sunday */
  // @tg: implements:: [[openspec:settings#Streak settings]]
  private restDaysPage(): SettingDefinitionPage {
    const names = tr("settings.weekdays", { returnObjects: true }) as unknown as string[];
    const days = names.map((name, i) => ({ name, day: (i + 1) % 7 }));
    const isOn = (day: number) => this.plugin.settings.restDays.includes(day);
    const desc = tr("settings.restDaysDesc");
    return {
      type: "page",
      id: "restDays",
      name: tr("settings.restDays"),
      desc,
      displayValue: () =>
        days
          .filter(({ day }) => isOn(day))
          .map(({ name }) => name)
          .join(tr("common.listSeparator")) || tr("settings.noneChosen"),
      items: [
        {
          type: "group",
          items: [
            groupDescription(desc),
            ...days.map(
              ({ name, day }): SettingDefinition => ({
                id: `restDay${day}`,
                name,
                render: (setting) => void setting.addToggle((toggle) => toggle.setValue(isOn(day)).onChange((on) => void this.setRestDay(day, on))),
              })
            ),
          ],
        },
      ],
    };
  }

  /** Turn a weekday (0 = Sunday) on or off under "Rest days" */
  // @tg: implements:: [[openspec:settings#Streak settings]]
  private async setRestDay(day: number, on: boolean) {
    const set = new Set(this.plugin.settings.restDays);
    if (on) set.add(day);
    else set.delete(day);
    this.plugin.settings.restDays = toRestDays([...set]);
    await this.plugin.saveSettings();
    this.plugin.store.trigger("update");
  }

  /** Save the day-off tag typed or picked (with or without `#`, saved without); a value that is not a tag is refused */
  // @tg: implements:: [[openspec:settings#Streak settings]]
  private async commitDayOffTag(input: HTMLInputElement) {
    const s = this.plugin.settings;
    const value = input.value.trim().replace(/^#/, "");
    const show = (tag: string) => (input.value = tag);
    if (value && !isValidTag(value)) {
      new Notice(tr("settings.dayOffTagInvalid"));
      show(s.dayOffTag);
      return;
    }
    show(value);
    if (value === s.dayOffTag) return;
    s.dayOffTag = value;
    await this.plugin.saveSettings();
    this.plugin.store.trigger("update");
  }

  /** List property name: committed on leaving the input; existing files are not rewritten, the view re-reads the lists' appearance and defaults */
  // @tg: implements:: [[openspec:settings#List property names]]
  // @tg: implements:: [[openspec:settings#List goal property name]]
  private async commitPropertyName(key: ListPropertyKey, input: HTMLInputElement) {
    const s = this.plugin.settings;
    const current = s[key] || DEFAULT_SETTINGS[key];
    const value = input.value.trim() || DEFAULT_SETTINGS[key];
    if (value === current) {
      input.value = value;
      return;
    }
    const others = LIST_PROPERTY_KEYS.filter((k) => k !== key).map((k) => (s[k] || DEFAULT_SETTINGS[k]).toLowerCase());
    if (!isValidPropertyName(value) || others.includes(value.toLowerCase())) {
      new Notice(tr("settings.propertyInvalid"));
      input.value = current;
      return;
    }
    input.value = value;
    s[key] = value;
    await this.plugin.saveSettings();
    this.plugin.store.trigger("update");
  }

  /**
   * Grouping rules on the page "Task groups": a description, then a list with one row per rule (its header,
   * match expression and an "Enabled" toggle); "Add group" in the description's row adds one. Obsidian 1.13 and later move
   * and delete rules with the list's drag handle and delete button; older versions get "Move up", "Move down" and "Delete"
   * buttons (see `renderSettingDefinitions`). Texts are saved as they are typed; rows are
   * rendered again when rules are added, moved or deleted.
   */
  // @tg: implements:: [[openspec:settings#Grouping rule settings]]
  private groupingDefinitions(): SettingDefinitionItem[] {
    const rules = this.plugin.settings.groupingRules;
    const changed = () => {
      this.saveAndUpdate();
      this.refresh();
    };

    const addRule = (button: HTMLElement) => {
      rules.push({ enabled: true, header: "", match: "" });
      changed();
      this.focusLast(button, ".qx-group-header-input");
    };

    const ruleDefinition = (rule: GroupingRule, i: number): SettingDefinition => ({
      // Rows are told apart by position: a moved rule is rendered again in its new place
      id: `rule-${i}`,
      name: "",
      searchable: false,
      render: (row) => {
        // No visible name: the fields start at the left edge. Screen readers still hear the rule's number.
        row.setClass("qx-group-rule");
        row.settingEl.setAttr("role", "group");
        row.settingEl.setAttr("aria-label", tr("settings.groupRuleName", { n: i + 1 }));
        // The hint is a line of its own below the fields, always shown and only turned red for an unsupported match, so
        // the row keeps its layout. (Obsidian's own `.setting-item.is-invalid` would rewrap the controls, so the row itself
        // is never marked.)
        const hint = row.settingEl.createDiv({ cls: "qx-group-hint", text: tr("settings.groupMatchHint") });
        const showValidity = (input: HTMLInputElement) => {
          const bad = !!rule.match.trim() && !parseGroupMatch(rule.match);
          input.toggleClass("is-invalid", bad);
          hint.toggleClass("is-invalid", bad);
        };
        row.addText((text) => {
          text.setPlaceholder(tr("settings.groupHeaderPlaceholder")).setValue(rule.header);
          text.inputEl.setAttr("aria-label", tr("settings.groupHeader"));
          text.inputEl.addClass("qx-group-header-input");
          text.onChange((v) => {
            rule.header = v;
            this.saveAndUpdate();
          });
        });
        row.addText((text) => {
          text.setPlaceholder(tr("settings.groupMatchPlaceholder")).setValue(rule.match);
          text.inputEl.setAttr("aria-label", tr("settings.groupMatch"));
          text.inputEl.addClass("qx-group-match-input");
          const setMatch = (v: string) => {
            rule.match = v;
            showValidity(text.inputEl);
            this.saveAndUpdate();
          };
          text.onChange(setMatch);
          showValidity(text.inputEl);
          // Suggest the tags of the tasks (and their parents, which match nested tags too); picking one fills in `#tag`.
          // The rule is updated directly: a synthetic "input" event would reach the closing suggester and keep it from
          // suggesting again.
          this.suggestTag(text, setMatch);
        });
        row.addToggle((toggle) => {
          toggle.setValue(rule.enabled).setTooltip(tr("settings.groupEnabled"));
          toggle.onChange((v) => {
            rule.enabled = v;
            this.saveAndUpdate();
          });
        });
        // Obsidian 1.13 and later keep the row's element when they render the list again, clearing only its controls
        return () => hint.remove();
      },
    });

    return [
      { type: "group", items: [groupDescription(tr("settings.groupsDesc"), (setting) => this.addRowButton(setting, tr("settings.groupAdd"), addRule))] },
      {
        type: "list",
        id: "grouping-rules",
        cls: "qx-attached-list",
        items: rules.map(ruleDefinition),
        ...this.listEdits(rules, changed),
        emptyState: tr("settings.groupAddDesc"),
      },
    ];
  }

  /**
   * The page "Hidden tags": a description with "Add tag", then a list with one row per tag (a tag field with tag
   * suggestions, and whether its sub-tags are hidden too). Their order means nothing, so rows can only be added and deleted.
   * A row whose tag is not a valid tag or repeats an earlier one is marked and hides nothing.
   */
  // @tg: implements:: [[openspec:settings#Hidden tag settings]]
  private hiddenTagDefinitions(): SettingDefinitionItem[] {
    const rows = this.plugin.settings.hiddenTags;
    const changed = () => {
      this.saveAndUpdate();
      this.refresh();
    };
    const addTag = (button: HTMLElement) => {
      rows.push({ tag: "", includeSubtags: true });
      changed();
      this.focusLast(button, ".qx-hidden-tag-input");
    };
    const problemText = { empty: "", invalid: tr("settings.durationTagInvalid"), repeated: tr("settings.durationTagRepeated") };

    const rowDefinition = (row: HiddenTag, i: number): SettingDefinition => ({
      id: `hidden-tag-${i}`,
      name: "",
      searchable: false,
      render: (setting) => {
        setting.setClass("qx-hidden-tag");
        setting.settingEl.setAttr("role", "group");
        setting.settingEl.setAttr("aria-label", tr("settings.hiddenTagRow", { n: i + 1 }));
        const hint = setting.settingEl.createDiv({ cls: "qx-group-hint is-invalid" });
        // Every row is checked again: a change can make a later row a repeat, or stop it being one
        const showValidity = () => {
          setting.settingEl.parentElement?.querySelectorAll<HTMLElement>(".qx-hidden-tag").forEach((el, k) => {
            const problem = k < rows.length ? hiddenTagProblem(rows, k) : null;
            const message = problem ? problemText[problem] : "";
            el.querySelector(".qx-hidden-tag-input")?.classList.toggle("is-invalid", !!message);
            const h = el.querySelector(".qx-group-hint");
            if (h) h.textContent = message;
          });
        };
        setting.addText((text) => {
          text.setPlaceholder(tr("settings.groupMatchPlaceholder")).setValue(row.tag && `#${row.tag}`);
          text.inputEl.setAttr("aria-label", tr("settings.durationTag"));
          text.inputEl.addClass("qx-hidden-tag-input");
          const setTag = (v: string) => {
            row.tag = cleanContextTag(v);
            showValidity();
            this.saveAndUpdate();
          };
          text.onChange(setTag);
          this.suggestTag(text, setTag);
        });
        setting.controlEl.createSpan({ cls: "qx-hidden-tag-subtags", text: tr("view.includeSubtags"), attr: { "aria-hidden": "true" } });
        setting.addToggle((toggle) => {
          toggle.setValue(row.includeSubtags).onChange((on) => {
            row.includeSubtags = on;
            this.saveAndUpdate();
          });
          (toggle.toggleEl.querySelector("input") ?? toggle.toggleEl).setAttribute("aria-label", tr("view.includeSubtags"));
        });
        window.setTimeout(showValidity);
        return () => hint.remove();
      },
    });

    return [
      { type: "group", items: [groupDescription(tr("settings.hiddenTagsDesc"), (setting) => this.addRowButton(setting, tr("view.addContextTag"), addTag))] },
      {
        type: "list",
        id: "hidden-tags",
        cls: "qx-attached-list",
        items: rows.map(rowDefinition),
        onDelete: this.listEdits(rows, changed).onDelete,
        emptyState: tr("settings.hiddenTagsEmpty"),
      },
    ];
  }

  /** The calendar store. Only for the page "External calendars", which a host without calendars does not have */
  private get calendar(): CalendarStore {
    return this.plugin.calendar!;
  }

  /** Save the feeds and tell the calendar store and the views */
  private saveFeeds() {
    void this.plugin.saveSettings().then(() => this.calendar.settingsChanged());
  }

  /**
   * Give a feed a new source: an address goes to secret storage while "Keep addresses out of the settings file" is on, a vault path
   * always stays in the settings
   */
  // @tg: implements:: [[openspec:calendar-events#Feed URLs as secrets]]
  private setFeedSource(feed: CalendarFeed, source: string) {
    const secrets = this.plugin.secretStorage();
    if (this.plugin.settings.storeFeedUrlsAsSecrets && secrets && sourceKind(source) === "url") {
      const name = feed.secret ?? secretName(feed);
      secrets.set(name, source);
      feed.secret = name;
      feed.source = "";
    } else {
      if (feed.secret) secrets?.set(feed.secret, "");
      delete feed.secret;
      feed.source = source;
    }
  }

  /** Fetch a feed once after it was added or got a new source, and show the result in its row */
  // @tg: implements:: [[openspec:calendar-events#Checking a new feed]]
  private async checkFeed(feed: CalendarFeed) {
    await this.plugin.saveSettings();
    await this.calendar.refreshFeed(feed);
    this.refresh();
  }

  /** The status of a feed in its row: events found and when, the reason it failed, or the missing address */
  // @tg: implements:: [[openspec:calendar-events#Feed errors]]
  // @tg: implements:: [[openspec:calendar-events#Checking a new feed]]
  feedStatus(feed: CalendarFeed): { text: string; error: boolean } {
    const st = this.calendar.state(feed.id);
    if (st.missingAddress || (feed.secret && this.calendar.sourceOf(feed) === null)) return { text: tr("calendar.enterAddress"), error: true };
    const time = (ms: number) => {
      const d = new Date(ms);
      return fmtDate(d) === today() ? fmtTime(d) : `${fmtDate(d)} ${fmtTime(d)}`;
    };
    const updated = st.updatedAt ? tr("calendar.updated", { time: time(st.updatedAt) }) : "";
    if (st.error) return { text: [st.error, updated].filter(Boolean).join(" · "), error: true };
    if (st.count !== null) return { text: [tr("calendar.eventCount", { count: st.count }), updated].filter(Boolean).join(" · "), error: false };
    return { text: tr("calendar.notRefreshed"), error: false };
  }

  /** The elements with the feeds' status while the page is shown, by the feed's id */
  private feedStatusEls = new Map<string, HTMLElement>();

  /** Show the feeds' status again after a refresh, if the page is open */
  refreshCalendarStatus() {
    for (const feed of this.plugin.settings.calendarFeeds) {
      const el = this.feedStatusEls.get(feed.id);
      if (!el) continue;
      const st = this.feedStatus(feed);
      el.setText(st.text);
      el.toggleClass("is-error", st.error);
    }
  }

  /**
   * The page "External calendars": its description, a list with one row per feed (name, source, color, "Enabled" and its status),
   * built like the grouping rules, then "Refresh" and "Keep addresses out of the settings file". Rows are rendered again when
   * feeds are added, deleted or get a new source.
   */
  // @tg: implements:: [[openspec:calendar-events#Calendar feeds]]
  // @tg: implements:: [[openspec:calendar-events#Feed URLs stay private]]
  private calendarDefinitions(): SettingDefinitionItem[] {
    const feeds = this.plugin.settings.calendarFeeds;
    const hasSecrets = this.plugin.secretStorage() !== null;

    const addFeed = () => {
      new CalendarFeedModal(this.app, {
        title: tr("calendar.add"),
        name: "",
        source: "",
        confirmText: tr("calendar.addButton"),
        onSubmit: ({ name, source }) => {
          const fallback = sourceKind(source) === "url" ? hostOf(source) : source.replace(/^.*\//, "").replace(/\.ics$/i, "");
          const feed: CalendarFeed = { id: newFeedId(feeds), name: name || fallback, source: "", color: nextFeedColor(feeds), enabled: true };
          this.setFeedSource(feed, source);
          feeds.push(feed);
          this.refresh();
          void this.checkFeed(feed);
        },
      }).open();
    };

    const feedDefinition = (feed: CalendarFeed, i: number): SettingDefinition => ({
      id: `feed-${i}`,
      name: "",
      searchable: false,
      render: (row) => {
        row.setClass("qx-feed-row");
        row.settingEl.setAttr("role", "group");
        row.settingEl.setAttr("aria-label", feed.name || tr("calendar.unnamed"));
        const status = row.settingEl.createDiv({ cls: "qx-feed-status" });
        this.feedStatusEls.set(feed.id, status);
        const st = this.feedStatus(feed);
        status.setText(st.text);
        status.toggleClass("is-error", st.error);
        row.addText((text) => {
          text.setPlaceholder(tr("calendar.namePlaceholder")).setValue(feed.name);
          text.inputEl.setAttr("aria-label", tr("calendar.name"));
          text.inputEl.addClass("qx-feed-name-input");
          text.onChange((v) => {
            feed.name = v;
            this.saveFeeds();
          });
        });
        // The source: only the host of an address, the path of a vault file, or the address this device lacks
        const source = this.calendar.sourceOf(feed);
        const shown = source === null ? tr("calendar.noAddress") : sourceKind(source) === "url" ? hostOf(source) : source;
        row.controlEl.createSpan({ cls: "qx-feed-source-text", text: shown });
        row.addButton((button) => {
          button.setButtonText(source === null && feed.secret ? tr("calendar.enterAddressButton") : tr("calendar.changeSource"));
          button.buttonEl.addClass("qx-feed-change");
          button.onClick(() => {
            new CalendarFeedModal(this.app, {
              title: tr("calendar.changeSourceTitle", { name: feed.name || tr("calendar.unnamed") }),
              name: null,
              // An address is never shown again: it is replaced as a whole
              source: source !== null && sourceKind(source) === "file" ? source : "",
              confirmText: tr("calendar.save"),
              onSubmit: ({ source: next }) => {
                this.setFeedSource(feed, next);
                void this.checkFeed(feed);
              },
            }).open();
          });
        });
        const color = row.controlEl.createEl("input", { cls: "qx-feed-color", type: "color" });
        color.value = feed.color;
        color.setAttr("aria-label", tr("calendar.color"));
        color.addEventListener("change", () => {
          feed.color = color.value;
          this.saveFeeds();
        });
        row.addToggle((toggle) => {
          toggle.setValue(feed.enabled).setTooltip(tr("calendar.enabled"));
          toggle.onChange((v) => {
            feed.enabled = v;
            this.saveFeeds();
            if (v) void this.calendar.refreshFeed(feed).then(() => this.refreshCalendarStatus());
          });
        });
        return () => {
          status.remove();
          if (this.feedStatusEls.get(feed.id) === status) this.feedStatusEls.delete(feed.id);
        };
      },
    });

    const interval = this.plugin.settings.calendarRefreshInterval;
    const refreshDesc =
      refreshIntervalMs(interval) !== null
        ? trHtml("settings.calendarRefreshEvery", { interval: refreshIntervalLabel(interval) })
        : trHtml(interval === "manual" ? "settings.calendarRefreshManual" : "settings.calendarRefreshStartup");

    return [
      {
        type: "group",
        items: [groupDescription(tr("calendar.headingDesc"), (setting) => this.addRowButton(setting, tr("calendar.add"), addFeed))],
      },
      {
        type: "list",
        id: "calendar-feeds",
        cls: "qx-attached-list",
        items: feeds.map(feedDefinition),
        onReorder: (from, to) => {
          const [feed] = feeds.splice(from, 1);
          feeds.splice(to, 0, feed);
          this.saveFeeds();
          this.refresh();
        },
        onDelete: (i) => {
          const feed = feeds[i];
          if (!feed) return;
          new ConfirmModal(this.app, {
            title: tr("calendar.deleteTitle"),
            message: tr("calendar.deleteConfirm", { name: feed.name || tr("calendar.unnamed") }),
            confirmText: tr("calendar.delete"),
            danger: true,
            onConfirm: async () => {
              const at = feeds.indexOf(feed);
              if (at >= 0) feeds.splice(at, 1);
              if (feed.secret) this.plugin.secretStorage()?.set(feed.secret, "");
              await this.plugin.saveSettings();
              await this.calendar.removeFeed(feed.id);
              this.refresh();
            },
          }).open();
        },
        emptyState: tr("calendar.empty"),
      },
      {
        type: "group",
        items: [
          {
            id: "refreshCalendars",
            name: tr("calendar.refreshName"),
            desc: refreshDesc,
            render: (setting) =>
              void setting.addButton((button) =>
                button
                  .setIcon("refresh-cw")
                  .setTooltip(tr("calendar.refresh"))
                  .onClick(() => void this.plugin.refreshCalendars(true))
              ),
          },
          {
            name: tr("calendar.intervalName"),
            desc: trHtml("settings.calendarIntervalDesc"),
            control: {
              type: "dropdown",
              key: "calendarRefreshInterval",
              defaultValue: DEFAULT_SETTINGS.calendarRefreshInterval,
              options: Object.fromEntries(CALENDAR_REFRESH_INTERVALS.map((i) => [i, refreshIntervalLabel(i)])),
            },
          },
          {
            id: "storeFeedUrlsAsSecrets",
            name: tr("calendar.secrets"),
            desc: hasSecrets ? tr("calendar.secretsDesc") : tr("calendar.secretsUnavailable"),
            render: (setting) =>
              void setting.addToggle((toggle) => {
                toggle.setValue(hasSecrets && this.plugin.settings.storeFeedUrlsAsSecrets === true).setDisabled(!hasSecrets);
                toggle.onChange((on) => {
                  if (!this.calendar.moveAddresses(on)) return;
                  this.plugin.settings.storeFeedUrlsAsSecrets = on;
                  void (async () => {
                    await this.plugin.saveSettings();
                    // Older backups of the settings still hold the addresses
                    if (on) await this.plugin.backups.replaceAll(this.plugin.settings, this.plugin.settings.settingsBackups);
                    this.refresh();
                  })();
                });
              }),
          },
        ],
      },
    ];
  }

  /** The names of the quick add languages turned on, and on a second line how many more there are, for the link to their page */
  // @tg: implements:: [[openspec:settings#Quick add settings and help]]
  private quickAddLanguagesSummary(): string {
    const on = QUICK_ADD_LANGS.filter((l) => this.plugin.settings.quickAddLanguages.includes(l));
    const names = on.map((l) => tr(`settings.quickAddLang.${l}`)).join(tr("common.listSeparator")) || tr("settings.noneChosen");
    const more = QUICK_ADD_LANGS.length - on.length;
    return more ? `${names}\n${tr("settings.quickAddMoreLanguages", { count: more })}` : names;
  }

  /**
   * The page "Quick add languages", linked from "General" with the names of the languages turned on: one toggle per
   * language; the description lists that language's recognized keywords and forms
   */
  // @tg: implements:: [[openspec:quick-add-parsing#Keyword help in the settings]] {reviewed: "fp:8bb9ac1b393f"}
  // @tg: implements:: [[openspec:settings#Quick add settings and help]] {reviewed: "fp:8bb9ac1b393f"}
  private quickAddLanguagesPage(): SettingDefinitionPage {
    return {
      type: "page",
      id: "quick-add-languages",
      name: tr("settings.quickAddLanguages"),
      desc: tr("settings.quickAddLanguagesDesc"),
      displayValue: () => this.quickAddLanguagesSummary(),
      items: [
        {
          type: "group",
          items: [
            groupDescription(trHtml("settings.quickAddDesc")),
            ...QUICK_ADD_LANGS.map(
              (l): SettingDefinition => ({
                name: tr(`settings.quickAddLang.${l}`),
                desc: quickAddLanguageDesc(l),
                control: { type: "toggle", key: `${QUICK_ADD_LANG_KEY}${l}` },
              })
            ),
          ],
        },
      ],
    };
  }

  /**
   * "Adding tasks from the outside": the list for tasks from outside, adding tasks from `obsidian://quiet-tasks` links without the
   * dialog, and "Replace selection with link". A host that supports none of these ways in has no such group
   */
  // @tg: implements:: [[openspec:settings#Capture settings]]
  private captureDefinitions(): SettingDefinitionGroup[] {
    const sources = (["externalApps", "obsidianLinks", "pluginApi"] as const).filter(hostSupports);
    const items: SettingDefinition[] = [];
    if (sources.length) {
      items.push({
        id: "incomingTaskList",
        name: tr("settings.incomingTaskList"),
        desc: trHtml(sources.length === 3 ? "settings.incomingTaskListDesc" : "settings.incomingTaskListDescOther"),
        render: (setting) => void setting.addText((text) => this.bindIncomingTaskList(text)),
      });
    }
    if (hostSupports("obsidianLinks")) {
      items.push({
        name: tr("settings.addFromLinksWithoutAsking"),
        desc: trHtml("settings.addFromLinksWithoutAskingDesc"),
        control: { type: "toggle", key: "addFromLinksWithoutAsking" },
      });
    }
    if (hostSupports("noteEditor")) {
      items.push({
        name: tr("capture.replaceSelection"),
        desc: tr("settings.replaceSelectionDesc"),
        control: { type: "toggle", key: "replaceSelectionWithLink" },
      });
    }
    return items.length ? [{ type: "group", heading: tr("settings.captureHeading"), items }] : [];
  }

  /** Whether external apps are allowed, and on a second line how many are connected, for the link to "External apps" */
  // @tg: implements:: [[openspec:settings#External apps settings]]
  private externalAppsSummary(): string {
    const apps = this.plugin.externalApps?.apps;
    const count = apps?.list.length ?? 0;
    return `${tr(apps?.enabled ? "settings.platformOn" : "settings.platformOff")}\n${count ? tr("externalApps.connectedCount", { count }) : tr("externalApps.noneConnected")}`;
  }

  /** The page "External apps" (computers only): the switch of the local server with its state, and the connected apps */
  // @tg: implements:: [[openspec:settings#External apps settings]]
  private externalAppsDefinitions(): SettingDefinitionItem[] {
    const external = this.plugin.externalApps;
    if (!external) return [];
    const { state } = external;
    const { enabled, list } = external.apps;
    const status =
      state.kind === "running"
        ? tr("externalApps.running", { address: `127.0.0.1:${state.port}` })
        : state.kind === "failed"
          ? tr(state.reason === "ports-taken" ? "externalApps.portsTaken" : "externalApps.failed")
          : "";
    return [
      {
        type: "group",
        items: [
          {
            id: "external-apps",
            name: tr("externalApps.enable"),
            desc: `${tr("externalApps.enableDesc")} ${status}`.trim(),
            render: (setting) => void setting.addToggle((toggle) => toggle.setValue(enabled).onChange((on) => void external.setEnabled(on))),
          },
          ...(enabled
            ? [{ id: "external-apps-list", name: "", desc: tr("externalApps.listHint", { list: this.plugin.store.incomingList, setting: tr("settings.incomingTaskList"), page: tr("settings.tasksPage") }), render: () => {} }]
            : []),
          ...list.map((app) => ({
            id: `connected-app-${app.id}`,
            name: app.name,
            desc: tr("externalApps.appDesc", { connected: humanDate(app.connectedOn), used: app.lastUsedOn ? humanDate(app.lastUsedOn) : tr("externalApps.never") }),
            render: (setting: Setting) => void setting.addButton((b) => b.setButtonText(tr("externalApps.disconnect")).onClick(() => external.revoke(app.id))),
          })),
          ...(enabled && !list.length ? [{ id: "no-connected-apps", name: "", desc: tr("externalApps.empty"), render: () => {} }] : []),
        ],
      },
    ];
  }

  /**
   * The page "One-time questions", linked from "General": each dialog the plugin shows only once, what it asks, the answer given and
   * "Ask again", which makes it unanswered without changing the setting its answer chose; "Reset all" does so for all
   */
  // @tg: implements:: [[openspec:settings#One-time questions page]]
  // @tg: implements:: [[openspec:settings#General settings]]
  private dialogsPage(): SettingDefinitionPage {
    const answers = () => this.plugin.settings.dialogs ?? {};
    const answerLabel = (key: keyof DialogAnswers) => {
      const a = answers()[key];
      return a === "add" ? tr("links.uri.addWithoutAsking") : a === "ask" ? tr("links.uri.alwaysAsk") : tr("settings.dialogsNotShown");
    };
    const forget = async (keys: readonly (keyof DialogAnswers)[]) => {
      const next = { ...answers() };
      for (const k of keys) delete next[k];
      this.plugin.settings.dialogs = next;
      await this.plugin.saveSettings();
      this.refresh();
    };
    const dialogs: { key: keyof DialogAnswers; name: string; desc: string }[] = [
      { key: "addingFromLinks", name: tr("settings.dialogAddingFromLinks"), desc: tr("settings.dialogAddingFromLinksDesc") },
    ];
    return {
      type: "page",
      id: "dialogs",
      name: tr("settings.dialogs"),
      desc: tr("settings.dialogsDesc"),
      displayValue: () => {
        const count = ONE_TIME_DIALOGS.filter((k) => answers()[k] !== undefined).length;
        return count ? tr("settings.dialogsAnswered", { count }) : tr("settings.dialogsNoneAnswered");
      },
      items: [
        {
          type: "group",
          items: [
            groupDescription(tr("settings.dialogsPageDesc")),
            {
              id: "dialogs-reset",
              name: tr("settings.dialogsReset"),
              desc: tr("settings.dialogsResetDesc"),
              render: (setting) =>
                void setting.addButton((button) =>
                  button
                    .setButtonText(tr("settings.dialogsResetButton"))
                    .onClick(() => {
                      new ConfirmModal(this.app, {
                        title: tr("settings.dialogsReset"),
                        message: tr("settings.dialogsResetConfirm"),
                        confirmText: tr("settings.dialogsResetButton"),
                        onConfirm: () => forget(ONE_TIME_DIALOGS),
                      }).open();
                    })
                ),
            },
          ],
        },
        ...dialogs.map(
          (d): SettingDefinitionGroup => ({
            type: "group",
            heading: d.name,
            items: [
              {
                id: `dialog-${d.key}`,
                name: tr("settings.dialogsShowAgain"),
                desc: `${d.desc} ${tr("settings.dialogsAnswerIs", { answer: answerLabel(d.key) })}`,
                render: (setting) => {
                  setting.settingEl.dataset.dialog = d.key;
                  setting.addToggle((toggle) => {
                    const unanswered = answers()[d.key] === undefined;
                    toggle.setValue(unanswered).setDisabled(unanswered);
                    toggle.onChange((on) => {
                      if (on) void forget([d.key]);
                    });
                  });
                },
              },
            ],
          })
        ),
      ],
    };
  }

  /** How long deleted tasks and the activity log are kept and how many backups, one per line, for the link to "History & backups" */
  // @tg: implements:: [[openspec:settings#Settings pages]]
  private historySummary(): string {
    const { keepDeletedTasks, keepActivityLog, settingsBackups } = this.plugin.settings;
    const deletedDays = retentionDays(keepDeletedTasks);
    const logDays = retentionDays(keepActivityLog);
    return [
      keepDeletedTasks === "off"
        ? tr("settings.historySummary.deletedOff")
        : deletedDays === null
          ? tr("settings.historySummary.deletedForever")
          : tr("settings.historySummary.deletedDays", { days: deletedDays }),
      keepActivityLog === "off"
        ? tr("settings.historySummary.logOff")
        : logDays === null
          ? tr("settings.historySummary.logForever")
          : tr("settings.historySummary.logDays", { days: logDays }),
      ...(hostSupports("vaultFiles") ? [settingsBackups ? tr("settings.historySummary.backups", { count: settingsBackups }) : tr("settings.historySummary.backupsOff")] : []),
    ].join("\n");
  }

  /** "History": how long deleted tasks and the activity log are kept, and their files, which are also under "Special files" */
  // @tg: implements:: [[openspec:settings#History settings]]
  private historyDefinitions(): SettingDefinitionGroup {
    const retention = (key: "keepDeletedTasks" | "keepActivityLog", name: string, desc: string): SettingDefinition => ({
      name,
      desc,
      control: { type: "dropdown", key, defaultValue: DEFAULT_SETTINGS[key], options: retentionOptions() },
    });
    const deleted = retention("keepDeletedTasks", tr("settings.keepDeletedTasks"), tr("settings.keepDeletedTasksDesc"));
    const log = retention("keepActivityLog", tr("settings.keepActivityLog"), tr("settings.keepActivityLogDesc"));
    if (!hostSupports("vaultFiles")) return { type: "group", items: [deleted, log] };
    return {
      type: "group",
      heading: tr("settings.history"),
      items: [groupDescription(tr("settings.historyDesc")), deleted, this.deletedTasksFileSetting(), log, this.activityLogFileSetting()],
    };
  }

  /** "Backups": how many copies of the settings file are kept */
  // @tg: implements:: [[openspec:settings#Settings backups]]
  private backupDefinitions(): SettingDefinitionGroup {
    const counts = Array.from({ length: MAX_SETTINGS_BACKUPS }, (_, i) => String(i + 1));
    return {
      type: "group",
      heading: tr("settings.backups"),
      items: [
        {
          name: tr("settings.settingsBackups"),
          desc: trHtml("settings.settingsBackupsDesc"),
          control: {
            type: "dropdown",
            key: "settingsBackups",
            defaultValue: String(DEFAULT_SETTINGS.settingsBackups),
            options: { "0": tr("settings.retentionOff"), ...Object.fromEntries(counts.map((n) => [n, n])) },
          },
        },
      ],
    };
  }

  /** "Quirks & workarounds": toggles for workarounds of Obsidian behavior */
  // @tg: implements:: [[openspec:settings#Quirks and workarounds]]
  private quirkDefinitions(): SettingDefinitionGroup {
    return {
      type: "group",
      heading: tr("settings.quirksHeading"),
      items: [
        groupDescription(tr("settings.quirksDesc")),
        {
          name: tr("settings.stableSuggestPopups"),
          desc: tr("settings.stableSuggestPopupsDesc"),
          control: {
            type: "dropdown",
            key: "stableSuggestPopups",
            defaultValue: DEFAULT_SETTINGS.stableSuggestPopups,
            options: platformChoiceOptions(),
          },
        },
      ],
    };
  }
}

/** Dropdown options of "Keep deleted tasks" and "Keep activity log" */
function retentionOptions(): Record<Retention, string> {
  return {
    "7": tr("settings.retention7"),
    "30": tr("settings.retention30"),
    "90": tr("settings.retention90"),
    forever: tr("settings.retentionForever"),
    off: tr("settings.retentionOff"),
  };
}

/** Dropdown options of a `PlatformChoice` setting, in the order of `PLATFORM_CHOICES` */
function platformChoiceOptions(): Record<PlatformChoice, string> {
  const label: Record<PlatformChoice, string> = {
    on: tr("settings.platformOn"),
    desktop: tr("settings.platformDesktop"),
    mobile: tr("settings.platformMobile"),
    off: tr("settings.platformOff"),
  };
  return Object.fromEntries(PLATFORM_CHOICES.map((c) => [c, label[c]])) as Record<PlatformChoice, string>;
}
