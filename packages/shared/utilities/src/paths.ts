// Parts of vault paths, whose folders are separated by `/`

/** The folder a path is in, without a slash at its end; "" for the vault root */
export function parentFolder(path: string): string {
  return path.slice(0, Math.max(0, path.lastIndexOf("/")));
}

/** The last part of a path: a file name with its extension, or the last segment of a nested name */
export function lastSegment(path: string): string {
  return path.slice(path.lastIndexOf("/") + 1);
}

/** The name of the note at a path: its last part without `.md` */
export function noteName(path: string): string {
  return lastSegment(path).replace(/\.md$/i, "");
}
