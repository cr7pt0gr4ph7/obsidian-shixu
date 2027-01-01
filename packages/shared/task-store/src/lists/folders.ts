// The folders and names of list files
import { TFolder, Vault } from "obsidian";
import { lastSegment } from "@quiet-tasks/utilities/paths";

/** The vault root is written as "/" in settings (the path of the root folder in Obsidian) */
export const ROOT_FOLDER = "/";

export function isRootFolder(folder: string): boolean {
  return folder === ROOT_FOLDER || folder === "";
}

/** Whether a path lies within (or is) the given folder; the root contains everything */
export function isInFolder(path: string, folder: string): boolean {
  return isRootFolder(folder) || path === folder || path.startsWith(folder + "/");
}

/** Get a folder by path; the root uses getRoot(); returns null if it doesn't exist */
export function getFolder(vault: Vault, folder: string): TFolder | null {
  if (isRootFolder(folder)) return vault.getRoot();
  const f = vault.getAbstractFileByPath(folder);
  return f instanceof TFolder ? f : null;
}

/** Level-1 heading in a list file: the last segment of the list name (without the subfolder path) */
export function listTitle(name: string): string {
  return lastSegment(name);
}

/** A typed list or template name made fit for a file path: `/` separates folders, other characters files can't have become `_` */
// @tg: [[constraints#Portable file names]]
export function cleanListName(input: string): string | null {
  const clean = (seg: string) => seg.trim().replace(/[\\/:*?"<>|]/g, "_");
  const segments = input.split("/").map(clean).filter((seg) => seg && seg !== "." && seg !== "..");
  return segments.length ? segments.join("/") : null;
}

/** A typed name of a single folder made fit for a file path. `/` becomes `_` too, and so do dots at the start: Obsidian hides such folders */
// @tg: [[constraints#Portable file names]]
export function cleanFolderName(input: string): string | null {
  const name = cleanListName(input.replace(/\//g, "_"));
  return name && name.replace(/^\.+/, "_");
}
