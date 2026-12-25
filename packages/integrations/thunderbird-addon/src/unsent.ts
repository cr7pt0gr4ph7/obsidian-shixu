// New tasks made while the add-on is not connected. They are not in the queue: a window asks the user first, and the task
// is only held for as long as that window is open. The session storage outlives the background page, which Thunderbird
// ends when it is idle, but not Thunderbird itself.
import type { CaptureRequest } from "@quiet-tasks/app-client";
import { keepTask } from "./queue";

/** Sent by the window when the user chooses to connect */
export type UnsentRequest = { type: "keep" };

interface Unsent {
  task: CaptureRequest;
  /** The window the task was made in */
  from: number;
}

const keyOf = (dialog: number) => `unsent-${dialog}`;

// @tg: implements:: [[openspec:thunderbird-extension#New task while not connected]]
export async function askToConnect(task: CaptureRequest, from: number): Promise<void> {
  const url = `connect.html?${new URLSearchParams({ title: task.title ?? "" })}`;
  const { id } = await browser.windows.create({ type: "popup", url, width: 460, height: 270, allowScriptsToClose: true });
  await browser.storage.session.set({ [keyOf(id!)]: { task, from } satisfies Unsent });
}

/** Put the window's task into the queue and begin to connect */
export async function keepAndConnect(dialog: number): Promise<void> {
  const key = keyOf(dialog);
  const unsent = (await browser.storage.session.get(key))[key] as Unsent | undefined;
  if (!unsent) return;
  await dropUnsent(dialog); // a second click finds nothing
  await keepTask(unsent.task);
  const url = browser.runtime.getURL("settings.html#connect");
  // The window with the mail may have been closed in the meantime
  await browser.tabs.create({ url, windowId: unsent.from }).catch(() => browser.tabs.create({ url }));
  await browser.windows.remove(dialog);
}

export const dropUnsent = (dialog: number): Promise<void> => browser.storage.session.remove(keyOf(dialog));
