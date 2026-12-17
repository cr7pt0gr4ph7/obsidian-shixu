// Header: title, date navigation, search, daily/monthly reports, undo, batch mode, sort/hide/layout options and the mobile menu
import { Menu, Notice, setIcon } from "obsidian";
import { fmtDate, fmtMonth, today } from "../../../parser/dates";
import { tr } from "../../../i18n";
import { ListAppearanceModal } from "../../modals/appearance";
import { buildDailyMarkdownReport, buildMonthlyMarkdownReport } from "../../../stats";
import { SECTIONS } from "../sections";
import { renderMemo } from "../boards/memo";
import { renderCurrentBoard } from "../boards/boards";
import type { ShixuView } from "../../view";

export function buildHeader(view: ShixuView, el: HTMLElement) {
  const titleWrap = el.createDiv("sx-title-wrap");
  const menuBtn = titleWrap.createEl("button", { cls: "sx-mobile-menu-btn", title: tr("view.menu") });
  setIcon(menuBtn, "menu");
  menuBtn.addEventListener("click", () => {
    view.mobileNavOpen = !view.mobileNavOpen;
    view.render();
  });
  if (view.section === "single-list" && view.activeListName) {
    const l = view.store.list(view.activeListName);
    if (l) {
      const ic = titleWrap.createSpan("sx-list-ic c-" + view.store.colorOf(l.name));
      setIcon(ic, view.store.iconOf(l.name));
      ic.title = tr("view.changeIconColor");
      ic.addEventListener("click", () => new ListAppearanceModal(view.app, view.store, l.name).open());
      titleWrap.createDiv("sx-title").setText(l.name);
    } else {
      titleWrap.createDiv("sx-title").setText(tr("view.listTitle"));
    }
  } else {
    const s = SECTIONS.find((x) => x.key === view.section);
    titleWrap.createDiv("sx-title").setText(s ? s.label : tr("common.shixu"));
  }

  const nav = el.createDiv("sx-nav");
  const navBtn = (label: string, fn: () => void, titleTip?: string) => {
    const b = nav.createEl("button", { cls: "sx-btn", text: label });
    if (titleTip) b.title = titleTip;
    b.addEventListener("click", () => {
      fn();
      view.render();
    });
  };

  if (view.section === "list") {
    const layout = view.boardLayout();
    const sw = nav.createEl("button", { cls: "sx-btn", title: tr("view.switchBetweenListAndBoard") });
    setIcon(sw.createSpan("sx-btn-ic"), layout === "list" ? "columns" : "list");
    sw.createSpan().setText(layout === "list" ? tr("view.board") : tr("view.listLayout"));
    sw.addEventListener("click", () => {
    void (async () => {
      view.store.getSettings().boardLayout = layout === "list" ? "kanban" : "list";
      await view.saveSettings();
      view.render();

    })();
  });
  }

  if (view.section === "month") {
    const y = view.monthCursor.getFullYear();
    const m = view.monthCursor.getMonth();
    titleWrap.querySelector(".sx-title")?.setText(fmtMonth(y, m));
    navBtn("‹", () => {
      view.monthCursor = new Date(y, m - 1, 1);
      view.monthSelectedDate = fmtDate(view.monthCursor);
      view.needScrollMonthToSelected = true;
    });
    navBtn(tr("common.thisMonth"), () => {
      const d = new Date();
      view.monthCursor = new Date(d.getFullYear(), d.getMonth(), 1);
      view.monthSelectedDate = today();
      view.needScrollMonthToSelected = true;
    });
    navBtn("›", () => {
      view.monthCursor = new Date(y, m + 1, 1);
      view.monthSelectedDate = fmtDate(view.monthCursor);
      view.needScrollMonthToSelected = true;
    });
    const mRep = nav.createEl("button", { cls: "sx-btn", title: tr("view.copyMonthlyReportMarkdown") });
    setIcon(mRep.createSpan("sx-btn-ic"), "copy");
    mRep.createSpan().setText(tr("view.monthlyReportButton"));
    mRep.addEventListener("click", () => {
    void (async () => {
      try {
        await navigator.clipboard.writeText(buildMonthlyMarkdownReport(view.store, y, m));
        new Notice(tr("view.reportForCopiedToClipboard", { month: fmtMonth(y, m) }));
      } catch {
        new Notice(tr("view.monthlyReportGenerated"));
      }

    })();
  });
  }

  if (view.section === "day") {
    navBtn("‹", () => (view.planOffset -= 1));
    navBtn(tr("common.today"), () => (view.planOffset = 0));
    navBtn("›", () => (view.planOffset += 1));

    const spanWrap = nav.createDiv("sx-seg-group");
    for (const sp of [1, 3, 7] as const) {
      const b = spanWrap.createEl("button", {
        cls: "sx-seg-btn" + (view.daySpan() === sp ? " is-on" : ""),
        text: sp === 1 ? tr("common.todayOnly") : tr("view.daySpan", { sp }),
      });
      b.addEventListener("click", () => {
    void (async () => {
        view.store.getSettings().daySpan = sp;
        await view.saveSettings();
        view.render();

    })();
  });
    }

    const repBtn = nav.createEl("button", { cls: "sx-btn", title: tr("common.copyDailyReport") });
    setIcon(repBtn.createSpan("sx-btn-ic"), "copy");
    repBtn.createSpan().setText(tr("view.dailyReportButton"));
    repBtn.addEventListener("click", () => {
    void (async () => {
      try {
        await navigator.clipboard.writeText(buildDailyMarkdownReport(view.store));
        new Notice(tr("common.dailyReportCopiedToClipboard"));
      } catch {
        new Notice(tr("common.dailyReportGenerated"));
      }

    })();
  });
  }

  if (view.section === "week") {
    navBtn("‹", () => (view.planOffset -= 7));
    navBtn(tr("common.thisWeek"), () => (view.planOffset = 0));
    navBtn("›", () => (view.planOffset += 7));
  }

  if (view.section === "schedule") {
    navBtn("‹", () => (view.scheduleOffset -= 1));
    navBtn(tr("common.today"), () => (view.scheduleOffset = 0));
    navBtn("›", () => (view.scheduleOffset += 1));
  }

  const isTaskView = view.section !== "memo" && view.section !== "stats";

  if (isTaskView) {
    if (view.section !== "schedule") {
      const sb = nav.createEl("button", { cls: "sx-btn sx-sort" });
      setIcon(sb.createSpan("sx-btn-ic"), "arrow-up-down");
      sb.createSpan().setText(sortLabel(view));
      sb.addEventListener("click", () => {
    void (async () => {
        const st = view.store.getSettings();
        const cur = view.sortMode();
        st.sortMode = cur === "smart" ? "time" : cur === "time" ? "manual" : "smart";
        await view.saveSettings();
        view.render();

    })();
  });
    }

    if (view.section !== "month" && view.section !== "schedule") {
      const batchBtn = nav.createEl("button", { cls: "sx-btn" + (view.batchMode ? " is-active-btn" : "") });
      setIcon(batchBtn.createSpan("sx-btn-ic"), "check-square");
      batchBtn.createSpan().setText(view.batchMode ? tr("view.exitBatch") : tr("view.batch"));
      batchBtn.addEventListener("click", () => {
        view.batchMode = !view.batchMode;
        view.batchIds.clear();
        view.render();
      });
    }

    if (view.store.canUndo) {
      const undoBtn = nav.createEl("button", { cls: "sx-btn sx-undo-btn", title: view.store.lastUndoLabel });
      setIcon(undoBtn.createSpan("sx-btn-ic"), "undo-2");
      undoBtn.createSpan().setText(tr("view.undo"));
      undoBtn.addEventListener("click", () => void view.doUndo());
    }
  }

  const right = el.createDiv("sx-header-right");

  if (isTaskView) {
    const mSearchBtn = right.createEl("button", {
      cls: "sx-mobile-search-btn" + (view.mobileSearchOpen || view.query ? " is-on" : ""),
      title: tr("view.search"),
    });
    setIcon(mSearchBtn, "search");
    mSearchBtn.addEventListener("click", () => {
      view.mobileSearchOpen = !view.mobileSearchOpen;
      view.render();
      if (view.mobileSearchOpen) {
        const inp = view.contentEl.querySelector<HTMLInputElement>(".sx-search");
        inp?.focus();
      }
    });

    buildSearchBox(view, right, view.query, (val) => {
      view.query = val;
      const board = view.contentEl.querySelector<HTMLElement>(".sx-board");
      if (board) renderCurrentBoard(view, board);
    });

    if (view.section === "month") {
      const onlyDone = right.createEl("label", { cls: "sx-toggle" });
      const cb = onlyDone.createEl("input", { type: "checkbox" });
      cb.checked = view.monthOnlyDone;
      cb.addEventListener("change", () => {
        view.monthOnlyDone = cb.checked;
        view.render();
      });
      onlyDone.createSpan().setText(tr("view.completedOnly"));
    } else {
      const hide = right.createEl("label", { cls: "sx-toggle" });
      const cb = hide.createEl("input", { type: "checkbox" });
      cb.checked = view.hideDone();
      cb.addEventListener("change", () => {
    void (async () => {
        const st = view.store.getSettings();
        st.hideDoneByView = st.hideDoneByView || { tasks: true, plan: true, month: false };
        st.hideDoneByView[view.hideKey()] = cb.checked;
        await view.saveSettings();
        view.render();

    })();
  });
      hide.createSpan().setText(tr("common.hideCompleted"));
    }

    const mMoreBtn = right.createEl("button", { cls: "sx-mobile-more-btn", title: tr("view.moreOptions") });
    setIcon(mMoreBtn, "ellipsis");
    mMoreBtn.addEventListener("click", (ev) => openMobileMoreMenu(view, ev as MouseEvent));

    const hdrAdd = right.createEl("button", { cls: "sx-header-add", title: tr("view.newTaskN") });
    setIcon(hdrAdd, "plus");
    hdrAdd.addEventListener("click", () => view.openContextAddModal());
  } else if (view.section === "memo") {
    buildSearchBox(view, right, view.memoQuery, (val) => {
      view.memoQuery = val;
      const board = view.contentEl.querySelector<HTMLElement>(".sx-board");
      if (board) void renderMemo(view, board);
    });
  }
}

