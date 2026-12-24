// The background worker: context menu, shortcut and toolbar button, and the tasks that wait for Obsidian. Chrome stops it
// after 30 idle seconds, so it keeps nothing in memory that must last.
import { createOutbox } from "./backend/index";
import { createWorker } from "./worker";

createWorker(createOutbox());
