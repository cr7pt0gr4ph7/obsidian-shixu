// The new tasks that wait for Obsidian. Only the background page uses this file, because the queue may have one owner;
// other pages send it a `QueueRequest`. The background page ends after 30 seconds without work, so an alarm wakes it up.
import { OfflineQueue, QueueFullError, type CaptureAccepted, type CaptureRequest } from "@quiet-tasks/app-client";
import { wakeWhileWaiting } from "@quiet-tasks/webextension-client/alarm";
import { lostAccess, MAX_WAITING, queueStorage, savedConnection } from "./client";

export const FLUSH_ALARM = "send-queued-tasks";

/** What other pages ask the background page to do with the waiting tasks */
export type QueueRequest = { type: "flush" } | { type: "retry" | "remove"; key: string };

/** What Obsidian answered to the tasks sent since this page was started, by their keys */
const answers = new Map<string, CaptureAccepted>();

const saved = savedConnection();
const queue = new OfflineQueue(queueStorage(), { maxItems: MAX_WAITING });

/** The number on both buttons, and the alarm that runs while tasks can be sent later */
async function showWaiting(connected: boolean): Promise<void> {
  const items = await queue.items();
  const text = items.length ? String(items.length) : null;
  await Promise.all([browser.action.setBadgeText({ text }), browser.messageDisplayAction.setBadgeText({ text })]);
  await wakeWhileWaiting(browser.alarms, FLUSH_ALARM, connected && items.some((i) => !i.error));
}

/** Send what waits, if the add-on is connected */
// @tg: implements:: [[openspec:thunderbird-extension#Obsidian is not running]]
export async function flushQueue() {
  const connection = await saved.read();
  const result = connection && (await queue.flush(saved.client(connection)));
  result?.sent.forEach((s) => answers.set(s.item.key, s.answer as CaptureAccepted));
  const lost = lostAccess(result?.stopped?.error);
  if (connection && lost) await saved.forget(connection);
  await showWaiting(!!connection && !lost);
  return result;
}

/** Send a new task after those that wait already; null if it has to wait, was refused, or no more tasks can wait */
export async function sendTask(task: CaptureRequest): Promise<CaptureAccepted | null> {
  let key: string;
  try {
    ({ key } = await queue.add("capture", task));
  } catch (e) {
    if (e instanceof QueueFullError) return null;
    throw e;
  }
  const result = await flushQueue();
  // Sending that had begun before may have ended without the new task
  if (result && !result.stopped && !answers.has(key)) await flushQueue();
  return answers.get(key) ?? null;
}

export async function handleRequest(r: QueueRequest): Promise<void> {
  if (r.type === "retry") await queue.retry(r.key);
  if (r.type === "remove") await queue.remove(r.key);
  await flushQueue();
}
