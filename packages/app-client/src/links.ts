// Links to the mails and pages a task was captured from
import type { LinkInput } from "#app-client/contract";

/** A link that opens the mail with this `Message-ID` (with or without angle brackets), or null without an id */
export function mailLink(messageId: string, subject?: string): LinkInput | null {
  const id = messageId.trim().replace(/^<|>$/g, "");
  if (!id) return null;
  // `@` may stay as it is (RFC 2392); parentheses and quotes would end a Markdown link early
  const url = "mid:" + encodeURIComponent(id).replace(/%40/g, "@").replace(/[()'!*]/g, (c) => "%" + c.charCodeAt(0).toString(16).toUpperCase());
  return subject?.trim() ? { url, title: subject.trim() } : { url };
}

/** A link to a web page, or null for pages the plugin cannot link to (`chrome://`, `file://`, `about:`) */
export function pageLink(url: string, title?: string): LinkInput | null {
  if (!/^https?:\/\/\S+$/i.test(url)) return null;
  return title?.trim() ? { url, title: title.trim() } : { url };
}
