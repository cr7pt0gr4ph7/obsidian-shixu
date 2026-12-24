// The task store of the plugin: the store of `@quiet-tasks/task-store` with the plugin's settings, reporting to the usage hints
import type { App } from "obsidian";
import { TaskStore as BaseTaskStore, type PinChange } from "@quiet-tasks/task-store/store";
import { hintEvents } from "./features/hints/index";
import type { QxSettings } from "./settings";

export class TaskStore extends BaseTaskStore<QxSettings> {
  constructor(app: App, getSettings: () => QxSettings, pluginDir?: string) {
    super(app, getSettings, pluginDir);
    this.on("undone", () => hintEvents.trigger("undo.done", {}));
    this.on("pinned", (change: PinChange) => hintEvents.trigger("favorites.pinned", change));
  }
}
