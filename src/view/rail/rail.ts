// Left navigation sidebar: sections, favorites, drag-sortable lists and tags, with collapsible groups and a resize handle
import { setIcon } from "obsidian";
import { today } from "../../parser/dates";
import { tr } from "../../i18n";
import { AddTaskModal } from "../modals/addTask";
import { DEFAULT_SETTINGS, RailGroupKey } from "../../settings";
import { taskCoversDate } from "../../store";
import { Section, SECTIONS } from "../sections";
import type { ShixuViewContext } from "../context.svelte";
import { RailSearchBox, RailSearchToggle } from "./search";
import { RailFavorites } from "./favorites";
import { RailLists } from "./lists";
import { RailTags } from "./tags";

const RAIL_MIN_WIDTH = 150;
const RAIL_MAX_WIDTH = 480;
const RAIL_DEFAULT_WIDTH = 196;

export class Rail {
  static build(ctx: ShixuViewContext, el: HTMLElement) {
    const logo = el.createDiv("sx-logo");
    setIcon(logo.createSpan("sx-logo-icon"), "calendar-check");
    logo.createSpan("sx-logo-text").setText(tr("common.shixu"));
    const addQuick = logo.createEl("button", { cls: "sx-logo-add", title: tr("common.newTask") });
    setIcon(addQuick, "plus");
    addQuick.addEventListener("click", () => {
      new AddTaskModal(ctx.app, ctx.store, {
        defaultList: ctx.activeListName || ctx.lastAddList,
        onDone: (l) => (ctx.lastAddList = l),
      }).open();
    });

    let lastGroup = "";
    for (const s of SECTIONS) {
      if (s.group && s.group !== lastGroup) {
        lastGroup = s.group;
        el.createDiv("sx-rail-group").setText(s.group);
      }
      const item = el.createDiv("sx-rail-item" + (ctx.section === s.key ? " is-active" : ""));
      const left = item.createDiv("sx-rail-left");
      setIcon(left.createSpan("sx-rail-icon"), s.icon);
      left.createSpan("sx-rail-label").setText(s.label);
      const cnt = Rail.count(ctx, s.key);
      if (cnt !== null && cnt > 0) item.createSpan("sx-rail-badge").setText(String(cnt));
      item.addEventListener("click", () => {
      void (async () => {
        if (ctx.pendingMemoFlush) {
          await ctx.pendingMemoFlush();
          ctx.pendingMemoFlush = null;
        }
        ctx.mobileNavOpen = false;
        ctx.section = s.key;
        if (s.key === "month") ctx.needScrollMonthToSelected = true;
        if (s.key === "week") ctx.needScrollWeekToToday = true;
        if (s.key === "schedule") ctx.needScrollScheduleToNow = true;
        ctx.render();

      })();
    });
    }

    // My favorites: pinned lists (first) and pinned tags (after)
    RailFavorites.build(ctx, el);

    // My lists (shown directly in the sidebar, freely reorderable by dragging up and down!)
    const listsCollapsed = RailGroupHead.isCollapsed(ctx, "lists");
    const listGroupHead = RailGroupHead.build(ctx, el, "lists", tr("view.myLists"));
    const listActions = listGroupHead.createDiv("sx-rail-group-actions");
    RailSearchToggle.build(ctx, listActions, "lists");
    const treeOn = ctx.store.getSettings().listTreeView === true;
    const treeToggle = listActions.createEl("button", {
      cls: "sx-rail-plus sx-rail-tree-toggle" + (treeOn ? " is-active" : ""),
      title: treeOn ? tr("view.showListsFlat") : tr("view.showListsAsTree"),
      attr: { "aria-pressed": String(treeOn) },
    });
    setIcon(treeToggle, "folder-tree");
    treeToggle.addEventListener("click", () => {
      void (async () => {
        ctx.store.getSettings().listTreeView = !treeOn;
        await ctx.saveSettings();
        ctx.render();
      })();
    });
    const addListIcon = listActions.createEl("button", { cls: "sx-rail-plus", title: tr("common.newList") });
    setIcon(addListIcon, "plus");
    addListIcon.addEventListener("click", () => RailLists.promptNew(ctx));

    if (!listsCollapsed) {
      RailSearchBox.build(ctx, el, "lists", () => listWrap);
      const listWrap = el.createDiv("sx-rail-lists");
      RailLists.render(ctx, listWrap);
    }

    // Tags overview entry (always shown; both the desktop sidebar & mobile ☰ drawer can filter all tasks by #tag in one click)
    const allTags = ctx.store.allTags();
    const tagsCollapsed = RailGroupHead.isCollapsed(ctx, "tags");
    const tagHead = RailGroupHead.build(ctx, el, "tags", tr("common.tags"));
    const tagActions = tagHead.createDiv("sx-rail-group-actions");
    RailSearchToggle.build(ctx, tagActions, "tags");
    const tagTreeOn = ctx.store.getSettings().tagTreeView === true;
    const tagTreeToggle = tagActions.createEl("button", {
      cls: "sx-rail-plus sx-rail-tree-toggle" + (tagTreeOn ? " is-active" : ""),
      title: tagTreeOn ? tr("view.showListsFlat") : tr("view.showListsAsTree"),
      attr: { "aria-pressed": String(tagTreeOn) },
    });
    setIcon(tagTreeToggle, "folder-tree");
    tagTreeToggle.addEventListener("click", () => {
      void (async () => {
        ctx.store.getSettings().tagTreeView = !tagTreeOn;
        await ctx.saveSettings();
        ctx.render();
      })();
    });

    if (ctx.activeTag) {
      const clr = tagHead.createEl("button", { cls: "sx-rail-tag-clear", title: tr("view.clearTagFilter") });
      setIcon(clr, "x");
      clr.addEventListener("click", () => {
        ctx.activeTag = null;
        ctx.mobileNavOpen = false;
        ctx.render();
      });
    }
    if (!tagsCollapsed) {
      RailSearchBox.build(ctx, el, "tags", () => tagWrap);
      const tagWrap = el.createDiv("sx-rail-tags");
      RailTags.render(ctx, tagWrap, allTags);
    }

    // Gear at the bottom right of the sidebar: opens this plugin's settings page (sticky at the bottom, always visible however long the list is)
    el.createDiv("sx-rail-spacer");
    const foot = el.createDiv("sx-rail-foot");
    const settingsBtn = foot.createEl("button", { cls: "sx-rail-settings", title: tr("view.openSettings") });
    setIcon(settingsBtn, "settings");
    settingsBtn.addEventListener("click", () => {
      if (ctx.mobileNavOpen) {
        ctx.mobileNavOpen = false;
        ctx.render();
      }
      ctx.openSettings();
    });
  }