/** Mobile "···" overflow menu: tuck rarely used secondary actions neatly into a native menu, so the mobile top bar is always a single clean row! */
function openMobileMoreMenu(view: ShixuView, ev: MouseEvent) {
  const menu = new Menu();

  if (view.section === "day") {
    menu.addItem((m) => m.setTitle(tr("common.previousDay")).setIcon("chevron-left").onClick(() => { view.planOffset -= 1; view.render(); }));
    menu.addItem((m) => m.setTitle(tr("common.backToToday")).setIcon("sun").onClick(() => { view.planOffset = 0; view.render(); }));
    menu.addItem((m) => m.setTitle(tr("common.nextDay")).setIcon("chevron-right").onClick(() => { view.planOffset += 1; view.render(); }));
    menu.addSeparator();
    for (const sp of [1, 3, 7] as const) {
      const lbl = sp === 1 ? tr("common.todayOnly") : tr("view.daySpan", { sp });
      menu.addItem((m) =>
        m.setTitle((view.daySpan() === sp ? "✓ " : "") + lbl).onClick(async () => {
          view.store.getSettings().daySpan = sp;
          await view.saveSettings();
          view.render();
        })
      );
    }
    menu.addSeparator();
    menu.addItem((m) => m.setTitle(tr("common.copyDailyReport")).setIcon("copy").onClick(async () => {
      try { await navigator.clipboard.writeText(buildDailyMarkdownReport(view.store)); new Notice(tr("view.dailyReportCopied")); } catch (e) { console.debug(e); }
    }));
  } else if (view.section === "week") {
    menu.addItem((m) => m.setTitle(tr("view.previousWeek")).setIcon("chevron-left").onClick(() => { view.planOffset -= 7; view.render(); }));
    menu.addItem((m) => m.setTitle(tr("view.backToThisWeek")).setIcon("calendar-days").onClick(() => { view.planOffset = 0; view.render(); }));
    menu.addItem((m) => m.setTitle(tr("view.nextWeekMenu")).setIcon("chevron-right").onClick(() => { view.planOffset += 7; view.render(); }));
  } else if (view.section === "month") {
    const y = view.monthCursor.getFullYear();
    const mIdx = view.monthCursor.getMonth();
    menu.addItem((m) => m.setTitle(tr("view.previousMonth")).setIcon("chevron-left").onClick(() => {
      view.monthCursor = new Date(y, mIdx - 1, 1); view.monthSelectedDate = fmtDate(view.monthCursor); view.needScrollMonthToSelected = true; view.render();
    }));
    menu.addItem((m) => m.setTitle(tr("view.backToThisMonth")).setIcon("calendar").onClick(() => {
      const d = new Date(); view.monthCursor = new Date(d.getFullYear(), d.getMonth(), 1); view.monthSelectedDate = today(); view.needScrollMonthToSelected = true; view.render();
    }));
    menu.addItem((m) => m.setTitle(tr("view.nextMonthMenu")).setIcon("chevron-right").onClick(() => {
      view.monthCursor = new Date(y, mIdx + 1, 1); view.monthSelectedDate = fmtDate(view.monthCursor); view.needScrollMonthToSelected = true; view.render();
    }));
    menu.addSeparator();
    menu.addItem((m) => m.setTitle(view.monthOnlyDone ? tr("view.completedOnlyChecked") : tr("view.completedOnlyMenu")).onClick(() => {
      view.monthOnlyDone = !view.monthOnlyDone; view.render();
    }));
    menu.addItem((m) => m.setTitle(tr("view.copyMonthlyReport")).setIcon("copy").onClick(async () => {
      try { await navigator.clipboard.writeText(buildMonthlyMarkdownReport(view.store, y, mIdx)); new Notice(tr("view.monthlyReportCopied")); } catch (e) { console.debug(e); }
    }));
  } else if (view.section === "schedule") {
    menu.addItem((m) => m.setTitle(tr("common.previousDay")).setIcon("chevron-left").onClick(() => { view.scheduleOffset -= 1; view.render(); }));
    menu.addItem((m) => m.setTitle(tr("common.backToToday")).setIcon("clock").onClick(() => { view.scheduleOffset = 0; view.render(); }));
    menu.addItem((m) => m.setTitle(tr("common.nextDay")).setIcon("chevron-right").onClick(() => { view.scheduleOffset += 1; view.render(); }));
  }

  if (view.section !== "month" && view.section !== "memo" && view.section !== "stats") {
    menu.addSeparator();
    menu.addItem((m) => m.setTitle(view.hideDone() ? tr("view.showCompleted") : tr("common.hideCompleted")).setIcon("eye").onClick(async () => {
      const st = view.store.getSettings();
      st.hideDoneByView = st.hideDoneByView || { tasks: true, plan: true, month: false };
      st.hideDoneByView[view.hideKey()] = !view.hideDone();
      await view.saveSettings();
      view.render();
    }));
    if (view.section !== "schedule") {
      menu.addItem((m) => m.setTitle(tr("view.changeSortCurrent", { sort: sortLabel(view) })).setIcon("arrow-up-down").onClick(async () => {
        const st = view.store.getSettings();
        const cur = view.sortMode();
        st.sortMode = cur === "smart" ? "time" : cur === "time" ? "manual" : "smart";
        await view.saveSettings();
        view.render();
      }));
      menu.addItem((m) => m.setTitle(view.batchMode ? tr("view.exitBatchMode") : tr("view.batchEdit")).setIcon("check-square").onClick(() => {
        view.batchMode = !view.batchMode;
        view.batchIds.clear();
        view.render();
      }));
    }
  }

  if (view.store.canUndo) {
    menu.addSeparator();
    menu.addItem((m) => m.setTitle(tr("view.undoLabel", { lastUndoLabel: view.store.lastUndoLabel })).setIcon("undo-2").onClick(() => void view.doUndo()));
  }
  menu.showAtMouseEvent(ev);
}

