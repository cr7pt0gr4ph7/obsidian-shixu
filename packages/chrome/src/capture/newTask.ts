// Turns what was selected on a page into the task to create
import type { NewTask } from "#chrome/backend/backend";
import type { FrameSelection } from "./readSelection";
import { linkToPassage } from "./textFragment";

/** What Quiet Tasks accepts; longer texts are cut, and a longer address goes into the note */
export const LIMITS = { text: 500, note: 10_000, url: 2_000 } as const;
/** A first line up to this length becomes the title as it is, a longer one is cut */
const TITLE = 120;

export interface Capture {
  page: { url: string; title: string };
  /** What Chrome's context menu gives: the selection without its line breaks. Works in every frame and in PDFs */
  menuText?: string;
  /** Read from the page; `main` for the page itself, not a frame in it */
  selection?: FrameSelection & { main: boolean };
}

const cutAt = (text: string, max: number) => {
  if (text.length <= max) return text;
  const head = text.slice(0, max - 1);
  const space = head.search(/\s\S*$/);
  return (space > max / 2 ? head.slice(0, space) : head).trimEnd() + "…";
};

/** Even out spaces and empty lines, which pages use for their layout */
const tidy = (text: string) =>
  text
    .replace(/\r\n?/g, "\n")
    .replace(/[^\S\n]+/g, " ")
    .replace(/ ?\n ?/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

/** The address without a user name and password in it; null for pages that only open in this browser */
function webAddress(url: string): string | null {
  if (!/^https?:/i.test(url) || !URL.canParse(url)) return null;
  const u = new URL(url);
  if (!u.username && !u.password) return url;
  u.username = u.password = "";
  return u.href;
}

// @tg: implements:: [[openspec:chrome-extension#Task from a page]]
export function toNewTask({ page, menuText, selection }: Capture): NewTask {
  const text = tidy(selection?.text || menuText || "");
  const url = webAddress(page.url);
  const pageTitle = tidy(page.title).replace(/\n/g, " ");
  const title = cutAt(text.split("\n")[0] || pageTitle || url || "", TITLE);
  const notes = text && text !== title ? [text] : [];

  const task: NewTask = { text: title };
  if (url) {
    const passage = selection?.main && selection.cut && text ? linkToPassage(url, selection.text, selection.cut) : url;
    const address = passage.length <= LIMITS.url ? passage : url;
    if (address.length <= LIMITS.url) task.link = { url: address, title: cutAt(pageTitle, LIMITS.text) || new URL(url).host };
    else notes.unshift(address);
  }
  if (notes.length) task.note = cutAt(notes.join("\n\n"), LIMITS.note);
  return task;
}
