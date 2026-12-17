// Header: title, date navigation, search, daily/monthly reports, undo, batch mode, sort/hide/layout options and the mobile menu
import { Menu, Notice, setIcon } from "obsidian";
import { fmtDate, fmtMonth, today } from "../../parser/dates";
import { tr } from "../../i18n";
import { ListAppearanceModal } from "../modals/appearance";
import { buildDailyMarkdownReport, buildMonthlyMarkdownReport } from "../../stats";
import { SECTIONS } from "../sections";
import { MemoBoard } from "../boards/memo";
import { CurrentBoard } from "../boards/boards";
import type { ShixuViewContext } from "../context.svelte";

export class Header {
  static build(ctx: ShixuViewContext, el: HTMLElement) {
    const titleWrap = el.createDiv("sx-title-wrap");
    const menuBtn = titleWrap.createEl("button", { cls: "sx-mobile-menu-btn", title: tr("view.menu") });
    setIcon(menuBtn, "menu");
    menuBtn.addEventListener("click", () => {
      ctx.mobileNavOpen = !ctx.mobileNavOpen;
      ctx.render();
    });
    if (ctx.section === "single-list" && ctx.activeListName) {
      const l = ctx.store.list(ctx.activeListName);
      if (l) {
        const ic = titleWrap.createSpan("sx-list-ic c-" + ctx.store.colorOf(l.name));
        setIcon(ic, ctx.store.iconOf(l.name));
        ic.title = tr("view.changeIconColor");
        ic.addEventListener("click", () => new ListAppearanceModal(ctx.app, ctx.store, l.name).open());
        titleWrap.createDiv("sx-title").setText(l.name);
      } else {
        titleWrap.createDiv("sx-title").setText(tr("view.listTitle"));
      }
    } else {
      const s = SECTIONS.find((x) => x.key === ctx.section);
      titleWrap.createDiv("sx-title").setText(s ? s.label : tr("common.shixu"));
    }

    const nav = el.createDiv("sx-nav");
    const navBtn = (label: string, fn: () => void, titleTip?: string) => {
      const b = nav.createEl("button", { cls: "sx-btn", text: label });
      if (titleTip) b.title = titleTip;
      b.addEventListener("click", () => {
        fn();
        ctx.render();
      });
    };

    if (ctx.section === "list") {
      const layout = ctx.boardLayout();
      const sw = nav.createEl("button", { cls: "sx-btn", title: tr("view.switchBetweenListAndBoard") });
      setIcon(sw.createSpan("sx-btn-ic"), layout === "list" ? "columns" : "list");
      sw.createSpan().setText(layout === "list" ? tr("view.board") : tr("view.listLayout"));
      sw.addEventListener("click", () => {
      void (async () => {
        ctx.store.getSettings().boardLayout = layout === "list" ? "kanban" : "list";
        await ctx.saveSettings();
        ctx.render();

      })();
    });
    }

    if (ctx.section === "month") {
      const y = ctx.monthCursor.getFullYear();
      const m = ctx.monthCursor.getMonth();
      titleWrap.querySelector(".sx-title")?.setText(fmtMonth(y, m));
      navBtn("‹", () => {
        ctx.monthCursor = new Date(y, m - 1, 1);
        ctx.monthSelectedDate = fmtDate(ctx.monthCursor);
        ctx.needScrollMonthToSelected = true;
      });
      navBtn(tr("common.thisMonth"), () => {
        const d = new Date();
        ctx.monthCursor = new Date(d.getFullYear(), d.getMonth(), 1);
        ctx.monthSelectedDate = today();
        ctx.needScrollMonthToSelected = true;
      });
      navBtn("›", () => {
        ctx.monthCursor = new Date(y, m + 1, 1);
        ctx.monthSelectedDate = fmtDate(ctx.monthCursor);
        ctx.needScrollMonthToSelected = true;
      });
      const mRep = nav.createEl("button", { cls: "sx-btn", title: tr("view.copyMonthlyReportMarkdown") });
      setIcon(mRep.createSpan("sx-btn-ic"), "copy");
      mRep.createSpan().setText(tr("view.monthlyReportButton"));
      mRep.addEventListener("click", () => {
      void (async () => {
        try {
          await navigator.clipboard.writeText(buildMonthlyMarkdownReport(ctx.store, y, m));
          new Notice(tr("view.reportForCopiedToClipboard", { month: fmtMonth(y, m) }));
        } catch {
          new Notice(tr("view.monthlyReportGenerated"));
        }

      })();
    });
    }

    if (ctx.section === "day") {
      navBtn("‹", () => (ctx.planOffset -= 1));
      navBtn(tr("common.today"), () => (ctx.planOffset = 0));
      navBtn("›", () => (ctx.planOffset += 1));

      const spanWrap = nav.createDiv("sx-seg-group");
      for (const sp of [1, 3, 7] as const) {
        const b = spanWrap.createEl("button", {
          cls: "sx-seg-btn" + (ctx.daySpan() === sp ? " is-on" : ""),
          text: sp === 1 ? tr("common.todayOnly") : tr("view.daySpan", { sp }),
        });
        b.addEventListener("click", () => {
      void (async () => {
          ctx.store.getSettings().daySpan = sp;
          await ctx.saveSettings();
          ctx.render();

      })();
    });
      }

      const repBtn = nav.createEl("button", { cls: "sx-btn", title: tr("common.copyDailyReport") });
      setIcon(repBtn.createSpan("sx-btn-ic"), "copy");
      repBtn.createSpan().setText(tr("view.dailyReportButton"));
      repBtn.addEventListener("click", () => {
      void (async () => {
        try {
          await navigator.clipboard.writeText(buildDailyMarkdownReport(ctx.store));
          new Notice(tr("common.dailyReportCopiedToClipboard"));
        } catch {
          new Notice(tr("common.dailyReportGenerated"));
        }

      })();
    });
    }

    if (ctx.section === "week") {
      navBtn("‹", () => (ctx.planOffset -= 7));
      navBtn(tr("common.thisWeek"), () => (ctx.planOffset = 0));
      navBtn("›", () => (ctx.planOffset += 7));
    }

    if (ctx.section === "schedule") {
      navBtn("‹", () => (ctx.scheduleOffset -= 1));
      navBtn(tr("common.today"), () => (ctx.scheduleOffset = 0));
      navBtn("›", () => (ctx.scheduleOffset += 1));
    }

    const isTaskView = ctx.section !== "memo" && ctx.section !== "stats";

    if (isTaskView) {
      if (ctx.section !== "schedule") {
        const sb = nav.createEl("button", { cls: "sx-btn sx-sort" });
        setIcon(sb.createSpan("sx-btn-ic"), "arrow-up-down");
        sb.createSpan().setText(Header.sortLabel(ctx));
        sb.addEventListener("click", () => {
      void (async () => {
          const st = ctx.store.getSettings();
          const cur = ctx.sortMode();
          st.sortMode = cur === "smart" ? "time" : cur === "time" ? "manual" : "smart";
          await ctx.saveSettings();
          ctx.render();

      })();
    });
      }

      if (ctx.section !== "month" && ctx.section !== "schedule") {
        const batchBtn = nav.createEl("button", { cls: "sx-btn" + (ctx.batchMode ? " is-active-btn" : "") });
        setIcon(batchBtn.createSpan("sx-btn-ic"), "check-square");
        batchBtn.createSpan().setText(ctx.batchMode ? tr("view.exitBatch") : tr("view.batch"));
        batchBtn.addEventListener("click", () => {
          ctx.batchMode = !ctx.batchMode;
          ctx.batchIds.clear();
          ctx.render();
        });
      }

      if (ctx.store.canUndo) {
        const undoBtn = nav.createEl("button", { cls: "sx-btn sx-undo-btn", title: ctx.store.lastUndoLabel });
        setIcon(undoBtn.createSpan("sx-btn-ic"), "undo-2");
        undoBtn.createSpan().setText(tr("view.undo"));
        undoBtn.addEventListener("click", () => void ctx.doUndo());
      }
    }

    const right = el.createDiv("sx-header-right");

    if (isTaskView) {
      const mSearchBtn = right.createEl("button", {
        cls: "sx-mobile-search-btn" + (ctx.mobileSearchOpen || ctx.query ? " is-on" : ""),
        title: tr("view.search"),
      });
      setIcon(mSearchBtn, "search");
      mSearchBtn.addEventListener("click", () => {
        ctx.mobileSearchOpen = !ctx.mobileSearchOpen;
        ctx.render();
        if (ctx.mobileSearchOpen) {
          const inp = ctx.contentEl.querySelector<HTMLInputElement>(".sx-search");
          inp?.focus();
        }
      });

      SearchBox.build(ctx, right, ctx.query, (val) => {
        ctx.query = val;
        const board = ctx.contentEl.querySelector<HTMLElement>(".sx-board");
        if (board) CurrentBoard.render(ctx, board);
      });

      if (ctx.section === "month") {
        const onlyDone = right.createEl("label", { cls: "sx-toggle" });
        const cb = onlyDone.createEl("input", { type: "checkbox" });
        cb.checked = ctx.monthOnlyDone;
        cb.addEventListener("change", () => {
          ctx.monthOnlyDone = cb.checked;
          ctx.render();
        });
        onlyDone.createSpan().setText(tr("view.completedOnly"));
      } else {
        const hide = right.createEl("label", { cls: "sx-toggle" });
        const cb = hide.createEl("input", { type: "checkbox" });
        cb.checked = ctx.hideDone();
        cb.addEventListener("change", () => {
      void (async () => {
          const st = ctx.store.getSettings();
          st.hideDoneByView = st.hideDoneByView || { tasks: true, plan: true, month: false };
          st.hideDoneByView[ctx.hideKey()] = cb.checked;
          await ctx.saveSettings();
          ctx.render();

      })();
    });
        hide.createSpan().setText(tr("common.hideCompleted"));
      }

      const mMoreBtn = right.createEl("button", { cls: "sx-mobile-more-btn", title: tr("view.moreOptions") });
      setIcon(mMoreBtn, "ellipsis");
      mMoreBtn.addEventListener("click", (ev) => Header.openMobileMoreMenu(ctx, ev as MouseEvent));

      const hdrAdd = right.createEl("button", { cls: "sx-header-add", title: tr("view.newTaskN") });
      setIcon(hdrAdd, "plus");
      hdrAdd.addEventListener("click", () => ctx.openContextAddModal());
    } else if (ctx.section === "memo") {
      SearchBox.build(ctx, right, ctx.memoQuery, (val) => {
        ctx.memoQuery = val;
        const board = ctx.contentEl.querySelector<HTMLElement>(".sx-board");
        if (board) void MemoBoard.render(ctx, board);
      });
    }
  }

