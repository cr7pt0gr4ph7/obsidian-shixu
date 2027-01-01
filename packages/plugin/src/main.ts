import { EventRef, MarkdownView, Menu, Notice, Platform, Plugin, TAbstractFile, TFile, WorkspaceLeaf, normalizePath, requestUrl, requireApiVersion, setIcon, setTooltip } from "obsidian";
import { normalizeTaskStatuses, setTaskStatuses } from "./statuses";
import type { Command } from "obsidian";
import { normalizeContexts, validChoice, validContextSort } from "@quiet-tasks/task-views/contexts";
import { toTaskGrouping } from "@quiet-tasks/task-views/grouping";
import { toHiddenTags } from "@quiet-tasks/task-views/hiddenTags";
import { MANUAL_SORTS, TAG_SORTS, validSort } from "@quiet-tasks/task-views/sidebarSort";
import { setQuickAddLanguages } from "@quiet-tasks/task-parser/quickAdd/quickAdd";
import { setStableSuggestPopups } from "@quiet-tasks/ui-obsidian/suggest/placement";
import { applyLanguage, lang, toLanguageChoice, tr, type LanguageChoice } from "@quiet-tasks/i18n";
import { fmtDate, fmtTime, today } from "@quiet-tasks/utilities/dates";
import { AddTaskModal } from "./view/modals/addTask";
import { ConfirmModal } from "@quiet-tasks/ui-obsidian/modals/confirm";
import { TextPromptModal } from "@quiet-tasks/ui-obsidian/modals/prompt";
import { createListDashboard, dashboardPath } from "./dashboard";
import { copyDailyReport } from "#obsidian-plugin/view/header/actions";
import { obsidianCommands, type CommandHost } from "./commands";
import { hostSupports } from "./hostFeatures";
import {
  DEFAULT_SETTINGS,
  FOCUS_RANGES,
  STATUS_BAR_CLICKS,
  QxSettings,
  resolveInitialSettings,
  toDailyGoal,
  toDialogAnswers,
  toEmojiChoices,
  toPlatformChoice,
  toRestDays,
  toWeekday,
  validNeglectDays,
  validDeadlineWarnDays,
  type StatusBarClick,
} from "./settings";
import { SettingsBackups, toBackupCount } from "./settings/backups";
import { FOCUS_STORAGE_KEY, FocusTimer, type FocusState } from "./focus/timer";
import { FocusStatusBar } from "./focus/statusBar";
import { AwayModal } from "./focus/away";
import { defaultEffects } from "./focus/effects";
import { isValidTag } from "@quiet-tasks/task-parser/text/tags";
import { DEFAULT_DETAIL_DATE_CHIPS, DEFAULT_NEW_TASK_DATE_CHIPS, toDateChips } from "./dateChips";
import { toDurationTags, toManualOrder, validSkips } from "@quiet-tasks/task-views/whatNow";
import { TaskStore } from "./store";
import { isInFolder, isRootFolder } from "@quiet-tasks/task-store/lists/folders";
import { DAY_EMOJIS, setDayEmoji, setEmojiFields, setInsertSpaceAfterDateEmoji, setFieldNames, setEditorUsesTabs, setSubtaskIndent, SUBTASK_INDENTS } from "@quiet-tasks/task-parser/format/options";
import { readUseTab } from "./editorIndent";
import type { TaskNode } from "@quiet-tasks/task-parser/model";
import { QxSettingTab } from "./settings/view";
import { tabIndentsHere } from "./view/inlineKeys";
import { QxView, VIEW_TYPE_QX } from "./view/view";
import { TodayPanelView, VIEW_TYPE_TODAY } from "./view/panel/view";
import { statusBarText, todaySummary } from "@quiet-tasks/task-views/today";
import { savingNotice } from "./savingNotice";
import { registerMissingIcons, unregisterIcons } from "./icons";
import { setIconRenderer } from "@quiet-tasks/ui-controls/attach";
import { toSectionName, type Section } from "./view/sections";
import { createQueryApi, type QxQueryApi } from "@quiet-tasks/task-query";
import { queryFacts } from "./queryFacts";
import { HintManager } from "#obsidian-plugin/features/hints/manager";
import { type HintAction, HINTS } from "#obsidian-plugin/features/hints/definitions";
import { activeHints, setActiveHints } from "#obsidian-plugin/features/hints/index";
import { SubPluginHost } from "./extensions/host";
import { extensions, setActiveExtensions } from "./extensions/index";
import { CORE } from "./view/coreExtensions";
import { normalizeHintSettings } from "#obsidian-plugin/features/hints/state";
import { createApi, type ApiHandle, type QuietTasks } from "#obsidian-plugin/plugin-api/api";
import { addEditorMenuEntry, addFileMenuEntry, canCaptureFrom, captureNote, captureSelection } from "#obsidian-plugin/features/capture/captureUi";
import { allowTaskOverNote, dropTasksOnNote } from "./noteDrop";
import { handleQxLink, type LinkHost } from "./features/obsidian-links/uri";
import type { CaptureHost } from "./features/capture/captureUi";
import { CalendarStore, type CacheEntry } from "./calendar/store";
import { REFRESH_CHECK_INTERVAL, refreshIntervalMs, toCalendarRefreshInterval } from "./calendar/refreshInterval";
import { normalizeFeeds, sourceKind } from "@quiet-tasks/calendar/feeds";
import { normalizeFilePath, pluginFolder, toRetention } from "@quiet-tasks/task-store/history/file";
import { migrateFromShixu } from "./features/migration/shixu";
import { ExternalApps } from "./features/external-apps/externalApps";
import { deviceStorage } from "./utilities/deviceStorage";
import { lastSegment } from "@quiet-tasks/utilities/paths";

export default class QxPlugin extends Plugin implements CommandHost, CaptureHost, LinkHost {
  settings: QxSettings = { ...DEFAULT_SETTINGS };
  store!: TaskStore;
  /** Calendar feeds and their events, shown read-only on the planning boards; null if the host has no calendars */
  calendar: CalendarStore | null = null;
  /** The API for other plugins and scripts (see `src/plugin-api/api.ts`); only what docs/plugin-api.md documents is promised. Missing if the host has no other plugins */
  api?: QuietTasks.Api;
  private apiHandle: ApiHandle | null = null;
  /** The local server for other applications; null on phones and if the host does not support it */
  externalApps: ExternalApps | null = null;
  /** Query functions for other plugins: `app.plugins.plugins["quiet-tasks"].queries` (see docs/internals/search.md) */
  readonly queries: QxQueryApi<TaskNode> | undefined = hostSupports("pluginApi")
    ? createQueryApi(
        () => this.store?.lists ?? [],
        () => today(),
        () => this.settings.contexts || [],
        () => (this.store ? queryFacts(this.store) : undefined)
      )
    : undefined;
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
  private settingTab: QxSettingTab | null = null;
  /** The status bar item with today's progress (desktop only), while the setting shows it */
  private statusBarEl: HTMLElement | null = null;
  /** Usage hints: feature code reports events with `hints.events.trigger(name, data)` */
  hints!: HintManager;
  /** Loads the sub-plugins and publishes their extensions */
  private subPlugins: SubPluginHost | null = null;
  /** The focus timer: owned by the plugin, shown by the views and the status bar item */
  focus!: FocusTimer;
  private focusStatusBar: FocusStatusBar | null = null;
  private awayModal: AwayModal | null = null;
  readonly backups = new SettingsBackups(this);

