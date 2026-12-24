// Turns what was selected on a page into the task to create
import type { NewTask } from "#chrome-extension/backend/backend";
import { LIMITS, pageLink } from "@quiet-tasks/app-client";
import { cutAtWord, MAX_TITLE, oneLine, withoutHidden } from "@quiet-tasks/webextension-client/text";
import type { FrameSelection } from "./readSelection";
import { linkToPassage } from "./textFragment";

export interface Capture {
  page: { url: string; title: string };
  /** What Chrome's context menu gives: the selection without its line breaks. Works in every frame and in PDFs */
  menuText?: string;
  /** Read from the page; `main` for the page itself, not a frame in it */
  selection?: FrameSelection & { main: boolean };
}

/** Take out hidden characters, and even out spaces and empty lines, which pages use for their layout */
const tidy = (text: string) =>
  withoutHidden(text.replace(/[\v\f]/g, " "))
    .replace(/[^\S\n]+/g, " ")
    .replace(/ ?\n ?/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

/** The address without a user name and password in it; null for pages that only open in this browser */
function webAddress(url: string): string | null {
  if (!pageLink(url)) return null;
  const u = new URL(url);
  if (!u.username && !u.password) return url;
  u.username = u.password = "";
  return u.href;
}

// @tg: implements:: [[openspec:chrome-extension#Task from a page]]
export function toNewTask({ page, menuText, selection }: Capture): NewTask {
  const text = tidy(selection?.text || menuText || "");
  const url = webAddress(page.url);
  const pageTitle = oneLine(page.title);
  const title = cutAtWord(text.split("\n")[0] || pageTitle || url || "", MAX_TITLE);
  const notes = text && text !== title ? [text] : [];

  const task: NewTask = { text: title };
  if (url) {
    const passage = selection?.main && selection.cut && text ? linkToPassage(url, selection.text, selection.cut) : url;
    const address = passage.length <= LIMITS.url ? passage : url;
    // The plugin refuses a longer one
    if (address.length <= LIMITS.url) task.link = { url: address, title: cutAtWord(pageTitle, LIMITS.text) || new URL(url).host };
    else notes.unshift(address);
  }
  if (notes.length) task.note = cutAtWord(notes.join("\n\n"), LIMITS.note);
  return task;
}
