// What the add-on needs from Quiet Tasks in Obsidian. The rest of the add-on knows only this interface, so the way
// requests, pairing and the queue work can change without it.

/** A task as the add-on shows it */
export interface Task {
  /** Identifies the task for `complete` and `reopen` */
  ref: string;
  title: string;
  list: string;
  status: "open" | "done" | "failed";
  /** `YYYY-MM-DD` */
  date: string | null;
  /** `HH:mm` */
  time: string | null;
  important: boolean;
}

/** What Obsidian's "New task" dialog is filled with; all of it is plain text */
export interface NewTask {
  title: string;
  /** Lines joined by line breaks; empty for none */
  note: string;
  /** Back to the mail */
  link: { url: string; title: string } | null;
}

export type Connection = "unpaired" | "unreachable" | "connected";

export interface ClientStatus {
  connection: Connection;
  /** New tasks that wait until Obsidian can be reached */
  queued: number;
}

export interface TaskClient {
  /** Tries to reach Obsidian */
  status(): Promise<ClientStatus>;
  /** Start pairing with Obsidian */
  connect(): Promise<void>;
  /** The open tasks, in the order Quiet Tasks gives them */
  list(): Promise<Task[]>;
  complete(ref: string): Promise<Task>;
  reopen(ref: string): Promise<Task>;
  /** Open the "New task" dialog in Obsidian, or keep the task until Obsidian can be reached */
  create(task: NewTask): Promise<"sent" | "queued">;
  /** Send the queued tasks if Obsidian can be reached; resolves to the number still waiting */
  flush(): Promise<number>;
  /** Call back after any change of the tasks or the connection, until the returned function is called */
  subscribe(changed: () => void): () => void;
}
