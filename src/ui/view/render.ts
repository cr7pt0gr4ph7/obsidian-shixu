// Main render: rebuilds the whole view (sidebar, header, filter bar, board, detail drawer and batch bar),
// preserving scroll positions and focus across the rebuild
import { tr } from "../../i18n";
import { buildQuadFilterBar } from "./boards/quadrant";
import { renderCurrentBoard } from "./boards/boards";
import { buildDetail, captureDetailFocus, restoreDetailFocus } from "./task/detail";
import { buildRail, buildRailResizer, clampRailWidth } from "./rail/rail";
import { captureRailSearchFocus, restoreRailSearchFocus } from "./rail/search";
import { buildHeader } from "./header/header";
import { buildActiveFilterBanner, buildFilterBar } from "./header/filterBar";
import { buildBatchBar } from "./header/batchBar";
import { captureScroll, restoreScroll } from "./scroll";
import { bindDrawerSwipeClose } from "./mobile";
import type { ShixuViewContext } from "./context";

export function renderView(ctx: ShixuViewContext) {
  const scrollSnap = captureScroll(ctx);
  const focusSnap = captureDetailFocus(ctx);
  const focusedRailSearch = captureRailSearchFocus(ctx);
  const root = ctx.contentEl;
  root.empty();
  root.classList.add("sx-root");
  renderRail(ctx, root);
  restoreRailSearchFocus(ctx, focusedRailSearch);

  const main = root.createDiv("sx-main");
  buildHeader(ctx, main.createDiv("sx-header"));
  renderFilterBar(ctx, main);

  const body = main.createDiv("sx-body");
  const board = body.createDiv("sx-board");
  renderCurrentBoard(ctx, board);
  renderDetailDrawer(ctx, body);

  if (ctx.batchMode && ctx.section !== "memo" && ctx.section !== "stats") {
    buildBatchBar(ctx, main.createDiv("sx-batchbar"));
  }

  restoreScroll(ctx, scrollSnap);
  scrollToPendingTarget(ctx, board);
  focusPendingInput(ctx, board, body);
  restoreDetailFocus(ctx, focusSnap);
}

/** Sidebar with its resize handle; on mobile, a drawer with a backdrop */
function renderRail(ctx: ShixuViewContext, root: HTMLElement) {
  if (ctx.mobileNavOpen) {
    const mBack = root.createDiv("sx-mobile-backdrop");
    mBack.addEventListener("click", () => {
      ctx.mobileNavOpen = false;
      ctx.render();
    });
  }
  const railEl = root.createDiv("sx-rail" + (ctx.mobileNavOpen ? " is-mobile-open" : ""));
  if (ctx.mobileNavOpen) {
    bindDrawerSwipeClose(railEl, "left", () => {
      ctx.mobileNavOpen = false;
      ctx.render();
    });
  }
  buildRail(ctx, railEl);
  root.style.setProperty("--sx-rail-width", `${clampRailWidth(ctx.store.getSettings().railWidth)}px`);
  buildRailResizer(ctx, root.createDiv({ cls: "sx-rail-resizer", attr: { title: tr("view.resizeSidebar") } }), railEl);
}

/** Filter bar below the header: quick filters for lists, the matrix filters, or pills for an active tag or search */
function renderFilterBar(ctx: ShixuViewContext, main: HTMLElement) {
  if (ctx.section === "list" || ctx.section === "single-list") {
    buildFilterBar(ctx, main.createDiv("sx-filterbar"));
  } else if (ctx.section === "quadrant") {
    buildQuadFilterBar(ctx, main.createDiv("sx-filterbar sx-quad-filterbar"));
  } else if (ctx.section !== "memo" && ctx.section !== "stats" && (ctx.query || ctx.activeTag)) {
    buildActiveFilterBanner(ctx, main.createDiv("sx-filterbar"));
  }
}

/** Floating drawer-style detail panel of the selected task (doesn't squeeze the main view) */
function renderDetailDrawer(ctx: ShixuViewContext, body: HTMLElement) {
  if (ctx.selectedId && ctx.section !== "memo" && ctx.section !== "stats" && !ctx.batchMode) {
    const hit = ctx.store.find(ctx.selectedId);
    if (hit) {
      const backdrop = body.createDiv("sx-drawer-backdrop");
      backdrop.addEventListener("click", () => {
        void ctx.flushPendingEdits().then(() => {
          ctx.selectedId = null;
          ctx.render();
        });
      });
      const detailEl = body.createDiv("sx-detail");
      detailEl.dataset.taskId = hit.task.id;
      bindDrawerSwipeClose(detailEl, "right", () => {
        void ctx.flushPendingEdits().then(() => {
          ctx.selectedId = null;
          ctx.render();
        });
      });
      buildDetail(ctx, detailEl, hit.list, hit.task);
    } else {
      ctx.selectedId = null;
    }
  }
}

/** Scroll requested by date navigation: the month's selected day, this week's today card or the current hour */
function scrollToPendingTarget(ctx: ShixuViewContext, board: HTMLElement) {
  // The calendar's selected day only scrolls within the detail feed container, never pushing the heatmap calendar above off screen!
  if (ctx.section === "month" && ctx.needScrollMonthToSelected) {
    ctx.needScrollMonthToSelected = false;
    const stream = board.querySelector<HTMLElement>(".sx-month-stream");
    const targetDay = stream?.querySelector<HTMLElement>(`.sx-month-day-card[data-date="${ctx.monthSelectedDate}"]`);
    if (stream && targetDay) {
      const top = targetDay.offsetTop - Math.max(0, (stream.clientHeight - targetDay.offsetHeight) / 2);
      stream.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
    }
  }
  if (ctx.section === "week" && ctx.needScrollWeekToToday) {
    ctx.needScrollWeekToToday = false;
    const todayCard = board.querySelector(".sx-day-card.is-today");
    if (todayCard) todayCard.scrollIntoView({ block: "center", behavior: "smooth" });
  }
  if (ctx.section === "schedule" && ctx.needScrollScheduleToNow) {
    ctx.needScrollScheduleToNow = false;
    const nowRow = board.querySelector(".sx-tl-row.is-now-hour");
    if (nowRow) nowRow.scrollIntoView({ block: "center", behavior: "smooth" });
  }
}

/** Focus requested by the last action: a list's quick-add input or the subtask input of the detail drawer */
function focusPendingInput(ctx: ShixuViewContext, board: HTMLElement, body: HTMLElement) {
  if (ctx.focusList) {
    const targetName = ctx.focusList;
    ctx.focusList = null;
    const col = board.querySelector(`[data-list="${CSS.escape(targetName)}"]`);
    const input = col?.querySelector<HTMLInputElement>(".sx-quickadd input, .sx-addbar input");
    if (input) input.focus();
  }

  if (ctx.focusSubtaskInput) {
    ctx.focusSubtaskInput = false;
    const subInput = body.querySelector<HTMLInputElement>(".sx-detail .sx-sub-add");
    if (subInput) subInput.focus();
  }
}