  /** Mobile "···" overflow menu: tuck rarely used secondary actions neatly into a native menu, so the mobile top bar is always a single clean row! */
  private static openMobileMoreMenu(ctx: ShixuViewContext, ev: MouseEvent) {
    const menu = new Menu();

    if (ctx.section === "day") {
      menu.addItem((m) => m.setTitle(tr("common.previousDay")).setIcon("chevron-left").onClick(() => { ctx.planOffset -= 1; ctx.render(); }));
      menu.addItem((m) => m.setTitle(tr("common.backToToday")).setIcon("sun").onClick(() => { ctx.planOffset = 0; ctx.render(); }));
      menu.addItem((m) => m.setTitle(tr("common.nextDay")).setIcon("chevron-right").onClick(() => { ctx.planOffset += 1; ctx.render(); }));
      menu.addSeparator();
      for (const sp of [1, 3, 7] as const) {
        const lbl = sp === 1 ? tr("common.todayOnly") : tr("view.daySpan", { sp });
        menu.addItem((m) =>
          m.setTitle((ctx.daySpan() === sp ? "✓ " : "") + lbl).onClick(async () => {
            ctx.store.getSettings().daySpan = sp;
            await ctx.saveSettings();
            ctx.render();
          })
        );
      }
      menu.addSeparator();
      menu.addItem((m) => m.setTitle(tr("common.copyDailyReport")).setIcon("copy").onClick(async () => {
        try { await navigator.clipboard.writeText(buildDailyMarkdownReport(ctx.store)); new Notice(tr("view.dailyReportCopied")); } catch (e) { console.debug(e); }
      }));
    } else if (ctx.section === "week") {
      menu.addItem((m) => m.setTitle(tr("view.previousWeek")).setIcon("chevron-left").onClick(() => { ctx.planOffset -= 7; ctx.render(); }));
      menu.addItem((m) => m.setTitle(tr("view.backToThisWeek")).setIcon("calendar-days").onClick(() => { ctx.planOffset = 0; ctx.render(); }));
      menu.addItem((m) => m.setTitle(tr("view.nextWeekMenu")).setIcon("chevron-right").onClick(() => { ctx.planOffset += 7; ctx.render(); }));
    } else if (ctx.section === "month") {
      const y = ctx.monthCursor.getFullYear();
      const mIdx = ctx.monthCursor.getMonth();
      menu.addItem((m) => m.setTitle(tr("view.previousMonth")).setIcon("chevron-left").onClick(() => {
        ctx.monthCursor = new Date(y, mIdx - 1, 1); ctx.monthSelectedDate = fmtDate(ctx.monthCursor); ctx.needScrollMonthToSelected = true; ctx.render();
      }));
      menu.addItem((m) => m.setTitle(tr("view.backToThisMonth")).setIcon("calendar").onClick(() => {
        const d = new Date(); ctx.monthCursor = new Date(d.getFullYear(), d.getMonth(), 1); ctx.monthSelectedDate = today(); ctx.needScrollMonthToSelected = true; ctx.render();
      }));
      menu.addItem((m) => m.setTitle(tr("view.nextMonthMenu")).setIcon("chevron-right").onClick(() => {
        ctx.monthCursor = new Date(y, mIdx + 1, 1); ctx.monthSelectedDate = fmtDate(ctx.monthCursor); ctx.needScrollMonthToSelected = true; ctx.render();
      }));
      menu.addSeparator();
      menu.addItem((m) => m.setTitle(ctx.monthOnlyDone ? tr("view.completedOnlyChecked") : tr("view.completedOnlyMenu")).onClick(() => {
        ctx.monthOnlyDone = !ctx.monthOnlyDone; ctx.render();
      }));
      menu.addItem((m) => m.setTitle(tr("view.copyMonthlyReport")).setIcon("copy").onClick(async () => {
        try { await navigator.clipboard.writeText(buildMonthlyMarkdownReport(ctx.store, y, mIdx)); new Notice(tr("view.monthlyReportCopied")); } catch (e) { console.debug(e); }
      }));
    } else if (ctx.section === "schedule") {
      menu.addItem((m) => m.setTitle(tr("common.previousDay")).setIcon("chevron-left").onClick(() => { ctx.scheduleOffset -= 1; ctx.render(); }));
      menu.addItem((m) => m.setTitle(tr("common.backToToday")).setIcon("clock").onClick(() => { ctx.scheduleOffset = 0; ctx.render(); }));
      menu.addItem((m) => m.setTitle(tr("common.nextDay")).setIcon("chevron-right").onClick(() => { ctx.scheduleOffset += 1; ctx.render(); }));
    }

    if (ctx.section !== "month" && ctx.section !== "memo" && ctx.section !== "stats") {
      menu.addSeparator();
      menu.addItem((m) => m.setTitle(ctx.hideDone() ? tr("view.showCompleted") : tr("common.hideCompleted")).setIcon("eye").onClick(async () => {
        const st = ctx.store.getSettings();
        st.hideDoneByView = st.hideDoneByView || { tasks: true, plan: true, month: false };
        st.hideDoneByView[ctx.hideKey()] = !ctx.hideDone();
        await ctx.saveSettings();
        ctx.render();
      }));
      if (ctx.section !== "schedule") {
        menu.addItem((m) => m.setTitle(tr("view.changeSortCurrent", { sort: Header.sortLabel(ctx) })).setIcon("arrow-up-down").onClick(async () => {
          const st = ctx.store.getSettings();
          const cur = ctx.sortMode();
          st.sortMode = cur === "smart" ? "time" : cur === "time" ? "manual" : "smart";
          await ctx.saveSettings();
          ctx.render();
        }));
        menu.addItem((m) => m.setTitle(ctx.batchMode ? tr("view.exitBatchMode") : tr("view.batchEdit")).setIcon("check-square").onClick(() => {
          ctx.batchMode = !ctx.batchMode;
          ctx.batchIds.clear();
          ctx.render();
        }));
      }
    }

    if (ctx.store.canUndo) {
      menu.addSeparator();
      menu.addItem((m) => m.setTitle(tr("view.undoLabel", { lastUndoLabel: ctx.store.lastUndoLabel })).setIcon("undo-2").onClick(() => void ctx.doUndo()));
    }
    menu.showAtMouseEvent(ev);
  }

  private static sortLabel(ctx: ShixuViewContext): string {
    const m = ctx.sortMode();
    return m === "smart" ? tr("common.priorityFirst") : m === "time" ? tr("common.dateFirst") : tr("common.manual");
  }
}

export class SearchBox {
  static build(ctx: ShixuViewContext, parent: HTMLElement, initial: string, onChange: (v: string) => void): { wrap: HTMLElement; input: HTMLInputElement } {
    const wrap = parent.createDiv("sx-search-wrap" + (ctx.mobileSearchOpen || initial ? " is-mobile-open" : ""));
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
}
