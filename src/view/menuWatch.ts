// Tells whether the current key press closes a menu. Obsidian's menus close on Escape in a window listener that runs
// before the view's, and don't stop the key: by the time the view sees it, the menu is gone from the document

export interface MenuWatch {
  /** Whether a menu is open, or closed while the current event was handled */
  closing(): boolean;
  stop(): void;
}

const isMenu = (n: Node) => n.nodeType === Node.ELEMENT_NODE && (n as Element).classList.contains("menu");

/** Follow the menus of `doc` (Obsidian adds them to the body) until `stop()` */
// @tg: implements:: [[openspec:main-view#Escape key]] {confidence: partial}
export function watchMenus(doc: Document): MenuWatch {
  let closed = false;
  const note = (records: MutationRecord[]) => {
    if (closed || !records.some((r) => [...r.removedNodes].some(isMenu))) return;
    closed = true;
    // A timer runs once every listener of the current event is done
    (doc.defaultView ?? window).setTimeout(() => (closed = false));
  };
  const observer = new MutationObserver(note);
  observer.observe(doc.body, { childList: true });
  return {
    closing() {
      // Removals the observer has not reported yet
      note(observer.takeRecords());
      return closed || [...doc.body.children].some(isMenu);
    },
    stop: () => observer.disconnect(),
  };
}
