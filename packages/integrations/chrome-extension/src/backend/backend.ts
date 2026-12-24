// What the extension needs from Quiet Tasks. The panel and the background worker only know these interfaces, so the
// connection to the plugin can change without them.

export interface PanelTask {
  id: string;
  /** Plain text */
  title: string;
  /** What to show for its list */
  list: string;
  status: "open" | "done" | "failed";
  /** What an open task is marked with; null for any other status of its own */
  progress: "in-progress" | "waiting" | null;
  /** `YYYY-MM-DD` */
  date: string | null;
  /** `HH:mm` */
  time: string | null;
  overdue: boolean;
  important: boolean;
  urgent: boolean;
  repeats: boolean;
  /** Without `#` */
  tags: string[];
  subtasks: { done: number; total: number };
}

export type ViewChoice = { kind: "today" } | { kind: "list"; list: string };

export interface TaskView {
  /** The day the plugin takes for today, `YYYY-MM-DD` */
  today: string;
  /** In the plugin's order */
  open: PanelTask[];
  closed: PanelTask[];
  progress: { done: number; total: number };
  /** The context chosen in Obsidian, which hides tasks of others */
  context: string | null;
  /** There are more tasks than these */
  truncated: boolean;
}

export interface ListChoice {
  name: string;
  /** What to show */
  title: string;
}

export interface Subscription {
  close(): void;
  /** Try to connect now instead of waiting */
  retry(): void;
}

/** `unpaired`: the user has not connected the extension in Obsidian, or has disconnected it there */
export type ConnectionState = "connecting" | "connected" | "unreachable" | "unpaired";

export class BackendError extends Error {
  constructor(readonly reason: "unreachable" | "unpaired" | "refused") {
    super(reason);
    this.name = "BackendError";
  }
}

export interface PairingAttempt {
  /** Shown here and in Obsidian, for the user to compare */
  code: string;
  result: Promise<"approved" | "denied" | "expired" | "busy" | "cancelled" | "unreachable">;
  cancel(): void;
}

/** The side of the panel: tasks and the connection. Requests fail with a `BackendError` */
export interface TaskBackend {
  lists(): Promise<ListChoice[]>;
  view(choice: ViewChoice): Promise<TaskView>;
  /** Gives the id of the completed task, for `reopen`: it may not be in any view now, as an overdue one leaves today */
  complete(id: string): Promise<string>;
  /** Takes back the completion if that was the last change in Obsidian, which also removes the next occurrence of a repeating task */
  reopen(id: string): Promise<void>;
  /**
   * Follow changes until `close`. Reports the state at once and tries again by itself after
   * a lost connection; `onChange` tells to load the view again
   */
  subscribe(on: { onChange: () => void; onState: (s: ConnectionState) => void }): Subscription;
  /** Name of the connected vault and the link that starts Obsidian with it; null if not paired */
  vault(): Promise<{ name: string; openUrl: string } | null>;
  pair(): PairingAttempt;
  disconnect(): Promise<void>;
}

/** A task to create, taken from a web page; its texts are untrusted */
export interface NewTask {
  /** One line */
  text: string;
  note?: string;
  link?: { url: string; title: string };
}

export interface WaitingTask {
  key: string;
  text: string;
  /** Obsidian refused the task, so it is not sent again */
  refused: boolean;
}

export interface FlushResult {
  /** Tasks left to send */
  waiting: number;
  /** Why sending ended early */
  stopped?: "unreachable" | "unpaired" | "busy";
  /** Set if Obsidian took a task but could not come to the front: the link that brings it there */
  openUrl?: string;
}

/** The side of the background worker, the only place that adds, sends and removes new tasks */
export interface Outbox {
  /** Save the task, so that it survives whatever happens when it is sent */
  add(task: NewTask): Promise<void>;
  /** Send the waiting tasks in their order */
  flush(): Promise<FlushResult>;
  waiting(): Promise<WaitingTask[]>;
  remove(key: string): Promise<void>;
}
