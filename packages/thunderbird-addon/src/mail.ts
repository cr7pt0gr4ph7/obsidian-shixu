// Turns a mail and the text selected in it into a new task. Mail text is untrusted: it is cleaned here, stays plain
// text, and is never inserted as HTML.
import { LIMITS, mailLink, type CaptureRequest, type LinkInput } from "@quiet-tasks/app-client";

export interface Mail {
  subject: string;
  /** The Message-ID without its angle brackets */
  headerMessageId: string;
  /** Opened from a file, so it is in none of Thunderbird's folders */
  external: boolean;
}

/** Longer titles are cut at a word; the whole text is then in the note */
export const MAX_TITLE = 120;

// Control characters except tab and line feed, zero-width characters, soft hyphens and marks that change the text's direction
const INVISIBLE = /[\u0000-\u0008\u000b-\u001f\u007f-\u009f\u00ad\u200b\u200e\u200f\u202a-\u202e\u2060\u2066-\u2069\ufeff]/g;

function cleanLines(text: string): string[] {
  const lines = text
    .replace(/\r\n?/g, "\n")
    .replace(INVISIBLE, "")
    .split("\n")
    .map((line) => line.replace(/\u00a0/g, " ").trimEnd());
  while (lines.length && !lines[0].trim()) lines.shift();
  while (lines.length && !lines[lines.length - 1].trim()) lines.pop();
  return lines;
}

/** Cut to `max` characters with an ellipsis, without splitting a character in two */
function cut(text: string, max: number): string {
  const chars = [...text];
  return chars.length <= max ? text : chars.slice(0, max - 1).join("").trimEnd() + "…";
}

function shorten(text: string): string {
  const title = cut(text, MAX_TITLE);
  if (title === text) return text;
  const space = title.lastIndexOf(" ");
  return space > MAX_TITLE / 2 ? title.slice(0, space) + "…" : title;
}

const oneLine = (text: string) => cleanLines(text).join(" ").replace(/\s+/g, " ").trim();

/** The link back to the mail, or null if Thunderbird could not find it again */
// @tg: implements:: [[openspec:thunderbird-extension#Link back to the mail]]
function linkTo(mail: Mail, title: string): LinkInput | null {
  // Thunderbird makes up an id that starts with "md5:" for a mail without one
  return mail.external || mail.headerMessageId.startsWith("md5:") ? null : mailLink(mail.headerMessageId, title);
}

/**
 * The new task for a mail: the first selected line is the title, and the note holds the selection if the title doesn't
 * show all of it. Without a selection the title is the subject.
 */
// @tg: implements:: [[openspec:thunderbird-extension#Title and note]]
export function taskFromMail(mail: Mail, selection: string, noSubject: string): CaptureRequest {
  const subject = oneLine(mail.subject) || noSubject;
  const lines = cleanLines(selection);
  const first = lines.length ? oneLine(lines[0]) : subject;
  const title = shorten(first);
  const link = linkTo(mail, shorten(subject));
  return {
    title,
    note: lines.length > 1 || title !== first ? cut(lines.join("\n") || subject, LIMITS.note) : "",
    links: link ? [link] : [],
  };
}
