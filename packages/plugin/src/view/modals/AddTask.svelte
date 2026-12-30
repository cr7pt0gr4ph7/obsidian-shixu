<script lang="ts" module>
  import { completedBox, isOpenStatus, openBox, type TaskStatus } from "#obsidian-plugin/statuses";
  import type { QuickAddPart } from "@quiet-tasks/task-parser/quickAdd/parts";
  export interface AddTaskOptions {
    /** The dialog's heading in place of "New task", e.g. "New task from selection" */
    heading?: string;
    dateStr?: string;
    startDateStr?: string;
    timeStr?: string;
    repeat?: string;
    important?: boolean;
    urgent?: boolean;
    defaultList?: string | null;
    /** `defaultList` may not exist yet: it is chosen all the same, and created with the task */
    createDefaultList?: boolean;
    defaultTag?: string | null;
    /** Goals chosen at first */
    goals?: Goal[];
    /** Initial title, e.g. the text of an "Add task" field handed over to the dialog */
    title?: string;
    /** `title` was not written as a task (e.g. the subject of a mail): it is taken literally until the user edits it */
    literalTitle?: boolean;
    /** What the title says that is switched off at first, from an "Add task" field handed over to the dialog */
    partsOff?: Iterable<QuickAddPart>;
    /** Opened where tasks have no date ("Unscheduled"): the list's default date is not filled in */
    noDate?: boolean;
    onDone?: (listName: string) => void;
    /** Initial note lines (e.g. the other lines of captured text) */
    note?: string[];
    /** Initial tags (without `#`), after the context's tag */
    tags?: string[];
    deadlineStr?: string | null;
    /** Links of the new task, shown below the title with an `x` that leaves each out (e.g. the source link of captured text) */
    links?: { type: TaskLinkType; target: string }[];
    /** Attributes of a captured task line that the dialog has no field for */
    extra?: AddTaskDefaults["extra"];
    /** Captured from a checked line: "Create as done" is the main button and Enter creates the task as done */
    done?: boolean;
    /** The status of the task created (not as done): a box that counts as open */
    status?: TaskStatus;
    /** The completion date of a task created as done (default: its date, else today) */
    completedAt?: string | null;
    /** Show "Replace selection with link", checked as `checked`; `remember` saves the choice when a task is created */
    replaceSelection?: { checked: boolean; remember: (checked: boolean) => void | Promise<void> };
    /** Called with each task created, after it is written; `replace`: "Replace selection with link" was checked */
    onTaskCreated?: (created: { list: string; id: string; replace: boolean }) => void | Promise<void>;
    /** Called when the dialog was closed, whether it created a task or not */
    onClosed?: () => void;
    /** A task template applied when the dialog opens ("New task from template…") */
    template?: TaskTemplate;
  }
</script>

<script lang="ts">
  // Content of the "New task" modal: title with smart-parse preview, note, subtasks, dates, priority, list, repeat and tags
  import { Notice, type App } from "obsidian";
  import { SvelteSet } from "svelte/reactivity";
  import { tr } from "@quiet-tasks/i18n";
  import { diffDays, parseDateOrToday, today } from "@quiet-tasks/utilities/dates";
  import { humanRepeat } from "@quiet-tasks/task-views/dateLabels";