  // @tg: implements:: [[openspec:task-lists#Sync with external changes]] {reviewed: "fp:74d61eb4ba27"}
  async onload() {
    this.addedIcons = registerMissingIcons();
    setIconRenderer(setIcon);
    // First: with restored settings this is not a first start for what follows
    const restored = await this.backups.restore();
    await migrateFromShixu(this); // Temporary, see src/features/migration/shixu.ts
    // First launch: save the initial values picked for settings without a saved value right away
    if (await this.loadSettings()) await this.saveSettings();
    // Stays until it is clicked: changes made since the backup are lost
    if (restored) new Notice(tr("settings.backupRestored", { date: fmtDate(restored), time: fmtTime(restored) }), 0);
    this.hints = new HintManager(HINTS, () => this.settings.hints, () => this.saveSettings(), (action) => this.runHintAction(action));
    setActiveHints(this.hints);
    this.hints.events.trigger("favorites.loaded", { count: this.settings.pinnedLists.length + this.settings.pinnedTags.length });
    this.hints.events.trigger("keys.tabIndents", { on: tabIndentsHere(this.settings) });

    this.store = new TaskStore(this.app, () => this.settings, pluginFolder(this.app, this.manifest));
    this.store.saveSettings = () => this.saveSettings();
    // "Saving changes to tasks…" while writes to the list files take long, also when the Quiet Tasks view is not open
    const showSaving = savingNotice();
    this.registerEvent(this.store.on("writing", (busy: boolean) => showSaving(busy)));
    this.register(() => showSaving(false));
    // A background save that failed or found its file changed: the store has undone the list's unsaved changes
    // @tg: implements:: [[openspec:task-lists#Failed saves]] {reviewed: "fp:abd58840c1ea"}
    this.registerEvent(
      this.store.on("save-failed", (list: string, conflict: boolean) => new Notice(tr(conflict ? "common.saveConflict" : "common.saveFailed", { list })))
    );
    // An undo step could not be written; it stays, so undo can be tried again
    // @tg: implements:: [[openspec:task-operations#Undo]]
    this.registerEvent(this.store.on("undo-failed", (label: string) => new Notice(tr("common.undoFailed", { label }))));
    // The deleted tasks file or the activity log could not be written; the change itself was made
    // @tg: implements:: [[openspec:recently-deleted#Keeping deleted tasks]] {reviewed: "fp:abd58840c1ea"}
    this.registerEvent(this.store.on("keep-failed", () => new Notice(tr("history.notKept"))));
    // @tg: implements:: [[openspec:activity-log#Logging changes]] {reviewed: "fp:abd58840c1ea"}
    this.registerEvent(this.store.on("log-failed", () => new Notice(tr("history.logFailed"))));

    // @tg: implements:: [[openspec:task-dependencies#Notice when a task is unblocked]] {reviewed: "fp:abd58840c1ea"}
    this.registerEvent(
      this.store.on("unblocked", (titles: string[]) =>
        new Notice(titles.length === 1 ? tr("common.unblockedOne", { title: titles[0] }) : tr("common.unblockedMany", { count: titles.length }))
      )
    );
    // A note outside the lists that a blocker link leads into changed: its task may be completed or reopened now
    // @tg: implements:: [[openspec:task-dependencies#Blockers and blocked tasks]] {reviewed: "fp:abd58840c1ea"}
    const metadataCache = (this.app as { metadataCache?: { on?(name: "changed", cb: (file: TAbstractFile) => unknown): EventRef } }).metadataCache;
    if (metadataCache?.on) {
      this.registerEvent(
        metadataCache.on("changed", (file) => {
          if (this.store.deps.noteChanged(file.path)) this.store.trigger("update");
        })
      );
    }
    this.setupExtensions();
    this.setupFocusTimer();
    if (hostSupports("calendars")) this.setupCalendars();
    if (hostSupports("pluginApi")) {
      this.apiHandle = createApi(this);
      this.api = this.apiHandle.api;
    }
    if (hostSupports("externalApps")) this.externalApps = ExternalApps.create(this, () => this.settingTab?.refreshIfShown());

    this.registerView(
      VIEW_TYPE_QX,
      (leaf) => {
        const view = new QxView(leaf, this.store, () => this.loadTasks(), () => this.saveSettings(), (page) => this.openSettings(page), this.focus);
        view.ctx.calendar = this.calendar;
        view.ctx.showTaskInList = (id) => void this.showTaskInList(id);
        return view;
      }
    );

    if (hostSupports("sidebars")) {
      this.registerView(
        VIEW_TYPE_TODAY,
        (leaf) => {
          const view = new TodayPanelView(leaf, this.store, () => this.ensureTasksLoaded(), () => this.saveSettings(), () => void this.activate("day"), this.focus);
          view.ctx.showTaskInList = (id) => void this.showTaskInList(id);
          view.ctx.openList = (name) => void this.showInView({ list: name });
          view.ctx.openViews = () => this.app.workspace.getLeavesOfType(VIEW_TYPE_QX).flatMap((l) => (l.view instanceof QxView ? [l.view.ctx] : []));
          return view;
        }
      );
    }

    this.ribbonEl = this.addRibbonIcon("calendar-check", tr("command.openTaskPanel"), () => {
      void this.activate();
    });
    // @tg: implements:: [[openspec:main-view#Opening the view]] {reviewed: "fp:abd58840c1ea"}
    this.registerDomEvent(this.ribbonEl, "contextmenu", (ev: MouseEvent) => {
      ev.preventDefault();
      const menu = new Menu();
      menu.addItem((m) => m.setTitle(tr("command.openTaskPanel")).setIcon("calendar-check").onClick(() => void this.activate()));
      if (hostSupports("sidebars")) menu.addItem((m) => m.setTitle(tr("command.openTodayPanel")).setIcon("sun").onClick(() => void this.openTodayPanel()));
      menu.showAtMouseEvent(ev);
    });
    this.addCommands();
    if (hostSupports("noteEditor")) {
      // Capture from notes: the editor's context menu and the file menu (see src/features/capture/captureUi.ts)
      this.registerEvent(this.app.workspace.on("editor-menu", (menu, editor, info) => addEditorMenuEntry(this, menu, editor, info.file)));
      // Tasks dragged from the view onto a note (see src/noteDrop.ts)
      this.registerEvent(this.app.workspace.on("editor-drop", (ev, editor, info) => void dropTasksOnNote(this, ev, editor, info.file)));
      this.registerDomEvent(document, "dragover", allowTaskOverNote);
      this.registerEvent(this.app.workspace.on("window-open", (_, win) => this.registerDomEvent(win.document, "dragover", allowTaskOverNote)));
      this.registerEvent(this.app.workspace.on("file-menu", (menu, file) => addFileMenuEntry(this, menu, file)));
    }
    // `obsidian://quiet-tasks?…` links (see src/features/obsidian-links/uri.ts)
    // @tg: implements:: [[openspec:obsidian-links#Link action]]
    if (hostSupports("obsidianLinks")) this.registerObsidianProtocolHandler("quiet-tasks", (params) => void handleQxLink(this, params));

    // Today's progress in the status bar: follows every change of the tasks and a new day
    if (hostSupports("statusBar")) {
      this.registerEvent(this.store.on("update", () => this.updateStatusBar()));
      this.registerEvent(this.store.on("day-change", () => this.updateStatusBar()));
      this.register(() => this.removeStatusBar());
    }

    const onVaultChange = (file: TAbstractFile, oldPath?: string) => {
      // A vault file that a calendar feed reads changed: read it again
      // @tg: implements:: [[openspec:calendar-events#Refreshing feeds]]
      for (const feed of this.calendar ? this.settings.calendarFeeds : []) {
        if (feed.enabled && sourceKind(feed.source) === "file" && (normalizePath(feed.source) === file.path || normalizePath(feed.source) === oldPath)) {
          void this.calendar?.refreshFeed(feed);
        }
      }
      if (this.store.isSelfWrite(file.path) || (oldPath && this.store.isSelfWrite(oldPath))) return;
      // The focus log changed (by hand or by sync): read its sessions again for statistics and reports
      const focusLog = this.store.focusLogPath;
      if (file.path === focusLog || oldPath === focusLog) {
        void this.store.readFocusLog().then(() => this.store.trigger("update"));
        return;
      }
      const inTaskFolder = isInFolder(file.path, this.store.folder) || (oldPath ? isInFolder(oldPath, this.store.folder) : false);
      const inMemoFolder = isInFolder(file.path, this.store.memoFolder) || (oldPath ? isInFolder(oldPath, this.store.memoFolder) : false);
      // A goal note changed: re-read the goals (with the lists, whose goal links it may change)
      // @tg: implements:: [[openspec:goals#Goal notes change outside the plugin]] {reviewed: "fp:abd58840c1ea"}
      const inGoalFolder = isInFolder(file.path, this.store.goalFolder) || (oldPath ? isInFolder(oldPath, this.store.goalFolder) : false);
      if (!inTaskFolder && !inMemoFolder && !inGoalFolder) return;
      this.scheduleReload(inTaskFolder || inGoalFolder);
    };

    this.registerEvent(this.app.vault.on("modify", (f) => onVaultChange(f)));
    this.registerEvent(this.app.vault.on("create", (f) => onVaultChange(f)));
    this.registerEvent(this.app.vault.on("delete", (f) => onVaultChange(f)));
    this.registerEvent(this.app.vault.on("rename", (f, oldPath) => onVaultChange(f, oldPath)));

    this.settingTab = new QxSettingTab(this.app, this);
    this.addSettingTab(this.settingTab);

    // Load the lists once the workspace is ready, so overdue tasks are postponed without opening the view,
    // and check for a new day every minute
    this.app.workspace.onLayoutReady(() => {
      void this.externalApps?.start();
      void this.ensureTasksLoaded().then(() => {
        this.focus.restore();
        this.subPlugins?.ready();
        this.updateStatusBar();
        // Calendars after the tasks, so a board is shown before the feeds are read
        void this.calendar?.loadCache().then(() => {
          if (this.settings.calendarRefreshInterval !== "manual") void this.refreshCalendars(false);
        });
      });
      void this.adoptOpenViews();
    });
    this.currentDay = today();
    // Every minute: a new day, and the next timed task of the status bar item whose time may have passed
    this.registerInterval(
      window.setInterval(() => {
        void this.checkDayRollover();
        this.updateStatusBar();
      }, 60000)
    );
    if (this.calendar) this.registerInterval(window.setInterval(() => this.refreshCalendarsIfDue(true), REFRESH_CHECK_INTERVAL));
  }

