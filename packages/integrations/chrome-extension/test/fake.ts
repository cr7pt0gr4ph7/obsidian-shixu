// Sample tasks in place of Obsidian, to test panel and worker without a server
import type { ConnectionState, FlushResult, NewTask, Outbox, PairingAttempt, PanelTask, Subscription, TaskBackend, TaskView, ViewChoice, WaitingTask } from "#chrome-extension/backend/backend";
import { BackendError } from "#chrome-extension/backend/backend";
import type { Storage } from "@quiet-tasks/webextension-client/storage";

export interface FakeState {
  paired: boolean;
  /** Whether the pretended Obsidian is running */
  running: boolean;
  tasks: PanelTask[];
  waiting: (WaitingTask & { task: NewTask })[];
}

const KEY = "fake";
const LISTS = ["Inbox", "Home", "Work"];
const OPEN_URL = "obsidian://open?vault=Demo";

const day = (offset: number) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const task = (id: string, title: string, list: string, more: Partial<PanelTask> = {}): PanelTask => ({
  id,
  title,
  list,
  status: "open",
  progress: null,
  date: day(0),
  time: null,
  overdue: false,
  important: false,
  urgent: false,
  repeats: false,
  tags: [],
  subtasks: { done: 0, total: 0 },
  ...more,
});

const initialState = (): FakeState => ({
  paired: true,
  running: true,
  waiting: [],
  tasks: [
    task("1", "Send the invoice to Example Ltd.", "Work", { date: day(-2), overdue: true, important: true, urgent: true }),
    task("2", "Prepare the slides for Monday", "Work", { important: true, subtasks: { done: 1, total: 3 } }),
    task("3", "Call the dentist", "Home", { time: "14:30", urgent: true, tags: ["phone"] }),
    task("4", "Water the plants", "Home", { repeats: true }),
    task("5", "Read the article about bees", "Inbox", { tags: ["reading"] }),
    task("6", "Take out the recycling", "Home", { status: "done" }),
    task("7", "Book the train tickets", "Home", { date: day(3) }),
  ],
});

export class FakeBackend implements TaskBackend, Outbox {
  private last: Promise<unknown> = Promise.resolve();

  constructor(private readonly storage: Storage) {}

  async read(): Promise<FakeState> {
    return (await this.storage.get<FakeState>(KEY)) ?? initialState();
  }

  /** Change the state, one change after another */
  change(f: (s: FakeState) => void): Promise<void> {
    const next = this.last.then(async () => {
      const s = await this.read();
      f(s);
      await this.storage.set(KEY, s);
    });
    this.last = next.catch(() => undefined);
    return next;
  }

  private async connected(): Promise<FakeState> {
    const s = await this.read();
    if (!s.paired) throw new BackendError("unpaired");
    if (!s.running) throw new BackendError("unreachable");
    return s;
  }

  async lists() {
    await this.connected();
    return LISTS.map((name) => ({ name, title: name }));
  }

  async view(choice: ViewChoice): Promise<TaskView> {
    const { tasks } = await this.connected();
    const today = day(0);
    const shown = (t: PanelTask) => (choice.kind === "list" ? t.list === choice.list : !!t.date && t.date <= today);
    const ofToday = tasks.filter((t) => t.date && t.date <= today);
    return {
      today,
      open: tasks.filter((t) => shown(t) && t.status === "open"),
      closed: tasks.filter((t) => shown(t) && t.status !== "open"),
      progress: { done: ofToday.filter((t) => t.status !== "open").length, total: ofToday.length },
      context: null,
      truncated: false,
    };
  }

  private async setStatus(id: string, status: PanelTask["status"]): Promise<void> {
    const { tasks } = await this.connected();
    if (!tasks.some((t) => t.id === id)) throw new BackendError("refused");
    await this.change((s) => s.tasks.forEach((t) => t.id === id && (t.status = status)));
  }

  async complete(id: string): Promise<string> {
    await this.setStatus(id, "done");
    return id;
  }

  reopen(id: string): Promise<void> {
    return this.setStatus(id, "open");
  }

  subscribe(on: { onChange: () => void; onState: (s: ConnectionState) => void }): Subscription {
    let state: ConnectionState = "connecting";
    let closed = false;
    on.onState(state);
    const update = async () => {
      const s = await this.read();
      if (closed) return;
      const now = !s.paired ? "unpaired" : s.running ? "connected" : "unreachable";
      if (now !== state) on.onState((state = now));
      if (now === "connected") on.onChange();
    };
    const stop = this.storage.watch(KEY, () => void update());
    void update();
    return {
      close: () => {
        closed = true;
        stop();
      },
      retry: () => {},
    };
  }

  async vault() {
    return (await this.read()).paired ? { name: "Demo", openUrl: OPEN_URL } : null;
  }

  pair(): PairingAttempt {
    let cancel = () => {};
    const result = new Promise<"approved" | "cancelled">((done) => {
      const timer = setTimeout(() => void this.change((s) => void (s.paired = s.running = true)).then(() => done("approved")), 3000);
      cancel = () => {
        clearTimeout(timer);
        done("cancelled");
      };
    });
    return { code: String(Math.floor(Math.random() * 1e6)).padStart(6, "0"), result, cancel };
  }

  disconnect(): Promise<void> {
    return this.change((s) => void (s.paired = false));
  }

  add(task: NewTask): Promise<void> {
    return this.change((s) => void s.waiting.push({ key: crypto.randomUUID(), text: task.text, refused: false, task }));
  }

  async flush(): Promise<FlushResult> {
    const s = await this.read();
    if (s.waiting.length && (!s.paired || !s.running)) return { waiting: s.waiting.length, stopped: s.paired ? "unreachable" : "unpaired" };
    // The pretended Obsidian adds the tasks without asking
    if (s.waiting.length)
      await this.change((s) => {
        s.tasks.push(...s.waiting.splice(0).map((w) => task(w.key, w.text, "Inbox")));
      });
    return { waiting: 0 };
  }

  async waiting(): Promise<WaitingTask[]> {
    return (await this.read()).waiting.map(({ key, text, refused }) => ({ key, text, refused }));
  }

  remove(key: string): Promise<void> {
    return this.change((s) => void (s.waiting = s.waiting.filter((w) => w.key !== key)));
  }
}