import { dateChipDate, dateChipLabel } from "#obsidian-plugin/dateChips";
  import type { AddTaskDefaults } from "@quiet-tasks/task-store/store";
  import type { TaskStore } from "#obsidian-plugin/store";
  import { listColorClass, listColorVar } from "@quiet-tasks/task-store/lists/appearance";
  import { describeLink } from "@quiet-tasks/task-parser/text/links";
  import { type TaskLinkType } from "@quiet-tasks/task-parser/taskLinks";
  import { LINK_TYPES } from "#obsidian-plugin/features/links/linkTypes";
  import { mergeTags } from "@quiet-tasks/task-parser/text/tags";
  import { resolveDefaultDate } from "@quiet-tasks/task-store/lists/defaults";
  import { icon, tooltip } from "@quiet-tasks/ui-controls/attach";
  import Checkbox from "@quiet-tasks/ui-controls/Checkbox.svelte";
  import IconButton from "@quiet-tasks/ui-controls/IconButton.svelte";
  import { autoSize } from "@quiet-tasks/ui-controls/autoSize";
  import ColCount from "#obsidian-plugin/view/ColCount.svelte";
  import CollapseToggle from "@quiet-tasks/ui-controls/CollapseToggle.svelte";
  import PillGroup from "@quiet-tasks/ui-controls/PillGroup.svelte";
  import { moveInArray, sortable } from "@quiet-tasks/ui-controls/sortable";
  import SmartPreview from "#obsidian-plugin/view/controls/SmartPreview.svelte";
  import { isImeEvent } from "@quiet-tasks/ui-controls/ime";
  import { withShortcut } from "@quiet-tasks/ui-obsidian/shortcuts";
  import { ListSuggest } from "#obsidian-plugin/view/suggest/list";
  import { TagSuggest } from "#obsidian-plugin/view/suggest/tag";
  import { hintEvents } from "#obsidian-plugin/features/hints/index";
  import HintHost from "#obsidian-plugin/view/hints/HintHost.svelte";
  import type { Goal } from "@quiet-tasks/task-store/goals";
  import GoalPicker from "#obsidian-plugin/view/controls/GoalPicker.svelte";
  import { chosenGoalChips } from "#obsidian-plugin/view/goalChips";
  import { listTitle } from "@quiet-tasks/task-store/lists/folders";
  import type { TaskNode } from "@quiet-tasks/task-parser/model";
  import { DATE_KEYS, taskTemplates, templateDay, useTemplateTask, type TaskTemplate, type TemplateUse } from "@quiet-tasks/task-templates/templates";
  import { fillPlaceholders, placeholderDate, placeholderTime } from "@quiet-tasks/task-templates/placeholders";
  import { placeholderProblems } from "#obsidian-plugin/view/templates";
  import { TemplateSuggest } from "#obsidian-plugin/view/suggest/template";
  import { suggester } from "@quiet-tasks/ui-obsidian/suggest/picker";
  import { priorityOptions, repeatOptions } from "#obsidian-plugin/view/task/fields";

  // @tg: implements:: [[openspec:new-task-dialog#Dialog fields]] {reviewed: "fp:308301b7750b"}
  // @tg: implements:: [[openspec:new-task-dialog#Presets from the context]] {reviewed: "fp:308301b7750b"}
  // @tg: implements:: [[openspec:new-task-dialog#List defaults in the dialog]] {reviewed: "fp:308301b7750b"}
  let {
    app,
    store,
    opts,
    modalEl,
    close,
    onCreated,
  }: {
    app: App;
    store: TaskStore;
    opts: AddTaskOptions;
    modalEl: HTMLElement;
    close: () => void;
    /** Called after each task created in this opening of the dialog */
    onCreated?: () => void;
  } = $props();

  // The options only give the initial values
  // svelte-ignore state_referenced_locally
  const initial = opts;

  let title = $state(initial.title ?? "");
  /** The chips of the title that are switched off, until a task is created */
  const partsOff = new SvelteSet<QuickAddPart>(initial.partsOff);
  // @tg: implements:: [[openspec:external-apps#Capturing from an app]]
  const literal = $derived(!!initial.literalTitle && title === initial.title);
  let note = $state((initial.note ?? []).join("\n"));

  // ---------- Links (e.g. the source link of captured text) ----------

  // @tg: implements:: [[openspec:task-capture#Source link]] {reviewed: "fp:308301b7750b"}
  let links = $state((initial.links ?? []).map((l) => ({ ...l })));

  // ---------- Replace selection with link ----------

  // @tg: implements:: [[openspec:task-capture#Replace selection with link]]
  let replaceSelection = $state(!!initial.replaceSelection?.checked);
  /** Captured from a checked line: "Create as done" is the main button */
  // @tg: implements:: [[openspec:task-capture#Text taken from the note]] {reviewed: "fp:308301b7750b"}
  const presetDone = !!initial.done;
  let titleEl: HTMLInputElement | undefined = $state();
  let tagEl: HTMLInputElement | undefined = $state();
  let listEl: HTMLInputElement | undefined = $state();

  // ---------- Subtasks ----------

  // Subtasks are kept here until the task is created, then written together with it
  // A subtask from a template carries its node (attributes, note and subtasks), which is not shown
  let subs: { key: number; title: string; done: boolean; node?: TaskNode }[] = $state([]);
  let nextSubKey = 0;
  let subAddEl: HTMLInputElement | undefined = $state();
  // Text in the subtask input, kept while the section is collapsed and the input is gone
  let subDraft = $state("");
  // The dialog opens without subtasks, so the section starts collapsed
  // @tg: implements:: [[openspec:new-task-dialog#Collapsible subtasks section]] {reviewed: "fp:308301b7750b"}
  let subsCollapsed = $state(true);

  // @tg: implements:: [[openspec:new-task-dialog#Subtasks in the dialog]] {reviewed: "fp:308301b7750b"}
  function onAddSubKey(ev: KeyboardEvent) {
    if (isImeEvent(ev) || ev.key !== "Enter" || ev.ctrlKey || ev.metaKey) return;
    ev.preventDefault();
    const v = (ev.currentTarget as HTMLInputElement).value.trim();
    if (!v) return;
    subs.push({ key: nextSubKey++, title: v, done: false });
    (ev.currentTarget as HTMLInputElement).value = "";
    subDraft = "";
  }

  function onSubTitleChange(ev: Event, i: number) {
    const el = ev.currentTarget as HTMLInputElement;
    if (el.value.trim()) subs[i].title = el.value.trim();
    else el.value = subs[i].title;
  }

  // @tg: implements:: [[openspec:new-task-dialog#Subtasks in the dialog]]
  const reorderSubs = sortable((key, targetKey, after) => {
    moveInArray(subs, (x) => String(x.key), key, targetKey, after);
  });

  function removeSub(i: number) {
    subs.splice(i, 1);
    subAddEl?.focus();
  }

  // ---------- Dates ----------

  const nowStr = today();
  const nowDate = parseDateOrToday(nowStr);
  // svelte-ignore state_referenced_locally
  const datePresets = store.getSettings().newTaskDateChips.map((c) => ({ label: dateChipLabel(c), val: dateChipDate(c, nowDate) ?? "" }));
  // svelte-ignore state_referenced_locally
  let listName = $state(initial.defaultList && (initial.createDefaultList || store.list(initial.defaultList)) ? initial.defaultList : store.lists[0]?.name || "");

  // ---------- Defaults of the list ----------

  // The chosen list's defaults are filled into the date and tags fields like any other value. What was filled in from a
  // list is remembered, so that choosing another list takes it out again if the user left it as it was.
  /** The date filled in from the list's default date, while it is unchanged */
  let filledDate: string | null = null;
  /** The tags (without `#`) filled in from the list's default tags */
  let filledTags: string[] = [];

  const tagKey = (token: string) => token.replace(/^#+/, "").toLowerCase();
  const tokensOf = (text: string) => text.split(/[\s,，]+/).filter((x) => tagKey(x));

  /** The list's default tags that `text` doesn't have yet (ignoring case) */
  function missingDefaultTags(name: string, text: string): string[] {
    const present = tokensOf(text).map(tagKey);
    return mergeTags(present, store.listDefaults(name).tags).slice(present.length);
  }

  /** The list's default date as a calendar date, or "" (none, or opened in "Unscheduled") */
  function defaultDueOf(name: string): string {
    const date = store.listDefaults(name).date;
    return date && !initial.noDate ? resolveDefaultDate(date, today()) : "";
  }

  // svelte-ignore state_referenced_locally
  const initialTagText = (() => {
    const context = [initial.defaultTag, ...(initial.tags ?? [])]
      .filter((t): t is string => !!t)
      .filter((t, i, all) => all.findIndex((x) => x.toLowerCase() === t.toLowerCase()) === i)
      .map((t) => `#${t}`)
      .join(" ");
    filledTags = missingDefaultTags(listName, context);
    return [context, ...filledTags.map((t) => `#${t}`)].filter(Boolean).join(" ");
  })();
  // svelte-ignore state_referenced_locally
  const initialDue = initial.dateStr ?? defaultDueOf(listName);
  if (!initial.dateStr && initialDue) filledDate = initialDue;

  /** Choose another list: take out what the previous list filled in and left unchanged, then fill in the new list's defaults */
  function chooseList(name: string) {
    if (name === listName) return;
    listName = name;
    if (filledDate && due === filledDate) due = "";
    filledDate = null;
    if (!due) {
      due = defaultDueOf(name);
      if (due) filledDate = due;
    }
    if (tagEl) {
      const drop = new Set(filledTags.map((t) => t.toLowerCase()));
      const kept = tokensOf(tagEl.value).filter((x) => !drop.has(tagKey(x)));
      filledTags = missingDefaultTags(name, kept.join(" "));
      tagEl.value = [...kept, ...filledTags.map((t) => `#${t}`)].join(" ");
    }
  }

  let due = $state(initialDue);
  let start = $state(initial.startDateStr ?? "");
  let time = $state(initial.timeStr || "");
  // The date presets don't change the deadline
  // @tg: implements:: [[openspec:new-task-dialog#Deadline in the dialog]] {reviewed: "fp:308301b7750b"}
  let deadline = $state(initial.deadlineStr ?? "");
  const spanDays = $derived(start && due && start < due ? diffDays(start, due) + 1 : 0);

  // Two chips can mean the same day (on a Thursday, "In 2 days" and "Weekend"): the one picked last is shown as selected
  let pickedPreset = $state(-1);
  const selectedPreset = $derived.by(() => {
    if (start) return -1;
    return datePresets[pickedPreset]?.val === due ? pickedPreset : datePresets.findIndex((p) => p.val === due);
  });

  // @tg: implements:: [[openspec:new-task-dialog#Date presets and inputs]] {reviewed: "fp:8be926af6add"}
  function pickPreset(i: number) {
    pickedPreset = i;
    due = datePresets[i].val;
    if (!due) start = "";
  }

  function onStartChange(ev: Event) {
    start = (ev.currentTarget as HTMLInputElement).value;
    if (start && !due) due = start;
  }

  // ---------- Priority ----------

  const PRIORITIES = priorityOptions();
  let important = $state(!!initial.important);
  let urgent = $state(!!initial.urgent);

  // ---------- List, repeat, tags ----------

  // A captured task line may have another rule, which is offered as well
  const REPEATS = repeatOptions(initial.repeat);
  let repeat = $state(initial.repeat ?? "");

  // The list is typed with suggestions of the existing lists and "New list"
  let listSuggest: ListSuggest | null = null;
  const listInput = suggester((el) => new ListSuggest(app, el, store, { current: () => listName, onPick: chooseList }), (s) => (listSuggest = s));

  let tagSuggest: TagSuggest | null = null;
  const tagInput = suggester((el) => new TagSuggest(app, el, store, { multi: true }), (s) => (tagSuggest = s));

  // ---------- Goals ----------

  // Linked to the task when it is created; "New goal" creates the goal note at once
  // @tg: implements:: [[openspec:goals#Goals in the new task dialog]] {reviewed: "fp:308301b7750b"}
  let goals: Goal[] = $state([...(initial.goals ?? [])]);

  // ---------- Templates ----------

  /** The template picked last: its task and the attributes the dialog has no field for */
  let picked: { task: TaskNode; extra: AddTaskDefaults["extra"] } | null = null;
  // The "Template" button is shown while task templates exist
  let hasTemplates = $state(false);
  // svelte-ignore state_referenced_locally
  void taskTemplates(store).then((all) => (hasTemplates = all.length > 0));

  let templateSuggest: TemplateSuggest | null = null;
  const titleInput = suggester((el) => new TemplateSuggest(app, el, store, (tpl) => applyTemplate(tpl.task)), (s) => (templateSuggest = s));

  /**
   * Fill the dialog from a template's task: the title and note as written, its tags, priority, repeat rule, time and
   * links, a date from its date placeholders where the dialog has none, and its subtasks after those already there.
   * The list stays; nothing is written.
   */
  // @tg: implements:: [[openspec:new-task-dialog#Templates in the dialog]]
  function applyTemplate(t: TaskNode) {
    title = t.title;
    note = t.note.join("\n");
    if (tagEl) addTags(tagEl, t.tags);
    // Opened with a template: the tags input is not there yet
    else pendingTags = [...t.tags];
    important = t.important;
    urgent = t.urgent;
    if (t.repeat) {
      if (!REPEATS.includes(t.repeat)) REPEATS.push(t.repeat);
      repeat = t.repeat;
    }
    if (t.time) time = t.time;
    for (const l of t.links) if (!links.some((x) => x.target === l.target)) links.push({ type: l.type, target: l.target });
    // Dates: from today where the dialog has none, those already set are kept
    const problems = placeholderProblems();
    const use = templateUse(listName, problems.onProblem);
    const rest = { ...(t.placeholders ?? {}) };
    const values = (day: string) => ({ ...use, day, title: listTitle(use.list) });
    if (!due && rest.due) due = placeholderDate(rest.due, values(today())) ?? "";
    const base = values(templateDay(t, due || null, use));
    if (!start && rest.startDate) start = placeholderDate(rest.startDate, base) ?? "";
    if (!deadline && rest.deadline) deadline = placeholderDate(rest.deadline, base) ?? "";
    if (rest.time) time = placeholderTime(rest.time, base) ?? time;
    // Those without a value are written as they are
    const filled = { due, startDate: start, deadline, time };
    for (const key of [...DATE_KEYS, "time"] as const) if (filled[key]) delete rest[key];
    problems.show();
    picked = {
      task: t,
      extra: {
        shelved: t.shelved || undefined,
        estimate: t.estimate || undefined,
        spent: t.spent || undefined,
        waiting: t.waiting.length ? [...t.waiting] : undefined,
        since: t.since ?? undefined,
        blockedBy: t.blockedBy.length ? [...t.blockedBy] : undefined,
        goals: t.goals.length ? [...t.goals] : undefined,
        placeholders: Object.keys(rest).length ? rest : undefined,
      },
    };
    for (const c of t.children) subs.push({ key: nextSubKey++, title: c.title, done: false, node: c });
    if (t.children.length) subsCollapsed = false;
    titleEl?.focus();
  }

  /** What a template is used with from this dialog, besides its day */
  const templateUse = (list: string, onProblem: TemplateUse["onProblem"]): Omit<TemplateUse, "day"> => ({
    list,
    created: store.createdDate(),
    weekStartsOn: store.getSettings().weekStartsOn,
    onProblem,
  });

  /** A subtask from the template, ready to be written: its node used for the template's day, renamed and checked as in the dialog */
  // @tg: implements:: [[openspec:new-task-dialog#Templates in the dialog]]
  function templateSub(x: { title: string; done: boolean; node?: TaskNode }, use: TemplateUse): TaskNode {
    const node = useTemplateTask({ ...x.node!, title: x.title }, use);
    if (x.done) {
      node.status = completedBox();
      node.completedAt = today();
    }
    return node;
  }

  let pendingTags: string[] = [];

  /** Add the tags the input doesn't hold yet (ignoring case) */
  function addTags(el: HTMLInputElement, tags: string[]) {
    const have = tokensOf(el.value);
    const add = tags.filter((tag) => !have.some((x) => tagKey(x) === tag.toLowerCase())).map((tag) => `#${tag}`);
    el.value = [...have, ...add].join(" ");
  }

  $effect(() => {
    if (tagEl && pendingTags.length) {
      addTags(tagEl, pendingTags);
      pendingTags = [];
    }
  });

  if (initial.template) applyTemplate(initial.template.task);

  // ---------- Submitting ----------

  let submitting = false;
  // @tg: implements:: [[openspec:new-task-dialog#Keep open]] {reviewed: "fp:308301b7750b"}
  // Off whenever the dialog opens
  let keepOpen = $state(false);

  function toggleKeepOpen() {
    keepOpen = !keepOpen;
    hintEvents.trigger("newTask.keepOpenToggled", { on: keepOpen });
  }

  // @tg: implements:: [[openspec:new-task-dialog#Creating the task]] {reviewed: "fp:8be926af6add"}
  // @tg: implements:: [[openspec:new-task-dialog#Create as done]] {reviewed: "fp:8be926af6add"}
  async function submit(markDone = false) {
    if (submitting) return;
    // Text typed in the list input counts if it names a list
    listSuggest?.commitText();
    const v = title.trim();
    if (!v) {
      titleEl?.focus();
      return;
    }
    let list = listName || store.lists[0]?.name;
    if (!list) return;

    const extraTags = (tagEl?.value ?? "")
      .split(/[\s,，]+/)
      .map((x) => x.replace(/^#+/, "").trim())
      .filter(Boolean);
    const noteLines = note
      .split(/\r?\n/)
      .map((x) => x.trim())
      .filter(Boolean);
    const finalDue = due || (markDone ? initial.completedAt || today() : null);
    // Text left in the subtask input counts as one more subtask
    const pending = (subAddEl ? subAddEl.value : subDraft).trim();
    // With a template: the dialog's date is the given day, from which the template's day follows
    const problems = placeholderProblems();
    const shared = templateUse(list, problems.onProblem);
    const use = picked && { ...shared, day: templateDay(picked.task, due || null, shared) };
    const fill = use ? (text: string) => fillPlaceholders(text, { ...use, title: listTitle(list) }) : undefined;
    const subtasks = [
      ...subs.map((x) => ({ title: x.title, done: x.done, node: x.node && use ? templateSub(x, use) : undefined })),
      ...(pending ? [{ title: pending, done: false }] : []),
    ];

    submitting = true;
    if (initial.createDefaultList && list === initial.defaultList) {
      const created = await store.ensureList(list);
      if (!created) {
        new Notice(tr("links.uri.noList", { name: list }));
        submitting = false;
        return;
      }
      list = created;
    }
    const replace = !!initial.replaceSelection && replaceSelection;
    if (initial.replaceSelection) await initial.replaceSelection.remember(replaceSelection);
    const id = await store.addTask(list, v, undefined, {
      startDate: start || null,
      due: finalDue,
      deadline: deadline || null,
      time: time || null,
      repeat: repeat || null,
      important,
      urgent,
      tags: extraTags.length ? extraTags : undefined,
      note: noteLines.length ? noteLines : undefined,
      status: markDone ? completedBox() : opts.status && isOpenStatus(opts.status) ? opts.status : openBox(),
      completedAt: markDone ? initial.completedAt || finalDue || today() : null,
      subtasks: subtasks.length ? subtasks : undefined,
      goals: goals.length ? [...goals] : undefined,
      // The fields already show the list's defaults, as the user left them
      listDefaultsApplied: true,
      links: links.length ? links.map((l) => ({ type: l.type, target: l.target })) : undefined,
      extra: picked ? { ...picked.extra, ...initial.extra } : initial.extra,
      withBlockId: replace || undefined,
      partsOff,
      fill,
    }, literal ? "title" : false);
    if (id) await initial.onTaskCreated?.({ list, id, replace });
    new Notice(markDone ? tr("modal.addedCompletedTaskTo", { listName: list }) : tr("modal.addedTo", { listName: list }));
    problems.show();
    initial.onDone?.(list);
    hintEvents.trigger("newTask.created", { keepOpen, asDone: markDone });
    onCreated?.();
    if (keepOpen) {
      // Ready for the next task: clear the text and subtasks, keep the other fields
      title = "";
      partsOff.clear();
      note = "";
      subs = [];
      picked = null;
      // The text was captured once: the next task neither links to it nor replaces it
      links = [];
      replaceSelection = false;
      if (subAddEl) subAddEl.value = "";
      subDraft = "";
      submitting = false;
      titleEl?.focus();
    } else {
      close();
    }
  }

  // Keyboard submit: Enter in a single-line input, or Ctrl/Cmd+Enter anywhere in the modal; Ctrl/Cmd+Shift+Enter creates and completes
  $effect(() => {
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key !== "Enter" || isImeEvent(ev)) return;
      const withMod = ev.ctrlKey || ev.metaKey;
      if (!withMod && ev.target === tagEl && tagSuggest?.consumes(ev)) return;
      if (!withMod && ev.target === listEl && listSuggest?.consumes(ev)) return;
      if (!withMod && ev.target === titleEl && templateSuggest?.consumes(ev)) return;
      // Enter in the subtask input adds a subtask instead, in the goal input it picks a goal
      if (!withMod && ev.target === subAddEl) return;
      if (!withMod && (ev.target as HTMLElement).matches?.(".qx-goal-input")) return;
      const inSingleLine = ev.target instanceof HTMLInputElement && !ev.shiftKey && !ev.altKey;
      if (!withMod && !inSingleLine) return;
      ev.preventDefault();
      ev.stopPropagation();
      void submit(presetDone || (withMod && ev.shiftKey && !ev.altKey));
    };
    modalEl.addEventListener("keydown", onKey);
    return () => modalEl.removeEventListener("keydown", onKey);
  });

  // Tooltips of the buttons name their shortcuts
  // @tg: implements:: [[openspec:new-task-dialog#Shortcuts in tooltips]] {reviewed: "fp:308301b7750b"}
  const tips = {
    cancel: withShortcut(tr("common.cancel"), "Esc"),
    createAsDone: withShortcut(tr("modal.createAsDone"), presetDone ? "Mod+Enter" : "Mod+Shift+Enter"),
    create: presetDone ? tr("modal.createTask") : withShortcut(tr("modal.createTask"), "Mod+Enter"),
  };

  // @tg: implements:: [[openspec:new-task-dialog#Keyboard submission]] {reviewed: "fp:308301b7750b"}
  function onTitleKey(ev: KeyboardEvent) {
    if (isImeEvent(ev)) return;
    if (ev.key === "Escape" && !templateSuggest?.consumes(ev) && !ev.defaultPrevented) {
      ev.preventDefault();
      close();
    }
  }

  $effect(() => {
    const timer = window.setTimeout(() => titleEl?.focus(), 30);
    return () => window.clearTimeout(timer);
  });
</script>

<!-- 0. Usage hint about "Keep open", above everything else so it is seen before typing -->
<HintHost placement="newTaskDialog" root={() => modalEl} />

<!-- 1. Title and auto-height note input card (distraction-free minimal input) -->
<div class="qx-add-editor-card">
  <div class="qx-add-title-row" class:has-template-btn={hasTemplates}>
    <input class="qx-add-title-inp" type="text" placeholder={tr("view.newTaskTitle")} bind:value={title} bind:this={titleEl} onkeydown={onTitleKey} {@attach titleInput} />
    {#if hasTemplates}
      <button
        class="qx-add-template-btn clickable-icon"
        aria-label={tr("templates.template")}
        {@attach tooltip(tr("templates.pickTemplate"), { placement: "top" })}
        onmousedown={(ev) => ev.preventDefault()}
        onclick={() => templateSuggest?.showAll()}
        {@attach icon("layout-template")}
      ></button>
    {/if}
  </div>
  <SmartPreview text={literal ? "" : title} {store} list={listName} off={partsOff} />
  {#if links.length}
    <div class="qx-add-links">
      {#each links as l (l.target)}
        <div class="qx-add-link" data-link-type={l.type} data-target={l.target}>
          <span class="qx-link-ic" {@attach tooltip(tr(LINK_TYPES[l.type].label), { placement: "top" })} {@attach icon(LINK_TYPES[l.type].icon)}></span>
          <span class="qx-add-link-label">{describeLink(l.target).label}</span>
          <button
            class="qx-add-link-remove clickable-icon"
            aria-label={tr("modal.leaveOutLink")}
            {@attach tooltip(tr("modal.leaveOutLink"), { placement: "top" })}
            onclick={() => (links = links.filter((x) => x !== l))}
            {@attach icon("x")}
          ></button>
        </div>
      {/each}
    </div>
  {/if}
  <textarea class="qx-add-note-inp qx-auto-ta" placeholder={tr("modal.noteOptional")} rows="1" bind:value={note} {@attach autoSize(34, 220)}></textarea>
</div>

<!-- 2. Subtasks, added like in the detail drawer -->
<div class="qx-add-sec qx-add-subs">
  <div class="qx-add-sec-head">
    <CollapseToggle label={tr("view.subtasks")} labelClass="qx-add-sec-lbl" bind:collapsed={subsCollapsed} typeTarget={() => subAddEl} />
    {#if subs.length}<ColCount n={subs.length} text="{subs.filter((x) => x.done).length}/{subs.length}" />{/if}
  </div>
  {#if !subsCollapsed}
    <div class="qx-sub-list" {@attach reorderSubs}>
      {#each subs as c, i (c.key)}
        <div class="qx-subtask" class:is-done={c.done} data-sort-key={c.key}>
          <span class="qx-sort-grip" {@attach tooltip(tr("view.dragToReorder"), { placement: "top" })} {@attach icon("grip-vertical")}></span>
          <input type="checkbox" bind:checked={c.done} />
          <input type="text" value={c.title} onchange={(ev) => onSubTitleChange(ev, i)} />
          <button {@attach tooltip(tr("common.delete"), { placement: "top" })} onclick={() => removeSub(i)}>×</button>
        </div>
      {/each}
    </div>
    <div class="qx-quickadd-box qx-sub-add-box">
      <span class="qx-quickadd-ic" {@attach icon("plus")}></span>
      <input class="qx-sub-add" type="text" placeholder="" bind:this={subAddEl} bind:value={subDraft} onkeydown={onAddSubKey} />
    </div>
  {/if}
</div>

<!-- 3. Quick date pills + precise start/end date/time (soft light sky blue) -->
<div class="qx-add-sec qx-prop-group qx-prop-date">
  <div class="qx-add-sec-head">
    <div class="qx-add-sec-lbl">{tr("modal.dateDuration")}</div>
    <span class="qx-add-span-badge" class:qx-hidden={!spanDays}>{spanDays ? tr("common.durationDays", { days: spanDays }) : ""}</span>
  </div>
  {#if datePresets.length}<PillGroup tip={withShortcut} pills={datePresets} selected={selectedPreset} onSelect={pickPreset} />{/if}
  <div class="qx-add-row qx-add-date-grid">
    <div class="qx-add-field-col">
      <span class="qx-add-field-cap">{tr("common.startDateOptionalMultiDay")}</span>
      <input class="qx-add-field qx-field-date" type="date" value={start} onchange={onStartChange} />
    </div>
    <div class="qx-add-field-col">
      <span class="qx-add-field-cap">{tr("common.dueDate")}</span>
      <input class="qx-add-field qx-field-date" type="date" value={due} onchange={(ev) => (due = ev.currentTarget.value)} />
    </div>
    <div class="qx-add-field-col">
      <span class="qx-add-field-cap">{tr("common.deadline")}</span>
      <input class="qx-add-field qx-field-date qx-field-deadline" type="date" bind:value={deadline} />
    </div>
    <div class="qx-add-field-col qx-add-time-col">
      <span class="qx-add-field-cap">{tr("modal.timeOptional")}</span>
      <input class="qx-add-field qx-field-date" type="time" bind:value={time} />
    </div>
  </div>
</div>

<!-- 4. One-click quadrant priority pills -->
<div class="qx-add-sec">
  <div class="qx-add-sec-lbl">{tr("common.priority")}</div>
  <PillGroup
    tip={withShortcut}
    pills={PRIORITIES}
    selected={PRIORITIES.findIndex((o) => o.imp === important && o.urg === urgent)}
    onSelect={(i) => {
      important = PRIORITIES[i].imp;
      urgent = PRIORITIES[i].urg;
    }}
  />
</div>

<!-- 5. List (follows list theme color) · Repeat (light purple) · Tags (light cyan) -->
<div class="qx-add-sec">
  <div class="qx-add-sec-lbl">{tr("modal.listRepeatTags")}</div>
  <div class="qx-add-row">
    <input
      class="qx-add-field qx-field-list {listColorClass(store.colorOf(listName))}"
      style:--qx-c={listColorVar(store.colorOf(listName))}
      type="text"
      {@attach tooltip(tr("view.changeList"), { placement: "top" })}
      value={listName}
      bind:this={listEl}
      {@attach listInput}
    />
    <select class="qx-add-field qx-field-repeat" bind:value={repeat}>
      {#each REPEATS as o (o)}<option value={o}>{o ? humanRepeat(o) : tr("common.noRepeat")}</option>{/each}
    </select>
    <input
      class="qx-add-field qx-add-tag-inp qx-field-tag"
      type="text"
      placeholder={tr("modal.tagPlaceholder")}
      value={initialTagText}
      bind:this={tagEl}
      {@attach tagInput}
    />
  </div>
</div>

<!-- 6. Goals the task is linked to -->
<div class="qx-add-sec qx-add-goals">
  <div class="qx-add-sec-lbl">{tr("goals.goals")}</div>
  <GoalPicker
    {app}
    {store}
    pills={chosenGoalChips(goals)}
    chosen={() => goals}
    onAdd={(g) => {
      if (!goals.includes(g)) goals.push(g);
    }}
    onRemove={(key) => (goals = goals.filter((g) => g.path !== key))}
  />
</div>

{#if initial.replaceSelection}
  <Checkbox class="qx-toggle qx-add-replace" inputClass="qx-add-replace-inp" isSwitch label={tr("capture.replaceSelection")} bind:checked={replaceSelection} />
{/if}

<div class="qx-modal-btns qx-add-btns">
  <IconButton
    class={["qx-add-keep-open clickable-icon", { "is-active": keepOpen }]}
    icon="infinity"
    tip={tr("modal.keepOpen")}
    placement="top"
    aria-pressed={keepOpen}
    data-hint-target="keep-open"
    onclick={toggleKeepOpen}
  />
  <button class="qx-btn" {@attach tooltip(tips.cancel, { placement: "top" })} onclick={close}>{tr("common.cancel")}</button>
  {#if presetDone}
    <button class="qx-btn qx-btn-create-open" {@attach tooltip(tips.create, { placement: "top" })} onclick={() => void submit(false)}>{tr("modal.createTask")}</button>
    <button class="qx-btn-primary qx-btn-done-add" {@attach tooltip(tips.createAsDone, { placement: "top" })} onclick={() => void submit(true)}>{tr("modal.createAsDone")}</button>
  {:else}
    <button class="qx-btn qx-btn-done-add" {@attach tooltip(tips.createAsDone, { placement: "top" })} onclick={() => void submit(true)}>{tr("modal.createAsDone")}</button>
    <button class="qx-btn-primary" {@attach tooltip(tips.create, { placement: "top" })} onclick={() => void submit(false)}>{tr("modal.createTask")}</button>
  {/if}
</div>
