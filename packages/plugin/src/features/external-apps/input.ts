// Checking and cleaning what an app sends in the body of a request
import { LIMITS, type AppKind, type OpenRequest, type PairingRequest } from "@quiet-tasks/app-client";
import { Refusal } from "@quiet-tasks/app-client/refusal";
import { cleanLinkNote, cleanLinkText } from "#obsidian-plugin/features/obsidian-links/uri";
import { parseDate, fmtDate } from "@quiet-tasks/utilities/dates";
import { linkTo } from "@quiet-tasks/task-parser/text/links";
import { isValidTag } from "@quiet-tasks/task-parser/text/tags";
import type { AddTaskDefaults } from "@quiet-tasks/task-store/store";

type Fields = Record<string, unknown>;
const invalid = (message: string): never => {
  throw new Refusal("invalid", message);
};

function object(x: unknown, name = "The body"): Fields {
  return x && typeof x === "object" && !Array.isArray(x) ? (x as Fields) : invalid(`${name} must be an object`);
}

function text(f: Fields, name: string): string | undefined {
  const v = f[name];
  if (v === undefined || v === null) return undefined;
  return typeof v === "string" ? v : invalid(`"${name}" must be a string`);
}

function flag(f: Fields, name: string): boolean | undefined {
  const v = f[name];
  if (v === undefined || v === null) return undefined;
  return typeof v === "boolean" ? v : invalid(`"${name}" must be a boolean`);
}

/** Control characters and those that change the direction of text, which could hide or reorder what is shown */
const HIDDEN = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g;
/** Half of a character that was cut apart */
const HALF = /[\ud800-\udbff]$/;

/** Text as one line, cleaned like the text of `obsidian://` links */
// @tg: implements:: [[openspec:external-apps#Text and links from apps]]
export function cleanLine(s: string): string {
  return cleanLinkText(s.replace(/\s+/g, " ").replace(HIDDEN, "")).replace(HALF, "");
}

/** The lines of a note, trimmed and without empty ones */
// @tg: implements:: [[openspec:external-apps#Text and links from apps]]
export function cleanNote(s: string | undefined): string[] {
  return cleanLinkNote((s ?? "").slice(0, LIMITS.note).replace(HALF, "").replace(HIDDEN, ""));
}

/** The links of a request as links of a task, each once */
// @tg: implements:: [[openspec:external-apps#Text and links from apps]]
function readLinks(v: unknown): string[] {
  if (v === undefined || v === null) return [];
  if (!Array.isArray(v)) return invalid('"links" must be an array');
  if (v.length > LIMITS.links) return invalid("Too many links");
  const targets = v.map((x) => {
    const f = object(x, "A link");
    const url = text(f, "url");
    if (url === undefined || url.length > LIMITS.url || !/^(?:https?:\/\/|mid:)[^\s\u0000-\u001f]+$/i.test(url)) return invalid("A link needs an address with http, https or mid");
    const label = cleanLine((text(f, "title") ?? "").replace(/[[\]|]/g, " "));
    return linkTo(url, label || (/^mid:/i.test(url) ? "Mail" : url));
  });
  return [...new Set(targets)];
}

/** Exactly one of `text` and `title`, cleaned */
function readTitle(f: Fields): { text: string; literal: boolean } {
  const [typed, title] = [text(f, "text"), text(f, "title")];
  if ((typed === undefined) === (title === undefined)) return invalid('Exactly one of "text" and "title" is needed');
  return { text: cleanLine((typed ?? title)!), literal: typed === undefined };
}

export interface Capture {
  text: string;
  /** `text` is a title that is not read as quick add */
  literal: boolean;
  note: string[];
  list: string | null;
  /** As links of a task */
  links: string[];
}

export function readCapture(body: unknown): Capture {
  const f = object(body);
  const title = readTitle(f);
  const links = readLinks(f.links);
  if (!title.text && !links.length) return invalid("The capture has neither a title nor a link");
  return { ...title, note: cleanNote(text(f, "note")), list: text(f, "list") ?? null, links };
}

function day(f: Fields, name: string): string | undefined {
  const v = text(f, name);
  if (v === undefined) return undefined;
  const d = /^\d{4}-\d\d-\d\d$/.test(v) ? parseDate(v) : null;
  return d && fmtDate(d) === v ? v : invalid(`"${name}" must be a date (YYYY-MM-DD)`);
}

export interface NewTask {
  text: string;
  literal: boolean;
  list: string | null;
  defaults: AddTaskDefaults;
}

export function readNewTask(body: unknown): NewTask {
  const f = object(body);
  const title = readTitle(f);
  if (!title.text) return invalid("The task has no title");
  const time = text(f, "time");
  if (time !== undefined && !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)) return invalid('"time" must be HH:mm');
  const raw = f.tags ?? [];
  if (!Array.isArray(raw)) return invalid('"tags" must be an array');
  const tags = raw.map((t) => (typeof t === "string" ? t.replace(/^#/, "") : ""));
  if (!tags.every(isValidTag)) return invalid('"tags" must be tag names');
  const note = cleanNote(text(f, "note"));
  const links = readLinks(f.links);
  return {
    ...title,
    list: text(f, "list") ?? null,
    defaults: {
      typedOn: day(f, "typedOn"),
      due: day(f, "date"),
      startDate: day(f, "startDate"),
      deadline: day(f, "deadline"),
      time,
      repeat: cleanLine(text(f, "repeat") ?? "") || undefined,
      important: flag(f, "important"),
      urgent: flag(f, "urgent"),
      tags,
      note: note.length ? note : undefined,
      links: links.map((target) => ({ type: "link", target })),
    },
  };
}

export function readOpen(body: unknown): OpenRequest {
  const f = object(body ?? {});
  const target = { task: text(f, "task"), list: text(f, "list"), section: text(f, "section") };
  return Object.values(target).filter((v) => v !== undefined).length > 1 ? invalid('Only one of "task", "list" and "section" is allowed') : target;
}

const KINDS: readonly AppKind[] = ["chrome", "thunderbird", "gnome", "other"];
const NAME_LENGTH = 50;

export function readPairing(body: unknown): PairingRequest {
  const f = object(body);
  const app = object(f.app, '"app"');
  const name = cleanLine(text(app, "name") ?? "").slice(0, NAME_LENGTH).replace(HALF, "").trim();
  if (!name) return invalid('"app.name" is missing');
  const code = text(f, "code");
  if (code === undefined || !/^\d{6}$/.test(code)) return invalid('"code" must be six digits');
  // Kinds of later apps are taken as "other"
  return { app: { name, kind: KINDS.find((k) => k === app.kind) ?? "other" }, code };
}
