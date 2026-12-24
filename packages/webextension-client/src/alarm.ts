/** What `chrome.alarms` and `browser.alarms` have in common */
export interface Alarms {
  get(name: string): Promise<unknown>;
  create(name: string, info: { periodInMinutes: number }): unknown;
  clear(name: string): Promise<unknown>;
}

/**
 * Wake the extension's background part every minute while tasks wait. Browsers stop it after 30 seconds without work and
 * may drop alarms when they restart, so call this whenever the background part starts and when the tasks have changed.
 */
export async function wakeWhileWaiting(alarms: Alarms, name: string, waiting: boolean): Promise<void> {
  if (!waiting) await alarms.clear(name);
  // Creating it again would start the minute anew
  else if (!(await alarms.get(name))) await alarms.create(name, { periodInMinutes: 1 });
}
