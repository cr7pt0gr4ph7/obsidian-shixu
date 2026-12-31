<script lang="ts">
  import { hasTag, sameTag } from "@quiet-tasks/task-parser/text/tags";
  import { openStatusMenu, statusMark } from "./statusMenu";
  import { boxLabel, isCompletedStatus, isOpenStatus } from "#obsidian-plugin/statuses";
  // Task detail drawer: editing a task's title, list, dates, time, repeat, priority, tags, subtasks and note
  import { reportChange, reportMove, reportReschedule, reportToggle } from "#obsidian-plugin/view/hints/report";
  import { Menu, Notice } from "obsidian";
  import { tick, untrack } from "svelte";
  import type { Attachment } from "svelte/attachments";
  import { addDays, diffDays, fmtDate, today } from "@quiet-tasks/utilities/dates";
  import { humanRepeat } from "@quiet-tasks/task-views/dateLabels";
  import { tr } from "@quiet-tasks/i18n";
  import { autoSize, resizeTextarea } from "@quiet-tasks/ui-controls/autoSize";
  import { fitInputText } from "@quiet-tasks/ui-controls/middleEllipsis";
  import PillGroup from "@quiet-tasks/ui-controls/PillGroup.svelte";
  import { withShortcut } from "@quiet-tasks/ui-obsidian/shortcuts";
  import { isImeEvent } from "@quiet-tasks/ui-controls/ime";
  import { listColorClass, listColorVar } from "@quiet-tasks/task-store/lists/appearance";
  import { normalizeNoteLines } from "@quiet-tasks/task-parser/format/listFile";
  import type { ListInfo, TaskNode } from "@quiet-tasks/task-parser/model";
  import { ListSuggest } from "#obsidian-plugin/view/suggest/list";
  import { TagSuggest } from "#obsidian-plugin/view/suggest/tag";
  import type { TaskHost } from "#obsidian-plugin/view/host.svelte.js";
  import { chevron, icon, longPress, swipeClose, tooltip } from "@quiet-tasks/ui-controls/attach";
  import IconButton from "@quiet-tasks/ui-controls/IconButton.svelte";
  import { editTags } from "@quiet-tasks/task-store/batchEdit";
  import TagEdit from "#obsidian-plugin/view/controls/TagEdit.svelte";
  import RemovablePill from "@quiet-tasks/ui-controls/RemovablePill.svelte";
  import { describeLink, linkFromText } from "@quiet-tasks/task-parser/text/links";
  import { taskItems, linkKey } from "@quiet-tasks/task-parser/taskLinks";
  import { LINK_TYPES } from "#obsidian-plugin/features/links/linkTypes";
  import { LinkSuggest } from "#obsidian-plugin/view/suggest/link";
  import { openTaskMenu } from "./row";
  import ColCount from "#obsidian-plugin/view/ColCount.svelte";
  import CollapseToggle from "@quiet-tasks/ui-controls/CollapseToggle.svelte";
  import { sortable } from "@quiet-tasks/ui-controls/sortable";
  import CompletedOnPopover from "./CompletedOnPopover.svelte";
  import { keepTab } from "./keepTab";
  import CompleteNotePopover from "./CompleteNotePopover.svelte";
  import TaskDeps from "./TaskDeps.svelte";
  import GoalPicker from "#obsidian-plugin/view/controls/GoalPicker.svelte";
  import { goalChips } from "#obsidian-plugin/view/goalChips";
  import { priorityOptions, repeatOptions, quickDateOptions, typedTag } from "./fields";
  import FocusControls from "./FocusControls.svelte";
  import { formatDuration, parseDurationInput, taskTime, timeLabel } from "@quiet-tasks/utilities/duration";
  import { suggester, type PickerSuggest } from "@quiet-tasks/ui-obsidian/suggest/picker";
  import { toggleIn } from "@quiet-tasks/utilities/collections";
  import { hostSupports } from "#obsidian-plugin/hostFeatures";

  // @tg: implements:: [[openspec:task-detail#Opening and closing]] {reviewed: "fp:0fe0ff040c4d"}
  // @tg: implements:: [[openspec:task-detail#Priority and postponed badge]] {reviewed: "fp:fd429814e830"}
  let { ctx, list, task }: { ctx: TaskHost; list: ListInfo; task: TaskNode } = $props();

  const uid = $props.id();
  let root: HTMLElement;

  // The store changes tasks in place: copy the fields on every update so the drawer follows them
  const t = $derived.by(() => {
    void ctx.rev;
    return {
      ...task,
      tags: [...(task.tags || [])],
      goals: goalChips(ctx.store, task, list),
      links: [...task.links],
      // Subtasks and links in the order they are written
      items: taskItems(task).map((it) =>
        it.sub
          ? { key: it.sub.id, sub: { id: it.sub.id, title: it.sub.title, done: !isOpenStatus(it.sub.status) } }
          : { key: linkKey(it.link.target), link: { type: it.link.type, target: it.link.target, ...describeLink(it.link.target) } }
      ),
      subs: task.children.map((c) => ({ id: c.id, title: c.title, done: !isOpenStatus(c.status) })),
    };
  });
  const listInfo = $derived.by(() => {
    void ctx.rev;
    return { color: ctx.store.colorOf(list.name), icon: ctx.store.iconOf(list.name) };
  });
  const titleText = $derived(t.title);
  // With subtasks: the time of the task and its subtasks together, beside the "Time" heading
  const timeTotal = $derived.by(() => {
    void ctx.rev;
    return task.children.length ? timeLabel(taskTime(task)) : null;
  });
  const noteText = $derived(t.note.join("\n"));
  // Links stand among the open subtasks; completed ones are behind their toggle
  const openItems = $derived(t.items.filter((it) => !it.sub?.done));
  const doneSubs = $derived(t.subs.filter((c) => c.done));
  const doneKey = $derived("detail:" + t.id);
  const showDoneSubs = $derived(ctx.expandedDoneSubs.has(doneKey));
  // The drawer is mounted anew for each task (keyed in Body.svelte): start collapsed when it has no subtasks and no links
  // @tg: implements:: [[openspec:task-detail#Collapsible subtasks section]] {reviewed: "fp:0fe0ff040c4d"}
  // @tg: implements:: [[decisions#Subtasks collapsed until needed]] {reviewed: "fp:0fe0ff040c4d"}
  let subsCollapsed = $state(untrack(() => task.children.length === 0 && task.links.length === 0));

  const repeatChoices = $derived(repeatOptions(t.repeat));
  const PRIORITIES = priorityOptions();

  // @tg: implements:: [[openspec:task-detail#Quick date buttons]] {confidence: partial, reviewed: "fp:0fe0ff040c4d"}
  const quickDates = $derived.by(() => {
    void ctx.rev;
    return quickDateOptions(ctx.store.getSettings().detailDateChips, !!(t.due || t.startDate));
  });
  const quickTabStop = $derived(Math.min(Math.max(ctx.detailQuickIndex, 0), quickDates.length - 1));

  // ---------- Closing ----------

  const closeFlushed = () => ctx.closeDetail();

  /** Save and close: blur the current input first to trigger its change/blur save (markDone: also complete the task) */
  function saveAndClose(markDone: boolean) {
    // Ctrl/Cmd+Enter in the "Complete with note" popover arrives here from the view's Scope: it completes with the note
    if (notePopover) {
      notePopover.commit();
      return;
    }
    const active = document.activeElement;
    if (active instanceof HTMLElement && root.contains(active) && active.matches("input, textarea")) active.blur();
    void ctx.flushPendingEdits().then(async () => {
      if (markDone && isOpenStatus(task.status)) {
        reportToggle(ctx.store, task.id, "drawer");
        await ctx.store.toggle(task.id);
      }
      if (ctx.selectedId === task.id) ctx.hideDetail();
    });
  }

  // Tooltips of the buttons name their shortcuts: Escape closes the drawer (see keyboard.ts), Ctrl/Cmd+Shift+Enter completes the task
  // @tg: implements:: [[openspec:task-detail#Shortcuts in tooltips]] {reviewed: "fp:0fe0ff040c4d"}
  const tips = {
    close: withShortcut(tr("view.close"), "Esc"),
    complete: withShortcut(tr("common.complete"), "Mod+Shift+Enter"),
  };

  /**
   * Enter in a single-line input (and the title) commits that field and closes the drawer;
   * Ctrl/Cmd+Enter anywhere saves and closes, Ctrl/Cmd+Shift+Enter saves, completes and closes
   */
  // @tg: implements:: [[openspec:task-detail#Keyboard saving]] {reviewed: "fp:0fe0ff040c4d"}
  function onkeydown(ev: KeyboardEvent) {
    if (ev.key !== "Enter" || isImeEvent(ev) || ev.altKey) return;
    const target = ev.target as HTMLElement;
    if (!(ev.ctrlKey || ev.metaKey)) {
      if (ev.shiftKey) return;
      if (!target.matches(".qx-detail-title")) {
        if (!(target instanceof HTMLInputElement)) return;
        if (!["text", "date", "time"].includes(target.type)) return;
        if (target.matches(".qx-sub-add, .qx-tag-input, .qx-goal-input, .qx-detail-list-input")) return;
      }
      ev.preventDefault();
      saveAndClose(false);
      return;
    }
    ev.preventDefault();
    ev.stopPropagation();
    saveAndClose(ev.shiftKey);
  }

  // ---------- Keeping focus when the focused control is replaced (e.g. "Clear", a subtask moving to the completed ones) ----------

  let focusSnap: { key: string; group: string | null } | null = null;
  $effect.pre(() => {
    void t;
    untrack(() => {
      const a = document.activeElement;
      focusSnap = root && a instanceof HTMLElement && root.contains(a) && a.dataset.focusKey ? { key: a.dataset.focusKey, group: a.dataset.focusGroup ?? null } : null;
    });
  });
  $effect(() => {
    void t;
    untrack(() => {
      const snap = focusSnap;
      focusSnap = null;
      if (!snap || !root) return;
      if (document.activeElement instanceof HTMLElement && root.contains(document.activeElement)) return;
      let target = root.querySelector<HTMLElement>(`[data-focus-key="${CSS.escape(snap.key)}"]`);
      if (!target && snap.group) {
        // The original control is gone: return to the group's current Tab stop
        const sel = `[data-focus-group="${CSS.escape(snap.group)}"]`;
        target = root.querySelector<HTMLElement>(`${sel}[tabindex="0"]`) ?? root.querySelector<HTMLElement>(sel);
      }
      target?.focus({ preventScroll: true });
    });
  });

  // ---------- Title and note ----------

  function onTitleInput(ev: Event) {
    const el = ev.currentTarget as HTMLTextAreaElement;
    if (/[\r\n]/.test(el.value)) {
      const pos = el.selectionStart ?? el.value.length;
      el.value = el.value.replace(/[\r\n]+/g, " ");
      el.setSelectionRange(pos, pos);
    }
  }

  // @tg: implements:: [[openspec:task-detail#Title and note]] {reviewed: "fp:0fe0ff040c4d"}
  function onTitleChange(ev: Event) {
    const el = ev.currentTarget as HTMLTextAreaElement;
    const v = el.value.replace(/[\r\n]+/g, " ").trim();
    if (!v) {
      el.value = task.title;
      resizeTextarea(el, 36, 220);
    } else if (v !== task.title) {
      void ctx.store.update(task.id, { title: v });
    }
  }

  function onTitleKey(ev: KeyboardEvent) {
    if (!isImeEvent(ev) && ev.key === "Enter") {
      ev.preventDefault();
      (ev.currentTarget as HTMLElement).blur();
    }
  }

  let noteEl: HTMLTextAreaElement;
  let noteTimer: number | null = null;
  let noteDirty = false;
  // @tg: implements:: [[openspec:task-detail#Title and note]]
  async function flushNote(emit = false) {
    if (noteTimer !== null) {
      window.clearTimeout(noteTimer);
      noteTimer = null;
    }
    if (!noteDirty) return;
    noteDirty = false;
    const nextNote = normalizeNoteLines(noteEl.value.split(/\r?\n/));
    if (nextNote.join("\n") !== task.note.join("\n")) await ctx.store.update(task.id, { note: nextNote }, emit);
  }

  function onNoteInput() {
    noteDirty = true;
    if (noteTimer !== null) window.clearTimeout(noteTimer);
    noteTimer = window.setTimeout(() => void flushNote(false), 600);
  }

  // ---------- Time ----------

  /**
   * "Estimate" and "Spent": saved when the input is left. A duration or a number of pomodoros (converted with the
   * focus length of this moment) is written as time; an empty input removes the field; anything else is rejected
   * with a notice and the previous value comes back.
   */
  // @tg: implements:: [[openspec:task-detail#Time in the drawer]] {confidence: partial}
  function onTimeChange(ev: Event, key: "estimate" | "spent") {
    const el = ev.currentTarget as HTMLInputElement;
    const minutes = parseDurationInput(el.value, ctx.store.getSettings().focusLength);
    const current = task[key] || 0;
    if (minutes === null) {
      new Notice(tr("view.invalidDuration"));
      el.value = current ? formatDuration(current) : "";
      return;
    }
    el.value = minutes ? formatDuration(minutes) : "";
    if (minutes !== current) void ctx.store.update(task.id, { [key]: minutes });
  }

  // ---------- Dates ----------

  /**
   * Date/time inputs: typing segment by segment fires change for every segment; saving immediately would redraw the drawer mid-input,
   * interrupting the input and storing an incomplete date (e.g. year 0002). So while focused only the change is noted, and it is saved on leaving the input
   * (or closing the drawer, Ctrl+Enter); changes made without focus (e.g. a touch picker) are still saved immediately.
   */
  const pendingFieldSaves = new Set<() => void>();
  // @tg: implements:: [[openspec:task-detail#Dates, time and repeat]] {reviewed: "fp:fd429814e830"}
  // @tg: implements:: [[openspec:task-detail#Saving date and time inputs]] {reviewed: "fp:cc457232067a"}
  function saveOnLeave(save: (inp: HTMLInputElement) => void): Attachment<HTMLInputElement> {
    return (inp) => {
      let dirty = false;
      // Track focus ourselves: when typing segment by segment, Chromium reports document.activeElement as body in the change event
      let focused = false;
      const flush = () => {
        if (!dirty) return;
        dirty = false;
        save(inp);
      };
      const ac = new AbortController();
      inp.addEventListener("focus", () => (focused = true), { signal: ac.signal });
      inp.addEventListener(
        "blur",
        () => {
          focused = false;
          flush();
        },
        { signal: ac.signal }
      );
      inp.addEventListener(
        "change",
        () => {
          if (focused) dirty = true;
          else save(inp);
        },
        { signal: ac.signal }
      );
      pendingFieldSaves.add(flush);
      return () => {
        ac.abort();
        pendingFieldSaves.delete(flush);
      };
    };
  }

  async function flushAll() {
    for (const save of pendingFieldSaves) save();
    await flushNote(false);
  }

  // Let the view save pending edits (closing the drawer, switching boards) and handle Ctrl/Cmd+Enter
  $effect.pre(() => {
    ctx.pendingDetailFlush = flushAll;
    ctx.detailSaveAndClose = saveAndClose;
  });

  const startSave = saveOnLeave((inp) => {
    const nextStart = inp.value || null;
    if (nextStart === (task.startDate || null)) return;
    const patch: Partial<TaskNode> = { startDate: nextStart };
    if (nextStart && !task.due) patch.due = nextStart;
    void ctx.store.update(task.id, patch);
  });
  const dueSave = saveOnLeave((inp) => {
    if ((inp.value || null) !== (task.due || null)) void ctx.store.update(task.id, { due: inp.value || null });
  });
  // Only editing the deadline moves it: it changes nothing else about the task
  // @tg: implements:: [[openspec:task-detail#Deadline input]]
  const deadlineSave = saveOnLeave((inp) => {
    if ((inp.value || null) !== (task.deadline || null)) void ctx.store.update(task.id, { deadline: inp.value || null });
  });
  // A closed task keeps a completion date, as the figures count it on that day, and none is after today: other values are taken back
  // @tg: implements:: [[openspec:task-detail#Completion date in the drawer]]
  const completedSave = saveOnLeave((inp) => {
    if (inp.value && inp.value <= today()) return void ctx.store.setCompletionDate(task.id, inp.value);
    if (inp.value) new Notice(tr("view.completionDateNotFuture"));
    inp.value = task.completedAt || "";
  });
  const timeSave = saveOnLeave((inp) => {
    if ((inp.value || null) !== (task.time || null)) void ctx.store.update(task.id, { time: inp.value || null });
  });

  // @tg: implements:: [[openspec:task-detail#Quick date buttons]] {confidence: partial}
  function quickDate(date: string | null) {
    if (date === null) void ctx.store.update(task.id, { due: null, startDate: null });
    else {
      reportReschedule(ctx.store, task.id, date, "drawer");
      void ctx.store.postpone(task.id, date);
    }
  }

  /** Toolbar of the quick date buttons: arrow keys / Home / End only move focus, the whole group takes a single Tab stop */
  // @tg: implements:: [[openspec:task-detail#Quick date buttons]]
  function onQuickKey(ev: KeyboardEvent) {
    const buttons = Array.from((ev.currentTarget as HTMLElement).querySelectorAll<HTMLButtonElement>("button"));
    const cur = buttons.indexOf(ev.target as HTMLButtonElement);
    if (cur < 0 || ev.ctrlKey || ev.metaKey || ev.altKey || ev.shiftKey) return;
    let next: number;
    switch (ev.key) {
      case "ArrowLeft":
      case "ArrowUp":
        next = (cur - 1 + buttons.length) % buttons.length;
        break;
      case "ArrowRight":
      case "ArrowDown":
        next = (cur + 1) % buttons.length;
        break;
      case "Home":
        next = 0;
        break;
      case "End":
        next = buttons.length - 1;
        break;
      default:
        return;
    }
    ev.preventDefault();
    // Keep the outer view from treating arrow keys as moving up/down in the task list
    ev.stopPropagation();
    buttons[next].focus();
  }

  // ---------- Subtasks ----------

  function toggleDoneSubs() {
    toggleIn(ctx.expandedDoneSubs, doneKey);
  }

  // @tg: implements:: [[openspec:task-detail#Subtasks in the drawer]] {reviewed: "fp:fd429814e830"}
  function onSubTitleChange(ev: Event, id: string, title: string) {
    const el = ev.currentTarget as HTMLInputElement;
    if (el.value.trim()) void ctx.store.update(id, { title: el.value.trim() });
    else el.value = title;
  }

  // Open and completed subtasks are sorted separately; a move places the subtask next to another one in the file
  // @tg: implements:: [[openspec:task-detail#Reordering subtasks]] {reviewed: "fp:0fe0ff040c4d"}
  const reorderSubs = sortable((key, targetKey, after) => ctx.store.reorderItem(task.id, key, targetKey, after));

  // @tg: implements:: [[openspec:task-detail#Subtasks in the drawer]]
  async function onAddSubKey(ev: KeyboardEvent) {
    if (isImeEvent(ev)) return;
    const el = ev.currentTarget as HTMLInputElement;
    if (ev.key === "Enter" && el.value.trim()) {
      ev.preventDefault();
      const title = el.value.trim();
      addText = el.value = "";
      await ctx.store.addTask(list.name, title, task.id);
    }
  }

  // The input at the end adds subtasks, or links once its icon was clicked; the text typed so far is kept
  // @tg: implements:: [[openspec:task-links#Adding links in the drawer]]
  let addsLinks = $state(false);
  let addText = $state("");
  async function switchAddMode() {
    addsLinks = !addsLinks;
    await tick();
    root.querySelector<HTMLInputElement>(".qx-sub-add")?.focus();
  }

  async function addLink(target: string) {
    addText = "";
    if (!(await ctx.store.addLink(task.id, target))) new Notice(tr("links.duplicate"));
  }

  let linkSuggest: LinkSuggest | null = null;
  const linkInput = suggester(
    (el) => new LinkSuggest(ctx.app, el, ctx.store, { sourcePath: () => list.path, onPick: (target) => void addLink(target) }),
    (s) => registerModEnter((linkSuggest = s))
  );

  function onAddLinkKey(ev: KeyboardEvent) {
    if (isImeEvent(ev)) return;
    const plainEnter = ev.key === "Enter" && !ev.ctrlKey && !ev.metaKey;
    // While the suggestion list is open, Enter and Escape are handled by the list
    if ((plainEnter || ev.key === "Escape") && linkSuggest?.consumes(ev)) {
      if (ev.key === "Escape") ev.stopPropagation();
      return;
    }
    if (!plainEnter) return;
    ev.preventDefault();
    const el = ev.currentTarget as HTMLInputElement;
    const target = linkFromText(el.value);
    if (!target) return;
    el.value = "";
    void addLink(target);
  }

  /** Web addresses open in the browser, notes only where the host can show them */
  const canOpenLink = (l: { url?: string }) => !!l.url || hostSupports("openNotes");

  // @tg: implements:: [[openspec:task-links#Links in the drawer]]
  function openLink(l: { note?: string; url?: string }) {
    if (l.url) window.open(l.url, "_blank");
    else if (l.note) void ctx.app.workspace.openLinkText(l.note, list.path);
  }

  // @tg: implements:: [[openspec:task-links#Converting between subtasks and links]]
  function openLinkMenu(ev: MouseEvent | { x: number; y: number }, l: { target: string; note?: string; url?: string }) {
    const menu = new Menu();
    if (canOpenLink(l)) menu.addItem((m) => m.setTitle(tr("links.open")).setIcon("link").onClick(() => openLink(l)));
    menu.addItem((m) => m.setTitle(tr("links.convertToSubtask")).setIcon("check-square").onClick(() => void ctx.store.convertToSubtask(task.id, l.target)));
    menu.addItem((m) => m.setTitle(tr("links.removeLink")).setIcon("x").onClick(() => void ctx.store.removeLink(task.id, l.target)));
    if (ev instanceof MouseEvent) {
      ev.preventDefault();
      ev.stopPropagation();
      menu.showAtMouseEvent(ev);
    } else menu.showAtPosition(ev);
  }

  /** The task menu of a subtask row */
  // @tg: implements:: [[openspec:task-detail#Menu of a subtask row]]
  function openSubMenu(ev: MouseEvent | { x: number; y: number }, id: string) {
    const sub = task.children.find((c) => c.id === id);
    if (!sub) return;
    if ("pageX" in ev) {
      ev.preventDefault();
      ev.stopPropagation();
    }
    // Save a title being edited first, so the menu acts on what the row shows
    const active = document.activeElement;
    if (active instanceof HTMLElement && active.dataset.focusKey === `sub-title:${id}`) active.blur();
    openTaskMenu(ctx, ev, sub, list);
  }

  /** A long press opens the menu too, except in a title being edited, where it selects text */
  function pressSub(pos: { x: number; y: number }, id: string) {
    const active = document.activeElement;
    if (!(active instanceof HTMLElement && active.dataset.focusKey === `sub-title:${id}`)) openSubMenu(pos, id);
  }

  // ---------- List, tags and actions ----------

  // @tg: implements:: [[openspec:task-detail#List selector]] {reviewed: "fp:0fe0ff040c4d"}
  async function moveToList(targetName: string) {
    if (!targetName || targetName === list.name) return;
    await ctx.flushPendingEdits();
    reportMove(ctx.store, task.id, targetName, "drawer");
    const movedId = await ctx.store.moveTask(task.id, targetName);
    if (movedId) {
      ctx.selectedId = movedId;
      new Notice(tr("view.movedToListDetail", { targetName }));
    }
  }

  // @tg: implements:: [[openspec:task-detail#Tags in the drawer]] {reviewed: "fp:fd429814e830"}
  function addTag(raw: string) {
    const clean = typedTag(raw);
    if (clean && !hasTag(task.tags, clean)) void ctx.store.update(task.id, { tags: [...(task.tags || []), clean] });
  }

  // @tg: implements:: [[openspec:task-detail#Tags in the drawer]]
  function removeTag(tg: string) {
    void ctx.store.update(task.id, { tags: (task.tags || []).filter((x) => !sameTag(x, tg)) });
  }

  // Editing a tag in its pill
  let editingTag = $state<string | null>(null);
  let tagEl: HTMLInputElement | undefined = $state();
  function tagEdited(to: string | null, byKey: boolean) {
    const from = editingTag;
    editingTag = null;
    if (from !== null && to) void ctx.store.update(task.id, { tags: editTags(task.tags || [], { replace: [[from, to]] }) });
    if (byKey) tagEl?.focus();
  }

  // While a suggestion list is open, key presses are handled by its own Scope: let Ctrl/Cmd(+Shift)+Enter save and close there too
  function registerModEnter(s: PickerSuggest<unknown> | null) {
    if (!s) return;
    const onModEnter = (ev: KeyboardEvent) => {
      if (isImeEvent(ev)) return;
      s.close();
      saveAndClose(ev.shiftKey);
      return false;
    };
    s.scope.register(["Mod"], "Enter", onModEnter);
    s.scope.register(["Mod", "Shift"], "Enter", onModEnter);
  }

  let listEl: HTMLInputElement | undefined = $state();
  /** The list's name cut in the middle, while it is too long for the pill */
  let shortListName = $state<string | null>(null);
  const listInput = suggester((el) => new ListSuggest(ctx.app, el, ctx.store, { current: () => list.name, onPick: (name) => void moveToList(name) }), registerModEnter);

  let tagSuggest: TagSuggest | null = null;
  const tagInput = suggester(
    (el) => new TagSuggest(ctx.app, el, ctx.store, { multi: false, exclude: () => task.tags || [], onPick: addTag }),
    (s) => registerModEnter((tagSuggest = s))
  );

  function onTagKey(ev: KeyboardEvent) {
    if (isImeEvent(ev)) return;
    const el = ev.currentTarget as HTMLInputElement;
    const plainEnter = ev.key === "Enter" && !ev.ctrlKey && !ev.metaKey;
    // While the suggestion list is open, Enter / Escape are handled by the list and no tag is added
    if ((plainEnter || ev.key === "Escape") && tagSuggest?.consumes(ev)) return;
    if (ev.key === "Enter") {
      addTag(el.value);
      el.value = "";
    }
  }

  // Goals: pills of the task's goal links, an input that adds one; saved at once
  // @tg: implements:: [[openspec:goals#Goals in the drawer]] {reviewed: "fp:0fe0ff040c4d"}
  function openGoal(link: string) {
    void ctx.app.workspace.openLinkText(link, list.path);
  }

  // @tg: implements:: [[openspec:task-detail#Drawer footer]] {reviewed: "fp:fd429814e830"}
  async function remove() {
    reportChange(task.id, "delete", "drawer");
    await ctx.store.remove(task.id);
    ctx.selectedId = null;
    new Notice(tr("common.deleted"));
  }

  // ---------- Completing or failing with a note or on another day ----------

  /** The open popover of the "Complete" or "Failed" button's menu, with that button as its anchor */
  let completePopover = $state<{ kind: "date" | "note"; fail: boolean; anchor: HTMLElement } | null>(null);
  let notePopover = $state<CompleteNotePopover>();

  /**
   * Right-click menu of "Complete" and "Failed" (open tasks only): close the task yesterday, on its planned date (unless it
   * has none or it is still to come), on a date picked in a popover, or with a note
   */
  // @tg: implements:: [[openspec:task-detail#Completing on another day]]
  // @tg: implements:: [[openspec:task-detail#Completing with a note]]
  // @tg: implements:: [[openspec:task-detail#Failing on another day or with a note]]
  function openCompleteMenu(ev: MouseEvent, fail: boolean) {
    if (!isOpenStatus(task.status)) return;
    ev.preventDefault();
    ev.stopPropagation();
    const button = ev.currentTarget as HTMLElement;
    const due = task.due;
    const menu = new Menu();
    menu.addItem((m) =>
      m
        .setTitle(fail ? tr("view.failedYesterday") : tr("view.completedYesterday"))
        .setIcon("calendar-arrow-left")
        .onClick(() => closeOn(fmtDate(addDays(new Date(), -1)), fail))
    );
    if (due && due <= today()) {
      menu.addItem((m) =>
        m
          .setTitle(fail ? tr("view.failedOnDueDate") : tr("view.completedOnDueDate"))
          .setIcon("calendar-clock")
          .onClick(() => closeOn(due, fail))
      );
    }
    menu.addItem((m) =>
      m
        .setTitle(fail ? tr("view.failedOnMenu") : tr("view.completedOnMenu"))
        .setIcon(fail ? "calendar-x" : "calendar-check")
        .onClick(() => (completePopover = { kind: "date", fail, anchor: button }))
    );
    menu.addSeparator();
    menu.addItem((m) =>
      m
        .setTitle(fail ? tr("view.failWithNote") : tr("view.completeWithNote"))
        .setIcon("message-square-text")
        .onClick(() => (completePopover = { kind: "note", fail, anchor: button }))
    );
    menu.showAtMouseEvent(ev);
  }

  /** Complete or fail the task on `date` */
  function closeOn(date: string, fail: boolean) {
    completePopover = null;
    if (isOpenStatus(task.status)) {
      reportToggle(ctx.store, task.id, "drawer", fail);
      void ctx.store.toggle(task.id, fail, date);
    }
  }

  /** Complete or fail with the note of the popover; a title or note still being edited is saved first, since the note is added to it */
  async function closeWithNote(note: string, date: string, fail: boolean) {
    completePopover = null;
    await flushAll();
    if (!isOpenStatus(task.status)) return;
    reportToggle(ctx.store, task.id, "drawer", fail);
    await ctx.store.completeWithNote(task.id, note, date, fail);
  }

  function cancelCompletePopover() {
    const anchor = completePopover?.anchor;
    completePopover = null;
    if (anchor?.isConnected && document.activeElement?.closest(".qx-completed-on")) anchor.focus();
  }

  // @tg: implements:: [[openspec:task-detail#Drawer footer]]
  function openInFile() {
    void ctx.flushPendingEdits().then(() => ctx.openTaskInFile(task.id));
  }
