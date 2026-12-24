// Bringing Obsidian's window to the front when an app asks for something to be shown

/** The part of Electron's `BrowserWindow` that is used. Obsidian keeps it on each of its windows; that is no API */
interface ElectronWindow {
  isMinimized(): boolean;
  isFocused(): boolean;
  restore(): void;
  show(): void;
  focus(): void;
}

const WAIT_MS = 300;

/**
 * Bring the window in which dialogs open (the active one, e.g. Obsidian's settings) to the front. Resolves to whether it
 * has the focus: a desktop may refuse to give it to a program that asks for it
 */
// @tg: implements:: [[openspec:external-apps#Showing something from an app]]
// @tg: implements:: [[decisions#Window focus attempted and reported]]
export async function bringToFront(): Promise<boolean> {
  const win = typeof activeWindow === "undefined" ? window : activeWindow;
  const own = (win as unknown as { electronWindow?: ElectronWindow }).electronWindow;
  if (!own) return win.document.hasFocus();
  try {
    if (own.isMinimized()) own.restore();
    own.show();
    own.focus();
    const until = Date.now() + WAIT_MS;
    while (!own.isFocused() && Date.now() < until) await new Promise((r) => window.setTimeout(r, 30));
    return own.isFocused();
  } catch (e) {
    console.error("[Quiet Tasks] Obsidian's window could not be brought to the front:", e);
    return win.document.hasFocus();
  }
}
