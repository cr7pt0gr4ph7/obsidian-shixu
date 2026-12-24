// The connection to Quiet Tasks in Obsidian, kept in the add-on's local storage. Every page of the add-on reads it there
// and makes a client of its own from it.
import { ApiError, extensionStorage, type QueueItem } from "@quiet-tasks/app-client";
import { SavedConnection } from "@quiet-tasks/webextension-client/connection";
import { localStorageOf } from "@quiet-tasks/webextension-client/storage";

export const QUEUE_KEY = "queue";
/** More new tasks are not taken in while Obsidian is closed */
export const MAX_WAITING = 100;

export const addonStorage = () => localStorageOf(browser.storage.local);

// @tg: implements:: [[openspec:thunderbird-extension#Connecting to Quiet Tasks]] {confidence: partial, note: "the requests; pairing is in settingsPage.ts"}
export const savedConnection = () => new SavedConnection(addonStorage());

/** Whether Quiet Tasks does not accept the add-on any more, so that it has to be connected again */
export const lostAccess = (e: unknown): boolean => e instanceof ApiError && (e.code === "unauthorized" || e.code === "forbidden");

/** The link that starts Obsidian with the vault. It came from outside, so nothing but Obsidian is opened by it */
export const startUrl = (openUrl: string): string => (/^obsidian:\/\//i.test(openUrl) ? openUrl : "obsidian://open");

export const queueStorage = () => extensionStorage(browser.storage.local, QUEUE_KEY);

/** The new tasks that wait; only the background page may change them */
export const waitingTasks = (): Promise<QueueItem[]> => queueStorage().load();