  /** Publish the core's extensions and those of the sub-plugins; open views follow every later change of them */
  // @tg: implements:: [[openspec:extension-system#Feature that fails]] {confidence: partial}
  private setupExtensions() {
    const host = new SubPluginHost(this.app, this.store, (plugin) => new Notice(tr("extensions.failed", { name: plugin.name() })));
    this.subPlugins = host;
    setActiveExtensions(host.extensions);
    host.load([CORE]);
    this.register(host.extensions.onChange(() => this.refreshViews()));
  }

  /** Draw the open Quiet Tasks views and Today panels again */
  private refreshViews() {
    for (const leaf of this.app.workspace.getLeavesOfType(VIEW_TYPE_QX)) {
      if (leaf.view instanceof QxView) leaf.view.ctx.refresh();
    }
    this.refreshTodayPanels();
  }

  private refreshTodayPanels() {
    for (const leaf of this.app.workspace.getLeavesOfType(VIEW_TYPE_TODAY)) {
      if (leaf.view instanceof TodayPanelView) leaf.view.ctx.refresh();
    }
  }

  /**
   * The focus timer, its device-local storage, the status bar item (desktop only), the store's hooks for completing
   * and deleting the focused task, and the one-second tick
   */
  // @tg: implements:: [[openspec:focus-timer#Timer outside the view]]
  // @tg: implements:: [[openspec:focus-timer#Timer kept per device]]
  private setupFocusTimer() {
    const storage = deviceStorage(this.app, FOCUS_STORAGE_KEY);
    this.focus = new FocusTimer(
      this.store,
      () => this.settings,
      {
        load: () => storage.load(),
        save: (value: FocusState) => storage.save(value.session || value.pendingBreak || value.last || value.count.n ? JSON.parse(JSON.stringify(value)) : null),
      },
      defaultEffects(Platform.isMobile)
    );
    this.store.onClose = (task) => this.focus.onTaskClosed(task);
    this.store.onRemove = (ids) => this.focus.onTasksRemoved(ids);
    this.registerEvent(this.store.on("update", () => this.focus.followStore()));
    this.registerEvent(this.focus.on("away", () => this.showAway()));
    // The timer shares Quiet Tasks' one status bar item with today's progress (desktop only, see `updateStatusBar`)
    if (hostSupports("statusBar")) {
      this.focusStatusBar = new FocusStatusBar(this.focus, {
        enabled: () => this.settings.focusStatusBar !== false,
        open: () => void this.openFocusedTask(),
        showAway: () => this.showAway(),
      });
      this.registerEvent(this.focus.on("change", () => this.updateStatusBar()));
      this.registerEvent(this.focus.on("tick", () => this.updateStatusBar()));
    }
    this.registerInterval(window.setInterval(() => void this.focus.tick(), 1000));
  }

