// Matrix board: tasks in the four important/urgent quadrants (a single quadrant can be enlarged to full screen), with a date filter bar
import { Notice, setIcon } from "obsidian";
import { addDays, fmtDate, overdueDays, parseDateOrToday, today } from "../../../parser/dates";
import { tr } from "../../../i18n";
import { ListInfo, taskCoversDate, TaskNode } from "../../../store";
import { QuadDateFilter, matchesQuery } from "../filters";
import type { ShixuView } from "../../view";
import { colCount, renderEmpty, addSectionAddButton } from "../widgets";
import { buildTask } from "../task/row";

/** Quadrant-specific multi-dimensional filter bar: by list, date range, whether a date is set, a specific day */
export function buildQuadFilterBar(view: ShixuView, el: HTMLElement) {
  // 1. List dropdown filter
  const sel = el.createEl("select", { cls: "sx-quad-filter-sel" });
  const allOpt = sel.createEl("option", { text: tr("view.allLists") });
  allOpt.value = "";
  for (const l of view.store.lists) {
    const opt = sel.createEl("option", { text: l.name });
    opt.value = l.name;
  }
  sel.value = view.quadListFilter && view.store.list(view.quadListFilter) ? view.quadListFilter : "";
  sel.addEventListener("change", () => {
    view.quadListFilter = sel.value;
    view.render();
  });

  const quadTags = view.store.allTags();
  if (quadTags.length) {
    const tagSel = el.createEl("select", { cls: "sx-quad-filter-sel" });
    const allTagOpt = tagSel.createEl("option", { text: tr("view.allTags") });
    allTagOpt.value = "";
    for (const tg of quadTags) {
      const opt = tagSel.createEl("option", { text: `#${tg.tag} (${tg.count})` });
      opt.value = tg.tag;
    }
    tagSel.value = view.activeTag || "";
    tagSel.addEventListener("change", () => {
      view.activeTag = tagSel.value || null;
      view.render();
    });
  }

  el.createSpan("sx-filter-sep");

  // 2. Date and scheduling status pills
  const dateOpts: { key: QuadDateFilter; label: string }[] = [
    { key: "all", label: tr("common.all") },
    { key: "today", label: tr("common.today") },
    { key: "week", label: tr("common.thisWeek") },
    { key: "month", label: tr("common.thisMonth") },
    { key: "overdue", label: tr("common.postponed") },
    { key: "dated", label: tr("view.dated") },
    { key: "undated", label: tr("common.noDate") },
  ];
  for (const o of dateOpts) {
    const p = el.createEl("button", {
      cls: "sx-filter-pill" + (view.quadDateFilter === o.key ? " is-active" : ""),
      text: o.label,
    });
    p.addEventListener("click", () => {
      view.quadDateFilter = o.key;
      view.quadCustomDate = "";
      view.render();
    });
  }

  el.createSpan("sx-filter-sep");

  // 3. Specific date picker
  const dateInp = el.createEl("input", {
    cls: "sx-quad-date-input" + (view.quadDateFilter === "custom" ? " is-active" : ""),
    type: "date",
    value: view.quadCustomDate,
    title: tr("view.filterByDate"),
  });
  dateInp.addEventListener("change", () => {
    if (dateInp.value) {
      view.quadCustomDate = dateInp.value;
      view.quadDateFilter = "custom";
    } else {
      view.quadCustomDate = "";
      view.quadDateFilter = "all";
    }
    view.render();
  });

  // When any filter is active, show one-click reset + match count
  if (view.quadListFilter || view.quadDateFilter !== "all" || view.activeTag) {
    const reset = el.createEl("button", { cls: "sx-filter-pill sx-filter-reset", text: tr("view.reset") });
    reset.addEventListener("click", () => {
      view.quadListFilter = "";
      view.quadDateFilter = "all";
      view.quadCustomDate = "";
      view.activeTag = null;
      view.render();
    });
    const hideDone = !view.query && view.hideDone();
    let matched = 0;
    for (const l of view.store.lists) {
      if (view.quadListFilter && l.name !== view.quadListFilter) continue;
      for (const t of l.tasks) {
        if ((!hideDone || t.status === " ") && matchesQuadDateFilter(view, t) && matchesQuery(view, t, l.name)) matched++;
      }
    }
    el.createSpan("sx-quad-match-cnt").setText(tr("view.matchedTasks", { count: matched }));
  }
}

