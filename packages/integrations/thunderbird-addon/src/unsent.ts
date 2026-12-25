// New tasks made while the add-on is not connected. They are not in the queue: a window asks the user first, and the task
// is only held for as long as that window is open. The session storage outlives the background page, which Thunderbird
// ends when it is idle, but not Thunderbird itself.
import type { CaptureRequest } from "@quiet-tasks/app-client";
import { tellUnconnected } from "./notices";
import { keepTask } from "./queue";

/** Sent by the window when the user chooses a button. `askAgain` is about later tasks */
export type UnsentRequest = { type: "unsent"; choice: "discard" | "later" | "connect"; askAgain: boolean };

interface Unsent {
  task: CaptureRequest;
  /** The window the task was made in */
  from: number;
}

/** Set until Thunderbird is closed, once the user no longer wants to be asked */
const ASKED = "asked-to-connect";

const keyOf = (dialog: number) => `unsent-${dialog}`;

/** Ask what to do with a new task, or keep it if the user does not want to be asked again */
// @tg: implements:: [[openspec:thunderbird-extension#New task while not connected]]
export async function askToConnect(task: CaptureRequest, from: number): Promise<void> {
  if ((await browser.storage.session.get(ASKED))[ASKED]) {
    await keepTask(task);
    await tellUnconnected(task.title ?? "");
    return;
  }
  const url = `connect.html?${new URLSearchParams({ title: task.title ?? "" })}`;
  const { id } = await browser.windows.create({ type: "popup", url, width: 460, height: 290, allowScriptsToClose: true });
  await browser.storage.session.set({ [keyOf(id!)]: { task, from } satisfies Unsent });
}

/** Do what the user chose in the window */
export async function answerUnsent(dialog: number, { choice, askAgain }: UnsentRequest): Promise<void> {
  const key = keyOf(dialog);
  const unsent = (await browser.storage.session.get(key))[key] as Unsent | undefined;
  if (!unsent) return;
  await dropUnsent(dialog); // a second click finds nothing
  if (!askAgain) await browser.storage.session.set({ [ASKED]: true });
  if (choice !== "discard") await keepTask(unsent.task);
  if (choice === "connect") {
    const url = browser.runtime.getURL("settings.html#connect");
    // The window with the mail may have been closed in the meantime
    await browser.tabs.create({ url, windowId: unsent.from }).catch(() => browser.tabs.create({ url }));
  }
  await browser.windows.remove(dialog);
}

export const dropUnsent = (dialog: number): Promise<void> => browser.storage.session.remove(keyOf(dialog));
