// The status menu: every status of the "Task statuses" page to pick from, opened by holding or right-clicking a row's
// circle, from "Status" in the task menu, the drawer and the batch bar; and the symbol a row's circle shows
import { Menu, setIcon, type MenuItem } from "obsidian";
import type { Attachment } from "svelte/attachments";
import { tr } from "@quiet-tasks/i18n";
import type { TaskStatus } from "#obsidian-plugin/statuses";
import {
  getTaskStatuses,
  isCompletedStatus,
  isFailedStatus,
  isSvgSymbol,
  sanitizeSvg,
  statusLabel,
  statusOfBox,
  type TaskStatusDef,
} from "#obsidian-plugin/statuses";
import type { DoneArea } from "@quiet-tasks/task-views/today";
import type { TaskHost } from "#obsidian-plugin/view/host.svelte.js";
import { reportChange } from "#obsidian-plugin/view/hints/report";
import { withUndoNotice } from "#obsidian-plugin/view/undoNotice";
import type { ChangeVia } from "#obsidian-plugin/features/hints/events";

/** The statuses a menu offers: all but those of the type Non-task, the type Other last (after a separator) */
export function menuStatuses(): { main: TaskStatusDef[]; other: TaskStatusDef[] } {
  const all = getTaskStatuses().filter((s) => s.type !== "non-task");
  return { main: all.filter((s) => s.type !== "other"), other: all.filter((s) => s.type === "other") };
}

/** Fill `menu` with the statuses, the one with the box `current` checked; `pick` gets the box of the chosen one */
// @tg: implements:: [[openspec:task-statuses#Status menu]]
export function addStatusItems(menu: Menu, current: TaskStatus | null, pick: (box: TaskStatus) => void) {
  const { main, other } = menuStatuses();
  const add = (s: TaskStatusDef) =>
    menu.addItem((m: MenuItem) => {
      m.setTitle(statusLabel(s)).onClick(() => pick(s.boxes[0]));
      if (current !== null) m.setChecked(s.boxes.includes(current));
      const ic = menuIcon(s);
      if (ic) m.setIcon(ic);
    });
  main.forEach(add);
  if (other.length) {
    menu.addSeparator();
    other.forEach(add);
  }
}

/** The icon a menu entry shows for a status: its icon name; SVG symbols and the empty circle of To do show "circle" */
function menuIcon(s: TaskStatusDef): string {
  if (!s.symbol || isSvgSymbol(s.symbol)) return "circle";
  return s.symbol;
}

/** Give the tasks `ids` the status with the box `box`, as one undo step (with the undo notice on touch devices) */
export async function setStatusOf(ctx: TaskHost, ids: string[], box: TaskStatus, via: ChangeVia): Promise<void> {
  const changed = ids.filter((id) => ctx.store.find(id)?.task.status !== box);
  if (!changed.length) return;
  for (const id of changed) reportChange(id, isCompletedStatus(box) ? "complete" : isFailedStatus(box) ? "fail" : "status", via);
  const run = () => ctx.store.batchSetStatus(changed, box);
  if (via === "key") await run();
  else await withUndoNotice(ctx.store, run);
}

/** Open the status menu for the tasks `ids` at a mouse event or a position; the status of the first task is checked */
export function openStatusMenu(ctx: TaskHost, at: MouseEvent | { x: number; y: number }, ids: string[], via: ChangeVia = "menu"): Menu {
  const menu = new Menu();
  const current = ids.length === 1 ? (ctx.store.find(ids[0])?.task.status ?? null) : null;
  // A small grayed out heading: Obsidian's own label item (not clickable), smaller through its undocumented element
  menu.addItem((m) => {
    m.setTitle(tr("statuses.menuHeading")).setIsLabel(true);
    (m as unknown as { dom?: HTMLElement }).dom?.addClass("qx-menu-heading");
  });
  addStatusItems(menu, current, (box) => void setStatusOf(ctx, ids, box, via));
  if ("pageX" in at) menu.showAtMouseEvent(at);
  else menu.showAtPosition(at);
  return menu;
}

/** What a row's circle shows for a box: nothing, a text mark (✓, ✕, an unknown box's character), an icon or a drawing */
export type StatusMark = { kind: "none" } | { kind: "text"; text: string } | { kind: "icon"; name: string } | { kind: "svg"; svg: string };

// @tg: implements:: [[openspec:task-statuses#Status symbols]]
// @tg: implements:: [[openspec:task-statuses#Unknown boxes]]
export function statusMarkOf(box: TaskStatus): StatusMark {
  const s = statusOfBox(box);
  if (!s) return { kind: "text", text: box };
  if (s.id === "open" || !s.symbol.trim()) return { kind: "none" };
  if (isSvgSymbol(s.symbol)) {
    const svg = sanitizeSvg(s.symbol);
    return svg ? { kind: "svg", svg } : { kind: "none" };
  }
  // The marks the circle always had
  if (s.symbol === "check") return { kind: "text", text: "✓" };
  if (s.symbol === "x") return { kind: "text", text: "✕" };
  return { kind: "icon", name: s.symbol };
}

/** The icon of a task closed on another day than planned, in place of its check mark or cross, by its area on the shown day */
export const AREA_ICONS: Partial<Record<DoneArea, string>> = { earlier: "history", other: "rotate-cw-clock" };

/**
 * Draw the mark of a box into an element (the circle); `popping`: the check of a task that is being completed;
 * `area`: the area of the shown day a closed task is in
 */
export function statusMark(box: TaskStatus, popping = false, area: DoneArea | null = null): Attachment<HTMLElement> {
  return (el) => {
    const areaIcon = area && !popping ? AREA_ICONS[area] : undefined;
    const mark: StatusMark = popping ? { kind: "text", text: "✓" } : areaIcon ? { kind: "icon", name: areaIcon } : statusMarkOf(box);
    el.replaceChildren();
    el.classList.toggle("has-symbol", mark.kind === "icon" || mark.kind === "svg");
    el.classList.toggle("is-off-plan", !!areaIcon);
    el.classList.toggle("is-off-plan-fail", !!areaIcon && isFailedStatus(box));
    el.classList.toggle("is-unknown-status", !statusOfBox(box));
    if (mark.kind === "text") el.textContent = mark.text;
    else if (mark.kind === "icon") setIcon(el, mark.name);
    else if (mark.kind === "svg") el.innerHTML = mark.svg;
  };
}

/** The accessible name of a status mark: the status's label */
export function statusName(box: TaskStatus): string {
  return statusLabel(statusOfBox(box)) || tr("statuses.unknown");
}
