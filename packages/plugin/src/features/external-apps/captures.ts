// Tasks that apps send for the user to complete: one prefilled "New task" dialog after another, kept on the device until
// the user has created or dismissed them
import { Notice, type App } from "obsidian";
import { LIMITS, type CaptureState } from "@quiet-tasks/app-client";
import { Refusal } from "@quiet-tasks/app-client/refusal";
import type { DeviceStorage } from "@quiet-tasks/app-server/deviceStorage";
import { outsideList, rememberOutsideList } from "#obsidian-plugin/entry";
import { tr } from "@quiet-tasks/i18n";
import type { TaskStore } from "#obsidian-plugin/store";
import { AddTaskModal } from "#obsidian-plugin/view/modals/addTask";
import type { Capture } from "./input";

interface QueuedCapture extends Capture {
  id: string;
}

const isQueued = (v: unknown): v is QueuedCapture => {
  const c = v as QueuedCapture | null;
  return !!c && typeof c === "object" && typeof c.id === "string" && typeof c.text === "string" && Array.isArray(c.note) && Array.isArray(c.links);
};

// @tg: implements:: [[openspec:external-apps#Capturing from an app]]
// @tg: implements:: [[decisions#Captures from apps open the dialog]]
export class CaptureQueue {
  /** Not yet created or dismissed; the first is the one whose dialog is open, unless that one's task was just created */
  private items: QueuedCapture[];
  private dialog: { id: string; modal: AddTaskModal } | null = null;
  private disposed = false;

  constructor(
    private app: App,
    private store: TaskStore,
    private storage: DeviceStorage,
    private newId: () => string
  ) {
    const saved = storage.load();
    this.items = Array.isArray(saved) ? saved.filter(isQueued) : [];
  }

  get length() {
    return this.items.length;
  }

  /** Keep a capture and show its dialog, now or after those before it. The lists must be loaded */
  add(capture: Capture): string {
    if (this.items.length >= LIMITS.captures) throw new Refusal("too-many", "Too many captures are waiting", 60);
    const item = { ...capture, id: this.newId() };
    this.items.push(item);
    if (!this.save()) {
      // Not kept: the app must not take it for done
      this.items.pop();
      throw new Refusal("too-many", "No space to keep the capture", 60);
    }
    this.showNext();
    return item.id;
  }

  state(id: string): CaptureState {
    if (!this.items.some((c) => c.id === id)) return "done";
    return (this.dialog?.id ?? this.items[0].id) === id ? "open" : "waiting";
  }

  /** Show the dialog of the first capture unless one is open, and tell in its heading how many are left */
  showNext() {
    if (this.disposed) return;
    if (!this.dialog && this.items.length) this.open(this.items[0]);
    this.dialog?.modal.titleEl.setText(this.heading());
  }

  /** Close the dialog; its capture is shown again when the plugin starts the next time */
  dispose() {
    this.disposed = true;
    this.dialog?.modal.close();
  }

  private heading() {
    // The dialog can stay open after its task was created ("Keep open")
    const count = this.items.length + (this.dialog && this.state(this.dialog.id) === "done" ? 1 : 0);
    return count > 1 ? tr("externalApps.captureOf", { count }) : tr("common.newTask");
  }

  private open(c: QueuedCapture) {
    const { name } = outsideList(this.store, c.list);
    if (name === null) new Notice(tr("links.uri.noList", { name: c.list }));
    const modal = new AddTaskModal(this.app, this.store, {
      defaultList: name ?? this.store.incomingList,
      createDefaultList: true,
      onDone: (l) => rememberOutsideList(this.store, l),
      title: c.text,
      literalTitle: c.literal,
      note: c.note,
      links: c.links.map((target) => ({ type: "link", target })),
      onTaskCreated: () => this.remove(c.id),
      onClosed: () => {
        this.dialog = null;
        if (this.disposed) return;
        this.remove(c.id);
        // Once Obsidian has finished closing this one, which gives the focus back
        window.setTimeout(() => this.showNext(), 0);
      },
    });
    this.dialog = { id: c.id, modal };
    modal.open();
  }

  private remove(id: string) {
    this.items = this.items.filter((c) => c.id !== id);
    this.save();
  }

  private save() {
    return this.storage.save(this.items.length ? this.items : null);
  }
}
