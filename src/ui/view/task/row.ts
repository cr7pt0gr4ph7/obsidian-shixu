// Task row: checkbox, title, meta chips, subtasks and context menu
import { Menu, MenuItem, Notice, setIcon } from "obsidian";
import { addDays, diffDays, fmtDate, humanDate, humanRepeat, overdueDays, parseDate, parseDateOrToday, today, WEEKDAYS } from "../../../parser/dates";
import { tr } from "../../../i18n";
import { isImeEvent } from "../../utils";
import type { ListInfo, TaskNode } from "../../../store";
import { renderLinkedText } from "../../markdown";
import { bindDayReorderTarget, bindTaskDrag } from "./dragDrop";
import type { ShixuView } from "../../view";
import { syncBatchDom } from "../header/batchBar";
import { isCoarsePointer } from "../mobile";

interface SubmenuCapableItem { setSubmenu?: () => Menu; }

export function buildTask(view: ShixuView, parent: HTMLElement, list: ListInfo, t: TaskNode, depth = 0, inlineDropList?: string, contextDate?: string, dayIds?: string[]) {
  const pr = (t.important ? 2 : 0) + (t.urgent ? 1 : 0);
  const isBatchChecked = view.batchMode && view.batchIds.has(t.id);
  const depthCls = depth > 0 ? ` sx-is-subtask sx-depth-${Math.min(depth, 4)}` : "";
  const row = parent.createDiv(
    "sx-task" +
      depthCls +
      (t.status !== " " ? " is-done" : "") +
      (t.status === "-" ? " is-fail" : "") +
      (pr && t.status === " " ? ` sx-p${pr}` : "") +
      (t.id === view.selectedId || isBatchChecked ? " is-selected" : "")
  );
  row.dataset.id = t.id;
  if (!view.batchMode) bindTaskDrag(view, row, t.id, depth === 0 ? inlineDropList : undefined);
  if (!view.batchMode && depth === 0 && dayIds?.includes(t.id) && !isCoarsePointer()) bindDayReorderTarget(view, row, t.id, dayIds);

  const line = row.createDiv("sx-task-line");

  if (view.batchMode && depth === 0) {
    const chk = line.createEl("input", { cls: "sx-batch-chk", type: "checkbox" });
    chk.checked = isBatchChecked;
    chk.addEventListener("click", (ev) => ev.stopPropagation());
    chk.addEventListener("change", () => {
      if (chk.checked) view.batchIds.add(t.id);
      else view.batchIds.delete(t.id);
      syncBatchDom(view);
    });
  } else {
    const circle = line.createEl("button", { cls: "sx-circle c-" + view.store.colorOf(list.name) });
    circle.setText(t.status === "x" ? "✓" : t.status === "-" ? "✕" : "");
    circle.addEventListener("click", (ev) => {
      ev.stopPropagation();
      void view.store.toggle(t.id);
    });
    circle.addEventListener("contextmenu", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      taskMenu(view, ev, t, list);
    });
  }

  const text = line.createDiv("sx-task-text");
  const title = text.createDiv("sx-task-title");
  const titleSpan = title.createSpan("sx-title-text");
  renderLinkedText(titleSpan, t.title, (link) => view.openWikiLink(link));

  titleSpan.addEventListener("dblclick", (ev) => {
    if (view.batchMode) return;
    ev.stopPropagation();
    const inp = title.createEl("input", { cls: "sx-inline-edit", type: "text", value: t.title });
    titleSpan.replaceWith(inp);
    inp.focus();
    inp.select();
    inp.addEventListener("click", (cev) => cev.stopPropagation());
    let done = false;
    const commit = async (save: boolean) => {
      if (done) return;
      done = true;
      const v = inp.value.trim();
      if (save && v && v !== t.title) await view.store.update(t.id, { title: v });
      else view.render();
    };
    inp.addEventListener("keydown", (kev) => {
      if (isImeEvent(kev)) return;
      if (kev.key === "Enter") void commit(true);
      else if (kev.key === "Escape") void commit(false);
    });
    inp.addEventListener("blur", () => void commit(true));
  });

  if (t.children.length) {
    const done = t.children.filter((c) => c.status !== " ").length;
    title.createSpan("sx-task-prog").setText(`${done}/${t.children.length}`);
  }

  // Symmetric single-row layout: all secondary info (note icon, tags, repeat, date, postponed) is right-aligned, so all task rows have exactly the same height
  const meta = line.createDiv("sx-task-meta");
  if (t.note.length) {
    const noteIc = meta.createSpan("sx-meta-note-ic");
    setIcon(noteIc, "sticky-note");
    noteIc.title = t.note.join("\n");
  }
  if (t.status === " ") {
    for (const tg of t.tags || []) {
      const chip = meta.createSpan("sx-task-tag");
      chip.setText("#" + tg);
      chip.addEventListener("click", (ev) => {
        ev.stopPropagation();
        view.activeTag = view.activeTag === tg ? null : tg;
        view.render();
      });
    }
    if (t.repeat) meta.createSpan("sx-meta-rep").setText("↻ " + humanRepeat(t.repeat));
    const od = t.postponed || overdueDays(t.due);
    const isOverdue = overdueDays(t.due) > 0;
    if (t.startDate && t.due && t.startDate < t.due) {
      const totalDays = diffDays(t.startDate, t.due) + 1;
      const sObj = parseDate(t.startDate);
      const eObj = parseDate(t.due);
      const rangeTxt = sObj && eObj
        ? `${sObj.getMonth() + 1}/${sObj.getDate()}~${eObj.getMonth() + 1}/${eObj.getDate()}`
        : `${t.startDate}~${t.due}`;
      const dayIdx = contextDate && contextDate >= t.startDate && contextDate <= t.due
        ? diffDays(t.startDate, contextDate) + 1
        : 0;
      const spanTxt =
        dayIdx > 0
          ? tr("view.spanDayOf", { rangeTxt, dayIdx, totalDays })
          : tr("view.spanTotalDays", { rangeTxt, totalDays });
      meta.createSpan("sx-meta-span" + (isOverdue ? " is-overdue" : "")).setText(spanTxt + (t.time ? ` ${t.time}` : ""));
    } else if (t.due) {
      meta
        .createSpan("sx-meta-due" + (isOverdue ? " is-overdue" : ""))
        .setText(humanDate(t.due) + (t.time ? ` ${t.time}` : ""));
    } else if (t.startDate) {
      meta.createSpan("sx-meta-span").setText(tr("view.from", { date: humanDate(t.startDate) }) + (t.time ? ` ${t.time}` : ""));
    } else if (t.time) {
      meta.createSpan("sx-meta-due").setText(t.time);
    }
    if (od > 0) meta.createSpan("sx-meta-od").setText(tr("view.postponedDays", { count: od }));
  } else {
    const d = parseDate(t.completedAt);
    const wd = d ? " " + WEEKDAYS[d.getDay()] : "";
    meta.createSpan().setText((t.status === "x" ? tr("view.completedPrefix") : tr("view.failedPrefix")) + (t.completedAt ? `${t.completedAt}${wd}` : ""));
  }
  if (!meta.childElementCount && !meta.textContent) meta.remove();

  if (t.children.length) {
    const open = view.expanded.has(t.id);
    const chev = line.createEl("button", { cls: "sx-chevron" + (open ? " is-open" : "") });
    setIcon(chev, open ? "chevron-down" : "chevron-right");
    chev.addEventListener("click", (ev) => {
      ev.stopPropagation();
      if (view.expanded.has(t.id)) view.expanded.delete(t.id);
      else view.expanded.add(t.id);
      view.render();
    });
  }

  line.addEventListener("click", () => {
    if (view.batchMode && depth === 0) {
      if (view.batchIds.has(t.id)) view.batchIds.delete(t.id);
      else view.batchIds.add(t.id);
      syncBatchDom(view);
      return;
    }
    view.selectedId = t.id;
    view.render();
  });
  line.addEventListener("contextmenu", (ev) => {
    ev.preventDefault();
    taskMenu(view, ev, t, list);
  });

  // Mobile long-press (500ms) opens a quick menu (replacing right-click; cancelled automatically if the finger moves more than 10px, never interfering with vertical swiping)
  let lpTimer: number | null = null;
  let lpX = 0;
  let lpY = 0;
  let lpFired = false;
  line.addEventListener("touchstart", (ev) => {
    if (ev.touches.length !== 1) return;
    lpFired = false;
    lpX = ev.touches[0].clientX;
    lpY = ev.touches[0].clientY;
    lpTimer = window.setTimeout(() => {
      lpTimer = null;
      lpFired = true;
      try {
        if ("vibrate" in navigator && typeof navigator.vibrate === "function") {
          navigator.vibrate(15);
        }
      } catch (e) {
        console.debug(e);
      }
      taskMenu(view, { x: lpX, y: lpY }, t, list);
    }, 500);
  }, { passive: true });
  line.addEventListener("touchmove", (ev) => {
    if (lpTimer === null || !ev.touches.length) return;
    if (Math.hypot(ev.touches[0].clientX - lpX, ev.touches[0].clientY - lpY) > 10) {
      window.clearTimeout(lpTimer);
      lpTimer = null;
    }
  }, { passive: true });
  const cancelLp = () => {
    if (lpTimer !== null) {
      window.clearTimeout(lpTimer);
      lpTimer = null;
    }
  };
  line.addEventListener("touchend", (ev) => {
    cancelLp();
    if (lpFired) ev.preventDefault();
  });
  line.addEventListener("touchcancel", cancelLp, { passive: true });

  if (view.expanded.has(t.id)) {
    const openSubs = t.children.filter((c) => c.status === " ");
    const doneSubs = t.children.filter((c) => c.status !== " ");
    for (const c of openSubs) buildTask(view, row, list, c, depth + 1, undefined, contextDate);
    if (doneSubs.length) {
      const showDoneSubs = !!view.query || view.expandedDoneSubs.has(t.id);
      const subToggle = row.createDiv(`sx-sub-done-toggle sx-depth-${Math.min(depth + 1, 4)}`);
      setIcon(subToggle.createSpan("sx-done-chev"), showDoneSubs ? "chevron-down" : "chevron-right");
      subToggle.createSpan().setText(tr("common.completedSubtasks", { n: doneSubs.length }));
      subToggle.addEventListener("click", (ev) => {
        ev.stopPropagation();
        if (view.expandedDoneSubs.has(t.id)) view.expandedDoneSubs.delete(t.id);
        else view.expandedDoneSubs.add(t.id);
        view.render();
      });
      if (showDoneSubs) {
        for (const c of doneSubs) buildTask(view, row, list, c, depth + 1, undefined, contextDate);
      }
    }
  }
}

