// The background worker: context menu, shortcut and toolbar button, and the tasks that wait for Obsidian. Chrome stops it
// after 30 idle seconds, so it keeps nothing in memory that must last.
import { localStorageOf } from "@quiet-tasks/webextension-client/storage";
import { createOutbox } from "./backend/index";
import { createWorker } from "./worker";

createWorker(createOutbox(), localStorageOf(chrome.storage.local));
