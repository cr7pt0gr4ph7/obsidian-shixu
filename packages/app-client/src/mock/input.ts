// Checking and cleaning what a client sends, by the rules the plugin follows too
import { LIMITS, type AppKind, type CaptureRequest, type LinkInput, type NewTaskRequest, type OpenRequest, type PairingRequest, type TaskLink } from "#app-client/contract";
import { Refusal } from "#app-client/mock/refusal";

type Fields = Record<string, unknown>;
const invalid = (message: string): never => {
  throw new Refusal("invalid", message);
};

function object(x: unknown, name = "The body"): Fields {
  return x && typeof x === "object" && !Array.isArray(x) ? (x as Fields) : invalid(`${name} must be an object`);
}

function optional<T>(f: Fields, name: string, type: "string" | "boolean"): T | undefined {
  const v = f[name];
  if (v === undefined || v === null) return undefined;
  return typeof v === type ? (v as T) : invalid(`"${name}" must be a ${type}`);
}

const text = (f: Fields, name: string) => optional<string>(f, name, "string");

/** Control and text-direction characters, which could hide or reorder what is shown */
const HIDDEN = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g;

/** One line without control characters, at most `LIMITS.text` long, without a block id at its end */
export function cleanLine(s: string): string {
  const one = s.replace(/\s+/g, " ").replace(HIDDEN, "").trim();
  return [...one.replace(/(?:^|\s)\^[A-Za-z0-9-]+$/, "")].slice(0, LIMITS.text).join("").trim();
}

/** Trimmed lines without empty ones, at most `LIMITS.note` characters */
export function cleanNote(s: string): string {
  return [...s]
    .slice(0, LIMITS.note)
    .join("")
    .split(/\r\n?|\n/)
    .map((l) => l.replace(HIDDEN, "").trim())
    .filter(Boolean)
    .join("\n");
}

export function readLinks(v: unknown): TaskLink[] {
  if (v === undefined || v === null) return [];
  if (!Array.isArray(v)) return invalid('"links" must be an array');
  if (v.length > LIMITS.links) return invalid("Too many links");
  return v.map((x) => {
    const { url, title } = object(x, "A link") as Partial<Record<keyof LinkInput, unknown>>;
    if (typeof url !== "string" || url.length > LIMITS.url || !/^(https?:\/\/|mid:)[^\s\u0000-\u001f]+$/i.test(url)) return invalid("A link needs an address with http, https or mid");
    if (title !== undefined && typeof title !== "string") return invalid('"title" of a link must be a string');
    const label = cleanLine((title ?? "").replace(/[[\]|]/g, " "));
    return { url: storedAddress(url, label !== ""), label: label || (/^mid:/i.test(url) ? "Mail" : url) };
  });
}

/** The address as the plugin writes it into a task line: as it is, unless a Markdown link cannot hold it */
function storedAddress(url: string, titled: boolean): string {
  const mail = /^mid:/i.test(url);
  // Without a title, a web address is written on its own if it can be
  if (!mail && !titled && /^[^\s,[\]<>]+$/.test(url)) return url;
  if ((mail ? /^(?:[^()<>]|\([^()<>]*\))+$/ : /^(?:[^()[\]]|\([^()[\]]*\))+$/).test(url)) return url;
  return url.replace(mail ? /[()<>]/g : /[()<>[\]]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
}

export interface Capture {
  text: string;
  /** `text` was sent as `title` */
  literal: boolean;
  note: string;
  list: string | null;
  links: TaskLink[];
}

export function readCapture(body: unknown): Capture {
  const f = object(body) as Fields & Partial<CaptureRequest>;
  const literal = typeof f.title === "string";
  if ((typeof f.text === "string") === literal) return invalid('Exactly one of "text" and "title" is needed');
  const t = cleanLine((text(f, "text") ?? text(f, "title"))!);
  const links = readLinks(f.links);
  if (!t && !links.length) return invalid("The capture has neither a title nor a link");
  return { text: t, literal, note: cleanNote(text(f, "note") ?? ""), list: text(f, "list") ?? null, links };
}

function day(f: Fields, name: string): string | undefined {
  const v = text(f, name);
  if (v === undefined) return undefined;
  const d = /^\d{4}-\d\d-\d\d$/.test(v) ? new Date(`${v}T12:00:00Z`) : null;
  return d && !Number.isNaN(d.getTime()) && d.toISOString().startsWith(v) ? v : invalid(`"${name}" must be a date (YYYY-MM-DD)`);
}

export interface NewTask extends Omit<NewTaskRequest, "links" | "tags"> {
  tags: string[];
  links: TaskLink[];
}

export function readNewTask(body: unknown): NewTask {
  const f = object(body);
  if ((typeof f.text === "string") === (typeof f.title === "string")) return invalid('Exactly one of "text" and "title" is needed');
  const words = cleanLine((text(f, "text") ?? text(f, "title"))!);
  if (!words) return invalid("The task has no title");
  const time = text(f, "time");
  if (time !== undefined && !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return invalid('"time" must be HH:mm');
  const tags = f.tags ?? [];
  if (!Array.isArray(tags) || tags.some((t) => typeof t !== "string" || !/^#?[^\s#]+$/.test(t))) return invalid('"tags" must be tag names');
  return {
    ...(typeof f.text === "string" ? { text: words } : { title: words }),
    typedOn: day(f, "typedOn"),
    list: text(f, "list"),
    date: day(f, "date"),
    startDate: day(f, "startDate"),
    deadline: day(f, "deadline"),
    time,
    repeat: text(f, "repeat"),
    important: optional<boolean>(f, "important", "boolean"),
    urgent: optional<boolean>(f, "urgent", "boolean"),
    note: cleanNote(text(f, "note") ?? ""),
    tags: (tags as string[]).map((t) => t.replace(/^#/, "")),
    links: readLinks(f.links),
  };
}

export function readOpen(body: unknown): OpenRequest {
  const f = object(body ?? {});
  const target = { task: text(f, "task"), list: text(f, "list"), section: text(f, "section") };
  return Object.values(target).filter((v) => v !== undefined).length > 1 ? invalid('Only one of "task", "list" and "section" is allowed') : target;
}

const KINDS: readonly AppKind[] = ["chrome", "thunderbird", "gnome", "other"];

export function readPairing(body: unknown): PairingRequest {
  const f = object(body);
  const app = object(f.app, '"app"');
  const name = [...cleanLine(text(app, "name") ?? "")].slice(0, 50).join("");
  if (!name) return invalid('"app.name" is missing');
  if (typeof f.code !== "string" || !/^\d{6}$/.test(f.code)) return invalid('"code" must be six digits');
  // Kinds of later clients are taken as "other"
  return { app: { name, kind: KINDS.includes(app.kind as AppKind) ? (app.kind as AppKind) : "other" }, code: f.code };
}
