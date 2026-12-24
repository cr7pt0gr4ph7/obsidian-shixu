// The connection to Quiet Tasks in Obsidian, kept in the add-on's local storage. Every page of the add-on reads it there
// and makes a client of its own from it.
import { ApiError, extensionStorage, QuietTasksClient, type Connection, type QueueItem } from "@quiet-tasks/app-client";

export const CONNECTION_KEY = "connection";
export const QUEUE_KEY = "queue";
/** More new tasks are not taken in while Obsidian is closed */
export const MAX_WAITING = 100;

export async function loadConnection(): Promise<Connection | null> {
  return ((await browser.storage.local.get(CONNECTION_KEY))[CONNECTION_KEY] as Connection | undefined) ?? null;
}

export const saveConnection = (c: Connection): Promise<void> => browser.storage.local.set({ [CONNECTION_KEY]: { ...c } });

/** Forget a connection, but not one that has replaced it in the meantime */
export async function forgetConnection({ appId }: Connection): Promise<void> {
  if ((await loadConnection())?.appId === appId) await browser.storage.local.remove(CONNECTION_KEY);
}

// @tg: implements:: [[openspec:thunderbird-extension#Connecting to Quiet Tasks]] {confidence: partial, note: "the requests; pairing is in settingsPage.ts"}
export function createClient(connection: Connection): QuietTasksClient {
  return new QuietTasksClient(connection, {
    // The server has another port or the vault another name. Not saved if the user has disconnected since
    onConnectionChange: (c) => void loadConnection().then((saved) => (saved?.appId === c.appId ? saveConnection(c) : undefined)),
  });
}

/** Whether Quiet Tasks does not accept the add-on any more, so that it has to be connected again */
export const lostAccess = (e: unknown): boolean => e instanceof ApiError && (e.code === "unauthorized" || e.code === "forbidden");

/** The link that starts Obsidian with the vault. It came from outside, so nothing but Obsidian is opened by it */
export const startUrl = (openUrl: string): string => (/^obsidian:\/\//i.test(openUrl) ? openUrl : "obsidian://open");

export const queueStorage = () => extensionStorage(browser.storage.local, QUEUE_KEY);

/** The new tasks that wait; only the background page may change them */
export const waitingTasks = (): Promise<QueueItem[]> => queueStorage().load();