</script>

{#snippet subtask(c: { id: string; title: string; done: boolean })}
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div class="qx-subtask" class:is-done={c.done} data-sort-key={c.id} oncontextmenu={(ev) => openSubMenu(ev, c.id)} {@attach longPress((pos) => pressSub(pos, c.id))}>
    <span class="qx-sort-grip" {@attach tooltip(tr("view.dragToReorder"), { placement: "top" })} {@attach icon("grip-vertical")}></span>
    <input type="checkbox" checked={c.done} data-focus-key="sub-done:{c.id}" onchange={() => void ctx.store.toggle(c.id)} />
    <input type="text" value={c.title} data-focus-key="sub-title:{c.id}" onchange={(ev) => onSubTitleChange(ev, c.id, c.title)} />
    <IconButton class="qx-sub-more" icon="ellipsis" tip={tr("view.moreOptions")} data-focus-key="sub-more:{c.id}" onclick={(ev) => openSubMenu(ev, c.id)} />
    <button data-focus-key="sub-del:{c.id}" onclick={() => void ctx.store.remove(c.id)}>×</button>
  </div>
{/snippet}

{#snippet linkRow(key: string, l: { type: keyof typeof LINK_TYPES; target: string; label: string; note?: string; url?: string })}
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div class="qx-subtask qx-link-row" data-sort-key={key} oncontextmenu={(ev) => openLinkMenu(ev, l)} {@attach longPress((pos) => openLinkMenu(pos, l))}>
    <span class="qx-sort-grip" {@attach tooltip(tr("view.dragToReorder"), { placement: "top" })} {@attach icon("grip-vertical")}></span>
    <span class="qx-link-ic" {@attach tooltip(tr(LINK_TYPES[l.type].label))} {@attach icon(LINK_TYPES[l.type].icon)}></span>
    {#if canOpenLink(l)}
      <button
        class="qx-link-label"
        data-focus-key={key}
        {@attach tooltip(l.label === (l.url ?? l.note) ? undefined : (l.url ?? l.note), { placement: "top" })}
        onclick={() => openLink(l)}>{l.label}</button
      >
    {:else}
      <span class="qx-link-label" {@attach tooltip(l.label === l.note ? undefined : l.note, { placement: "top" })}>{l.label}</span>
    {/if}
    <IconButton class="qx-sub-more" icon="ellipsis" tip={tr("view.moreOptions")} data-focus-key="{key}:more" onclick={(ev) => openLinkMenu(ev, l)} />
    <IconButton class="qx-link-rm" icon="x" tip={tr("links.removeLink")} onclick={() => void ctx.store.removeLink(task.id, l.target)} />
  </div>
{/snippet}

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div class="qx-detail" data-task-id={t.id} bind:this={root} {onkeydown} {@attach swipeClose("right", closeFlushed)} {@attach keepTab}>
  <div class="qx-detail-head">
    <button class="qx-mobile-back-btn" data-focus-key="back" onclick={closeFlushed}>{tr("view.back")}</button>
    <!-- The list pill can be clicked to change the task's list directly -->
    <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
    <div
      class="qx-detail-listpill qx-detail-list-picker {listColorClass(listInfo.color)}"
      style:--qx-c={listColorVar(listInfo.color)}
      {@attach tooltip(list.name, { placement: "top" })}
      onclick={(ev) => {
        if (ev.target !== listEl) listEl?.focus();
      }}
    >
      <span class="qx-list-ic qx-list-ic-sm {listColorClass(listInfo.color)}" style:--qx-c={listColorVar(listInfo.color)} {@attach icon(listInfo.icon)}></span>
      <span class="qx-detail-list-name">
        <input
          class={["qx-detail-list-input", shortListName !== null && "is-shortened"]}
          type="text"
          {@attach tooltip(list.name, { placement: "top" })}
          aria-describedby="{uid}-list-hint"
          data-focus-key="list"
          value={list.name}
          bind:this={listEl}
          {@attach listInput}
          {@attach fitInputText(list.name, (short) => (shortListName = short))}
        />
        <span id="{uid}-list-hint" hidden>{tr("view.changeList")}</span>
        {#if shortListName !== null}<span class="qx-detail-list-short" aria-hidden="true">{shortListName}</span>{/if}
      </span>
      <span class="qx-detail-list-chev" {@attach icon("chevron-down")}></span>
    </div>
    <!-- The task's status: a click opens the status menu -->
    <!-- @tg: implements:: [[openspec:task-statuses#Status menu]] -->
    <button
      class="qx-detail-status {listColorClass(listInfo.color)}"
      style:--qx-c={listColorVar(listInfo.color)}
      data-focus-key="status"
      aria-haspopup="menu"
      onclick={(ev) => openStatusMenu(ctx, ev, [task.id], "drawer")}
      ><span class="qx-detail-status-ic" {@attach statusMark(t.status)}></span><span class="qx-detail-status-label">{boxLabel(t.status)}</span></button
    >
    <IconButton class="qx-icon-btn" icon="x" tip={tips.close} data-focus-key="close" onclick={() => ctx.hideDetail()} />
  </div>

  <div class="qx-detail-body">
    <textarea
      class="qx-detail-title qx-auto-ta"
      placeholder={tr("view.taskName")}
      data-focus-key="title"
      rows="1"
      value={titleText}
      oninput={onTitleInput}
      onchange={onTitleChange}
      onkeydown={onTitleKey}
      {@attach autoSize(36, 220, titleText)}
    ></textarea>

    <div class="qx-detail-label">{tr("view.note")}</div>
    <textarea
      bind:this={noteEl}
      class="qx-detail-note qx-auto-ta"
      placeholder={tr("view.addANote")}
      data-focus-key="note"
      rows="1"
      value={noteText}
      oninput={onNoteInput}
      onblur={() => void flushNote(true)}
      {@attach autoSize(38, 320, noteText)}
    ></textarea>

    <div class="qx-detail-subhead">
      <CollapseToggle
        label={tr("links.subtasksAndLinks")}
        labelClass="qx-detail-label"
        bind:collapsed={subsCollapsed}
        typeTarget={() => root.querySelector<HTMLInputElement>(".qx-sub-add")}
      />
      <span class="qx-detail-counts">
        {#if t.links.length}
          <span class="qx-col-count qx-link-count" {@attach tooltip(tr("links.count", { count: t.links.length }))}
            ><span class="qx-link-count-ic" {@attach icon("link-interlocked")}></span>{t.links.length}</span
          >
        {/if}
        {#if t.subs.length}<ColCount n={t.subs.length} text="{doneSubs.length}/{t.subs.length}" />{/if}
      </span>
    </div>
    {#if !subsCollapsed}
      <div class="qx-sub-list" {@attach reorderSubs}>
        {#each openItems as it (it.key)}{#if it.sub}{@render subtask(it.sub)}{:else if it.link}{@render linkRow(it.key, it.link)}{/if}{/each}
      </div>
      {#if doneSubs.length}
        <!-- svelte-ignore a11y_click_events_have_key_events -->
        <div class="qx-sub-done-toggle qx-sub-done-detail" onclick={toggleDoneSubs}>
          <span class="qx-done-chev" {@attach chevron(showDoneSubs)}></span>
          <span>{tr("common.completedSubtasks", { n: doneSubs.length })}</span>
        </div>
        {#if showDoneSubs}
          <div class="qx-sub-list" {@attach reorderSubs}>
            {#each doneSubs as c (c.id)}{@render subtask(c)}{/each}
          </div>
        {/if}
      {/if}

      <div class="qx-quickadd-box qx-sub-add-box">
        <IconButton
          class="qx-quickadd-ic qx-add-mode"
          icon={addsLinks ? "link-interlocked" : "plus"}
          tip={tr(addsLinks ? "links.addsLinks" : "links.addsSubtasks")}
          placement="top"
          data-focus-key="add-mode"
          onclick={switchAddMode}
        />
        {#if addsLinks}
          <input
            class="qx-sub-add qx-link-add"
            type="text"
            placeholder={tr("links.addLink")}
            data-focus-key="link-add"
            bind:value={addText}
            onkeydown={onAddLinkKey}
            {@attach linkInput}
          />
        {:else}
          <input class="qx-sub-add" type="text" placeholder="" data-focus-key="sub-add" bind:value={addText} onkeydown={onAddSubKey} />
        {/if}
      </div>
    {/if}

    <!-- Grouped card for date, time and repeat attributes -->
    <div class="qx-detail-sec qx-prop-group qx-prop-date">
      <div class="qx-detail-date-head">
        <span class="qx-detail-label">{tr("view.dateRepeat")}</span>
        {#if t.startDate && t.due && t.startDate < t.due}
          <span class="qx-add-span-badge">{tr("common.durationDays", { days: diffDays(t.startDate, t.due) + 1 })}</span>
        {/if}
      </div>
      <div class="qx-detail-row qx-detail-pair">
        <div class="qx-add-field-col">
          <span class="qx-add-field-cap">{tr("common.startDateOptionalMultiDay")}</span>
          <input
            class="qx-field-date"
            type="date"
            value={t.startDate || ""}
            {@attach tooltip(tr("view.startDateOptionalForMultiDay"), { placement: "top" })}
            data-focus-key="start"
            {@attach startSave}
          />
        </div>
        <div class="qx-add-field-col">
          <span class="qx-add-field-cap">{tr("common.dueDate")}</span>
          <input class="qx-field-date" type="date" value={t.due || ""} {@attach tooltip(tr("common.dueDate"), { placement: "top" })} data-focus-key="due" {@attach dueSave} />
        </div>
      </div>
      <div class="qx-detail-row qx-detail-pair">
        <div class="qx-add-field-col">
          <span class="qx-add-field-cap">{tr("common.deadline")}</span>
          <input
            class="qx-field-date qx-field-deadline"
            type="date"
            value={t.deadline || ""}
            {@attach tooltip(tr("common.deadlineTip"), { placement: "top" })}
            data-focus-key="deadline"
            {@attach deadlineSave}
          />
        </div>
        {#if !isOpenStatus(t.status)}
          {@const label = isCompletedStatus(t.status) ? tr("view.completedOnTitle") : tr("view.failedOnTitle")}
          <div class="qx-add-field-col">
            <span class="qx-add-field-cap">{label}</span>
            <input
              class="qx-field-date"
              type="date"
              max={today()}
              value={t.completedAt || ""}
              {@attach tooltip(label, { placement: "top" })}
              data-focus-key="completed"
              {@attach completedSave}
            />
          </div>
        {/if}
      </div>
      <div class="qx-detail-row qx-detail-pair">
        <div class="qx-add-field-col">
          <span class="qx-add-field-cap">{tr("view.time")}</span>
          <input class="qx-field-date" type="time" value={t.time || ""} {@attach tooltip(tr("view.timeOptional"), { placement: "top" })} data-focus-key="time" {@attach timeSave} />
        </div>
        <div class="qx-add-field-col">
          <span class="qx-add-field-cap">{tr("view.repeat")}</span>
          <select
            class="qx-field-repeat"
            data-focus-key="repeat"
            value={t.repeat || ""}
            onchange={(ev) => void ctx.store.update(task.id, { repeat: ev.currentTarget.value || null })}
          >
            {#each repeatChoices as o (o)}<option value={o}>{o ? humanRepeat(o) : tr("common.noRepeat")}</option>{/each}
          </select>
        </div>
      </div>
      {#if isOpenStatus(t.status) && quickDates.length}
        <!-- svelte-ignore a11y_interactive_supports_focus -->
        <div class="qx-detail-row qx-detail-quick" role="toolbar" onkeydown={onQuickKey}>
          {#each quickDates as q, i (q.label)}
            <button
              class="qx-btn qx-btn-xs"
              data-focus-key="quick:{q.label}"
              data-focus-group="quick"
              tabindex={i === quickTabStop ? 0 : -1}
              onfocus={() => (ctx.detailQuickIndex = i)}
              onclick={() => quickDate(q.date)}>{q.label}</button
            >
          {/each}
        </div>
      {/if}
    </div>

    <!-- Time: the planned length, the time spent and the focus timer -->
    <div class="qx-detail-sec qx-prop-group qx-prop-time">
      <div class="qx-detail-date-head">
        <span class="qx-detail-label">{tr("view.timeRow")}</span>
        {#if timeTotal}<span class="qx-detail-time-total" class:is-over={timeTotal.over}>{tr("view.timeTotal", { time: timeTotal.text })}</span>{/if}
      </div>
      <div class="qx-detail-row qx-detail-pair">
        <div class="qx-add-field-col">
          <span class="qx-add-field-cap">{tr("view.estimate")}</span>
          <input
            class="qx-field-time qx-field-estimate"
            type="text"
            placeholder="2h"
            value={t.estimate ? formatDuration(t.estimate) : ""}
            data-focus-key="estimate"
            onchange={(ev) => onTimeChange(ev, "estimate")}
          />
        </div>
        <div class="qx-add-field-col">
          <span class="qx-add-field-cap">{tr("view.spent")}</span>
          <input
            class="qx-field-time qx-field-spent"
            type="text"
            placeholder="0m"
            value={t.spent ? formatDuration(t.spent) : ""}
            data-focus-key="spent"
            onchange={(ev) => onTimeChange(ev, "spent")}
          />
        </div>
      </div>
      <FocusControls {ctx} {task} open={isOpenStatus(t.status)} />
    </div>

    <!-- Priority: colored quadrant pills consistent with the "New task" modal -->
    <div class="qx-detail-date-head qx-detail-pri-head">
      <span class="qx-detail-label">{tr("common.priority")}</span>
      {#if t.postponed > 0}<span class="qx-detail-od-badge">{tr("view.postponedBadge", { count: t.postponed })}</span>{/if}
    </div>
    <PillGroup
      tip={withShortcut}
      class="qx-detail-pri-pills"
      pills={PRIORITIES}
      selected={PRIORITIES.findIndex((o) => o.imp === t.important && o.urg === t.urgent)}
      focusGroup="pri"
      onSelect={(i) => {
        const o = PRIORITIES[i];
        if (o.imp !== t.important || o.urg !== t.urgent) void ctx.store.update(task.id, { important: o.imp, urgent: o.urg });
      }}
    />

    <div class="qx-detail-label">{tr("common.tags")}</div>
    <div class="qx-detail-tags qx-field-tag-box">
      {#each t.tags as tg (tg)}
        {#if tg === editingTag}
          <span class="qx-detail-tag-pill">
            <TagEdit app={ctx.app} store={ctx.store} tag={tg} exclude={() => task.tags || []} attach={(make) => suggester<TagSuggest>(make, registerModEnter)} onDone={tagEdited} />
          </span>
        {:else}
          <RemovablePill class="qx-detail-tag-pill" label="#{tg}" onEdit={() => (editingTag = tg)} editTip={tr("view.editTagTip")} onRemove={() => removeTag(tg)} />
        {/if}
      {/each}
      <input class="qx-tag-input" type="text" placeholder={tr("view.addTag")} data-focus-key="tag-input" bind:this={tagEl} onkeydown={onTagKey} {@attach tagInput} />
    </div>

    <div class="qx-detail-label">{tr("goals.goals")}</div>
    <div class="qx-detail-goals">
      <GoalPicker
        app={ctx.app}
        store={ctx.store}
        pills={t.goals}
        chosen={() => ctx.store.goalsOf(task, list)}
        onAdd={(g) => void ctx.store.addTaskGoal(task.id, g)}
        onRemove={(link) => void ctx.store.removeGoalLink(task.id, link)}
        onOpen={hostSupports("openNotes") ? openGoal : undefined}
        onSuggest={registerModEnter}
      />
    </div>

    <TaskDeps {ctx} {list} {task} />
  </div>

  <div class="qx-detail-btns">
    <button
      class="qx-btn-primary"
      {@attach tooltip(isOpenStatus(t.status) ? tips.complete : undefined, { placement: "top" })}
      data-focus-key="btn:done"
      data-focus-group="bottom"
      onclick={() => {
        reportToggle(ctx.store, task.id, "drawer");
        void ctx.store.toggle(task.id);
      }}
      oncontextmenu={(ev) => openCompleteMenu(ev, false)}
    >
      {isOpenStatus(t.status) ? tr("common.complete") : tr("common.reopen")}
    </button>
    {#if isOpenStatus(t.status)}
      <button
        class="qx-btn"
        data-focus-key="btn:fail"
        data-focus-group="bottom"
        onclick={() => {
          reportToggle(ctx.store, task.id, "drawer", true);
          void ctx.store.toggle(task.id, true);
        }}
        oncontextmenu={(ev) => openCompleteMenu(ev, true)}>{tr("view.failed")}</button
      >
    {/if}
    {#if hostSupports("openNotes")}
      <button class="qx-btn" data-focus-key="btn:open" data-focus-group="bottom" onclick={openInFile}>{tr("common.openFile")}</button>
    {/if}
    <button class="qx-btn qx-btn-danger" data-focus-key="btn:delete" data-focus-group="bottom" onclick={remove}>{tr("common.delete")}</button>
  </div>
</div>

{#if completePopover && isOpenStatus(t.status)}
  {@const { kind, fail, anchor } = completePopover}
  {#if kind === "note"}
    <CompleteNotePopover bind:this={notePopover} {anchor} {fail} onCommit={(note, date) => closeWithNote(note, date, fail)} onCancel={cancelCompletePopover} />
  {:else}
    <CompletedOnPopover
      {anchor}
      {fail}
      initial={fmtDate(addDays(new Date(), -1))}
      max={today()}
      onCommit={(date) => closeOn(date, fail)}
      onCancel={cancelCompletePopover}
    />
  {/if}
{/if}