  /**
   * The calendar store with its access to the network (Obsidian's `requestUrl`), the vault, the cache files in the
   * plugin's folder and Obsidian's secret storage, and the refresh when the window becomes visible again
   */
  // @tg: implements:: [[openspec:calendar-events#Event cache]]
  // @tg: implements:: [[openspec:calendar-events#Refreshing feeds]]
  // @tg: implements:: [[openspec:calendar-events#Events on phones]] {confidence: partial}
  private setupCalendars() {
    const adapter = this.app.vault.adapter as unknown as {
      exists(p: string): Promise<boolean>;
      read(p: string): Promise<string>;
      write(p: string, data: string): Promise<void>;
      remove(p: string): Promise<void>;
      mkdir(p: string): Promise<void>;
    };
    const dir = normalizePath(`${this.manifest.dir ?? `${this.app.vault.configDir ?? ".obsidian"}/plugins/${this.manifest.id}`}/calendar-cache`);
    const file = (id: string) => `${dir}/${id}.json`;
    this.calendar = new CalendarStore({
      feeds: () => this.settings.calendarFeeds,
      fetch: async (url) => {
        // A refresh asks the server every time: Electron's HTTP cache would otherwise answer for a feed that sends
        // Last-Modified but no caching rules, also while the server is unreachable
        const res = await requestUrl({ url, method: "GET", throw: false, headers: { "Cache-Control": "no-cache" } });
        return { status: res.status, text: res.status < 400 ? res.text : "" };
      },
      readVaultFile: async (path) => {
        const f = this.app.vault.getAbstractFileByPath(normalizePath(path));
        return f instanceof TFile ? this.app.vault.read(f) : null;
      },
      cache: {
        read: async (id) => {
          if (!(await adapter.exists(file(id)))) return null;
          const v = JSON.parse(await adapter.read(file(id))) as CacheEntry;
          return v && typeof v.text === "string" ? v : null;
        },
        write: async (id, entry) => {
          if (!(await adapter.exists(dir))) await adapter.mkdir(dir);
          await adapter.write(file(id), JSON.stringify(entry));
        },
        remove: async (id) => {
          if (await adapter.exists(file(id))) await adapter.remove(file(id));
        },
      },
      secrets: () => this.secretStorage(),
    });
    // Back in the foreground (also the phone app): refresh when the last refresh is older than "Refresh interval"
    this.registerDomEvent(document, "visibilitychange", () => {
      if (document.visibilityState === "visible") this.refreshCalendarsIfDue(false);
    });
  }

  /** Obsidian's secret storage, from 1.11.4 on; null before */
  // @tg: implements:: [[openspec:calendar-events#Feed URLs as secrets]]
  secretStorage(): { get(name: string): string | null; set(name: string, value: string): void } | null {
    const storage = (this.app as unknown as { secretStorage?: { getSecret(id: string): string | null; setSecret(id: string, v: string): void } }).secretStorage;
    if (!requireApiVersion("1.11.4") || !storage) return null;
    return { get: (name) => storage.getSecret(name), set: (name, value) => storage.setSecret(name, value) };
  }

  /** Refresh the feeds when the last refresh is as old as "Refresh interval", if it is a time; with `viewOnly`, only while a Quiet Tasks view is open */
  // @tg: implements:: [[openspec:calendar-events#Refresh interval]]
  private refreshCalendarsIfDue(viewOnly: boolean) {
    const interval = refreshIntervalMs(this.settings.calendarRefreshInterval);
    if (!this.calendar || interval === null || this.calendar.refreshing || Date.now() - this.calendar.lastRefresh < interval) return;
    if (this.firstLoad === null || !this.settings.calendarFeeds.some((f) => f.enabled)) return;
    if (viewOnly && this.app.workspace.getLeavesOfType(VIEW_TYPE_QX).length === 0) return;
    void this.refreshCalendars(false);
  }

  /**
   * Refresh every enabled feed. A refresh the user asked for says that the calendars were refreshed or names the
   * feeds that failed; one in the background shows no notice.
   */
  // @tg: implements:: [[openspec:calendar-events#Refreshing feeds]]
  // @tg: implements:: [[openspec:calendar-events#Feed errors]]
  async refreshCalendars(manual: boolean): Promise<void> {
    if (!this.calendar) return;
    const failed = await this.calendar.refreshAll();
    this.settingTab?.refreshCalendarStatus();
    if (!manual) return;
    if (!this.settings.calendarFeeds.some((f) => f.enabled)) new Notice(tr("calendar.noFeeds"));
    else if (failed.length) new Notice(tr("calendar.refreshFailed", { names: failed.join(", ") }));
    else new Notice(tr("calendar.refreshed"));
  }

  /** Show the status bar item again after its setting changed */
  refreshFocusStatusBar() {
    this.updateStatusBar();
  }

  /** The "While you were away" dialog for the session waiting for it (once at a time) */
  showAway() {
    if (!this.focus.state.away || this.awayModal) return;
    const modal = new AwayModal(this.app, this.focus, () => this.settings.focusLength);
    const close = modal.onClose.bind(modal);
    modal.onClose = () => {
      close();
      if (this.awayModal === modal) this.awayModal = null;
    };
    this.awayModal = modal;
    modal.open();
  }

  /** Open the view with the focused task in the detail drawer */
  async openFocusedTask() {
    await this.activate();
    const id = this.focus.taskId;
    const view = this.app.workspace.getLeavesOfType(VIEW_TYPE_QX)[0]?.view;
    if (id && view instanceof QxView) view.ctx.selectedId = id;
  }