export function matchesQuadDateFilter(view: ShixuView, t: TaskNode): boolean {
  if (view.quadDateFilter === "all") return true;
  const now = today();
  const nowObj = parseDateOrToday(now);
  switch (view.quadDateFilter) {
    case "today":
      return taskCoversDate(t, now) || !!(t.due && t.due < now && t.status === " ");
    case "week": {
      const mon = fmtDate(addDays(nowObj, -((nowObj.getDay() + 6) % 7)));
      const sun = fmtDate(addDays(parseDateOrToday(mon), 6));
      const s = t.startDate || t.due;
      const e = t.due || t.startDate;
      return !!(s && e && ((s <= sun && e >= mon) || (e < mon && t.status === " ")));
    }
    case "month": {
      const prefix = now.slice(0, 7);
      const mStart = `${prefix}-01`;
      const mEnd = `${prefix}-31`;
      const s = t.startDate || t.due;
      const e = t.due || t.startDate;
      return !!(s && e && s <= mEnd && e >= mStart);
    }
    case "overdue":
      return t.status === " " && (t.postponed > 0 || overdueDays(t.due, now) > 0);
    case "dated":
      return !!(t.due || t.startDate);
    case "undated":
      return !t.due && !t.startDate;
    case "custom":
      return !!view.quadCustomDate && taskCoversDate(t, view.quadCustomDate);
    default:
      return true;
  }
}

export function renderQuadrant(view: ShixuView, board: HTMLElement) {
  const hideDone = !view.query && view.hideDone();
  const quads: { title: string; idx: string; cls: string; test: (t: TaskNode) => boolean; imp: boolean; urg: boolean }[] = [
    { title: tr("common.importantUrgent"), idx: "Ⅰ", cls: "q1", imp: true, urg: true, test: (t) => t.important && t.urgent },
    { title: tr("view.importantNotUrgent"), idx: "Ⅱ", cls: "q2", imp: true, urg: false, test: (t) => t.important && !t.urgent },
    { title: tr("view.urgentNotImportant"), idx: "Ⅲ", cls: "q3", imp: false, urg: true, test: (t) => !t.important && t.urgent },
    { title: tr("view.neitherImportantNorUrgent"), idx: "Ⅳ", cls: "q4", imp: false, urg: false, test: (t) => !t.important && !t.urgent },
  ];
  const grid = board.createDiv("sx-quad-grid" + (view.expandedQuad ? " is-zoomed" : ""));
  for (const q of quads) {
    if (view.expandedQuad && view.expandedQuad !== q.cls) continue;
    const card = grid.createDiv("sx-quad-card " + q.cls);
    card.addEventListener("dragover", (ev) => {
      if (ev.dataTransfer?.types.includes("text/shixu-task")) {
        ev.preventDefault();
        card.classList.add("is-drag-over");
      }
    });
    card.addEventListener("dragleave", (ev) => {
      if (!card.contains(ev.relatedTarget as Node)) card.classList.remove("is-drag-over");
    });
    card.addEventListener("drop", (ev) => {
    void (async () => {
      card.classList.remove("is-drag-over");
      const taskId = ev.dataTransfer?.getData("text/shixu-task");
      if (taskId) {
        ev.preventDefault();
        await view.store.update(taskId, { important: q.imp, urgent: q.urg });
        new Notice(tr("view.movedToQuadrant", { title: q.title }));
      }

    })();
  });

    const head = card.createDiv("sx-quad-head");
    head.createSpan("sx-quad-idx").setText(q.idx);
    head.createSpan("sx-quad-title").setText(q.title);

    const rows: { list: ListInfo; task: TaskNode }[] = [];
    for (const l of view.store.lists) {
      if (view.quadListFilter && l.name !== view.quadListFilter) continue;
      for (const t of l.tasks) {
        if ((!hideDone || t.status === " ") && q.test(t) && matchesQuadDateFilter(view, t) && matchesQuery(view, t)) {
          rows.push({ list: l, task: t });
        }
      }
    }
    const sorted = view.sortRows(rows);
    colCount(head, sorted.filter((r) => r.task.status === " ").length);

    const addDefaultDate = view.quadDateFilter === "today" ? today() : view.quadDateFilter === "custom" ? view.quadCustomDate : undefined;
    addSectionAddButton(head, tr("view.newTaskInQuadrant", { title: q.title }), () =>
      view.openContextAddModal({
        dateStr: addDefaultDate,
        important: q.imp,
        urgent: q.urg,
        defaultList: view.quadListFilter || null,
      })
    );

    const zoomBtn = head.createEl("button", { cls: "sx-icon-btn sx-quad-zoom", title: view.expandedQuad ? tr("view.backTo2x2") : tr("view.focusThisQuadrant") });
    setIcon(zoomBtn, view.expandedQuad ? "minimize-2" : "maximize-2");
    zoomBtn.addEventListener("click", () => {
      view.expandedQuad = view.expandedQuad === q.cls ? null : q.cls;
      view.render();
    });

    const body = card.createDiv("sx-quad-body");
    body.dataset.scrollKey = `quad:${q.cls}`;
    if (!sorted.length) renderEmpty(body, tr("common.noTasks"));
    else for (const r of sorted) buildTask(view, body, r.list, r.task, 0);
  }
}
