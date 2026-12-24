// The new tasks that wait for Obsidian. Only the background page uses this file, because the queue may have one owner;
// other pages send it a `QueueRequest`. The background page ends after 30 seconds without work, so an alarm wakes it up.
import { OfflineQueue, QueueFullError, type CaptureAccepted, type CaptureRequest } from "@quiet-tasks/app-client";
import { createClient, forgetConnection, loadConnection, lostAccess, MAX_WAITING, queueStorage } from "./client";

export const FLUSH_ALARM = "send-queued-tasks";

/** What other pages ask the background page to do with the waiting tasks */
export type QueueRequest = { type: "flush" } | { type: "retry" | "remove"; key: string };

/** What Obsidian answered to the tasks sent since this page was started, by their keys */
const answers = new Map<string, CaptureAccepted>();

const queue = new OfflineQueue(queueStorage(), { maxItems: MAX_WAITING });

/** The number on both buttons, and the alarm that runs while tasks can be sent later */
async function showWaiting(connected: boolean): Promise<void> {
  const items = await queue.items();
  const text = items.length ? String(items.length) : null;
  await Promise.all([browser.action.setBadgeText({ text }), browser.messageDisplayAction.setBadgeText({ text })]);
  if (!connected || items.every((i) => i.error)) await browser.alarms.clear(FLUSH_ALARM);
  else if (!(await browser.alarms.get(FLUSH_ALARM))) browser.alarms.create(FLUSH_ALARM, { periodInMinutes: 1 });
}

/** Send what waits, if the add-on is connected */
// @tg: implements:: [[openspec:thunderbird-extension#Obsidian is not running]]
export async function flushQueue() {
  const connection = await loadConnection();
  const result = connection && (await queue.flush(createClient(connection)));
  result?.sent.forEach((s) => answers.set(s.item.key, s.answer as CaptureAccepted));
  const lost = lostAccess(result?.stopped?.error);
  if (connection && lost) await forgetConnection(connection);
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
