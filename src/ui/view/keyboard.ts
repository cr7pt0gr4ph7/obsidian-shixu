// Keyboard shortcuts of the main view (active while the view is focused)
import type { ShixuView } from "../view";

export function onGlobalKey(view: ShixuView, ev: KeyboardEvent) {
  const target = ev.target as HTMLElement | null;
  const inInput = target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT" || target.isContentEditable);

  // Memos: Ctrl/Cmd + E toggles between edit and preview
  if (view.section === "memo" && (ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === "e") {
    ev.preventDefault();
    void (async () => {
      if (view.pendingMemoFlush) await view.pendingMemoFlush();
      view.memoPreview = !view.memoPreview;
      view.render();
    })();
    return;
  }

  if (ev.key === "Escape") {
    // While the tag suggestion list is open, Escape only closes the list
    if (ev.defaultPrevented || target?.classList.contains("is-suggesting")) return;
    if (inInput) {
      target.blur();
    } else if (view.expandedQuad) {
      view.expandedQuad = null;
      view.render();
    } else if (view.batchMode) {
      view.batchMode = false;
      view.batchIds.clear();
      view.render();
    } else if (view.selectedId) {
      void view.flushPendingEdits().then(() => {
        view.selectedId = null;
        view.render();
      });
    } else if (view.query || view.activeTag) {
      view.query = "";
      view.activeTag = null;
      view.render();
    }
    return;
  }

  if (inInput) return;

  if (ev.key === "/" && !ev.ctrlKey && !ev.metaKey) {
    const search = view.contentEl.querySelector<HTMLInputElement>(".sx-search");
    if (search) {
      ev.preventDefault();
      search.focus();
      search.select();
    }
    return;
  }

  if (ev.key.toLowerCase() === "n" && !ev.ctrlKey && !ev.metaKey && !ev.altKey) {
    ev.preventDefault();
    view.openContextAddModal();
    return;
  }

  if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === "z" && !ev.shiftKey) {
    if (view.store.canUndo) {
      ev.preventDefault();
      void view.doUndo();
    }
    return;
  }

  if (ev.key === "ArrowDown" || ev.key === "ArrowUp") {
    const taskEls = [...view.contentEl.querySelectorAll<HTMLElement>(".sx-task[data-id]")];
    if (!taskEls.length) return;
    ev.preventDefault();
    const idx = view.selectedId ? taskEls.findIndex((el) => el.dataset.id === view.selectedId) : -1;
    const nextIdx = ev.key === "ArrowDown" ? (idx + 1) % taskEls.length : (idx <= 0 ? taskEls.length - 1 : idx - 1);
    view.selectedId = taskEls[nextIdx].dataset.id || null;
    view.render();
    const activeEl = view.contentEl.querySelector(`.sx-task[data-id="${view.selectedId}"]`);
    activeEl?.scrollIntoView({ block: "nearest" });
    return;
  }

  if (ev.key === " " && view.selectedId && target?.tagName !== "BUTTON") {
    ev.preventDefault();
    void view.store.toggle(view.selectedId);
  }
}
