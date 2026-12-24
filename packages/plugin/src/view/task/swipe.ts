// Swipes on task rows (touch devices): a right swipe completes or reopens the task, a left swipe reveals a tray with
// the task menu's `⋯` button. One recognizer per board listens for touches, finds the row under the finger and builds
// the strip or the tray only when a swipe starts, so rows themselves get no listeners and no extra elements.
// The decisions (distances, direction, screen edges) are in `../mobile.ts`.
import type { Attachment } from "svelte/attachments";
import { tr } from "@quiet-tasks/i18n";
import { hintEvents } from "#obsidian-plugin/features/hints/index";
import type { TaskHost } from "#obsidian-plugin/view/host.svelte.js";
import { cancelPendingLongPress, prefersReducedMotion, vibrate } from "@quiet-tasks/ui-controls/touch";
import { decideSwipe, nearScreenEdge, SWIPE_COMPLETE_PX, SWIPE_TRAY_PX, swipeRelease } from "#obsidian-plugin/view/mobile";
import { toggleFromCircle } from "./checkPop";
import { openTaskMenu } from "./row";
import { isOpenStatus } from "#obsidian-plugin/statuses";

/** Rows in these places get no swipe: calendar entries of "My month" and tasks placed on a timeline */
const NO_SWIPE = ".qx-month-board, .qx-tlb, .qx-tl-slot";

/** How long moving back or away takes, without reduced motion (ms) */
const SNAP_MS = 180;

/** Whether `el` scrolls sideways: it may scroll horizontally and has more content than fits */
function scrollsSideways(el: HTMLElement): boolean {
  if (el.scrollWidth <= el.clientWidth + 1) return false;
  const x = getComputedStyle(el).overflowX;
  return x === "auto" || x === "scroll";
}

/**
 * Whether a swipe may start on the line of a task row inside `board`: a task or subtask row, not edited in place, not
 * in a calendar or timeline, and not inside a container that scrolls sideways (where a sideways drag scrolls).
 */
// @tg: implements:: [[openspec:mobile#Where swipes apply]] {confidence: partial}
// @tg: implements:: [[decisions#Swipes are off where the board scrolls sideways]]
export function lineSwipeable(line: HTMLElement, board: HTMLElement | null = line.closest<HTMLElement>(".qx-board")): boolean {
  if (!board || !board.contains(line)) return false;
  if (line.querySelector(".qx-inline-edit") || line.closest(NO_SWIPE)) return false;
  for (let el: HTMLElement | null = line.parentElement; el; el = el.parentElement) {
    if (scrollsSideways(el)) return false;
    if (el === board) break;
  }
  return true;
}

/** Whether swipes apply to the row whose line is `line` now (the host allows them and the place does) */
export function rowSwipeable(ctx: TaskHost, line: HTMLElement | undefined): boolean {
  return !!line && ctx.swipesOn() && lineSwipeable(line);
}

/** A row moved by a swipe, or with its tray open */
interface Moved {
  row: HTMLElement;
  line: HTMLElement;
  id: string;
  /** The row's offset (positive: to the right) */
  offset: number;
  strip: HTMLElement | null;
  tray: HTMLElement | null;
}

/** A touch being followed */
interface Touch {
  x0: number;
  y0: number;
  state: "pending" | "swipe" | "scroll";
  /** The row the touch started on, and the offset it had then (a row with its tray open starts moved) */
  line: HTMLElement | null;
  start: number;
  /** The strip reached the completing distance (it vibrated once) */
  armed: boolean;
}

/**
 * The recognizer for the rows of one board (`.qx-board`), attached while the host allows swipes. Detaching it (the
 * setting turned off, batch mode turned on, the view closed) moves a swiped row back and closes the tray.
 */
