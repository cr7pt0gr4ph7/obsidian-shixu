// Task detail drawer: editing a task's title, list, dates, time, repeat, priority, tags, subtasks and note
import { Notice, setIcon } from "obsidian";
import { addDays, diffDays, fmtDate, humanRepeat, parseDateOrToday, today } from "../../parser/dates";
import { tr } from "../../i18n";
import { createPillLabel, initPillGroup, syncPillGroup } from "../controls/pills";
import { initToolbarGroup } from "../controls/toolbar";
import { autoSizeTextarea } from "../controls/textarea";
import { isImeEvent } from "../ime";
import type { ListInfo, TaskNode } from "../../store";
import { TagSuggest } from "../suggest/tag";
import { isValidTag } from "../../tags";
import { colCount } from "../widgets";
import type { ShixuViewContext } from "../context";

export class TaskDetail {
  static build(ctx: ShixuViewContext, el: HTMLElement, list: ListInfo, t: TaskNode) {
    const head = el.createDiv("sx-detail-head");
    const backBtn = head.createEl("button", { cls: "sx-mobile-back-btn", text: tr("view.back"), attr: { "data-focus-key": "back" } });
    backBtn.addEventListener("click", () => {
      void ctx.flushPendingEdits().then(() => {
        ctx.selectedId = null;
        ctx.render();
      });
    });

    // The list pill at the top left can be clicked to change the task's list directly (with theme-colored background + icon + dropdown arrow)
    const listColor = ctx.store.colorOf(list.name);
    const listPill = head.createDiv(`sx-detail-listpill sx-detail-list-picker c-${listColor}`);
    listPill.title = tr("view.clickToChangeList");
    const ic = listPill.createSpan(`sx-list-ic sx-list-ic-sm c-${listColor}`);
    setIcon(ic, ctx.store.iconOf(list.name));
    const ls = listPill.createEl("select", { cls: "sx-detail-list-select", title: tr("view.changeList"), attr: { "data-focus-key": "list" } });
    for (const l of ctx.store.lists) {
      const opt = ls.createEl("option", { text: l.name });
      opt.value = l.name;
    }
    ls.value = list.name;
    ls.addEventListener("change", () => {
      const targetName = ls.value;
      if (!targetName || targetName === list.name) return;
      void (async () => {
        await ctx.flushPendingEdits();
        const movedId = await ctx.store.moveTask(t.id, targetName);
        if (movedId) {
          ctx.selectedId = movedId;
          new Notice(tr("view.movedToListDetail", { targetName }));
        }
      })();
    });
    const listChev = listPill.createSpan("sx-detail-list-chev");
    setIcon(listChev, "chevron-down");

    const close = head.createEl("button", { cls: "sx-icon-btn", title: tr("view.close"), attr: { "data-focus-key": "close" } });
    setIcon(close, "x");
    close.addEventListener("click", () => {
      ctx.selectedId = null;
      ctx.render();
    });

    const body = el.createDiv("sx-detail-body");
    const title = body.createEl("textarea", { cls: "sx-detail-title sx-auto-ta", placeholder: tr("view.taskName"), attr: { "data-focus-key": "title" } });
    title.rows = 1;
    title.value = t.title;
    const resizeTitle = () => autoSizeTextarea(title, 36, 220);
    window.requestAnimationFrame(resizeTitle);
    window.setTimeout(() => {
      if (title.isConnected) resizeTitle();
    }, 60);
    title.addEventListener("input", () => {
      if (/[\r\n]/.test(title.value)) {
        const pos = title.selectionStart ?? title.value.length;
        title.value = title.value.replace(/[\r\n]+/g, " ");
        title.setSelectionRange(pos, pos);
      }
      resizeTitle();
    });
    title.addEventListener("change", () => {
      const v = title.value.replace(/[\r\n]+/g, " ").trim();
      if (!v) {
        title.value = t.title;
        resizeTitle();
      } else if (v !== t.title) {
        void ctx.store.update(t.id, { title: v });
      }
    });
    title.addEventListener("keydown", (ev) => {
      if (!isImeEvent(ev) && ev.key === "Enter") {
        ev.preventDefault();
        title.blur();
      }
    });

    // Note area (auto-adjusts its height to the text content)
    body.createDiv("sx-detail-label").setText(tr("view.note"));
    const note = body.createEl("textarea", { cls: "sx-detail-note sx-auto-ta", placeholder: tr("view.addANote"), attr: { "data-focus-key": "note" } });
    note.rows = 1;
    note.value = t.note.join("\n");
    window.requestAnimationFrame(() => autoSizeTextarea(note, 38, 320));
    let noteTimer: number | null = null;
    let noteDirty = false;
    const flushNote = async (emit = false) => {
      if (noteTimer !== null) {
        window.clearTimeout(noteTimer);
        noteTimer = null;
      }
      if (!noteDirty) return;
      noteDirty = false;
      const nextNote = note.value.split(/\r?\n/).filter((x) => x.trim());
      if (nextNote.join("\n") !== t.note.join("\n")) {
        await ctx.store.update(t.id, { note: nextNote }, emit);
      }
    };
    // While editing, date/time inputs only note the change; it is saved when leaving the input (or closing the drawer, Ctrl+Enter), see saveOnLeave
    const pendingFieldSaves: (() => void)[] = [];
    ctx.pendingDetailFlush = async () => {
      for (const save of pendingFieldSaves) save();
      await flushNote(false);
    };
    note.addEventListener("input", () => {
      autoSizeTextarea(note, 38, 320);
      noteDirty = true;
      if (noteTimer !== null) window.clearTimeout(noteTimer);
      noteTimer = window.setTimeout(() => void flushNote(false), 600);
    });
    note.addEventListener("blur", () => {
      void flushNote(true);
    });

    const subHead = body.createDiv("sx-detail-subhead");
    subHead.createDiv("sx-detail-label").setText(tr("view.subtasks"));
    if (t.children.length) {
      const done = t.children.filter((c) => c.status !== " ").length;
      colCount(subHead, t.children.length, `${done}/${t.children.length}`);
    }

    const renderDetailSub = (c: TaskNode) => {
      const r = body.createDiv("sx-subtask" + (c.status !== " " ? " is-done" : ""));
      const cb = r.createEl("input", { type: "checkbox", attr: { "data-focus-key": `sub-done:${c.id}` } });
      cb.checked = c.status !== " ";
      cb.addEventListener("change", () => void ctx.store.toggle(c.id));
      const ti = r.createEl("input", { type: "text", value: c.title, attr: { "data-focus-key": `sub-title:${c.id}` } });
      ti.addEventListener("change", () => {
        if (ti.value.trim()) void ctx.store.update(c.id, { title: ti.value.trim() });
        else ti.value = c.title;
      });
      const del = r.createEl("button", { text: "×", attr: { "data-focus-key": `sub-del:${c.id}` } });
      del.addEventListener("click", () => void ctx.store.remove(c.id));
    };
    const openDetailSubs = t.children.filter((c) => c.status === " ");
    const doneDetailSubs = t.children.filter((c) => c.status !== " ");
    for (const c of openDetailSubs) renderDetailSub(c);
    if (doneDetailSubs.length) {
      const dKey = "detail:" + t.id;
      const showDone = ctx.expandedDoneSubs.has(dKey);
      const tog = body.createDiv("sx-sub-done-toggle sx-sub-done-detail");
      setIcon(tog.createSpan("sx-done-chev"), showDone ? "chevron-down" : "chevron-right");
      tog.createSpan().setText(tr("common.completedSubtasks", { n: doneDetailSubs.length }));
      tog.addEventListener("click", () => {
        if (ctx.expandedDoneSubs.has(dKey)) ctx.expandedDoneSubs.delete(dKey);
        else ctx.expandedDoneSubs.add(dKey);
        ctx.render();
      });
      if (showDone) {
        for (const c of doneDetailSubs) renderDetailSub(c);
      }
    }

    const addSubBox = body.createDiv("sx-quickadd-box sx-sub-add-box");
    setIcon(addSubBox.createSpan("sx-quickadd-ic"), "plus");
    const addSub = addSubBox.createEl("input", { cls: "sx-sub-add", type: "text", placeholder: "", attr: { "data-focus-key": "sub-add" } });
    addSub.addEventListener("keydown", (ev) => {
      void (async () => {
      if (isImeEvent(ev)) return;
      if (ev.key === "Enter" && addSub.value.trim()) {
        ev.preventDefault();
        ctx.focusSubtaskInput = true;
        await ctx.store.addTask(list.name, addSub.value.trim(), t.id);
        addSub.value = "";
      }

      })();
    });

    // Grouped card for date, time and repeat attributes (soft light tint)
    const schedCard = body.createDiv("sx-detail-sec sx-prop-group sx-prop-date");
    const dateHead = schedCard.createDiv("sx-detail-date-head");
    dateHead.createSpan("sx-detail-label").setText(tr("view.dateRepeat"));
    if (t.startDate && t.due && t.startDate < t.due) {
      dateHead.createSpan("sx-add-span-badge").setText(tr("common.durationDays", { days: diffDays(t.startDate, t.due) + 1 }));
    }
    const spanRow = schedCard.createDiv("sx-detail-row sx-detail-pair");
    const startWrap = spanRow.createDiv("sx-add-field-col");
    startWrap.createSpan("sx-add-field-cap").setText(tr("common.startDateOptionalMultiDay"));
    const startInp = startWrap.createEl("input", { cls: "sx-field-date", type: "date", value: t.startDate || "", title: tr("view.startDateOptionalForMultiDay"), attr: { "data-focus-key": "start" } });
    /**
     * Date/time inputs: typing segment by segment fires change for every segment; saving immediately would redraw the drawer mid-input,
     * interrupting the input and storing an incomplete date (e.g. year 0002). So while focused only the change is noted, and it is saved on leaving the input;
     * changes made without focus (e.g. programmatically or via a touch picker) are still saved immediately.
     */
    const saveOnLeave = (inp: HTMLInputElement, save: () => void) => {
      let dirty = false;
      // Track focus ourselves: when typing segment by segment, Chromium reports document.activeElement as body in the change event
      let focused = false;
      const flush = () => {
        if (!dirty) return;
        dirty = false;
        save();
      };
      inp.addEventListener("focus", () => (focused = true));
      inp.addEventListener("blur", () => {
        focused = false;
        flush();
      });
      inp.addEventListener("change", () => {
        if (focused) dirty = true;
        else save();
      });
      pendingFieldSaves.push(flush);
    };
    saveOnLeave(startInp, () => {
      const nextStart = startInp.value || null;
      if (nextStart === (t.startDate || null)) return;
      const patch: Partial<TaskNode> = { startDate: nextStart };
      if (nextStart && !t.due) patch.due = nextStart;
      void ctx.store.update(t.id, patch);
    });
    const dueWrap = spanRow.createDiv("sx-add-field-col");
    dueWrap.createSpan("sx-add-field-cap").setText(tr("common.dueDate"));
    const due = dueWrap.createEl("input", { cls: "sx-field-date", type: "date", value: t.due || "", title: tr("common.dueDate"), attr: { "data-focus-key": "due" } });
    saveOnLeave(due, () => {
      if ((due.value || null) !== (t.due || null)) void ctx.store.update(t.id, { due: due.value || null });
    });

    const metaRow = schedCard.createDiv("sx-detail-row sx-detail-pair");
    const timeWrap = metaRow.createDiv("sx-add-field-col");
    timeWrap.createSpan("sx-add-field-cap").setText(tr("view.time"));
    const time = timeWrap.createEl("input", { cls: "sx-field-date", type: "time", value: t.time || "", title: tr("view.timeOptional"), attr: { "data-focus-key": "time" } });
    saveOnLeave(time, () => {
      if ((time.value || null) !== (t.time || null)) void ctx.store.update(t.id, { time: time.value || null });
    });

    const repWrap = metaRow.createDiv("sx-add-field-col");
    repWrap.createSpan("sx-add-field-cap").setText(tr("view.repeat"));
    const rep = repWrap.createEl("select", { cls: "sx-field-repeat", attr: { "data-focus-key": "repeat" } });
    const options = ["", "every day", "every weekday", "every week", "every month", "every year"];
    for (const o of options) {
      const opt = rep.createEl("option", { text: o ? humanRepeat(o) : tr("common.noRepeat") });
      opt.value = o;
    }
    if (t.repeat && !options.includes(t.repeat)) {
      const opt = rep.createEl("option", { text: humanRepeat(t.repeat) });
      opt.value = t.repeat;
    }
    rep.value = t.repeat || "";
    rep.addEventListener("change", () => void ctx.store.update(t.id, { repeat: rep.value || null }));

    if (t.status === " ") {
      const base = parseDateOrToday(today());
      const quickRow = schedCard.createDiv("sx-detail-row sx-detail-quick");
      const quickBtns: HTMLButtonElement[] = [];
      const q = (label: string, dateStr: string | null) => {
        const btn = quickRow.createEl("button", { cls: "sx-btn sx-btn-xs", text: label, attr: { "data-focus-key": `quick:${label}`, "data-focus-group": "quick" } });
        btn.addEventListener("click", () => {
          if (dateStr === null) void ctx.store.update(t.id, { due: null, startDate: null });
          else void ctx.store.postpone(t.id, dateStr);
        });
      }
      q(tr("common.today"), today());
      q(tr("common.tomorrow"), fmtDate(addDays(base, 1)));
      q(tr("view.weekend"), fmtDate(addDays(base, (6 - base.getDay() + 7) % 7 || 6)));
      q(tr("view.nextWeek"), fmtDate(addDays(base, 7)));
      q(tr("view.nextMonth"), fmtDate(new Date(base.getFullYear(), base.getMonth() + 1, Math.min(base.getDate(), new Date(base.getFullYear(), base.getMonth() + 2, 0).getDate()))));
      if (t.due || t.startDate) q(tr("common.clear"), null);
      initToolbarGroup(quickRow, quickBtns, ctx.detailQuickIndex, (i) => (ctx.detailQuickIndex = i));
    }

    // Priority: colored quadrant pills consistent with the "New task" modal
    const priHead = body.createDiv("sx-detail-date-head sx-detail-pri-head");
    priHead.createSpan("sx-detail-label").setText(tr("common.priority"));
    if (t.postponed > 0) priHead.createSpan("sx-detail-od-badge").setText(tr("view.postponedBadge", { count: t.postponed }));
    const priPills = body.createDiv("sx-detail-pri-pills");
    initPillGroup(priPills);
    const priOpts = [
      { label: tr("common.importantUrgent"), imp: true, urg: true, cls: "is-q1" },
      { label: tr("common.important"), imp: true, urg: false, cls: "is-q2" },
      { label: tr("common.urgent"), imp: false, urg: true, cls: "is-q3" },
      { label: tr("common.normal"), imp: false, urg: false, cls: "is-q4" },
    ];
    const priBtns: HTMLButtonElement[] = [];
    for (const o of priOpts) {
      const active = t.important === o.imp && t.urgent === o.urg;
      const b = priPills.createEl("button", { cls: `sx-add-pill sx-pri-pill ${o.cls}`, attr: { "data-focus-key": `pri:${o.label}`, "data-focus-group": "pri" } });
      b.createSpan("sx-pri-dot");
      createPillLabel(b, o.label);
      b.addEventListener("click", () => {
        if (active) return;
        void ctx.store.update(t.id, { important: o.imp, urgent: o.urg });
      });
      priBtns.push(b);
    }
    syncPillGroup(priBtns, (i) => t.important === priOpts[i].imp && t.urgent === priOpts[i].urg);

    // Tags area (soft light cyan background)
    body.createDiv("sx-detail-label").setText(tr("common.tags"));
    const tagRow = body.createDiv("sx-detail-tags sx-field-tag-box");
    for (const tg of t.tags || []) {
      const pill = tagRow.createSpan("sx-detail-tag-pill");
      pill.createSpan().setText("#" + tg);
      const rm = pill.createSpan("sx-tag-rm");
      rm.setText("×");
      rm.addEventListener("click", () => {
        void ctx.store.update(t.id, { tags: (t.tags || []).filter((x) => x !== tg) });
      });
    }
    const tagInput = tagRow.createEl("input", { cls: "sx-tag-input", type: "text", placeholder: tr("view.addTag"), attr: { "data-focus-key": "tag-input" } });
    const addTag = (raw: string) => {
      const clean = raw.trim().replace(/^#+/, "").replace(/\s+/g, "");
      if (clean && !isValidTag(clean)) {
        new Notice(tr("view.invalidTag"));
        return;
      }
      if (clean && !(t.tags || []).includes(clean)) {
        void ctx.store.update(t.id, { tags: [...(t.tags || []), clean] });
      }
    };
    const tagSuggest = new TagSuggest(ctx.app, tagInput, ctx.store, {
      multi: false,
      exclude: () => t.tags || [],
      onPick: addTag,
    });
    tagInput.addEventListener("keydown", (ev) => {
      if (isImeEvent(ev)) return;
      const plainEnter = ev.key === "Enter" && !ev.ctrlKey && !ev.metaKey;
      // While the suggestion list is open, Enter / Escape are handled by the list and no tag is added
      if ((plainEnter || ev.key === "Escape") && tagSuggest.consumes(ev)) return;
      if (ev.key === "Enter") {
        addTag(tagInput.value);
        tagInput.value = "";
      }
    });

    // Save and close via keyboard: Enter in a single-line input (and the title) commits that field and closes the drawer;
    // Ctrl/Cmd+Enter anywhere saves and closes, Ctrl/Cmd+Shift+Enter saves, completes and closes
    const saveAndClose = (markDone: boolean) => {
      const active = document.activeElement;
      // First blur the current input to trigger its change/blur save
      if (active instanceof HTMLElement && el.contains(active) && active.matches("input, textarea")) active.blur();
      void ctx.flushPendingEdits().then(async () => {
        if (markDone && t.status === " ") await ctx.store.toggle(t.id);
        if (ctx.selectedId === t.id) {
          ctx.selectedId = null;
          ctx.render();
        }
      });
    };
    ctx.detailSaveAndClose = saveAndClose;
    // While the tag suggestion list is open, key presses are handled by the list's own Scope: let Ctrl/Cmd(+Shift)+Enter save and close there too
    const onSuggestModEnter = (ev: KeyboardEvent) => {
      if (isImeEvent(ev)) return;
      tagSuggest.close();
      saveAndClose(ev.shiftKey);
      return false;
    };
    tagSuggest.scope.register(["Mod"], "Enter", onSuggestModEnter);
    tagSuggest.scope.register(["Mod", "Shift"], "Enter", onSuggestModEnter);
    el.addEventListener("keydown", (ev) => {
      if (ev.key !== "Enter" || isImeEvent(ev) || ev.altKey) return;
      const target = ev.target as HTMLElement;
      if (!(ev.ctrlKey || ev.metaKey)) {
        if (ev.shiftKey) return;
        const isTitle = target === title;
        if (!isTitle) {
          if (!(target instanceof HTMLInputElement)) return;
          if (!["text", "date", "time"].includes(target.type)) return;
          if (target.matches(".sx-sub-add, .sx-tag-input")) return;
        }
        ev.preventDefault();
        saveAndClose(false);
        return;
      }
      ev.preventDefault();
      ev.stopPropagation();
      saveAndClose(ev.shiftKey);
    });

    const btns = el.createDiv("sx-detail-btns");
    const doneBtn = btns.createEl("button", { cls: "sx-btn-primary", text: t.status === " " ? tr("common.complete") : tr("common.reopen"), attr: { "data-focus-key": "btn:done", "data-focus-group": "bottom" } });
    doneBtn.addEventListener("click", () => void ctx.store.toggle(t.id));
    if (t.status === " ") {
      const failBtn = btns.createEl("button", { cls: "sx-btn", text: tr("view.failed"), attr: { "data-focus-key": "btn:fail", "data-focus-group": "bottom" } });
      failBtn.addEventListener("click", () => void ctx.store.toggle(t.id, true));
    }
    const openBtn = btns.createEl("button", { cls: "sx-btn", text: tr("common.openFile"), attr: { "data-focus-key": "btn:open", "data-focus-group": "bottom" } });
    openBtn.addEventListener("click", () => {
      void ctx.flushPendingEdits().then(() => ctx.openTaskInFile(t.id));
    });
    const delBtn = btns.createEl("button", { cls: "sx-btn sx-btn-danger", text: tr("common.delete"), attr: { "data-focus-key": "btn:delete", "data-focus-group": "bottom" } });
    delBtn.addEventListener("click", () => {
      void (async () => {
      await ctx.store.remove(t.id);
      ctx.selectedId = null;
      ctx.render();
      new Notice(tr("common.deleted"));

      })();
    });
  }

  /** Saving and restoring focus in the detail drawer: the drawer is fully redrawn on data updates; afterwards focus returns to the same control */
  static captureFocus(ctx: ShixuViewContext): { taskId: string; key: string; group: string | null; selStart: number | null; selEnd: number | null } | null {
    const detail = ctx.contentEl.querySelector<HTMLElement>(".sx-detail");
    const active = document.activeElement;
    if (!detail?.dataset.taskId || !(active instanceof HTMLElement) || !detail.contains(active)) return null;
    const key = active.dataset.focusKey;
    if (!key) return null;
    let selStart: number | null = null;
    let selEnd: number | null = null;
    if (active instanceof HTMLTextAreaElement || (active instanceof HTMLInputElement && active.type === "text")) {
      selStart = active.selectionStart;
      selEnd = active.selectionEnd;
    }
    return { taskId: detail.dataset.taskId, key, group: active.dataset.focusGroup ?? null, selStart, selEnd };
  }

  static restoreFocus(ctx: ShixuViewContext, snap: ReturnType<typeof TaskDetail.captureFocus>) {
    if (!snap) return;
    const detail = ctx.contentEl.querySelector<HTMLElement>(".sx-detail");
    if (!detail || detail.dataset.taskId !== snap.taskId) return;
    // Don't override if other logic has already put focus inside the drawer (e.g. the input after adding a subtask)
    if (document.activeElement instanceof HTMLElement && detail.contains(document.activeElement)) return;
    let target = detail.querySelector<HTMLElement>(`[data-focus-key="${CSS.escape(snap.key)}"]`);
    if (!target && snap.group) {
      // The original control is gone (e.g. "Clear"): return to the group's current Tab stop
      const sel = `[data-focus-group="${CSS.escape(snap.group)}"]`;
      target = detail.querySelector<HTMLElement>(`${sel}[tabindex="0"]`) ?? detail.querySelector<HTMLElement>(sel);
    }
    if (!target) return;
    target.focus({ preventScroll: true });
    if (snap.selStart !== null && (target instanceof HTMLTextAreaElement || target instanceof HTMLInputElement)) {
      try {
        target.setSelectionRange(snap.selStart, snap.selEnd ?? snap.selStart);
      } catch {
        // Non-text inputs don't support setting the cursor position
      }
    }
  }
}

