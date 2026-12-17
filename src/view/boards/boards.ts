// Board dispatch: renders the board of the current section into the board container
import { renderStatsView } from "../../stats";
import { MemoBoard } from "./memo";
import { QuadrantBoard } from "./quadrant";
import { MonthBoard } from "./month";
import { ScheduleBoard } from "./schedule";
import { RepeatBoard } from "./repeat";
import { DayBoard } from "./day";
import { WeekBoard } from "./week";
import { ListBoard, KanbanBoard, SingleListBoard } from "./list";
import { UndatedBoard } from "./undated";
import type { ShixuViewContext } from "../context.svelte";

export class CurrentBoard {
  static render(ctx: ShixuViewContext, board: HTMLElement) {
    board.empty();
    board.className = "sx-board";
    switch (ctx.section) {
      case "list":
        if (ctx.boardLayout() === "kanban") KanbanBoard.render(ctx, board);
        else ListBoard.render(ctx, board);
        break;
      case "single-list":
        SingleListBoard.render(ctx, board);
        break;
      case "undated":
        UndatedBoard.render(ctx, board);
        break;
      case "repeat":
        RepeatBoard.render(ctx, board);
        break;
      case "quadrant":
        QuadrantBoard.render(ctx, board);
        break;
      case "schedule":
        ScheduleBoard.render(ctx, board);
        break;
      case "memo":
        void MemoBoard.render(ctx, board);
        break;
      case "month":
        MonthBoard.render(ctx, board);
        break;
      case "day":
        DayBoard.render(ctx, board);
        break;
      case "week":
        WeekBoard.render(ctx, board);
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
}
