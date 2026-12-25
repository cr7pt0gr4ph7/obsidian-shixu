// The popup of the toolbar button: today's tasks or all open ones, with checkboxes; the new tasks that wait; and what to
// do when the add-on is not connected or Obsidian can't be reached.
import { ApiError, watch, type Connection, type QueueItem, type QuietTasksClient, type StatusType, type Task, type TaskChanged, type Watch, type WatchState } from "@quiet-tasks/app-client";
import { addonStorage, lostAccess, MAX_WAITING, QUEUE_KEY, savedConnection, startUrl, waitingTasks } from "./client";
import { button, connectSteps, draw, el, t, type Child, type MessageKey } from "./dom";
import type { QueueRequest } from "./queue";
import { keepCompleted, loadTasks, type GroupName, type TaskView } from "./tasks";

const GROUPS: Record<GroupName, MessageKey> = { overdue: "overdue", today: "today", later: "later", noDate: "noDate" };
/** The kinds of status of an open task that the popup names */
const STATUSES: Partial<Record<StatusType, MessageKey>> = { "in-progress": "inProgress", waiting: "waiting" };
const names = Object.keys(GROUPS) as GroupName[];

const titleOf = ({ body }: QueueItem): string => ("title" in body && body.title) || "";

const send = (request: QueueRequest): void => void browser.runtime.sendMessage(request).catch((e: unknown) => console.error("Quiet Tasks:", e));

export class TaskPopup {
  private readonly saved = savedConnection();
  /** Undefined until it is known */
  private connection: Connection | null | undefined;
  private client: QuietTasksClient | null = null;
  private watching: Watch | null = null;
  private state: WatchState = "connecting";
  private waiting: QueueItem[] = [];
  private view: TaskView | null = null;
  private onlyToday = true;
  private readonly completed = new Map<string, TaskChanged | null>();
  private readonly pending = new Set<string>();
  private failed: MessageKey | null = null;
  private loads = 0;

  constructor(private readonly root: HTMLElement) {}

  /** Show the tasks and follow changes until the returned function is called; closing the popup ends it as well */
  start(): () => void {
    const stops = [this.saved.watch(() => void this.connect()), addonStorage().watch(QUEUE_KEY, () => void this.loadWaiting())];
    void this.loadWaiting().then(() => this.connect());
    return () => {
      stops.forEach((stop) => stop());
      this.watching?.close();
    };
  }

  private async loadWaiting(): Promise<void> {
    this.waiting = await waitingTasks();
    this.render();
  }

  /** Follow the vault the add-on is connected to now */
  private async connect(): Promise<void> {
    const connection = await this.saved.read();
    const same = this.connection?.appId === connection?.appId && this.connection !== undefined;
    this.connection = connection;
    if (same) return this.render(); // only its port or name has changed
    this.watching?.close();
    this.client = connection && this.saved.client(connection);
    this.view = null;
    this.completed.clear();
    this.state = "connecting";
    this.watching = this.client && watch(this.client, { onChange: () => void this.load(), onState: (s) => this.setState(s) });
    this.render();
  }

  private setState(state: WatchState): void {
    // While it tries again, the popup goes on saying that Obsidian can't be reached
    if (state === "connecting") return;
    this.state = state;
    if (state === "connected") send({ type: "flush" });
    if (state === "unpaired" && this.connection) void this.saved.forget(this.connection);
    this.render();
  }

  private async load(): Promise<void> {
    const load = ++this.loads;
    const { client } = this;
    if (!client) return;
    try {
      const view = await loadTasks(client, this.onlyToday);
      if (load !== this.loads || client !== this.client) return; // a later load has begun
      for (const task of names.flatMap((name) => view.groups[name])) this.forgetReopened(task);
      for (const name of names) view.groups[name] = keepCompleted(this.view?.groups[name] ?? [], view.groups[name], this.completed);
      this.view = view;
      if (this.failed === "loadFailed") this.failed = null;
    } catch (e) {
      if (load !== this.loads || client !== this.client) return;
      if (lostAccess(e)) return this.saved.forget(client.connection);
      if (e instanceof ApiError) this.failed = "loadFailed"; // no answer at all is noticed by `watch`
    }
    this.render();
  }

  /** A task completed here is open again, because it was reopened in Obsidian */
  private forgetReopened(task: Task): void {
    if (!task.closed && !this.pending.has(task.id)) this.completed.delete(task.id);
    task.subtasks.forEach((s) => this.forgetReopened(s));
  }

  // @tg: implements:: [[openspec:thunderbird-extension#Completing and reopening]]
  private async toggle(task: Task, done: boolean): Promise<void> {
    const client = this.client!;
    this.pending.add(task.id);
    this.failed = null;
    const change = this.completed.get(task.id);
    if (done) this.completed.set(task.id, null);
    this.render();
    try {
      if (done) this.completed.set(task.id, await client.complete(task.id));
      else {
        await this.takeBack(client, change?.undo ?? null, change?.task.id ?? task.id);
        this.completed.delete(task.id);
      }
    } catch {
      this.failed = "changeFailed";
      if (done) this.completed.delete(task.id);
    }
    this.pending.delete(task.id);
    await this.load();
  }

  /** Undoing also removes the next occurrence of a repeating task, but works only for the latest change in Obsidian */
  private async takeBack(client: QuietTasksClient, undo: string | null, id: string): Promise<void> {
    if (undo) {
      try {
        await client.undo(undo);
        return;
      } catch (e) {
        if (!(e instanceof ApiError && e.code === "undo-expired")) throw e;
      }
    }
    await client.reopen(id);
  }