  static clampWidth(w: unknown): number {
    const n = typeof w === "number" && isFinite(w) ? w : RAIL_DEFAULT_WIDTH;
    return Math.round(Math.min(RAIL_MAX_WIDTH, Math.max(RAIL_MIN_WIDTH, n)));
  }

  /**
   * Record the current screen position of an entry in the sidebar (subsequent redraws keep it in place).
   * Only recorded when the sidebar is currently scrollable (has a scrollbar); otherwise the entry moves naturally with the content.
   */
  static anchorRow(ctx: ShixuViewContext, row: HTMLElement | null) {
    const key = row?.dataset.railKey;
    const rail = row?.closest<HTMLElement>(".sx-rail");
    const scrollable = !!rail && rail.scrollHeight > rail.clientHeight;
    ctx.railAnchor = row && key && scrollable ? { key, top: row.getBoundingClientRect().top } : null;
  }

  /** After the height of "My favorites" changes, adjust the sidebar scroll so the recorded entry keeps its original screen position; if the entry no longer exists, keep the original scroll position */
  static applyAnchor(ctx: ShixuViewContext, rail: HTMLElement) {
    const anchor = ctx.railAnchor;
    if (!anchor) return;
    ctx.railAnchor = null;
    const row = Array.from(rail.querySelectorAll<HTMLElement>("[data-rail-key]")).find((r) => r.dataset.railKey === anchor.key);
    if (row) rail.scrollTop += row.getBoundingClientRect().top - anchor.top;
  }

  /** Returns the sidebar entry if the menu was triggered from one, otherwise (e.g. the menu of a board column header) null */
  static rowOf(ctx: ShixuViewContext, ev: MouseEvent): HTMLElement | null {
    const target = ev.target instanceof HTMLElement ? ev.target : null;
    const row = target?.closest<HTMLElement>("[data-rail-key]") || null;
    return row && row.closest(".sx-rail") ? row : null;
  }

