// Board dispatch: renders the board of the current section into the board container
import { renderStatsView } from "../../../stats";
import { renderMemo } from "./memo";
import { renderQuadrant } from "./quadrant";
import { renderMonthHeatmap } from "./month";
import { renderHourlySchedule } from "./schedule";
import { renderRepeatBoard } from "./repeat";
import { renderMultiDayStack } from "./day";
import { renderWeekSingleColumn } from "./week";
import { renderFocusedAllList, renderKanbanBoard, renderSingleList } from "./list";
import { renderUndatedInbox } from "./undated";
import type { ShixuView } from "../../view";

export function renderCurrentBoard(view: ShixuView, board: HTMLElement) {
  board.empty();
  board.className = "sx-board";
  switch (view.section) {
    case "list":
      if (view.boardLayout() === "kanban") renderKanbanBoard(view, board);
      else renderFocusedAllList(view, board);
      break;
    case "single-list":
      renderSingleList(view, board);
      break;
    case "undated":
      renderUndatedInbox(view, board);
      break;
    case "repeat":
      renderRepeatBoard(view, board);
      break;
    case "quadrant":
      renderQuadrant(view, board);
      break;
    case "schedule":
      renderHourlySchedule(view, board);
      break;
    case "memo":
      void renderMemo(view, board);
      break;
    case "month":
      renderMonthHeatmap(view, board);
      break;
    case "day":
      renderMultiDayStack(view, board);
      break;
    case "week":
      renderWeekSingleColumn(view, board);
      break;
    case "stats":
      renderStatsView(board, view.store, {
        trendDays: view.statsTrendDays,
        onChangeTrendDays: (d) => {
          view.statsTrendDays = d;
          view.render();
        },
      });
      break;
  }
}
