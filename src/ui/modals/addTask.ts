import { Modal, App, Notice } from "obsidian";
import { tr } from "../../i18n";
import { today, parseDateOrToday, fmtDate, addDays, diffDays, humanRepeat } from "../../parser/dates";
import { TaskStore } from "../../store";
import { TagSuggest } from "../suggest/tag";
import { initPillGroup, syncPillGroup, createPillLabel } from "../controls/pills";
import { renderSmartPreview } from "../controls/smartPreview";
import { autoSizeTextarea } from "../controls/textarea";
import { isImeEvent } from "../utils";

/**
 * Shiguangxu-style flagship "New task" modal: auto-growing note
 * box + soft light-tinted attribute groups + multi-day start/end
 * dates + quadrants + create-and-complete.
 */
export class AddTaskModal extends Modal {
  private tagSuggest: TagSuggest | null = null;
  constructor(
    app: App,
    private store: TaskStore,
    private opts: {
      dateStr?: string;
      startDateStr?: string;
      timeStr?: string;
      repeat?: string;
      important?: boolean;
      urgent?: boolean;
      defaultList?: string | null;
      defaultTag?: string | null;
      onDone?: (listName: string) => void;
    }
  ) {
    super(app);
  }

  onOpen() {
    this.contentEl.empty();
    this.contentEl.classList.add("sx-modal", "sx-addmodal");
    this.titleEl.setText(tr("common.newTask"));

    // 1. Title and auto-height note input card (distraction-free minimal input)
    const editorCard = this.contentEl.createDiv("sx-add-editor-card");
    const input = editorCard.createEl("input", {
      cls: "sx-add-title-inp",
      type: "text",
      placeholder: "",
    });
    const preview = editorCard.createDiv("sx-smart-preview");
    preview.addClass("sx-hidden");
    input.addEventListener("input", () => renderSmartPreview(preview, input.value));

    const noteArea = editorCard.createEl("textarea", {
      cls: "sx-add-note-inp sx-auto-ta",
      placeholder: tr("modal.noteOptional"),
    });
    noteArea.rows = 1;
    noteArea.addEventListener("input", () => autoSizeTextarea(noteArea, 34, 220));
    window.requestAnimationFrame(() => autoSizeTextarea(noteArea, 34, 220));

    // 2. Quick date pills + precise start/end date/time (soft light sky blue)
    const nowStr = today();
    const nowDate = parseDateOrToday(nowStr);
    const tmrStr = fmtDate(addDays(nowDate, 1));
    const afterTmrStr = fmtDate(addDays(nowDate, 2));
    const nextMonStr = fmtDate(addDays(nowDate, (8 - nowDate.getDay()) % 7 || 7));

    let curDate = this.opts.dateStr ?? "";
    let curStartDate = this.opts.startDateStr ?? "";

    const dateSection = this.contentEl.createDiv("sx-add-sec sx-prop-group sx-prop-date");
    const dateHead = dateSection.createDiv("sx-add-sec-head");
    dateHead.createDiv("sx-add-sec-lbl").setText(tr("modal.dateDuration"));
    const spanBadge = dateHead.createSpan("sx-add-span-badge sx-hidden");

    const quickDates = dateSection.createDiv("sx-add-pills");
    initPillGroup(quickDates);
    const datePresets = [
      { label: tr("common.today"), val: nowStr },
      { label: tr("common.tomorrow"), val: tmrStr },
      { label: tr("common.in2Days"), val: afterTmrStr },
      { label: tr("modal.nextMonday"), val: nextMonStr },
      { label: tr("common.noDate"), val: "" },
    ];
    const presetBtns: { val: string; el: HTMLButtonElement; }[] = [];

    const dtRow = dateSection.createDiv("sx-add-row sx-add-date-grid");
    const startCol = dtRow.createDiv("sx-add-field-col");
    startCol.createSpan("sx-add-field-cap").setText(tr("common.startDateOptionalMultiDay"));
    const startInput = startCol.createEl("input", { cls: "sx-add-field sx-field-date", type: "date", value: curStartDate });

    const dueCol = dtRow.createDiv("sx-add-field-col");
    dueCol.createSpan("sx-add-field-cap").setText(tr("common.dueDate"));
    const dueInput = dueCol.createEl("input", { cls: "sx-add-field sx-field-date", type: "date", value: curDate });

    const timeCol = dtRow.createDiv("sx-add-field-col sx-add-time-col");
    timeCol.createSpan("sx-add-field-cap").setText(tr("modal.timeOptional"));
    const timeInput = timeCol.createEl("input", { cls: "sx-add-field sx-field-date", type: "time", value: this.opts.timeStr || "" });

    const syncDateUi = () => {
      syncPillGroup(
        presetBtns.map((p) => p.el),
        (i) => !curStartDate && presetBtns[i].val === curDate
      );
      if (curStartDate && curDate && curStartDate < curDate) {
        const days = diffDays(curStartDate, curDate) + 1;
        spanBadge.setText(tr("common.durationDays", { days }));
        spanBadge.removeClass("sx-hidden");
      } else {
        spanBadge.addClass("sx-hidden");
      }
    };

    for (const p of datePresets) {
      const b = quickDates.createEl("button", { cls: "sx-add-pill" });
      createPillLabel(b, p.label);
      b.addEventListener("click", () => {
        curDate = p.val;
        dueInput.value = curDate;
        if (!curDate) {
          curStartDate = "";
          startInput.value = "";
        }
        syncDateUi();
      });
      presetBtns.push({ val: p.val, el: b });
    }
    startInput.addEventListener("change", () => {
      curStartDate = startInput.value;
      if (curStartDate && !curDate) {
        curDate = curStartDate;
        dueInput.value = curDate;
      }
      syncDateUi();
    });
    dueInput.addEventListener("change", () => {
      curDate = dueInput.value;
      syncDateUi();
    });
    syncDateUi();

    // 3. One-click quadrant priority pills
    let important = !!this.opts.important;
    let urgent = !!this.opts.urgent;

    const priSection = this.contentEl.createDiv("sx-add-sec");
    priSection.createDiv("sx-add-sec-lbl").setText(tr("common.priority"));
    const priPills = priSection.createDiv("sx-add-pills");
    initPillGroup(priPills);
    const priOpts = [
      { label: tr("common.importantUrgent"), imp: true, urg: true, cls: "is-q1" },
      { label: tr("common.important"), imp: true, urg: false, cls: "is-q2" },
      { label: tr("common.urgent"), imp: false, urg: true, cls: "is-q3" },
      { label: tr("common.normal"), imp: false, urg: false, cls: "is-q4" },
    ];
    const priBtns: { imp: boolean; urg: boolean; el: HTMLButtonElement; }[] = [];
    const syncPri = () => {
      syncPillGroup(
        priBtns.map((x) => x.el),
        (i) => priBtns[i].imp === important && priBtns[i].urg === urgent
      );
    };
    for (const o of priOpts) {
      const b = priPills.createEl("button", { cls: `sx-add-pill sx-pri-pill ${o.cls}` });
      b.createSpan("sx-pri-dot");
      createPillLabel(b, o.label);
      b.addEventListener("click", () => {
        important = o.imp;
        urgent = o.urg;
        syncPri();
      });
      priBtns.push({ imp: o.imp, urg: o.urg, el: b });
    }
    syncPri();

    // 4. List (follows list theme color) · Repeat (light purple) · Tags (light cyan)
    const metaSection = this.contentEl.createDiv("sx-add-sec");
    metaSection.createDiv("sx-add-sec-lbl").setText(tr("modal.listRepeatTags"));
    const metaRow = metaSection.createDiv("sx-add-row");

    const initListName = this.opts.defaultList && this.store.list(this.opts.defaultList)
      ? this.opts.defaultList
      : this.store.lists[0]?.name || "";

    const sel = metaRow.createEl("select", { cls: `sx-add-field sx-field-list c-${this.store.colorOf(initListName)}` });
    for (const l of this.store.lists) {
      const opt = sel.createEl("option", { text: l.name });
      opt.value = l.name;
    }
    if (initListName) sel.value = initListName;
    sel.addEventListener("change", () => {
      sel.className = `sx-add-field sx-field-list c-${this.store.colorOf(sel.value)}`;
    });

    const rep = metaRow.createEl("select", { cls: "sx-add-field sx-field-repeat" });
    const repOpts = ["", "every day", "every weekday", "every week", "every month", "every year"];
    for (const o of repOpts) {
      const opt = rep.createEl("option", { text: o ? humanRepeat(o) : tr("common.noRepeat") });
      opt.value = o;
    }
    if (this.opts.repeat && repOpts.includes(this.opts.repeat)) rep.value = this.opts.repeat;

    const tagInp = metaRow.createEl("input", {
      cls: "sx-add-field sx-add-tag-inp sx-field-tag",
      type: "text",
      placeholder: tr("modal.tagPlaceholder"),
      value: this.opts.defaultTag ? `#${this.opts.defaultTag}` : "",
    });
    const tagSuggest = new TagSuggest(this.app, tagInp, this.store, { multi: true });
    this.tagSuggest = tagSuggest;

    let submitting = false;
    const submit = async (markDone = false) => {
      if (submitting) return;
      const v = input.value.trim();
      if (!v) {
        input.focus();
        return;
      }
      const listName = sel.value || this.store.lists[0]?.name;
      if (!listName) return;

      const extraTags = tagInp.value
        .split(/[\s,，]+/)
        .map((x) => x.replace(/^#+/, "").trim())
        .filter(Boolean);
      const noteLines = noteArea.value
        .split(/\r?\n/)
        .map((x) => x.trim())
        .filter(Boolean);

      const finalDue = dueInput.value || (markDone ? today() : null);
      const finalStart = startInput.value || null;

      submitting = true;
      await this.store.addTask(listName, v, undefined, {
        startDate: finalStart,
        due: finalDue,
        time: timeInput.value || null,
        repeat: rep.value || null,
        important,
        urgent,
        tags: extraTags.length ? extraTags : undefined,
        note: noteLines.length ? noteLines : undefined,
        status: markDone ? "x" : " ",
        completedAt: markDone ? (finalDue || today()) : null,
      });
      new Notice(markDone ? tr("modal.addedCompletedTaskTo", { listName }) : tr("modal.addedTo", { listName }));
      this.close();
      this.opts.onDone?.(listName);
    };

    // Keyboard submit: Enter in a single-line input, or Ctrl/Cmd+Enter anywhere in the modal; Ctrl/Cmd+Shift+Enter creates and completes
    this.modalEl.addEventListener("keydown", (ev) => {
      if (ev.key !== "Enter" || isImeEvent(ev)) return;
      const withMod = ev.ctrlKey || ev.metaKey;
      if (!withMod && ev.target === tagInp && tagSuggest.consumes(ev)) return;
      const inSingleLine = ev.target instanceof HTMLInputElement && !ev.shiftKey && !ev.altKey;
      if (!withMod && !inSingleLine) return;
      ev.preventDefault();
      ev.stopPropagation();
      void submit(withMod && ev.shiftKey && !ev.altKey);
    });
    input.addEventListener("keydown", (ev) => {
      if (isImeEvent(ev)) return;
      if (ev.key === "Escape") {
        ev.preventDefault();
        this.close();
      }
    });

    const btns = this.contentEl.createDiv("sx-modal-btns sx-add-btns");
    btns.createEl("button", { cls: "sx-btn", text: tr("common.cancel") }).addEventListener("click", () => this.close());
    btns.createEl("button", { cls: "sx-btn sx-btn-done-add", text: tr("modal.createAsDone") }).addEventListener("click", () => void submit(true));
    btns.createEl("button", { cls: "sx-btn-primary", text: tr("modal.createTask") }).addEventListener("click", () => void submit(false));

    window.setTimeout(() => input.focus(), 30);
  }

  onClose() {
    this.tagSuggest?.close();
    this.tagSuggest = null;
    this.contentEl.empty();
  }
}
