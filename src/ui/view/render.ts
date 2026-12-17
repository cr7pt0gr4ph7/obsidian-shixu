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
import type { ShixuView } from "../view";

export function renderView(view: ShixuView) {
  const scrollSnap = captureScroll(view);
  const focusSnap = captureDetailFocus(view);
  const focusedRailSearch = captureRailSearchFocus(view);
  const root = view.contentEl;
  root.empty();
  root.classList.add("sx-root");
  renderRail(view, root);
  restoreRailSearchFocus(view, focusedRailSearch);

  const main = root.createDiv("sx-main");
  buildHeader(view, main.createDiv("sx-header"));
  renderFilterBar(view, main);

  const body = main.createDiv("sx-body");
  const board = body.createDiv("sx-board");
  renderCurrentBoard(view, board);
  renderDetailDrawer(view, body);

  if (view.batchMode && view.section !== "memo" && view.section !== "stats") {
    buildBatchBar(view, main.createDiv("sx-batchbar"));
  }

  restoreScroll(view, scrollSnap);
  scrollToPendingTarget(view, board);
  focusPendingInput(view, board, body);
  restoreDetailFocus(view, focusSnap);
}

/** Sidebar with its resize handle; on mobile, a drawer with a backdrop */
function renderRail(view: ShixuView, root: HTMLElement) {
  if (view.mobileNavOpen) {
    const mBack = root.createDiv("sx-mobile-backdrop");
    mBack.addEventListener("click", () => {
      view.mobileNavOpen = false;
      view.render();
    });
  }
  const railEl = root.createDiv("sx-rail" + (view.mobileNavOpen ? " is-mobile-open" : ""));
  if (view.mobileNavOpen) {
    bindDrawerSwipeClose(railEl, "left", () => {
      view.mobileNavOpen = false;
      view.render();
    });
  }
  buildRail(view, railEl);
  root.style.setProperty("--sx-rail-width", `${clampRailWidth(view.store.getSettings().railWidth)}px`);
  buildRailResizer(view, root.createDiv({ cls: "sx-rail-resizer", attr: { title: tr("view.resizeSidebar") } }), railEl);
}

/** Filter bar below the header: quick filters for lists, the matrix filters, or pills for an active tag or search */
function renderFilterBar(view: ShixuView, main: HTMLElement) {
  if (view.section === "list" || view.section === "single-list") {
    buildFilterBar(view, main.createDiv("sx-filterbar"));
  } else if (view.section === "quadrant") {
    buildQuadFilterBar(view, main.createDiv("sx-filterbar sx-quad-filterbar"));
  } else if (view.section !== "memo" && view.section !== "stats" && (view.query || view.activeTag)) {
    buildActiveFilterBanner(view, main.createDiv("sx-filterbar"));
  }
}

/** Floating drawer-style detail panel of the selected task (doesn't squeeze the main view) */
function renderDetailDrawer(view: ShixuView, body: HTMLElement) {
  if (view.selectedId && view.section !== "memo" && view.section !== "stats" && !view.batchMode) {
    const hit = view.store.find(view.selectedId);
    if (hit) {
      const backdrop = body.createDiv("sx-drawer-backdrop");
      backdrop.addEventListener("click", () => {
        void view.flushPendingEdits().then(() => {
          view.selectedId = null;
          view.render();
        });
      });
      const detailEl = body.createDiv("sx-detail");
      detailEl.dataset.taskId = hit.task.id;
      bindDrawerSwipeClose(detailEl, "right", () => {
        void view.flushPendingEdits().then(() => {
          view.selectedId = null;
          view.render();
        });
      });
      buildDetail(view, detailEl, hit.list, hit.task);
    } else {
      view.selectedId = null;
    }
  }
}

/** Scroll requested by date navigation: the month's selected day, this week's today card or the current hour */
function scrollToPendingTarget(view: ShixuView, board: HTMLElement) {
  // The calendar's selected day only scrolls within the detail feed container, never pushing the heatmap calendar above off screen!
  if (view.section === "month" && view.needScrollMonthToSelected) {
    view.needScrollMonthToSelected = false;
    const stream = board.querySelector<HTMLElement>(".sx-month-stream");
    const targetDay = stream?.querySelector<HTMLElement>(`.sx-month-day-card[data-date="${view.monthSelectedDate}"]`);
    if (stream && targetDay) {
      const top = targetDay.offsetTop - Math.max(0, (stream.clientHeight - targetDay.offsetHeight) / 2);
      stream.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
    }
  }
  if (view.section === "week" && view.needScrollWeekToToday) {
    view.needScrollWeekToToday = false;
    const todayCard = board.querySelector(".sx-day-card.is-today");
    if (todayCard) todayCard.scrollIntoView({ block: "center", behavior: "smooth" });
  }
  if (view.section === "schedule" && view.needScrollScheduleToNow) {
    view.needScrollScheduleToNow = false;
    const nowRow = board.querySelector(".sx-tl-row.is-now-hour");
    if (nowRow) nowRow.scrollIntoView({ block: "center", behavior: "smooth" });
  }
}

/** Focus requested by the last action: a list's quick-add input or the subtask input of the detail drawer */
function focusPendingInput(view: ShixuView, board: HTMLElement, body: HTMLElement) {
  if (view.focusList) {
    const targetName = view.focusList;
    view.focusList = null;
    const col = board.querySelector(`[data-list="${CSS.escape(targetName)}"]`);
    const input = col?.querySelector<HTMLInputElement>(".sx-quickadd input, .sx-addbar input");
    if (input) input.focus();
  }

  if (view.focusSubtaskInput) {
    view.focusSubtaskInput = false;
    const subInput = body.querySelector<HTMLInputElement>(".sx-detail .sx-sub-add");
    if (subInput) subInput.focus();
  }
}
