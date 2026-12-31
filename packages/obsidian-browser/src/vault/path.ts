// Paths as the vault spells them: names joined with `/`, the root is "/"

export function parentPath(path: string): string {
  const i = path.lastIndexOf("/");
  return i < 0 ? "/" : path.slice(0, i);
}

export function nameOf(path: string): string {
  return path === "/" ? "" : path.slice(path.lastIndexOf("/") + 1);
}

export function join(folder: string, name: string): string {
  return folder === "/" ? name : `${folder}/${name}`;
}

/** "Note.md" → ["Note", "md"] */
export function splitName(name: string): [basename: string, extension: string] {
  const i = name.lastIndexOf(".");
  return i > 0 ? [name.slice(0, i), name.slice(i + 1).toLowerCase()] : [name, ""];
}

/**
 * Whether a path is in a hidden folder or is one, i.e. a name in it starts with a dot. The vault doesn't know those files,
 * among them its own settings; they are read and written through the adapter
 */
export function isHidden(path: string): boolean {
  return /(^|\/)\./.test(path);
}

export function isInside(path: string, folder: string): boolean {
  return folder === "/" || path.startsWith(`${folder}/`);
}
