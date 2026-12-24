// The one place that chooses the backend
import { localStorageOf } from "@quiet-tasks/webextension-client/storage";
import type { Outbox, TaskBackend } from "./backend";
import { ObsidianBackend, ObsidianOutbox } from "./obsidian";

export const createBackend = (): TaskBackend => new ObsidianBackend(localStorageOf(chrome.storage.local));
export const createOutbox = (): Outbox => new ObsidianOutbox(localStorageOf(chrome.storage.local), chrome.storage.local);
