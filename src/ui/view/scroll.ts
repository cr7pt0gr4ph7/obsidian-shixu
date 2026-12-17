// Keeping scroll positions across re-renders (scroll containers are identified by data-scroll-key)
import { applyRailAnchor } from "./rail/rail";
import type { ShixuViewContext } from "./context";

export function captureScroll(ctx: ShixuViewContext): {
  boardLeft: number;
  boardTop: number;
  cols: Map<string, number>;
  detailTop: number;
  detailTaskId: string | null;
  detailBodyTop: number;
  memoListTop: number;
  railTop: number;
  railLeft: number
} {
  const rail = ctx.contentEl.querySelector<HTMLElement>(".sx-rail");
  const board = ctx.contentEl.querySelector<HTMLElement>(".sx-board");
  const cols = new Map<string, number>();
  ctx.contentEl.querySelectorAll<HTMLElement>("[data-scroll-key]").forEach((el) => {
    const k = el.dataset.scrollKey;
    if (k) cols.set(k, el.scrollTop);
  });
  const detail = ctx.contentEl.querySelector<HTMLElement>(".sx-detail");
  const detailBody = detail?.querySelector<HTMLElement>(".sx-detail-body");
  const memoList = ctx.contentEl.querySelector<HTMLElement>(".sx-memo-list");
  return {
    boardLeft: board?.scrollLeft || 0,
    boardTop: board?.scrollTop || 0,
    cols,
    detailTop: detail?.scrollTop || 0,
    detailTaskId: detail?.dataset.taskId ?? null,
    detailBodyTop: detailBody?.scrollTop || 0,
    memoListTop: memoList?.scrollTop || 0,
    railTop: rail?.scrollTop || 0,
    railLeft: rail?.scrollLeft || 0,
  };
}

export function restoreScroll(ctx: ShixuViewContext, snap: ReturnType<typeof captureScroll>) {
  const board = ctx.contentEl.querySelector<HTMLElement>(".sx-board");
  if (board) {
    board.scrollLeft = snap.boardLeft;
    board.scrollTop = snap.boardTop;
  }
  ctx.contentEl.querySelectorAll<HTMLElement>("[data-scroll-key]").forEach((el) => {
    const k = el.dataset.scrollKey;
    if (k && snap.cols.has(k)) el.scrollTop = snap.cols.get(k)!;
  });
  const detail = ctx.contentEl.querySelector<HTMLElement>(".sx-detail");
  if (detail) detail.scrollTop = snap.detailTop;
  // Keep the scroll position after the detail drawer re-renders (e.g. after adding a tag); start from the top when switching to another task
  const detailBody = detail?.querySelector<HTMLElement>(".sx-detail-body");
  if (detail && detailBody && snap.detailTaskId !== null && detail.dataset.taskId === snap.detailTaskId) {
    detailBody.scrollTop = snap.detailBodyTop;
    // The title/note inputs only resize to their content on the next frame, so restore again then, to avoid the position being clipped by insufficient content height
    window.requestAnimationFrame(() => {
      if (detailBody.isConnected) detailBody.scrollTop = snap.detailBodyTop;
    });
  }
  const memoList = ctx.contentEl.querySelector<HTMLElement>(".sx-memo-list");
  if (memoList) memoList.scrollTop = snap.memoListTop;
  // Sidebar (collapsing groups, switching lists / tags etc. all redraw it entirely, so its scroll position must be preserved)
  const rail = ctx.contentEl.querySelector<HTMLElement>(".sx-rail");
  if (rail) {
    rail.scrollTop = snap.railTop;
    rail.scrollLeft = snap.railLeft;
    applyRailAnchor(ctx, rail);
  }
}
