// The popup of the toolbar button: today's tasks or all open ones, with checkboxes, and what to do when Obsidian can't
// be reached. Everything is built from DOM nodes and text, never from HTML, because titles can come from mails.
import { groupTasks, localDate, type GroupName } from "./tasks";
import type { ClientStatus, Task, TaskClient } from "./taskClient";
import type en from "../static/_locales/en/messages.json";

export type MessageKey = keyof typeof en;

export interface PopupEnv {
  t(key: MessageKey, substitutions?: string): string;
  lang: string;
  showQueued(queued: number): Promise<void>;
}

/** Starts Obsidian, or brings it to the front, and shows Quiet Tasks */
export const START_OBSIDIAN_URL = "obsidian://quiet-tasks";

const GROUP_TITLE: Record<GroupName, MessageKey> = { overdue: "overdue", today: "today", later: "later", noDate: "noDate" };

type Child = Node | string | null | false;

function el<K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<HTMLElementTagNameMap[K]>, ...children: Child[]): HTMLElementTagNameMap[K] {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children.filter((c): c is Node | string => c !== null && c !== false));
  return node;
}

export class TaskPopup {
  private status: ClientStatus | null = null;
  /** The open tasks, and those completed since the popup opened: they stay in place, so that a wrong click can be taken back */
  private shown: Task[] = [];
  private readonly completed = new Map<string, Task>();
  private readonly pending = new Set<string>();
  private onlyToday = true;
  private failed = false;
  private loads = 0;

  constructor(
    private readonly root: HTMLElement,
    private readonly client: TaskClient,
    private readonly env: PopupEnv
  ) {}

  /** Show the tasks and follow changes; the subscription ends with the popup's page */
  start(): () => void {
    void this.client
      .flush()
      .catch(() => {})
      .then(() => this.load());
    return this.client.subscribe(() => void this.load());
  }

  private async load(): Promise<void> {
    const load = ++this.loads;
    let status: ClientStatus = { connection: "unreachable", queued: this.status?.queued ?? 0 };
    let open: Task[] | null = null;
    try {
      status = await this.client.status();
      if (status.connection === "connected") open = await this.client.list();
    } catch {
      status = { ...status, connection: "unreachable" };
    }
    if (load !== this.loads) return; // a later load has begun
    this.status = status;
    if (open) this.shown = this.withCompleted(open);
    this.render();
    await this.env.showQueued(status.queued);
  }

  /** The open tasks with the completed ones after the task they followed so far */
  private withCompleted(open: Task[]): Task[] {
    for (const t of open) if (!this.pending.has(t.ref)) this.completed.delete(t.ref); // reopened elsewhere
    const tasks = open.filter((t) => !this.completed.has(t.ref));
    let at = 0;
    for (const { ref } of this.shown) {
      const task = this.completed.get(ref);
      if (task) tasks.splice(at++, 0, task);
      else at = tasks.findIndex((t) => t.ref === ref) + 1 || at;
    }
    return tasks;
  }

  // @tg: implements:: [[openspec:thunderbird-extension#Completing and reopening]]
  private async toggle(task: Task, done: boolean): Promise<void> {
    this.pending.add(task.ref);
    this.failed = false;
    if (done) this.completed.set(task.ref, { ...task, status: "done" });
    this.render();
    try {
      if (done) await this.client.complete(task.ref);
      else {
        await this.client.reopen(task.ref);
        this.completed.delete(task.ref);
      }
    } catch {
      this.failed = true;
      if (done) this.completed.delete(task.ref);
    }
    this.pending.delete(task.ref);
    await this.load();
  }

  private render(): void {
    const { t } = this.env;
    if (!this.status) return;
    const { connection, queued } = this.status;
    const focused = document.activeElement instanceof HTMLElement ? document.activeElement.dataset.key : undefined;
    this.root.replaceChildren(
      ...[
        connection === "connected" && this.header(),
        queued > 0 && el("p", { className: "notice" }, queued === 1 ? t("queuedOne") : t("queuedMany", String(queued))),
        this.failed && el("p", { className: "notice error", role: "alert" }, t("changeFailed")),
        connection === "connected" ? this.taskList() : this.disconnected(connection),
      ].filter((n): n is HTMLElement => n !== false)
    );
    if (focused) [...this.root.querySelectorAll<HTMLElement>("[data-key]")].find((n) => n.dataset.key === focused)?.focus();
  }

  private header(): HTMLElement {
    const { t } = this.env;
    const choice = (label: string, onlyToday: boolean) => {
      const button = el("button", { type: "button", ariaPressed: String(this.onlyToday === onlyToday) }, label);
      button.dataset.key = `show-${onlyToday}`;
      button.addEventListener("click", () => {
        this.onlyToday = onlyToday;
        this.render();
      });
      return button;
    };
    return el("header", {}, el("h1", {}, t("extensionName")), el("div", { className: "choice" }, choice(t("today"), true), choice(t("all"), false)));
  }

  // @tg: implements:: [[openspec:thunderbird-extension#Obsidian is not running]] {confidence: partial, note: "the button"}
  // @tg: implements:: [[openspec:thunderbird-extension#Connecting to Quiet Tasks]] {confidence: partial, note: "the button; pairing follows"}
  private disconnected(connection: "unpaired" | "unreachable"): HTMLElement {
    const { t } = this.env;
    if (connection === "unreachable") {
      const start = el("a", { className: "primary", href: START_OBSIDIAN_URL }, t("startObsidian"));
      return el("section", { className: "empty" }, el("p", {}, t("notRunning")), start);
    }
    const connect = el("button", { type: "button", className: "primary" }, t("connect"));
    connect.addEventListener("click", () => void this.client.connect().then(() => this.load()));
    return el("section", { className: "empty" }, el("p", {}, t("notConnected")), connect);
  }

  private taskList(): HTMLElement {
    const { t } = this.env;
    const tasks = this.shown.map((task) => this.completed.get(task.ref) ?? { ...task, status: "open" as const });
    const groups = groupTasks(tasks, localDate(new Date()), this.onlyToday);
    if (!groups.length) return el("section", { className: "empty" }, el("p", {}, t("noTasks")));
    return el("div", { className: "groups" }, ...groups.map((g) => el("section", {}, el("h2", {}, t(GROUP_TITLE[g.name])), el("ul", {}, ...g.tasks.map((task) => this.row(task, g.name))))));
  }

  private row(task: Task, group: GroupName): HTMLElement {
    const box = el("input", { type: "checkbox", checked: task.status === "done", disabled: this.pending.has(task.ref) });
    box.dataset.key = task.ref;
    box.addEventListener("change", () => void this.toggle(task, box.checked));
    const day = group === "overdue" || group === "later" ? this.formatDay(task.date!) : "";
    const details = [day, task.time ?? "", task.list].filter(Boolean).join(" · ");
    return el(
      "li",
      { className: task.status === "done" ? "done" : "" },
      el("label", {}, box, el("span", { className: "text" }, el("span", { className: "title", dir: "auto" }, task.title), el("span", { className: `details ${group}` }, details)), task.important && el("span", { className: "important", title: this.env.t("important"), role: "img", ariaLabel: this.env.t("important") }, "!"))
    );
  }

  private formatDay(date: string): string {
    const [y, m, d] = date.split("-").map(Number);
    return new Date(y, m - 1, d).toLocaleDateString(this.env.lang, { month: "short", day: "numeric" });
  }
}
