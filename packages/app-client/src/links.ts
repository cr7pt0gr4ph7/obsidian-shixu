// Links to the mails and pages a task was captured from
import type { LinkInput } from "#app-client/contract";

/** A link that opens the mail with this `Message-ID` (with or without angle brackets), or null without an id */
export function mailLink(messageId: string, subject?: string): LinkInput | null {
  const id = messageId.trim().replace(/^<|>$/g, "");
  if (!id) return null;
  return subject?.trim() ? { url: `mid:${midPath(id)}`, title: subject.trim() } : { url: `mid:${midPath(id)}` };
}

const PAIRED_PARENTHESES = /^(?:[^()]|\([^()]*\))*$/;
const PAIRED_BRACKETS = /^(?:[^[\]]|\[[^[\]]*\])*$/;

/**
 * The id as it is, if a Markdown link can hold it. Thunderbird 153 ESR looks up just what the link says and finds no
 * encoded id; later versions decode it, and look up the original if that finds nothing. So an id is encoded only if it
 * would break the link, and then with its `%`, as it has to be decoded.
 */
function midPath(id: string): string {
  let breaking = "\\s<>\\\\\\x00-\\x1f\\x7f-\\u{10ffff}";
  if (!PAIRED_PARENTHESES.test(id)) breaking += "()";
  if (!PAIRED_BRACKETS.test(id)) breaking += "[\\]";
  if (!new RegExp(`[${breaking}]`, "u").test(id)) return id;
  return id.replace(new RegExp(`[%${breaking}]+`, "gu"), (c) => encodeURIComponent(c).replace(/\(/g, "%28").replace(/\)/g, "%29"));
}

/** A link to a web page, or null for pages the plugin cannot link to (`chrome://`, `file://`, `about:`) */
export function pageLink(url: string, title?: string): LinkInput | null {
  if (!/^https?:\/\/\S+$/i.test(url)) return null;
  return title?.trim() ? { url, title: title.trim() } : { url };
}
