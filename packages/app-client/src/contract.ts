// The HTTP interface between external applications and the Quiet Tasks plugin: paths, payloads and limits, shared by the
// clients, the mock server and the plugin. docs/external-apps-api.md describes the same contract without TypeScript.

/** The version in the path of every request (`/v1/…`); rises only when an existing client would break */
export const API_VERSION = 1;
export const SERVICE_NAME = "quiet-tasks";

/** The ports a vault's server may listen on: it takes the first free one, and clients look for it on all of them */
// @tg: implements:: [[decisions#Ports in a fixed range]]
export const PORTS: readonly number[] = [27184, 27185, 27186, 27187, 27188, 27189, 27190, 27191, 27192, 27193];

export const LIMITS = {
  /** Bytes of a request body; more is refused with 413 */
  body: 64 * 1024,
  /** Characters of a title or text; the rest is cut off */
  text: 500,
  /** Characters of a note; the rest is cut off */
  note: 10_000,
  /** Characters of an address of a link; a longer one is refused. Page links with a text fragment are long */
  url: 8_192,
  /** Links of one task */
  links: 20,
  /** Characters of an `Idempotency-Key` */
  key: 100,
  /** Tasks in one array of a view; `truncated` tells that there are more */
  tasks: 500,
  /** Captures waiting for their dialog; more are refused with 429 */
  captures: 50,
  /** Change streams per app; the oldest is closed for a new one */
  streams: 4,
} as const;

/** How long a pairing request waits for an answer in Obsidian */
export const PAIRING_TIMEOUT_MS = 120_000;
/** How often the server writes a comment into an idle change stream */
export const HEARTBEAT_MS = 20_000;
/** Without a byte for this long a client takes the change stream for dead: a hidden Obsidian window may slow timers to one a minute */
export const STREAM_DEAD_MS = 90_000;

export type AppKind = "chrome" | "thunderbird" | "gnome" | "other";

/** Error codes; clients must treat an unknown one like `internal` */
export type ErrorCode =
  | "invalid"
  | "unauthorized"
  | "forbidden"
  | "not-found"
  | "unknown-list"
  | "ambiguous"
  | "undo-expired"
  | "idempotency-conflict"
  | "method-not-allowed"
  | "too-large"
  | "unsupported-media-type"
  | "too-many"
  | "internal";

/** The HTTP status of each error code */
export const ERROR_STATUS: Record<ErrorCode, number> = {
  invalid: 400,
  unauthorized: 401,
  forbidden: 403,
  "not-found": 404,
  "unknown-list": 404,
  ambiguous: 409,
  "undo-expired": 409,
  "idempotency-conflict": 409,
  "method-not-allowed": 405,
  "too-large": 413,
  "unsupported-media-type": 415,
  "too-many": 429,
  internal: 500,
};

/** The body of every response with an error status */
export interface ErrorBody {
  error: {
    code: ErrorCode;
    /** English text for logs; not promised */
    message: string;
  };
}

/** `GET /v1/hello?app=…&nonce=…`: the only answer without a token besides pairing */
export interface Hello {
  service: typeof SERVICE_NAME;
  /** The API versions the server speaks */
  versions: number[];
  /** Random id of this vault's server on this device; says nothing about the vault */
  server: string;
  /** With `app` and `nonce` of a paired app: shows that the server knows the app's token (see proof.ts) */
  proof?: string;
}

/** `POST /v1/pairing` */
export interface PairingRequest {
  app: { name: string; kind: AppKind };
  /** Six digits the client shows; Obsidian shows the same in its question */
  code: string;
}

/** The answer of `POST /v1/pairing` (202) */
export interface PairingStarted {
  id: string;
  /** Seconds until the request expires */
  expiresIn: number;
}

export interface VaultInfo {
  id: string;
  name: string;
}

export interface PairingApproved {
  state: "approved";
  app: { id: string; name: string };
  /** The app's secret; sent as `Authorization: Bearer <token>` */
  token: string;
  vault: VaultInfo;
  openUrl: string;
}

/** `GET /v1/pairing/{id}` */
export type PairingState = { state: "pending" } | PairingApproved | { state: "denied" } | { state: "expired" };

/** Groups of endpoints the server offers; clients must ignore unknown ones and hide what is missing */
export type Capability = "captures" | "tasks" | "views" | "undo" | "open" | "events";

/** `GET /v1/info` */
export interface Info {
  api: { version: number; capabilities: Capability[] };
  plugin: { version: string };
  vault: VaultInfo;
  app: { id: string; name: string };
  /** The plugin's current day, `YYYY-MM-DD` */
  today: string;
  /** An `obsidian://` link that starts Obsidian with this vault, or brings its window to the front */
  openUrl: string;
}

export interface ListEntry {
  /** Names the list in every request */
  name: string;
  /** What to show: the name without its folders */
  title: string;
  /** Open top-level tasks */
  open: number;
}

/** `GET /v1/lists`, in the order of the plugin's sidebar */
export interface Lists {
  lists: ListEntry[];
  /**
   * The list a new task goes to if none is given, as chosen in the plugin's settings. It can be missing from `lists`: the
   * plugin creates it with its first task, also when an app names it. Null if there is no such list
   */
  defaultList: string | null;
}

export type StatusType = "open" | "in-progress" | "waiting" | "completed" | "failed" | "other" | "unknown";

