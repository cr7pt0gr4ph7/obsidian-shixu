// Links to the mails and pages a task was captured from
import type { LinkInput } from "#app-client/contract";

/** A link that opens the mail with this `Message-ID` (with or without angle brackets), or null without an id */
export function mailLink(messageId: string, subject?: string): LinkInput | null {
  const id = messageId.trim().replace(/^<|>$/g, "");
  if (!id) return null;
  // Thunderbird 153 ESR looks up the id as it is in the link, later versions decode it. So only what would break the
  // link in Markdown is encoded, and `%`, which would be decoded
  const url = "mid:" + id.replace(/[^\x21-\x7e]+|[%()<>[\]\\]/gu, (c) => (/[()]/.test(c) ? (c === "(" ? "%28" : "%29") : encodeURIComponent(c)));
  return subject?.trim() ? { url, title: subject.trim() } : { url };
}

/** A link to a web page, or null for pages the plugin cannot link to (`chrome://`, `file://`, `about:`) */
export function pageLink(url: string, title?: string): LinkInput | null {
  if (!/^https?:\/\/\S+$/i.test(url)) return null;
  return title?.trim() ? { url, title: title.trim() } : { url };
}
