// Shows how many new tasks wait for Obsidian, and keeps trying to send them. The background page ends after 30 seconds
// without work, so an alarm wakes it up again.
import type { TaskClient } from "./taskClient";

export const FLUSH_ALARM = "send-queued-tasks";

/** The number on both buttons, and the alarm that runs while tasks wait */
// @tg: implements:: [[openspec:thunderbird-extension#Obsidian is not running]]
export async function showQueued(queued: number): Promise<void> {
  const text = queued ? String(queued) : null;
  await Promise.all([browser.action.setBadgeText({ text }), browser.messageDisplayAction.setBadgeText({ text })]);
  if (!queued) await browser.alarms.clear(FLUSH_ALARM);
  else if (!(await browser.alarms.get(FLUSH_ALARM))) browser.alarms.create(FLUSH_ALARM, { periodInMinutes: 1 });
}

export async function flushQueue(client: TaskClient): Promise<void> {
  await showQueued(await client.flush());
}
