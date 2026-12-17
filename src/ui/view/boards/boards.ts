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
import type { ShixuViewContext } from "../context";

export function renderCurrentBoard(ctx: ShixuViewContext, board: HTMLElement) {
  board.empty();
  board.className = "sx-board";
  switch (ctx.section) {
    case "list":
      if (ctx.boardLayout() === "kanban") renderKanbanBoard(ctx, board);
      else renderFocusedAllList(ctx, board);
      break;
    case "single-list":
      renderSingleList(ctx, board);
      break;
    case "undated":
      renderUndatedInbox(ctx, board);
      break;
    case "repeat":
      renderRepeatBoard(ctx, board);
      break;
    case "quadrant":
      renderQuadrant(ctx, board);
      break;
    case "schedule":
      renderHourlySchedule(ctx, board);
      break;
    case "memo":
      void renderMemo(ctx, board);
      break;
    case "month":
      renderMonthHeatmap(ctx, board);
      break;
    case "day":
      renderMultiDayStack(ctx, board);
      break;
    case "week":
      renderWeekSingleColumn(ctx, board);
      break;
    case "stats":
      renderStatsView(board, ctx.store, {
        trendDays: ctx.statsTrendDays,
        onChangeTrendDays: (d) => {
          ctx.statsTrendDays = d;
          ctx.render();
        },
      });
      break;
  }
}
