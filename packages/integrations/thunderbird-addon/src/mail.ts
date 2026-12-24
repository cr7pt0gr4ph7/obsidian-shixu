// Turns a mail and the text selected in it into a new task. Mail text is untrusted: it is cleaned here, stays plain
// text, and is never inserted as HTML.
import { LIMITS, mailLink, type CaptureRequest, type LinkInput } from "@quiet-tasks/app-client";
import { cut, cutAtWord, MAX_TITLE, oneLine, withoutHidden } from "@quiet-tasks/webextension-client/text";

export interface Mail {
  subject: string;
  /** The Message-ID without its angle brackets */
  headerMessageId: string;
  /** Opened from a file, so it is in none of Thunderbird's folders */
  external: boolean;
}

/** The lines without hidden characters, and without empty ones at both ends. Indentation stays, as mails use it for lists */
function cleanLines(text: string): string[] {
  const lines = withoutHidden(text)
    .split("\n")
    .map((line) => line.replace(/\u00a0/g, " ").trimEnd());
  while (lines.length && !lines[0].trim()) lines.shift();
  while (lines.length && !lines[lines.length - 1].trim()) lines.pop();
  return lines;
}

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
  const title = cutAtWord(first, MAX_TITLE);
  const link = linkTo(mail, cutAtWord(subject, MAX_TITLE));
  return {
    title,
    note: lines.length > 1 || title !== first ? cut(lines.join("\n") || subject, LIMITS.note) : "",
    links: link ? [link] : [],
  };
}
