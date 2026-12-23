// Tells whether the current key press closes a menu. Obsidian's menus close on Escape in a window listener that runs
// before the view's, and don't stop the key: by the time the view sees it, the menu is gone from the document. The same
// goes for dialogs, whose keys would reach the view when nothing in the dialog has the focus

export interface MenuWatch {
  /** Whether a menu is open, or closed while the current event was handled */
  closing(): boolean;
  /** Whether a dialog is open, or closed while the current event was handled */
  dialogClosing(): boolean;
  stop(): void;
}

const MENU = "menu";
const DIALOG = "modal-container";

const hasClass = (n: Node, cls: string) => n.nodeType === Node.ELEMENT_NODE && (n as Element).classList.contains(cls);

/** Follow the menus and dialogs of `doc` (Obsidian adds them to the body) until `stop()` */
// @tg: implements:: [[openspec:main-view#Escape key]] {confidence: partial}
export function watchMenus(doc: Document): MenuWatch {
  // The classes of what was removed during the current event
  const closed = new Set<string>();
  const note = (records: MutationRecord[]) => {
    const before = closed.size;
    for (const r of records) for (const n of r.removedNodes) for (const cls of [MENU, DIALOG]) if (hasClass(n, cls)) closed.add(cls);
    // A timer runs once every listener of the current event is done
    if (closed.size > before) (doc.defaultView ?? window).setTimeout(() => closed.clear());
  };
  const observer = new MutationObserver(note);
  observer.observe(doc.body, { childList: true });
  const closing = (cls: string) => {
    // Removals the observer has not reported yet
    note(observer.takeRecords());
    return closed.has(cls) || [...doc.body.children].some((n) => hasClass(n, cls));
  };
  return { closing: () => closing(MENU), dialogClosing: () => closing(DIALOG), stop: () => observer.disconnect() };
}