/** A link of a task, or a link in its title */
export interface TaskLink {
  label: string;
  /** An address with `http`, `https` or `mid`; null for a link to a note, which only Obsidian can open. Can differ from the address an app sent, see `LinkInput` */
  url: string | null;
}

/** A task as external applications see it; a copy that does not follow later changes */
export interface Task {
  /** Opaque; names the task in later requests, also after a restart of Obsidian while the task can still be told apart */
  id: string;
  list: string;
  /** As written, with its Markdown */
  title: string;
  /** The title as plain text, with links shown as their text */
  titleText: string;
  /** The id of the status: `open`, `completed`, `failed`, …, or one the user defined; use `statusType` and `closed` for decisions */
  status: string;
  statusType: StatusType;
  /** Done or given up; such a task can be reopened, any other completed */
  closed: boolean;
  overdue: boolean;
  /** Dates are `YYYY-MM-DD`, times `HH:mm` */
  date: string | null;
  startDate: string | null;
  deadline: string | null;
  time: string | null;
  completedAt: string | null;
  /** The repeat rule as written, or null */
  repeat: string | null;
  important: boolean;
  urgent: boolean;
  /** Without `#` */
  tags: string[];
  note: string;
  links: TaskLink[];
  subtasks: Task[];
}

export type ViewName = "today" | "overdue" | "list";

/** `GET /v1/views/today`, `/v1/views/overdue` and `/v1/views/list?list=…`, each with `&completed=true` for the closed tasks */
export interface View {
  view: ViewName;
  /** The list of the view `list`, otherwise null */
  list: string | null;
  today: string;
  /** The contexts chosen in Obsidian, which narrow every view, as text (`Work, -Errands`: `-` hides its tasks); null if none is */
  context: string | null;
  /** The open tasks in the plugin's order */
  tasks: Task[];
  /** Only if asked for: today's closed tasks, or those of the list; always empty for `overdue` */
  completed?: Task[];
  /** An array was cut at `LIMITS.tasks` */
  truncated: boolean;
  /** Today's progress as the plugin counts it, whatever the view */
  progress: { done: number; total: number };
  /** Differs whenever a view may have changed; only compare it for equality */
  revision: string;
}

export interface LinkInput {
  /** `http`, `https`, or `mid` for a mail. The plugin keeps it as it is, but encodes characters a Markdown link cannot hold */
  url: string;
  title?: string;
}

/** `POST /v1/captures`: opens the plugin's prefilled "New task" dialog. Exactly one of `text` and `title` */
export interface CaptureRequest {
  /** The dialog reads it as quick add does */
  text?: string;
  /** Taken literally, for text the user did not write as a task, such as a mail's subject */
  title?: string;
  note?: string;
  list?: string;
  links?: LinkInput[];
}

/** `open`: its dialog is on the screen; `waiting`: behind others; `done`: the user created the task or closed the dialog */
export type CaptureState = "open" | "waiting" | "done";

/** The answer to a capture (202) and to `POST /v1/open` (200) */
export interface Focused {
  /** Obsidian's window has the focus; if not, the client opens `openUrl` */
  focused: boolean;
  openUrl: string;
}

export interface CaptureAccepted extends Focused {
  capture: { id: string; state: CaptureState };
  /** The key was used before; nothing new was queued */
  replayed: boolean;
}

/** `POST /v1/tasks`: adds a task without asking. Exactly one of `text` and `title` */
export interface NewTaskRequest {
  /** Read as quick add reads it: `Call Anna tomorrow 15:00 #phone` */
  text?: string;
  /** The day the text was typed, for words like "tomorrow" in a task that was queued; default: today */
  typedOn?: string;
  /** Taken literally */
  title?: string;
  list?: string;
  /** With `text`, the fields below count only where the text says nothing; tags are combined */
  date?: string;
  startDate?: string;
  deadline?: string;
  time?: string;
  repeat?: string;
  important?: boolean;
  urgent?: boolean;
  tags?: string[];
  note?: string;
  links?: LinkInput[];
}

/** The answer to `POST /v1/tasks` (201, or 200 when replayed) */
export interface TaskAdded {
  /** Null if the key was used before and the task is not there any more */
  task: Task | null;
  replayed: boolean;
}

/** The answer to `POST /v1/tasks/{id}/complete` and `/reopen` */
export interface TaskChanged {
  task: Task;
  /** For `POST /v1/undo/{id}`, while this is Obsidian's latest change; null if the task was in that state already */
  undo: string | null;
}

/** `POST /v1/undo/{id}` */
export interface Undone {
  undone: true;
}

/** `POST /v1/open`: at most one field; without one the Quiet Tasks view is opened as it is */
export interface OpenRequest {
  /** The `id` of a task */
  task?: string;
  list?: string;
  /** A section name of the plugin API, such as `day` */
  section?: string;
}

/** An event of `GET /v1/events` (Server-Sent Events). Clients must ignore events with other names */
// @tg: implements:: [[decisions#Changes announced without their content]]
export type StreamEvent =
  | { event: "ready"; data: { revision: string; today: string } }
  /** Tasks, lists, or settings that views depend on have changed */
  | { event: "change"; data: { revision: string } }
  /** A new day has begun */
  | { event: "day"; data: { revision: string; today: string } };
