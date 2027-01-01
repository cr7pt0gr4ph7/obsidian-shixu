// The tasks of the mock server: made-up lists in memory with just enough behavior for a client to be tried out. What is on
// a day, the order and quick add are only roughly those of the plugin.
import { LIMITS, type ListEntry, type NewTaskRequest, type StatusType, type Task, type TaskLink } from "#app-client/contract";
import { randomHex } from "#app-client/proof";
import { Refusal } from "#app-client/refusal";

export interface MockTask {
  n: number;
  title: string;
  status: "open" | "in-progress" | "waiting" | "completed" | "failed";
  date: string | null;
  startDate: string | null;
  deadline: string | null;
  time: string | null;
  completedAt: string | null;
  repeat: string | null;
  important: boolean;
  urgent: boolean;
  tags: string[];
  note: string;
  links: TaskLink[];
  subtasks: MockTask[];
}

export interface MockList {
  name: string;
  tasks: MockTask[];
}

const TYPE: Record<MockTask["status"], StatusType> = { open: "open", "in-progress": "in-progress", waiting: "waiting", completed: "completed", failed: "failed" };
const isClosed = (t: MockTask) => t.status === "completed" || t.status === "failed";

export function addDays(day: string, n: number): string {
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** What an `id` holds. Clients must not look into it */
interface Handle {
  /** The run of the server the number belongs to */
  s: string;
  n: number;
  l: string;
  t: string;
  d: string | null;
}

export class MockTasks {
  lists: MockList[] = [];
  context: string | null = null;
  private readonly day: () => string;
  private session = randomHex(4);
  private next = 1;
  private undo: { id: string; before: string } | null = null;

  constructor(day: () => string) {
    this.day = day;
    this.seed();
  }

  seed() {
    const today = this.day();
    this.lists = [
      {
        name: "Inbox",
        tasks: [
          this.make({ title: "Pay the electricity bill", date: addDays(today, -2), important: true }),
          this.make({ title: "Read [the release notes](https://example.com/notes)", date: today, links: [{ label: "example.com", url: "https://example.com" }] }),
          this.make({ title: "Sort the photos" }),
        ],
      },
      {
        name: "Work",
        tasks: [
          this.make({ title: "Call Anna", date: today, time: "15:00", tags: ["phone"], note: "Ask about the invoice\nand the new date" }),
          this.make({ title: "Prepare the slides for [[Meeting notes|the meeting]]", date: today, urgent: true, status: "in-progress", subtasks: [this.make({ title: "Outline" }), this.make({ title: "Pictures" })] }),
          this.make({ title: "Water the plants", date: today, repeat: "every 3 days" }),
          this.make({ title: "Send the report", date: today, status: "completed", completedAt: today }),
        ],
      },
      { name: "Projects/Garden", tasks: [this.make({ title: "Order seeds", date: addDays(today, 3), deadline: addDays(today, 10) })] },
    ];
  }

  make(o: Partial<Omit<MockTask, "n">> & { title: string }): MockTask {
    return {
      n: this.next++,
      status: "open",
      date: null,
      startDate: null,
      deadline: null,
      time: null,
      completedAt: null,
      repeat: null,
      important: false,
      urgent: false,
      tags: [],
      note: "",
      links: [],
      subtasks: [],
      ...o,
    };
  }

  /** As after a restart of Obsidian: the numbers in old ids mean nothing any more */
  restart() {
    this.session = randomHex(4);
    this.undo = null;
  }

  listEntries(): ListEntry[] {
    return this.lists.map((l) => ({ name: l.name, title: l.name.split("/").pop()!, open: l.tasks.filter((t) => !isClosed(t)).length }));
  }

  list(name: string): MockList {
    const l = this.lists.find((x) => x.name === name);
    if (!l) throw new Refusal("unknown-list", `No list "${name}"`);
    return l;
  }

  view(name: string, list: string | null, completed: boolean) {
    const today = this.day();
    const lists = list === null ? this.lists : [this.list(list)];
    const all = lists.flatMap((l) => l.tasks.map((t) => ({ l, t })));
    const isOverdue = (t: MockTask) => !isClosed(t) && !!t.date && t.date < today;
    const onToday = (t: MockTask) => t.date === today || isOverdue(t) || (isClosed(t) && t.completedAt === today);
    const inView = (t: MockTask) => (name === "today" ? onToday(t) : name === "overdue" ? isOverdue(t) : true);
    const wire = (rows: typeof all) => rows.slice(0, LIMITS.tasks).map(({ l, t }) => this.wire(l, t));
    const open = all.filter((r) => inView(r.t) && !isClosed(r.t));
    const done = all.filter((r) => inView(r.t) && isClosed(r.t));
    const day = this.lists.flatMap((l) => l.tasks.filter(onToday));
    const count = day.filter((t) => t.status === "completed").length;
    return {
      list,
      today,
      context: this.context,
      tasks: wire(open),
      ...(completed ? { completed: wire(done) } : {}),
      truncated: open.length > LIMITS.tasks || (completed && done.length > LIMITS.tasks),
      progress: { done: count, total: count + day.filter((t) => !isClosed(t) && t.status !== "waiting").length },
    };
  }

  wire(l: MockList, t: MockTask): Task {
    const handle: Handle = { s: this.session, n: t.n, l: l.name, t: t.title, d: t.date };
    const { n: _, subtasks, ...rest } = t;
    return {
      ...rest,
      id: Buffer.from(JSON.stringify(handle)).toString("base64url"),
      list: l.name,
      titleText: t.title.replace(/\[\[([^\]|]*)(?:\|([^\]]*))?\]\]/g, (_all, note: string, alias?: string) => alias ?? note).replace(/\[([^\]]*)\]\([^)]*\)/g, "$1"),
      statusType: TYPE[t.status],
      closed: isClosed(t),
      overdue: !isClosed(t) && !!t.date && t.date < this.day(),
      subtasks: subtasks.map((s) => this.wire(l, s)),
    };
  }

  /** The task an id names: exactly within one run, afterwards the only one with its list, title and date among those that `fits` allows */
  find(id: string, fits: (t: MockTask) => boolean = () => true): { l: MockList; t: MockTask } {
    let h: Handle;
    try {
      h = JSON.parse(Buffer.from(id, "base64url").toString());
      if (typeof h?.s !== "string") throw new Error();
    } catch {
      throw new Refusal("invalid", "Not the id of a task");
    }
    const all: { l: MockList; t: MockTask }[] = [];
    const walk = (l: MockList, tasks: MockTask[]) => {
      for (const t of tasks) {
        all.push({ l, t });
        walk(l, t.subtasks);
      }
    };
    for (const l of this.lists) walk(l, l.tasks);
    if (h.s === this.session) {
      const hit = all.find((r) => r.t.n === h.n);
      if (hit) return hit;
    }
    const like = all.filter((r) => r.l.name === h.l && r.t.title === h.t && r.t.date === h.d);
    const hits = like.some((r) => fits(r.t)) ? like.filter((r) => fits(r.t)) : like;
    if (!hits.length) throw new Refusal("not-found", "The task is not there any more");
    if (hits.length > 1) throw new Refusal("ambiguous", "Several tasks look the same");
    return hits[0];
  }

  setClosed(id: string, closed: boolean): { task: Task; undo: string | null } {
    const { l, t } = this.find(id, (x) => isClosed(x) !== closed);
    if (isClosed(t) === closed) return { task: this.wire(l, t), undo: null };
    const undo = this.remember();
    t.status = closed ? "completed" : "open";
    t.completedAt = closed ? this.day() : null;
    if (closed && t.repeat && t.date) {
      const { n: _, ...copy } = structuredClone(t);
      l.tasks.push(this.make({ ...copy, status: "open", completedAt: null, date: addDays(t.date, 3) }));
    }
    return { task: this.wire(l, t), undo };
  }

  add(fields: Partial<Omit<MockTask, "n">> & { title: string }, list: string | null): Task {
    const l = list === null ? this.lists[0] : this.list(list);
    this.remember();
    const t = this.make(fields);
    l.tasks.push(t);
    return this.wire(l, t);
  }

  takeBack(id: string) {
    if (this.undo?.id !== id) throw new Refusal("undo-expired", "Something else was changed since");
    this.lists = JSON.parse(this.undo.before);
    this.undo = null;
  }

  private remember(): string {
    this.undo = { id: randomHex(8), before: JSON.stringify(this.lists) };
    return this.undo.id;
  }
}

/** A small part of quick add: "today", "tomorrow", a time, `#tags`, `!` and `!!` */
export function readQuickAdd(text: string, today: string): Pick<NewTaskRequest, "date" | "time" | "important" | "urgent"> & { title: string; tags: string[] } {
  const tags: string[] = [];
  const out: ReturnType<typeof readQuickAdd> = { title: "", tags };
  const words = text.split(" ").filter((w) => {
    if (/^today$/i.test(w)) out.date = today;
    else if (/^tomorrow$/i.test(w)) out.date = addDays(today, 1);
    else if (/^([01]?\d|2[0-3]):[0-5]\d$/.test(w)) out.time = w.padStart(5, "0");
    else if (/^#[^\s#\d][^\s#]*$/.test(w)) tags.push(w.slice(1));
    else if (w === "!!") out.important = out.urgent = true;
    else if (w === "!") out.important = true;
    else return true;
    return false;
  });
  // A text of nothing else is the title
  return words.length ? { ...out, title: words.join(" ") } : { title: text, tags: [] };
}