// @tg: implements:: [[openspec:mobile#Swipe recognition]] {confidence: partial}
// @tg: implements:: [[openspec:mobile#Swipe to complete]] {confidence: partial}
// @tg: implements:: [[openspec:mobile#Swipe tray]] {confidence: partial}
// @tg: implements:: [[decisions#One gesture recognizer per board]]
// @tg: implements:: [[decisions#Edge guard and keeping swipes from Obsidian]]
// @tg: implements:: [[decisions#Right completes at once, left only reveals]]
export function rowSwipes(ctx: TaskHost): Attachment<HTMLElement> {
  return (board) => {
    const ac = new AbortController();
    const signal = ac.signal;
    let touch: Touch | null = null;
    /** The row the current swipe moves, or whose tray is open */
    let moved: Moved | null = null;
    /** The click that follows a swipe, or a tap that closed the tray, does nothing */
    let swallowClick = false;

    const animate = (line: HTMLElement, on: boolean) => {
      line.style.transition = on && !prefersReducedMotion() ? `transform ${SNAP_MS}ms ease-out` : "none";
    };

    /** Remove the strip and the tray and put the row back in place */
    const reset = (m: Moved, slide: boolean) => {
      animate(m.line, slide);
      m.line.style.transform = "";
      const cleanup = () => {
        m.strip?.remove();
        m.tray?.remove();
        m.row.classList.remove("qx-swipe-row");
        m.line.style.transition = m.line.style.background = "";
      };
      if (slide && m.line.style.transition !== "none") window.setTimeout(cleanup, SNAP_MS);
      else cleanup();
    };

    const close = (slide = true) => {
      if (!moved) return;
      const m = moved;
      moved = null;
      document.removeEventListener("touchstart", onOutside, true);
      document.removeEventListener("mousedown", onOutside, true);
      if (m.row.isConnected) reset(m, slide);
    };

    /**
     * An opaque background for the line, so it covers the strip and the tray behind it: the backgrounds of the line and
     * the cards around it (rows are translucent tints), stacked over the theme's background
     */
    const background = (el: HTMLElement): string => {
      const layers: string[] = [];
      for (let p: HTMLElement | null = el; p && p !== board.parentElement; p = p.parentElement) {
        const bg = getComputedStyle(p).backgroundColor;
        if (bg && bg !== "transparent" && !/^rgba\(.*,\s*0\)$/.test(bg)) layers.push(`linear-gradient(${bg}, ${bg})`);
      }
      return [...layers, "var(--background-primary)"].join(", ");
    };

    /** Start moving the row of `line` (or keep moving the row whose tray is open) */
    const begin = (line: HTMLElement): Moved | null => {
      const row = line.parentElement;
      const id = row?.dataset.id;
      if (!row || !id) return null;
      if (moved?.line === line) return moved;
      close(false);
      row.classList.add("qx-swipe-row");
      line.style.background = background(line);
      moved = { row, line, id, offset: 0, strip: null, tray: null };
      return moved;
    };

    /** Place a strip or tray behind the line, over the line's own box */
    const behind = (m: Moved, el: HTMLElement) => {
      el.style.top = `${m.line.offsetTop}px`;
      el.style.height = `${m.line.offsetHeight}px`;
      m.row.insertBefore(el, m.line);
      return el;
    };

    const strip = (m: Moved): HTMLElement => {
      if (m.strip) return m.strip;
      const open = isOpenStatus(ctx.store.find(m.id)?.task.status);
      const el = document.createElement("div");
      el.className = "qx-swipe-strip";
      const check = document.createElement("span");
      check.className = "qx-swipe-check";
      check.textContent = "✓";
      const label = document.createElement("span");
      label.className = "qx-swipe-label";
      label.textContent = open ? tr("common.complete") : tr("common.reopen");
      el.append(check, label);
      return (m.strip = behind(m, el));
    };

    const tray = (m: Moved): HTMLElement => {
      if (m.tray) return m.tray;
      const el = document.createElement("div");
      el.className = "qx-swipe-tray";
      el.style.width = `${SWIPE_TRAY_PX}px`;
      const more = document.createElement("button");
      more.className = "qx-swipe-more";
      more.setAttribute("aria-label", tr("view.moreOptions"));
      more.addEventListener("click", (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        const hit = ctx.store.find(m.id);
        const r = more.getBoundingClientRect();
        close(false);
        if (hit) openTaskMenu(ctx, { x: r.left, y: r.bottom }, hit.task, hit.list);
      });
      el.append(more);
      return (m.tray = behind(m, el));
    };

    /** Move the row to `offset`, showing the strip on the left or the tray on the right */
    const place = (m: Moved, offset: number) => {
      const max = m.line.offsetWidth || Infinity;
      m.offset = Math.max(-max, Math.min(max, offset));
      if (m.offset > 0) {
        const s = strip(m);
        s.hidden = false;
        s.classList.toggle("is-armed", m.offset >= SWIPE_COMPLETE_PX);
        if (m.tray) m.tray.hidden = true;
      } else if (m.offset < 0) {
        tray(m).hidden = false;
        if (m.strip) m.strip.hidden = true;
      }
      m.line.style.transform = m.offset ? `translateX(${m.offset}px)` : "";
    };

    /** A tap anywhere outside the board closes the tray */
    const onOutside = (ev: Event) => {
      if (!board.contains(ev.target as Node)) close();
    };

    board.addEventListener(
      "touchstart",
      (ev) => {
        swallowClick = false;
        touch = null;
        if (ev.touches.length !== 1) return;
        const target = ev.target as HTMLElement;
        // The tray's own button acts on its click
        if (moved?.tray?.contains(target)) return;
        const p = ev.touches[0];
        const line = target.closest<HTMLElement>(".qx-task-line");
        const swipeable = !!line && ctx.swipesOn() && lineSwipeable(line, board) && !nearScreenEdge(p.clientX, window.innerWidth);
        if (moved && moved.line !== line) {
          // A tap elsewhere only closes the tray; a swipe on another row may start right away
          close();
          swallowClick = true;
        }
        if (!line || !swipeable) {
          if (moved) {
            close();
            swallowClick = true;
          }
          return;
        }
        touch = { x0: p.clientX, y0: p.clientY, state: "pending", line, start: moved?.line === line ? moved.offset : 0, armed: false };
      },
      { passive: true, signal }
    );

    board.addEventListener(
      "touchmove",
      (ev) => {
        if (!touch || touch.state === "scroll" || !ev.touches.length) return;
        const p = ev.touches[0];
        const dx = p.clientX - touch.x0;
        const dy = p.clientY - touch.y0;
        if (touch.state === "pending") {
          touch.state = decideSwipe(dx, dy);
          if (touch.state === "scroll") {
            close();
            return;
          }
          if (touch.state === "pending") return;
          cancelPendingLongPress();
        }
        // A swipe: the row follows the finger; the board doesn't scroll and Obsidian doesn't see the touch
        if (ev.cancelable) ev.preventDefault();
        ev.stopPropagation();
        const m = begin(touch.line!);
        if (!m) return;
        m.line.style.transition = "none";
        place(m, touch.start + dx);
        const armed = m.offset >= SWIPE_COMPLETE_PX;
        if (armed && !touch.armed) vibrate(10);
        touch.armed = armed;
      },
      { passive: false, signal }
    );

    const end = (ev: TouchEvent, cancelled: boolean) => {
      const t = touch;
      touch = null;
      if (!t) return;
      if (t.state !== "swipe") {
        // A tap on the row whose tray is open closes the tray and does nothing else
        if (moved && t.state === "pending") {
          close();
          swallowClick = true;
        }
        return;
      }
      if (ev.cancelable) ev.preventDefault();
      ev.stopPropagation();
      swallowClick = true;
      const m = moved;
      if (!m) return;
      const action = cancelled ? "back" : swipeRelease(m.offset);
      if (action === "complete") {
        moved = null;
        const open = isOpenStatus(ctx.store.find(m.id)?.task.status);
        hintEvents.trigger("row.swiped", { taskId: m.id, action: open ? "complete" : "reopen" });
        m.line.style.transition = "none";
        void toggleFromCircle(ctx, m.id, m.row, "swipe").finally(() => {
          if (m.row.isConnected) reset(m, false);
        });
      } else if (action === "tray") {
        hintEvents.trigger("row.swiped", { taskId: m.id, action: "tray" });
        animate(m.line, true);
        place(m, -SWIPE_TRAY_PX);
        document.addEventListener("touchstart", onOutside, { capture: true, passive: true });
        document.addEventListener("mousedown", onOutside, true);
      } else {
        close();
      }
    };
    board.addEventListener("touchend", (ev) => end(ev, false), { signal });
    board.addEventListener("touchcancel", (ev) => end(ev, true), { signal });

    // The click a swipe would cause (on the row, its circle, a chip or a link) does nothing
    board.addEventListener(
      "click",
      (ev) => {
        if (!swallowClick) return;
        swallowClick = false;
        ev.preventDefault();
        ev.stopPropagation();
      },
      { capture: true, signal }
    );
    // Scrolling the board, or a list inside it, closes the tray
    board.addEventListener("scroll", () => close(), { capture: true, passive: true, signal });

    return () => {
      ac.abort();
      close(false);
    };
  };
}
