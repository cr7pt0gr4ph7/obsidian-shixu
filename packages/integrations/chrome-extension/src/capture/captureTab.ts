import type { NewTask } from "#chrome-extension/backend/backend";
import { toNewTask, type Capture } from "./newTask";
import { readSelection, type FrameSelection } from "./readSelection";

export interface FrameResult {
  frameId: number;
  result?: FrameSelection;
}

/**
 * Which frame's selection the user means. Each frame keeps a selection of its own, also after the user has gone on to
 * another. `clicked` is the frame whose context menu was used.
 */
export function chooseFrame(frames: FrameResult[], clicked?: number): Capture["selection"] {
  const read = frames.flatMap(({ frameId, result }) => (result ? [{ ...result, main: frameId === 0, frameId }] : []));
  if (clicked !== undefined) return read.find((f) => f.frameId === clicked && f.text);
  const focused = read.find((f) => f.focus === "here");
  if (focused) return focused.text ? focused : undefined;
  // The focus is in a frame from another site, which can't be read
  if (read.some((f) => f.focus === "inside")) return undefined;
  // The focus is outside the page, such as in the side panel
  return read.find((f) => f.main && f.text) ?? read.find((f) => f.text);
}

/** Read the page the user is on. Needs the access that Chrome gives after a click on the extension or its shortcut */
// @tg: implements:: [[openspec:chrome-extension#Selected text]]
export async function captureTab(tab: chrome.tabs.Tab, menu?: chrome.contextMenus.OnClickData): Promise<NewTask> {
  let frames: FrameResult[] = [];
  if (tab.id !== undefined) {
    try {
      frames = await chrome.scripting.executeScript({ target: { tabId: tab.id, allFrames: true }, func: readSelection });
    } catch {
      // Chrome's own pages, the Web Store and pages of other extensions: the context menu's text has to do
    }
  }
  return toNewTask({
    page: { url: tab.url ?? menu?.pageUrl ?? "", title: tab.title ?? "" },
    menuText: menu?.selectionText,
    selection: chooseFrame(frames, menu ? (menu.frameId ?? 0) : undefined),
  });
}