  private static count(ctx: ShixuViewContext, key: Section): number | null {
    const now = today();
    let n = 0;
    if (key === "list") {
      for (const l of ctx.store.lists) for (const t of l.tasks) if (t.status === " ") n++;
      return n;
    }
    if (key === "quadrant") {
      for (const l of ctx.store.lists) for (const t of l.tasks) if (t.status === " " && (t.important || t.urgent)) n++;
      return n;
    }
    if (key === "schedule") {
      for (const l of ctx.store.lists) for (const t of l.tasks) if (t.status === " " && taskCoversDate(t, now) && t.time) n++;
      return n;
    }
    if (key === "undated") {
      for (const l of ctx.store.lists) for (const t of l.tasks) if (t.status === " " && !t.due && !t.startDate) n++;
      return n;
    }
    if (key === "day") {
      for (const l of ctx.store.lists) for (const t of l.tasks) if (t.status === " " && (taskCoversDate(t, now) || (t.due && t.due < now))) n++;
      return n;
    }
    if (key === "repeat") {
      for (const l of ctx.store.lists) for (const t of l.tasks) if (t.status === " " && t.repeat) n++;
      return n;
    }
    if (key === "memo") {
      return ctx.store.memoFiles().length;
    }
    return null;
  }
}

export class RailResizer {
  /** Drag the sidebar's right border to resize; width is saved to settings, double-click restores the default */
  static build(ctx: ShixuViewContext, handle: HTMLElement, railEl: HTMLElement) {
    const root = ctx.contentEl;
    const apply = (w: number) => root.style.setProperty("--sx-rail-width", `${w}px`);
    const commit = (w: number) => {
      const st = ctx.store.getSettings();
      if (st.railWidth === w) return;
      st.railWidth = w;
      void ctx.saveSettings();
    };
    handle.addEventListener("pointerdown", (ev: PointerEvent) => {
      if (ev.button !== 0) return;
      ev.preventDefault();
      const startX = ev.clientX;
      const startW = railEl.getBoundingClientRect().width;
      let cur = Rail.clampWidth(startW);
      handle.setPointerCapture(ev.pointerId);
      handle.addClass("is-dragging");
      root.addClass("sx-rail-resizing");
      const onMove = (e: PointerEvent) => {
        cur = Rail.clampWidth(startW + (e.clientX - startX));
        apply(cur);
      };
      const onUp = (e: PointerEvent) => {
        handle.removeEventListener("pointermove", onMove);
        handle.removeEventListener("pointerup", onUp);
        handle.removeEventListener("pointercancel", onUp);
        if (handle.hasPointerCapture(e.pointerId)) handle.releasePointerCapture(e.pointerId);
        handle.removeClass("is-dragging");
        root.removeClass("sx-rail-resizing");
        commit(cur);
      };
      handle.addEventListener("pointermove", onMove);
      handle.addEventListener("pointerup", onUp);
      handle.addEventListener("pointercancel", onUp);
    });
    handle.addEventListener("dblclick", () => {
      apply(RAIL_DEFAULT_WIDTH);
      commit(RAIL_DEFAULT_WIDTH);
    });
  }
}

export class RailGroupHead {
  static isCollapsed(ctx: ShixuViewContext, key: RailGroupKey): boolean {
    return !!ctx.store.getSettings().collapsedRailGroups?.[key];
  }

  /** Sidebar group heading: clicking the heading (including the collapse arrow) collapses / expands the group; state is saved in settings */
  static build(ctx: ShixuViewContext, el: HTMLElement, key: RailGroupKey, label: string): HTMLElement {
    const collapsed = RailGroupHead.isCollapsed(ctx, key);
    const head = el.createDiv("sx-rail-group sx-rail-group-row" + (collapsed ? " is-collapsed" : ""));
    const toggle = head.createEl("button", {
      cls: "sx-rail-group-toggle",
      attr: { "aria-expanded": String(!collapsed) },
      title: collapsed ? tr("common.expand") : tr("common.collapse"),
    });
    toggle.createSpan().setText(label);
    setIcon(toggle.createSpan("sx-rail-group-chevron"), collapsed ? "chevron-right" : "chevron-down");
    toggle.addEventListener("click", () => {
      void (async () => {
        const st = ctx.store.getSettings();
        st.collapsedRailGroups = { ...DEFAULT_SETTINGS.collapsedRailGroups, ...st.collapsedRailGroups, [key]: !collapsed };
        await ctx.saveSettings();
        ctx.render();
      })();
    });
    return head;
  }
}