export function taskMenu(view: ShixuView, ev: MouseEvent | { x: number; y: number }, t: TaskNode, list: ListInfo) {
  const menu = new Menu();
  menu.addItem((m) => m.setTitle(t.status === " " ? tr("view.markComplete") : tr("common.reopen")).setIcon("check").onClick(() => view.store.toggle(t.id)));
  if (t.status === " ") {
    menu.addItem((m) => m.setTitle(tr("view.markFailed")).setIcon("x").onClick(() => view.store.toggle(t.id, true)));
  }
  menu.addSeparator();
  menu.addItem((m) => m.setTitle(tr("view.moveToToday")).setIcon("sun").onClick(() => view.store.postpone(t.id, today())));
  menu.addItem((m) => m.setTitle(tr("view.moveToTomorrow")).setIcon("sunrise").onClick(() => view.store.postpone(t.id, fmtDate(addDays(parseDateOrToday(today()), 1)))));
  menu.addItem((m) => m.setTitle(tr("view.postponeOneWeek")).setIcon("calendar-plus").onClick(() => view.store.postpone(t.id, fmtDate(addDays(parseDateOrToday(today()), 7)))));

  const others = view.store.lists.filter((l) => l.name !== list.name);
  if (others.length) {
    menu.addSeparator();
    menu.addItem((m) => {
      m.setTitle(tr("view.moveToList")).setIcon("folder-input");
      const sub = (m as SubmenuCapableItem).setSubmenu?.();
      if (sub) {
        for (const l of others) {
          sub.addItem((s: MenuItem) => s.setTitle(l.name).onClick(() => void view.store.moveTask(t.id, l.name)));
        }
      }
    });
  }

  menu.addSeparator();
  menu.addItem((m) =>
    m.setTitle(tr("view.editDetails")).setIcon("edit-3").onClick(() => {
      view.selectedId = t.id;
      view.render();
    })
  );
  menu.addItem((m) => m.setTitle(tr("common.openFile")).setIcon("file-text").onClick(() => void view.openTaskInFile(t.id)));
  menu.addItem((m) =>
    m.setTitle(tr("common.delete")).setIcon("trash-2").onClick(async () => {
      await view.store.remove(t.id);
      if (view.selectedId === t.id) view.selectedId = null;
      new Notice(tr("common.deleted"));
    })
  );
  if ("pageX" in ev) {
    menu.showAtMouseEvent(ev);
  } else {
    menu.showAtPosition(ev);
  }
}