  private render(): void {
    if (this.connection === undefined) return;
    const { view, failed } = this;
    draw(
      this.root,
      this.header(),
      ...this.waitingTasks(),
      failed && el("p", { className: "notice error", role: "alert" }, t(failed)),
      ...(!this.connection
        ? [this.notConnected()]
        : this.state === "unreachable"
          ? [this.notRunning(this.connection)]
          : view
            ? [view.context !== null && el("p", { className: "notice" }, t("context", view.context)), this.taskList(view), view.truncated && el("p", { className: "notice" }, t("truncated"))]
            : [])
    );
  }

  private header(): HTMLElement {
    const choice = (label: MessageKey, onlyToday: boolean) =>
      button(label, t(label), () => this.show(onlyToday), { ariaPressed: String(this.onlyToday === onlyToday) });
    const settings = button("settings", "⚙\ufe0e", () => openSettings(), { className: "icon", title: t("settings"), ariaLabel: t("settings") });
    const connected = !!this.connection && this.state !== "unreachable";
    return el("header", {}, el("h1", {}, t("extensionName")), el("div", { className: "choice" }, connected && choice("today", true), connected && choice("all", false), settings));
  }

  private async show(onlyToday: boolean): Promise<void> {
    this.onlyToday = onlyToday;
    this.render();
    await this.load();
  }

  // @tg: implements:: [[openspec:thunderbird-extension#New tasks that Obsidian refuses]]
  private waitingTasks(): Child[] {
    const refused = this.waiting.filter((i) => i.error);
    const waiting = this.waiting.filter((i) => !i.error);
    return [
      waiting.length > 0 &&
        el("section", { className: "notice" }, el("p", {}, waiting.length === 1 ? t("queuedOne") : t("queuedMany", String(waiting.length))), el("ul", {}, ...waiting.map((i) => this.waitingTask(i)))),
      this.waiting.length >= MAX_WAITING && el("p", { className: "notice error" }, t("queueFull")),
      refused.length > 0 && el("section", { className: "notice" }, el("p", { className: "error" }, t("refused")), el("ul", {}, ...refused.map((i) => this.refusedTask(i)))),
    ];
  }

  private waitingTask(item: QueueItem): HTMLElement {
    return el("li", { className: "queued" }, el("span", { className: "text title", dir: "auto" }, titleOf(item)), this.deleteButton(item));
  }

  private refusedTask(item: QueueItem): HTMLElement {
    return el(
      "li",
      { className: "queued refused" },
      el("span", { className: "text" }, el("span", { className: "title", dir: "auto" }, titleOf(item)), el("span", { className: "details" }, item.error!.message)),
      button(`retry-${item.key}`, t("retry"), () => send({ type: "retry", key: item.key })),
      this.deleteButton(item)
    );
  }

  private deleteButton(item: QueueItem): HTMLElement {
    return button(`remove-${item.key}`, t("delete"), () => send({ type: "remove", key: item.key }), { ariaLabel: t("deleteTask", titleOf(item)) });
  }

  // @tg: implements:: [[openspec:thunderbird-extension#Obsidian is not running]] {confidence: partial, note: "the button"}
  private notRunning({ vault, openUrl }: Connection): HTMLElement {
    const start = el("a", { className: "primary", href: startUrl(openUrl) }, t("startObsidian"));
    start.dataset.key = "start";
    return el("section", { className: "empty" }, el("p", {}, t("notRunning")), start, el("p", { className: "hint" }, t("notRunningHint", vault.name)));
  }

  // @tg: implements:: [[openspec:thunderbird-extension#Connecting to Quiet Tasks]] {confidence: partial, note: "the button"}
  private notConnected(): HTMLElement {
    return el("section", { className: "empty" }, el("p", {}, t("notConnected")), connectSteps(), button("connect", t("connect"), () => openSettings("#connect"), { className: "primary" }));
  }

  private taskList({ groups }: TaskView): HTMLElement {
    const shown = names.filter((name) => groups[name].length && (!this.onlyToday || name === "overdue" || name === "today"));
    if (!shown.length) return el("section", { className: "empty" }, el("p", {}, t("noTasks")));
    return el("div", {}, ...shown.map((name) => el("section", {}, el("h2", {}, t(GROUPS[name])), this.rows(groups[name], name))));
  }

  private rows(tasks: Task[], group: GroupName | null): HTMLElement {
    return el("ul", {}, ...tasks.map((task) => this.row(task, group)));
  }

  /** A task, or with the group null a subtask, whose list is that of its task */
  private row(task: Task, group: GroupName | null): HTMLElement {
    const done = this.completed.has(task.id);
    const box = el("input", { type: "checkbox", checked: done, disabled: this.pending.has(task.id) });
    box.dataset.key = task.id;
    box.addEventListener("change", () => void this.toggle(task, box.checked));
    const day = group !== "today" && task.date ? formatDay(task.date) : "";
    const status = STATUSES[task.statusType];
    const details = [!done && status && t(status), day, task.time, group && task.list.split("/").pop()].filter(Boolean).join(" · ");
    const important = task.important && el("span", { className: "important", title: t("important"), role: "img", ariaLabel: t("important") }, "!");
    const text = el("span", { className: "text" }, el("span", { className: "title", dir: "auto" }, task.titleText), details !== "" && el("span", { className: `details ${group ?? ""}` }, details));
    return el("li", { className: done ? "done" : "" }, el("label", {}, box, text, important), !done && task.subtasks.length > 0 && this.rows(task.subtasks, null));
  }
}

/** The settings are a tab, because the popup closes when the user goes to Obsidian */
async function openSettings(hash = ""): Promise<void> {
  await browser.tabs.create({ url: browser.runtime.getURL(`settings.html${hash}`) });
  window.close();
}

function formatDay(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(document.documentElement.lang || undefined, { month: "short", day: "numeric" });
}
