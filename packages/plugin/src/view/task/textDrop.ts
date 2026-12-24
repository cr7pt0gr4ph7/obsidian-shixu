// Text dragged from elsewhere (a note, another app) and dropped on the view: task lines in it become tasks at that place, as
// if they were pasted there
import { addDays, fmtDate, pad, parseDateOrToday, today } from "#obsidian-plugin/parser/dates";
import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
import { canPasteHere, pasteText, type PasteCard } from "./clipboard";
import { clearDropMarks, MARKS } from "./dragBase";

interface Place {
  target: { afterId?: string; card?: PasteCard };
  /** What to mark, and how: a line below a task row, else the card as a whole */
  el: HTMLElement | null;
  mark: (typeof MARKS)[number];
}

/** Whether the drag carries plain text and nothing else the view or Obsidian would take (a task, a file, a link) */
function carriesText(ev: DragEvent): boolean {
  const types = [...(ev.dataTransfer?.types ?? [])];
  return types.includes("text/plain") && !types.some((t) => t.startsWith("text/qx-") || t === "text/uri-list" || t === "Files");
}

/** Where text dropped on `target` goes: into the hour, day, list or quadrant under the pointer, after the task row there */
function placeAt(ctx: QxViewContext, target: Element): Place | null {
  const at = (sel: string) => target.closest<HTMLElement>(sel);
  const onCard = (el: HTMLElement, card: PasteCard): Place => ({ el, mark: "is-drag-over", target: { card } });
  const rail = at(".qx-rail");
  if (rail) {
    const item = at(".qx-rail-list-item");
    const name = item?.dataset.railKey?.replace(/^[^:]*:list:/, "");
    return item && name ? onCard(item, { list: name }) : null;
  }
  if (!canPasteHere(ctx) || !at(".qx-main") || at(".qx-header")) return null;
  const slot = at(".qx-tl-slot[data-hour]");
  if (slot) return onCard(slot, { date: fmtDate(addDays(parseDateOrToday(today()), ctx.scheduleOffset)), time: `${pad(Number(slot.dataset.hour))}:00` });
  const cell = at(".qx-tlb-cell[data-hour]");
  if (cell) return onCard(cell, { date: cell.dataset.date!, time: `${pad(Number(cell.dataset.hour))}:00` });
  const day = at(".qx-tlb-bar-day[data-date], .qx-tlb-chips[data-date], .qx-tlb-strip-day[data-date], .qx-tlb-head[data-date], .qx-hm-cell[data-date]");
  if (day) return onCard(day, { date: day.dataset.date! });
  const row = at(".qx-task[data-id]");
  if (row) return { el: row, mark: "is-drop-after", target: { afterId: row.dataset.id } };
  const card = at(".qx-list-section[data-list], .qx-col[data-list], .qx-day-card[data-date], .qx-month-day-card[data-date], .qx-quad-card[data-quad]");
  if (card?.dataset.list) return onCard(card, { list: card.dataset.list });
  if (card?.dataset.date) return onCard(card, { date: card.dataset.date });
  if (card) return onCard(card, { quad: Number(card.dataset.quad) });
  // Elsewhere on the board: where a paste without a selected task goes
  return { el: null, mark: "is-drag-over", target: { afterId: "" } };
}

/**
 * Let the view take dropped text. Text fields keep it, and text dragged inside the view itself is left alone. Returns
 * the function that removes the listeners
 */
// @tg: implements:: [[openspec:task-clipboard#Dropping text on the view]]
export function takeTextDrops(ctx: QxViewContext): () => void {
  const root = ctx.contentEl;
  let own = false;
  let marked: HTMLElement | null = null;
  const unmark = () => {
    marked?.classList.remove(...MARKS);
    marked = null;
  };
  const place = (ev: DragEvent): Place | null => {
    const target = ev.target as HTMLElement | null;
    if (own || ev.defaultPrevented || ctx.whatNow || !carriesText(ev) || !target?.closest) return null;
    if (target.closest("input, textarea, select, [contenteditable='true'], .qx-detail")) return null;
    return placeAt(ctx, target);
  };
  const handlers: [string, (ev: DragEvent) => void][] = [
    ["dragstart", () => void (own = true)],
    ["dragend", () => void (own = false)],
    [
      "dragover",
      (ev) => {
        const p = place(ev);
        if (!p || p.el !== marked) unmark();
        if (!p) return;
        ev.preventDefault();
        // The text stays where it comes from
        if (ev.dataTransfer) ev.dataTransfer.dropEffect = "copy";
        if (!p.el || marked === p.el) return;
        clearDropMarks(ctx);
        p.el.classList.add(p.mark);
        marked = p.el;
      },
    ],
    ["dragleave", (ev) => void (root.contains(ev.relatedTarget as Node | null) || unmark())],
    [
      "drop",
      (ev) => {
        const p = place(ev);
        unmark();
        if (!p) return;
        ev.preventDefault();
        ev.stopPropagation();
        void pasteText(ctx, ev.dataTransfer?.getData("text/plain") ?? "", { ...p.target, dropped: true });
      },
    ],
  ];
  for (const [type, fn] of handlers) root.addEventListener(type, fn as EventListener);
  return () => {
    for (const [type, fn] of handlers) root.removeEventListener(type, fn as EventListener);
  };
}