  /** The plugin's commands, with names in the interface language */
  private addCommands() {
    const add = (command: Command) => {
      this.commandIds.push(command.id);
      this.addCommand(command);
    };
    add({ id: "open", name: tr("command.openTaskPanel"), callback: () => void this.activate() });
    if (hostSupports("sidebars")) add({ id: "open-today-panel", name: tr("command.openTodayPanel"), callback: () => void this.openTodayPanel() });
    add({ id: "open-day", name: tr("command.openMyDay"), callback: () => void this.activate("day") });
    add({ id: "open-list", name: tr("command.openAllTasks"), callback: () => void this.activate("all") });
    add({ id: "open-quadrant", name: tr("command.openMatrix"), callback: () => void this.activate("matrix") });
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
          new AddTaskModal(this.app, this.store, { defaultList: this.store.lastAddList, onDone: (l) => (this.store.lastAddList = l) }).open();
        })();
      },
    });
    // Capture from notes: only in Markdown notes outside the task folder, "Add to Quiet Tasks" only in the editor
    // @tg: implements:: [[openspec:task-capture#Add to Quiet Tasks]]
    // @tg: implements:: [[openspec:commands#Commands and their ids]]
    // @tg: implements:: [[openspec:commands#Command availability]]
    if (hostSupports("noteEditor")) add({
      id: "capture-selection",
      name: tr("capture.addToQuietTasks"),
      checkCallback: (checking) => {
        const view = this.app.workspace.getActiveViewOfType(MarkdownView);
        if (!view || view.getMode() !== "source" || !canCaptureFrom(this, view.file)) return false;
        if (!checking) void captureSelection(this, view.editor, view.file);
        return true;
      },
    });
    // @tg: implements:: [[openspec:task-capture#Add task about this note]]
    // @tg: implements:: [[openspec:task-capture#Not offered in list files]]
    if (hostSupports("noteEditor")) add({
      id: "capture-note",
      name: tr("capture.addTaskAboutNote"),
      checkCallback: (checking) => {
        const file = this.app.workspace.getActiveViewOfType(MarkdownView)?.file;
        if (!canCaptureFrom(this, file)) return false;
        if (!checking) void captureNote(this, file);
        return true;
      },
    });
    // Offered only while "Write list figures to frontmatter" is on
    if (hostSupports("vaultFiles")) add({
      id: "update-list-figures",
      name: tr("command.updateListFigures"),
      checkCallback: (checking) => {
        if (!this.settings.listFiguresInFrontmatter) return false;
        if (!checking) void this.confirmUpdateListFigures();
        return true;
      },
    });
    if (hostSupports("bases")) add({
      id: "create-list-dashboard",
      name: tr("command.createListDashboard"),
      checkCallback: (checking) => {
        if (!this.settings.listFiguresInFrontmatter) return false;
        if (!checking) void this.promptListDashboard();
        return true;
      },
    });
    add({
      id: "copy-daily-report",
      name: tr("common.copyDailyReport"),
      callback: () => {
        void (async () => {
          await this.ensureTasksLoaded();
          await copyDailyReport(this.store);
        })();
      },
    });
    if (hostSupports("calendars")) add({ id: "refresh-calendars", name: tr("calendar.refreshCommand"), callback: () => void this.refreshCalendars(true) });
    // The commands added later: section, search and report commands, and those for the view and its selected task
    for (const command of obsidianCommands(this)) add(command);
  }

  /**
   * Ask whether to write the list figures to all list files, then write them and say how many files changed. `later`
   * names the button that declines ("Later" when the setting was just turned on, else "Cancel").
   */
  // @tg: implements:: [[openspec:list-figures#Figures in all lists]]
  async confirmUpdateListFigures(later = false) {
    await this.ensureTasksLoaded();
    const count = this.store.listsWithFiles().length;
    new ConfirmModal(this.app, {
      title: tr("command.updateListFigures"),
      message: tr("figures.writeConfirm", { count }),
      confirmText: tr(later ? "figures.writeNow" : "figures.update"),
      cancelText: later ? tr("figures.later") : undefined,
      onConfirm: async () => {
        const written = await this.store.updateAllListFigures();
        new Notice(written ? tr("figures.written", { count: written }) : tr("figures.upToDate"));
      },
    }).open();
  }

  /**
   * Ask whether to remove the list figures from all list files, then remove them and say how many files changed.
   * `keep` names the button that declines ("Keep" when the setting was just turned off, else "Cancel"); then a vault
   * without figures is not asked about.
   */
  // @tg: implements:: [[openspec:list-figures#Figures in all lists]]
  async confirmRemoveListFigures(keep = false) {
    await this.ensureTasksLoaded();
    if (keep && this.store.countListsWithFigures() === 0) return;
    const count = this.store.listsWithFiles().length;
    new ConfirmModal(this.app, {
      title: tr("settings.listFiguresRemove"),
      message: tr("figures.removeConfirm", { count }),
      confirmText: tr("figures.remove"),
      cancelText: keep ? tr("figures.keep") : undefined,
      danger: true,
      onConfirm: async () => {
        const removed = await this.store.removeAllListFigures();
        new Notice(removed ? tr("figures.removed", { count: removed }) : tr("figures.noneToRemove"));
      },
    }).open();
  }

  /** Ask for the path of the list dashboard (prefilled with `Lists.base` in the task folder), then create and open it */
  // @tg: implements:: [[openspec:list-figures#List dashboard]]
  promptListDashboard() {
    const folder = this.settings.folder;
    new TextPromptModal(this.app, {
      title: tr("dashboard.pathTitle"),
      placeholder: tr("dashboard.pathPlaceholder"),
      initial: isRootFolder(folder) ? "Lists.base" : `${folder}/Lists.base`,
      confirmText: tr("dashboard.create"),
      onSubmit: async (value) => {
        const path = dashboardPath(value);
        const { created } = await createListDashboard(this.app, path, folder);
        if (!created) new Notice(tr("dashboard.exists", { name: lastSegment(path) }));
      },
    }).open();
  }

  /**
   * Show the interface in the language the "Language" setting chooses, at once: the commands, the ribbon button's
   * tooltip, open Quiet Tasks views and the settings tab (which re-renders itself) get their texts again.
   */
  // @tg: implements:: [[openspec:localization#Language setting]]
  // @tg: implements:: [[decisions#Plugin language applies at once]]
  async setLanguage(choice: LanguageChoice) {
    this.settings.language = choice;
    await this.saveSettings();
    const before = lang();
    applyLanguage(choice);
    if (lang() !== before) await this.relocalize();
  }

  /** Give the commands, the ribbon button's tooltip and open Quiet Tasks views their texts again after the interface language changed */
  private async relocalize() {
    for (const id of this.commandIds.splice(0)) this.removeCommand(id);
    this.addCommands();
    this.ribbonEl?.setAttribute("aria-label", tr("command.openTaskPanel"));
    for (const leaf of this.app.workspace.getLeavesOfType(VIEW_TYPE_QX)) {
      if (leaf.view instanceof QxView) await leaf.view.remount();
    }
    for (const leaf of this.app.workspace.getLeavesOfType(VIEW_TYPE_TODAY)) {
      if (leaf.view instanceof TodayPanelView) await leaf.view.remount();
    }
    this.updateStatusBar();
  }

  /** A button of a usage hint that does what the hint is about */
  // @tg: implements:: [[openspec:usage-hints#Keys while typing hint]]
  // @tg: implements:: [[openspec:usage-hints#Auto-postpone hint]]
  private runHintAction(action: HintAction) {
    switch (action) {
      case "enable-tab-indents":
        this.settings.tabIndents = "on";
        // Closes the card: its feature is known now
        this.hints.events.trigger("keys.tabIndents", { on: true });
        void this.saveSettings();
        this.settingTab?.refreshIfShown();
        new Notice(tr("hints.tabIndentsOn"));
        break;
      case "enable-auto-postpone":
      case "disable-auto-postpone": {
        // As in the settings: overdue tasks move the next time automatic postponing runs, not right away
        const on = action === "enable-auto-postpone";
        this.settings.autoPostpone = on;
        this.hints.events.trigger("autoPostpone.changed", { on });
        void this.saveSettings();
        this.settingTab?.refreshIfShown();
      }
    }
  }

  /**
   * Read data.json into `this.settings`, fill in defaults and initial values, and hand the settings that live in module
   * state (interface language, field names, emoji, quick-add languages) to their modules. A missing or unreadable file
   * counts as empty unless `keepOnError` is set, which keeps the current settings instead. Returns whether initial values
   * were picked for settings without a saved value (they still need saving), or null if there were no settings to read and
   * the current ones were kept.
   */
  protected async loadSettings(keepOnError = false): Promise<boolean | null> {
    let loaded: Partial<QxSettings> = {};
    try {
      const raw: unknown = await this.loadData();
      if (raw && typeof raw === "object") {
        Object.assign(loaded, raw);
      } else if (keepOnError) {
        // Obsidian does not throw for an empty or half-written file: it logs the error and returns undefined
        console.error("[Quiet Tasks] The changed data.json holds no settings, keeping the current ones");
        return null;
      }
    } catch (e) {
      if (keepOnError) {
        console.error("[Quiet Tasks] Failed to parse the changed data.json, keeping the current settings:", e);
        return null;
      }
      console.error("[Quiet Tasks] Failed to parse data.json, falling back to defaults:", e);
      loaded = {};
    }

    // Before anything is translated, including the defaults below: the interface language the settings choose
    const language = toLanguageChoice(loaded.language);
    applyLanguage(language);
    const settings: QxSettings = Object.assign({}, DEFAULT_SETTINGS, loaded);
    settings.language = language;
    settings.hideDoneByView = Object.assign({}, DEFAULT_SETTINGS.hideDoneByView, loaded.hideDoneByView || {});
    settings.collapsedRailGroups = Object.assign({}, DEFAULT_SETTINGS.collapsedRailGroups, loaded.collapsedRailGroups || {});
    settings.listColors = Object.assign({}, loaded.listColors || {});
    settings.listIcons = Object.assign({}, loaded.listIcons || {});
    settings.listLayouts = Object.assign({}, loaded.listLayouts || {});
    settings.pinnedLists = Array.isArray(loaded.pinnedLists) ? [...loaded.pinnedLists] : [];
    settings.pinnedTags = Array.isArray(loaded.pinnedTags) ? [...loaded.pinnedTags] : [];
    // Some of these were toggles before they could be limited to desktop or mobile devices
    settings.batchClickSelectsOnly = toPlatformChoice(loaded.batchClickSelectsOnly, DEFAULT_SETTINGS.batchClickSelectsOnly);
    settings.batchSelectionScope = loaded.batchSelectionScope === "global" ? "global" : "view";
    settings.checkingAnimation = toPlatformChoice(loaded.checkingAnimation, DEFAULT_SETTINGS.checkingAnimation);
    settings.stableSuggestPopups = toPlatformChoice(loaded.stableSuggestPopups, DEFAULT_SETTINGS.stableSuggestPopups);
    settings.dropRightHalfNests = toPlatformChoice(loaded.dropRightHalfNests, DEFAULT_SETTINGS.dropRightHalfNests);
    settings.tabIndents = toPlatformChoice(loaded.tabIndents, DEFAULT_SETTINGS.tabIndents);
    settings.doubleClickEditsTitle = toPlatformChoice(loaded.doubleClickEditsTitle, DEFAULT_SETTINGS.doubleClickEditsTitle);
    settings.doubleClickOpensDetails = toPlatformChoice(loaded.doubleClickOpensDetails, DEFAULT_SETTINGS.doubleClickOpensDetails);
    settings.newTaskDateChips = toDateChips(loaded.newTaskDateChips, DEFAULT_NEW_TASK_DATE_CHIPS);
    settings.detailDateChips = toDateChips(loaded.detailDateChips, DEFAULT_DETAIL_DATE_CHIPS);

    settings.fieldNames = Object.assign({}, loaded.fieldNames || DEFAULT_SETTINGS.fieldNames);
    settings.taskStatuses = normalizeTaskStatuses(loaded.taskStatuses);
    settings.goalNames = Object.assign({}, loaded.goalNames || DEFAULT_SETTINGS.goalNames);
    settings.goalNeglectDays = validNeglectDays(loaded.goalNeglectDays);
    settings.deadlineWarnDays = validDeadlineWarnDays(loaded.deadlineWarnDays);
    settings.showDeadlineOnly = loaded.showDeadlineOnly === true;
    settings.emojiFields = toEmojiChoices(loaded.emojiFields);
    settings.sidebarHidden = loaded.sidebarHidden === true;
    settings.groupTasks = toTaskGrouping(loaded.groupTasks);
    settings.groupingRules = Array.isArray(loaded.groupingRules)
      ? loaded.groupingRules.filter((r) => r && typeof r === "object").map((r) => ({ enabled: r.enabled !== false, header: String(r.header ?? ""), match: String(r.match ?? "") }))
      : [];
    settings.hiddenTags = toHiddenTags(loaded.hiddenTags);
    settings.contexts = normalizeContexts(loaded.contexts);
    settings.activeContext = validChoice(loaded.activeContext, settings.contexts);
    settings.contextSort = validContextSort(loaded.contextSort);
    // Names saved by earlier versions are read as their new names; written with the next save of the settings
    settings.defaultSection = toSectionName(loaded.defaultSection) ?? DEFAULT_SETTINGS.defaultSection;
    settings.weekStartsOn = toWeekday(loaded.weekStartsOn);
    settings.listSort = validSort(MANUAL_SORTS, loaded.listSort, DEFAULT_SETTINGS.listSort);
    settings.tagSort = validSort(TAG_SORTS, loaded.tagSort, DEFAULT_SETTINGS.tagSort);
    settings.quickAddLanguages = [...(loaded.quickAddLanguages || DEFAULT_SETTINGS.quickAddLanguages)];
    settings.statusBarProgress = loaded.statusBarProgress !== false;
    settings.statusBarClick = STATUS_BAR_CLICKS.includes(loaded.statusBarClick as StatusBarClick) ? loaded.statusBarClick! : DEFAULT_SETTINGS.statusBarClick;
    settings.todayPanelDaySpan = [1, 3, 7].includes(loaded.todayPanelDaySpan as number) ? loaded.todayPanelDaySpan! : DEFAULT_SETTINGS.todayPanelDaySpan;
    settings.hints = normalizeHintSettings(loaded.hints);
    settings.focusMode = loaded.focusMode === "stopwatch" ? "stopwatch" : "countdown";
    for (const key of Object.keys(FOCUS_RANGES) as (keyof typeof FOCUS_RANGES)[]) {
      const [min, max] = FOCUS_RANGES[key];
      const v = Number(loaded[key]);
      settings[key] = Number.isInteger(v) && v >= min && v <= max ? v : DEFAULT_SETTINGS[key];
    }
    for (const key of ["autoStartBreaks", "focusSound", "focusNotification", "focusStatusBar"] as const) settings[key] = loaded[key] !== false;
    settings.calendarRefreshInterval = toCalendarRefreshInterval(loaded.calendarRefreshInterval);
    settings.addFromLinksWithoutAsking = loaded.addFromLinksWithoutAsking === true;
    settings.replaceSelectionWithLink = loaded.replaceSelectionWithLink === true;
    settings.dialogs = toDialogAnswers(loaded.dialogs);
    if (typeof loaded.focusLogFile === "string" && loaded.focusLogFile.trim()) settings.focusLogFile = normalizePath(loaded.focusLogFile);
    settings.whatNowManualOrder = toManualOrder(loaded.whatNowManualOrder);
    settings.durationTags = toDurationTags(loaded.durationTags);
    settings.whatNowSkips = validSkips(loaded.whatNowSkips, today());
    settings.showDayComplete = loaded.showDayComplete !== false;
    settings.restDays = toRestDays(loaded.restDays);
    settings.allowMissedDay = loaded.allowMissedDay === true;
    settings.dayOffTag = typeof loaded.dayOffTag === "string" && isValidTag(loaded.dayOffTag.replace(/^#/, "")) ? loaded.dayOffTag.replace(/^#/, "") : "";
    settings.streakReminder = loaded.streakReminder !== false;
    settings.dailyGoal = toDailyGoal(loaded.dailyGoal);
    settings.keepDeletedTasks = toRetention(loaded.keepDeletedTasks);
    settings.keepActivityLog = toRetention(loaded.keepActivityLog);
    settings.deletedTasksFile = typeof loaded.deletedTasksFile === "string" ? normalizeFilePath(loaded.deletedTasksFile) : "";
    settings.activityLogFile = typeof loaded.activityLogFile === "string" ? normalizeFilePath(loaded.activityLogFile) : "";
    settings.calendarFeeds = normalizeFeeds(loaded.calendarFeeds);
    settings.storeFeedUrlsAsSecrets = loaded.storeFeedUrlsAsSecrets === true;
    settings.settingsBackups = toBackupCount(loaded.settingsBackups);
    settings.showEvents = loaded.showEvents !== false;

    // First launch: determine default folders and field names from the current UI language; later changes of the Obsidian language won't change them
    const initial = await resolveInitialSettings(loaded, (p) => this.app.vault.adapter.exists(p));
    Object.assign(settings, initial);
    if (!DAY_EMOJIS.includes(settings.dayEmoji)) settings.dayEmoji = DEFAULT_SETTINGS.dayEmoji;
    if (!SUBTASK_INDENTS.includes(settings.subtaskIndent)) settings.subtaskIndent = DEFAULT_SETTINGS.subtaskIndent;

    this.settings = settings;
    setFieldNames(settings.fieldNames);
    setTaskStatuses(settings.taskStatuses);
    setEmojiFields(settings.emojiFields);
    setInsertSpaceAfterDateEmoji(settings.insertSpaceAfterDateEmoji);
    setDayEmoji(settings.dayEmoji);
    setSubtaskIndent(settings.subtaskIndent);
    setEditorUsesTabs(() => readUseTab(this.app));
    setQuickAddLanguages(settings.quickAddLanguages);
    setStableSuggestPopups(settings.stableSuggestPopups);
    return Object.keys(initial).length > 0;
  }

  /**
   * Obsidian calls this when data.json was changed outside the plugin, e.g. by a sync service or another device.
   * Load the new settings, re-read the task lists if a setting that affects reading them changed, and show the
   * new values in the open view and the settings tab.
   */
  // @tg: implements:: [[openspec:settings#Settings changed outside the plugin]]
  async onExternalSettingsChange() {
    const prev = this.settings;
    const langBefore = lang();
    const result = await this.loadSettings(true);
    if (result === null) return;
    const next = this.settings;
    const changed = (key: keyof QxSettings) => JSON.stringify(prev[key]) !== JSON.stringify(next[key]);
    const folderChanged = changed("folder");
    const reread =
      folderChanged ||
      changed("memoFolder") ||
      changed("goalFolder") ||
      changed("templateFolder") ||
      changed("templateTaskFolderName") ||
      changed("templateListFolderName") ||
      changed("goalNames") ||
      changed("fieldNames") ||
      changed("taskStatuses") ||
      changed("emojiFields") ||
      changed("dayEmoji");
    // Before the first load of the lists nothing has been read with the old settings yet
    if (reread && this.firstLoad !== null) {
      await this.ensureTasksLoaded();
      await this.store.load();
    }
    if (lang() !== langBefore) await this.relocalize();
    this.store.trigger("update");
    this.settingTab?.refreshIfShown();
    if (folderChanged && this.firstLoad !== null) await this.autoPostpone();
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
    // The skips of "What now?" are forgotten with the day they were made on
    // @tg: implements:: [[openspec:what-now#Skips are remembered]] {reviewed: "fp:abd58840c1ea"}
    if (this.settings.whatNowSkips.day !== cur) {
      const had = this.settings.whatNowSkips.skips.length > 0;
      this.settings.whatNowSkips = { day: cur, skips: [] };
      if (had) await this.saveSettings();
    }
    await this.ensureTasksLoaded();
    this.store.trigger("day-change", prev, cur);
    await this.autoPostpone();
  }

  /**
   * Rebuild open Quiet Tasks views that were made by an earlier instance of the plugin (a view that outlived disabling and
   * enabling the plugin), so that the view, the commands and the API work on one store and one settings object
   */
  // @tg: implements:: [[openspec:plugin-api#Shared state with the view]]
  private async adoptOpenViews() {
    for (const leaf of this.app.workspace.getLeavesOfType(VIEW_TYPE_QX)) {
      const view = leaf.view as { ctx?: { store?: unknown } } | null;
      if (view instanceof QxView && view.ctx.store === this.store) continue;
      const active = this.app.workspace.activeLeaf === leaf;
      await leaf.setViewState({ type: "empty" });
      await leaf.setViewState({ type: VIEW_TYPE_QX, active });
    }
  }

  onunload() {
    this.hints?.dispose();
    if (activeHints() === this.hints) setActiveHints(null);
    this.externalApps?.dispose();
    this.externalApps = null;
    if (this.subPlugins && extensions() === this.subPlugins.extensions) setActiveExtensions(null);
    this.subPlugins?.dispose();
    this.subPlugins = null;
    this.apiHandle?.dispose();
    this.apiHandle = null;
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

  /**
   * Open Obsidian's settings window on this plugin's tab, or on the page of the tab with the id `page`. `app.setting` is
   * not part of the public API; an Obsidian with settings pages but without `openPagePath` shows the tab's main page
   */
  // @tg: implements:: [[openspec:main-view#Header mode menus]]
  openSettings(page?: string) {
    const setting = (this.app as unknown as { setting?: { open(): void; openTabById(id: string): unknown; openPagePath?(id: string, path: string[]): unknown } }).setting;
    if (!setting) return;
    setting.open();
    if (page && setting.openPagePath) {
      setting.openPagePath(this.manifest.id, [page]);
      return;
    }
    setting.openTabById(this.manifest.id);
    if (page) this.settingTab?.showCompatPage(page);
  }

  /**
   * Open the view (see `activate`) and show a section, the section of a list, or a task: its list's section with the
   * task selected in the detail drawer and its parent tasks expanded. Resolves once the view shows it
   */
  // @tg: implements:: [[openspec:plugin-api#Opening the view from a script]] {reviewed: "fp:e8a050f06411"}
  // @tg: implements:: [[openspec:obsidian-links#Opening from a link]]
  async showInView(target: { section?: Section; list?: string; taskId?: string; tag?: string }) {
    const view = await this.activate(target.section);
    if (!view) return;
    if (target.list !== undefined) view.ctx.showList(target.list);
    if (target.taskId !== undefined) view.ctx.showTask(target.taskId);
    if (target.tag !== undefined) view.ctx.activeTag = target.tag;
    view.ctx.render();
  }

  /** Open the view (see `activate`) at a task's row in its list and highlight it for a moment */
  // @tg: implements:: [[openspec:inline-add-row#Notice for a task the board does not show]]
  private async showTaskInList(id: string) {
    const view = this.store.find(id) && (await this.activate());
    if (view) await view.ctx.revealInList(id);
  }

  /** Open the Quiet Tasks view, or reveal the open one, make it the active, focused tab and show `section`; resolves to the view */
  // @tg: implements:: [[openspec:main-view#Opening the view]]
  async activate(section?: Section): Promise<QxView | null> {
    const { workspace } = this.app;
    let leaf: WorkspaceLeaf | null = null;
    const leaves = workspace.getLeavesOfType(VIEW_TYPE_QX);
    if (leaves.length) {
      leaf = leaves[0];
    } else {
      leaf = workspace.getLeaf("tab");
      await leaf.setViewState({ type: VIEW_TYPE_QX, active: true });
    }
    await workspace.revealLeaf(leaf);
    // revealLeaf only brings the tab to the front; the active tab is still the previous one (e.g. a note):
    // pressing Escape then makes Obsidian switch back to that tab. Make this view active and focus it
    workspace.setActiveLeaf(leaf, { focus: true });
    if (!(leaf.view instanceof QxView)) return null;
    if (section) leaf.view.setSection(section);
    return leaf.view;
  }

  /**
   * Open the Today panel in the right sidebar, or reveal it where it is (only one exists); the Quiet Tasks view is left as
   * it is. On phones the right sidebar is Obsidian's right drawer.
   */
  // @tg: implements:: [[openspec:today-panel#Opening the Today panel]]
  // @tg: implements:: [[openspec:today-panel#Today panel on phones]]
  async openTodayPanel() {
    const { workspace } = this.app;
    let leaf: WorkspaceLeaf | null = workspace.getLeavesOfType(VIEW_TYPE_TODAY)[0] ?? null;
    if (!leaf) {
      leaf = workspace.getRightLeaf(false);
      if (!leaf) return;
      await leaf.setViewState({ type: VIEW_TYPE_TODAY, active: true });
    }
    await workspace.revealLeaf(leaf);
  }

  /** What a click on the status bar item opens, as the setting chooses */
  // @tg: implements:: [[openspec:status-bar#Clicking the status bar item]] {reviewed: "fp:41fccc3cacd9"}
  private onStatusBarClick() {
    if (this.focusStatusBar?.text()) this.focusStatusBar.click();
    else if (this.settings.statusBarClick === "day" || !hostSupports("sidebars")) void this.activate("day");
    else void this.openTodayPanel();
  }

  /**
   * Show today's progress in the status bar item, add it when the setting is turned on, or hide it on a day without
   * tasks. Phones have no status bar.
   */
  // @tg: implements:: [[openspec:status-bar#Today's progress in the status bar]]
  // @tg: implements:: [[openspec:status-bar#Status bar item stays up to date]]
  // @tg: implements:: [[decisions#Status bar item with a chosen click action]]
  // @tg: implements:: [[openspec:focus-timer#Status bar item]] {confidence: partial}
  updateStatusBar() {
    if (!hostSupports("statusBar")) return;
    // While a focus session or break exists the item shows the timer in place of today's progress
    const focusText = this.focusStatusBar?.text() ?? "";
    if (Platform.isMobile || (!focusText && (this.settings.statusBarProgress === false || this.firstLoad === null))) {
      this.removeStatusBar();
      return;
    }
    if (!this.statusBarEl) {
      const el = this.addStatusBarItem();
      el.addClass("qx-status-bar", "mod-clickable");
      el.setAttribute("role", "button");
      el.tabIndex = 0;
      el.addEventListener("click", () => this.onStatusBarClick());
      el.addEventListener("contextmenu", (ev: MouseEvent) => {
        if (!this.focusStatusBar?.text()) return;
        ev.preventDefault();
        this.focusStatusBar.menu().showAtMouseEvent(ev);
      });
      el.addEventListener("keydown", (ev: KeyboardEvent) => {
        if (ev.key !== "Enter" && ev.key !== " ") return;
        ev.preventDefault();
        this.onStatusBarClick();
      });
      this.statusBarEl = el;
    }
    this.statusBarEl.toggleClass("qx-status-focus", !!focusText);
    if (focusText) {
      this.statusBarEl.toggleClass("is-hidden", false);
      this.statusBarEl.style.display = "";
      if (this.statusBarEl.textContent !== focusText) this.statusBarEl.setText(focusText);
      setTooltip(this.statusBarEl, tr("focus.statusBarTooltip"), { placement: "top" });
      return;
    }
    const now = fmtTime(new Date());
    const summary = todaySummary(this.store.lists, this.settings, today(), now, (t) => this.store.deps.isActionable(t));
    const text = statusBarText(summary);
    this.statusBarEl.toggleClass("is-hidden", text === null);
    this.statusBarEl.style.display = text === null ? "none" : "";
    this.statusBarEl.setText(text ?? "");
    setTooltip(this.statusBarEl, summary.tooltip, { placement: "top" });
  }

  private removeStatusBar() {
    this.statusBarEl?.remove();
    this.statusBarEl = null;
  }

  async saveSettings() {
    await this.saveData(this.settings);
    // The status bar item and the Today panel follow the settings saved from the view or the settings tab at once
    this.updateStatusBar();
    this.refreshTodayPanels();
    this.externalApps?.settingsChanged();
    await this.backups.update(this.settings, this.settings.settingsBackups);
  }
}
