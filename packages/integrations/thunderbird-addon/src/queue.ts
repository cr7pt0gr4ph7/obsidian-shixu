// The new tasks that wait for Obsidian. Only the background page uses this file, because the queue may have one owner;
// other pages send it a `QueueRequest`. The background page ends after 30 seconds without work, so an alarm wakes it up.
import { OfflineQueue, QueueFullError, UnreachableError, type CaptureAccepted, type CaptureRequest } from "@quiet-tasks/app-client";
import { wakeWhileWaiting } from "@quiet-tasks/webextension-client/alarm";
import { lostAccess, MAX_WAITING, queueStorage, savedConnection } from "./client";
import { clearNotices } from "./notices";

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
  await clearNotices({ connected: !!connection && !lost, sent: !(await queue.items()).some((i) => !i.error) });
  return result;
}

/** Null if no more tasks can wait */
async function enqueue(task: CaptureRequest): Promise<string | null> {
  try {
    return (await queue.add("capture", task)).key;
  } catch (e) {
    if (e instanceof QueueFullError) return null;
    throw e;
  }
}

/** Let a task wait until the add-on is connected */
export async function keepTask(task: CaptureRequest): Promise<void> {
  await enqueue(task);
  await flushQueue();
}

/**
 * `waiting`: Obsidian can't be reached. `stuck`: refused, too many waiting tasks or a busy Obsidian. `not-connected`: the
 * task is not in the queue
 */
export type SendResult = CaptureAccepted | "waiting" | "stuck" | "not-connected";

/** Send a new task after those that wait already */
export async function sendTask(task: CaptureRequest): Promise<SendResult> {
  if (!(await saved.read())) return (await queue.items()).length < MAX_WAITING ? "not-connected" : "stuck";
  const key = await enqueue(task);
  if (key === null) return "stuck";
  let result = await flushQueue();
  // Sending that had begun before may have ended without the new task
  if (result && !result.stopped && !answers.has(key)) result = await flushQueue();
  const answer = answers.get(key);
  if (answer) return answer;
  if (!(await saved.read())) {
    // Obsidian has ended the connection, which shows only now
    await queue.remove(key);
    await showWaiting(false);
    return "not-connected";
  }
  return result?.stopped?.error instanceof UnreachableError ? "waiting" : "stuck";
}

export async function handleRequest(r: QueueRequest): Promise<void> {
  if (r.type === "retry") await queue.retry(r.key);
  if (r.type === "remove") await queue.remove(r.key);
  await flushQueue();
}
