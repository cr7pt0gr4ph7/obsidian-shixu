// The one place that chooses the backend
import type { Outbox, TaskBackend } from "./backend";
import { ObsidianBackend, ObsidianOutbox } from "./obsidian";
import { chromeStorage } from "./storage";

export const createBackend = (): TaskBackend => new ObsidianBackend(chromeStorage());
export const createOutbox = (): Outbox => new ObsidianOutbox(chromeStorage(), chrome.storage.local);