function sortLabel(view: ShixuView): string {
  const m = view.sortMode();
  return m === "smart" ? tr("common.priorityFirst") : m === "time" ? tr("common.dateFirst") : tr("common.manual");
}

export function buildSearchBox(view: ShixuView, parent: HTMLElement, initial: string, onChange: (v: string) => void): { wrap: HTMLElement; input: HTMLInputElement } {
  const wrap = parent.createDiv("sx-search-wrap" + (view.mobileSearchOpen || initial ? " is-mobile-open" : ""));
  setIcon(wrap.createSpan("sx-search-ic"), "search");
  const input = wrap.createEl("input", { cls: "sx-search", type: "text", placeholder: "" });
  input.value = initial;
  const clearBtn = wrap.createEl("button", { cls: "sx-search-clear", text: "×", title: tr("view.clear") });
  clearBtn.toggleClass("sx-hidden", !initial);

  input.addEventListener("input", () => {
    const v = input.value.trim();
    clearBtn.toggleClass("sx-hidden", !v);
    onChange(v);
  });
  clearBtn.addEventListener("click", () => {
    input.value = "";
    clearBtn.addClass("sx-hidden");
    onChange("");
    input.focus();
  });
  wrap.addEventListener("mousedown", (ev) => {
    if (ev.target === wrap) {
      ev.preventDefault();
      input.focus();
    }
  });
  return { wrap, input };
}
