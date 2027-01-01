// Changes of files as the user makes them: renaming with the links to the note, and deleting to the trash
import type { App } from "../workspace/app";
import { TFile, type TAbstractFile } from "./files";
import { changeLinks, pathOfLink, placesOf, relativePath, type LinkChanges } from "./links";
import { parentPath } from "./path";

const withoutExtension = (path: string) => path.replace(/\.md$/i, "");

export class FileManager {
  constructor(protected app: Pick<App, "vault" | "metadataCache">) {}

  /** Whether links follow a renamed note. Obsidian asks if its setting was never touched; here they follow */
  protected get followsLinks(): boolean {
    return this.app.vault.getConfig?.("alwaysUpdateLinks") !== false;
  }

  /** Called with the files whose links to a renamed file could not be changed, e.g. because they can't be written */
  onLinksLeft: (paths: string[]) => void = (paths) => console.warn("Links could not be changed in:", paths);

  /** Renames a file or folder; links to it, or to the files in it, follow */
  // @tg: implements:: [[decisions#Links follow a renamed note in every form]]
  async renameFile(file: TAbstractFile, newPath: string) {
    const { vault, metadataCache } = this.app;
    const left: string[] = [];
    /** The files that get another path, with their old one: the file itself, or all in the folder */
    const moved = new Map<TFile, string>();
    if (this.followsLinks) {
      for (const f of vault.getFiles()) if (f === file || f.path.startsWith(`${file.path}/`)) moved.set(f, f.path);
    }
    const byOldPath = new Map([...moved].map(([f, path]) => [path, f]));
    // Which links lead to the moved files can only be told before they move
    const links = new Map<TFile, { wiki: Map<string, TFile>; markdown: Map<string, TFile> }>();
    const canvases: TFile[] = [];
    /** Notes with links that could mean another note of the same name */
    const unclear = new Set<TFile>();
    if (moved.size) {
      const count = new Map<string, number>();
      for (const f of vault.getFiles()) count.set(f.name.toLowerCase(), (count.get(f.name.toLowerCase()) ?? 0) + 1);
      /** The moved files that no other file shares its name with */
      const byUniqueName = new Map([...moved.keys()].map((f) => [f.name.toLowerCase(), f] as const).filter(([name]) => count.get(name) === 1));
      /** The moved file a Markdown link leads to now */
      const movedTarget = (path: string, note: string): TFile | undefined => {
        const exact = placesOf(path, note).find((p) => vault.getFileByPath(p));
        if (exact) return byOldPath.get(exact);
        return path.includes("/") ? undefined : byUniqueName.get(path.toLowerCase());
      };
      const names = [...new Set([...moved.keys()].map((f) => f.basename.toLowerCase()))].flatMap((name) => [name, encodeURI(name)]);
      const canName = (text: string) => {
        // Without the marks that quotes need in YAML
        const t = text.toLowerCase().replace(/''/g, "'").replace(/\\"/g, '"');
        return t.includes("%") || names.some((name) => t.includes(name));
      };
      await Promise.all(
        vault.getFiles().map(async (note) => {
          if (note.extension === "canvas") return void canvases.push(note);
          if (note.extension !== "md") return;
          let text: string;
          try {
            text = await vault.read(note);
          } catch {
            if (!note.deleted) left.push(note.path);
            return;
          }
          if (!moved.has(note) && !canName(text)) return;
          const found = { wiki: new Map<string, TFile>(), markdown: new Map<string, TFile>() };
          changeLinks(text, {
            wiki: (target) => {
              if (metadataCache.isAmbiguous(target, note.path)) {
                // It may mean a moved note or another one of its name. The user is told instead
                const end = `/${withoutExtension(target).toLowerCase()}`;
                if ([...moved.values()].some((path) => `/${withoutExtension(path)}`.toLowerCase().endsWith(end))) unclear.add(note);
                return null;
              }
              const to = metadataCache.getFirstLinkpathDest(target, note.path);
              if (to && moved.has(to)) found.wiki.set(target, to);
              return null;
            },
            markdown: (path) => {
              const to = movedTarget(path, note.path);
              if (to) found.markdown.set(path, to);
              return null;
            },
          });
          if (found.wiki.size || found.markdown.size) links.set(note, found);
        })
      );
    }
    await vault.rename(file, newPath);
    if (!moved.size) return;

    const change = async (note: TFile, by: (text: string) => string) => {
      try {
        let isChanged = false;
        await vault.process(note, (text) => {
          const next = by(text);
          isChanged = next !== text;
          return next;
        });
        // Whoever remembers the text from before, e.g. to undo a step, would bring back the old links
        if (isChanged && !moved.has(note)) vault.trigger("outside", note.path);
      } catch {
        left.push(note.path);
      }
    };
    for (const [note, { wiki, markdown }] of links) {
      const place = moved.get(note) ?? note.path;
      const changes: LinkChanges = {
        wiki: (target) => {
          const to = wiki.get(target);
          return to ? (target.includes("/") ? withoutExtension(to.path) : metadataCache.fileToLinktext(to, note.path)) : null;
        },
        markdown: (path) => {
          const to = markdown.get(path);
          if (!to) return null;
          if (path.startsWith("/")) return `/${to.path}`;
          // Named from the note's own folder, else from the root
          return placesOf(path, place)[0] === moved.get(to) ? relativePath(parentPath(note.path), to.path) : path.includes("/") ? to.path : to.name;
        },
      };
      await change(note, (text) => changeLinks(text, changes));
    }
    // The links of the moved notes to other files are named from their folder
    for (const [note, oldPath] of moved) {
      const [from, to] = [parentPath(oldPath), parentPath(note.path)];
      if (from === to || note.extension !== "md") continue;
      await change(note, (text) =>
        changeLinks(text, {
          wiki: () => null,
          markdown: (path) => {
            const near = path.startsWith("/") ? undefined : placesOf(path, oldPath)[0];
            const target = near && vault.getAbstractFileByPath(near);
            return target && !(target instanceof TFile && moved.has(target)) && pathOfLink(path) ? relativePath(to, near) : null;
          },
        })
      );
    }
    const canvasPaths = new Map([...moved].map(([f, oldPath]) => [JSON.stringify(oldPath), JSON.stringify(f.path)]));
    for (const canvas of canvases) {
      await change(canvas, (text) => text.replace(/("file"\s*:\s*)("(?:[^"\\]|\\.)*")/g, (whole, key: string, value: string) => (canvasPaths.has(value) ? key + canvasPaths.get(value) : whole)));
    }
    for (const note of unclear) if (!left.includes(note.path)) left.push(note.path);
    if (left.length) this.onLinksLeft(left);
  }

  async trashFile(file: TAbstractFile) {
    await this.app.vault.trash(file, true);
  }
}
