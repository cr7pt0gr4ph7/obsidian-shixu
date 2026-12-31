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

  // @tg: implements:: [[decisions#Links follow a renamed note in every form]]
  async renameFile(file: TAbstractFile, newPath: string) {
    const { vault, metadataCache } = this.app;
    const oldPath = file.path;
    const left: string[] = [];
    // Which links lead to the note can only be told before it moves
    const links = new Map<TFile, { wiki: Set<string>; markdown: Set<string> }>();
    const canvases: TFile[] = [];
    /** Notes with links that could mean another note of the same name */
    const unclear = new Set<TFile>();
    const isUniqueName = vault.getFiles().filter((f) => f.name.toLowerCase() === file.name.toLowerCase()).length <= 1;
    /** Where a Markdown link leads now */
    const isTo = (path: string, note: string) => {
      const exact = placesOf(path, note).find((p) => vault.getFileByPath(p));
      return exact ? exact === oldPath : isUniqueName && !path.includes("/") && path.toLowerCase() === file.name.toLowerCase();
    };
    if (this.followsLinks && file instanceof TFile) {
      const name = file.basename.toLowerCase();
      const canName = (text: string) => {
        // Without the marks that quotes need in YAML
        const t = text.toLowerCase().replace(/''/g, "'").replace(/\\"/g, '"');
        return t.includes(name) || t.includes(encodeURI(name)) || t.includes("%");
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
          if (note !== file && !canName(text)) return;
          const found = { wiki: new Set<string>(), markdown: new Set<string>() };
          changeLinks(text, {
            wiki: (target) => {
              if (metadataCache.isAmbiguous(target, note.path)) {
                // It may mean this note or another one of its name. The user is told instead
                const end = `/${withoutExtension(target).toLowerCase()}`;
                if (`/${withoutExtension(oldPath)}`.toLowerCase().endsWith(end)) unclear.add(note);
              } else if (metadataCache.getFirstLinkpathDest(target, note.path) === file) found.wiki.add(target);
              return null;
            },
            markdown: (path) => (isTo(path, note.path) && found.markdown.add(path), null),
          });
          if (found.wiki.size || found.markdown.size) links.set(note, found);
        })
      );
    }
    await vault.rename(file, newPath);
    if (!(file instanceof TFile) || !this.followsLinks) return;

    const change = async (note: TFile, by: (text: string) => string) => {
      try {
        let isChanged = false;
        await vault.process(note, (text) => {
          const next = by(text);
          isChanged = next !== text;
          return next;
        });
        // Whoever remembers the text from before, e.g. to undo a step, would bring back the old links
        if (isChanged && note !== file) vault.trigger("outside", note.path);
      } catch {
        left.push(note.path);
      }
    };
    for (const [note, { wiki, markdown }] of links) {
      const place = note === file ? oldPath : note.path;
      const changes: LinkChanges = {
        wiki: (target) => (wiki.has(target) ? (target.includes("/") ? withoutExtension(file.path) : metadataCache.fileToLinktext(file, note.path)) : null),
        markdown: (path) => {
          if (!markdown.has(path)) return null;
          if (path.startsWith("/")) return `/${file.path}`;
          // Named from the note's own folder, else from the root
          return placesOf(path, place)[0] === oldPath ? relativePath(parentPath(note.path), file.path) : path.includes("/") ? file.path : file.name;
        },
      };
      await change(note, (text) => changeLinks(text, changes));
    }
    // Its own links to other files are named from its folder
    const [from, to] = [parentPath(oldPath), parentPath(file.path)];
    if (from !== to && file.extension === "md") {
      await change(file, (text) =>
        changeLinks(text, {
          wiki: () => null,
          markdown: (path) => {
            const near = path.startsWith("/") ? undefined : placesOf(path, oldPath)[0];
            const target = near && vault.getAbstractFileByPath(near);
            return target && target !== file && pathOfLink(path) ? relativePath(to, near) : null;
          },
        })
      );
    }
    const named = (path: string) => JSON.stringify(path);
    for (const canvas of canvases) {
      await change(canvas, (text) => text.replace(/("file"\s*:\s*)("(?:[^"\\]|\\.)*")/g, (whole, key: string, value: string) => (value === named(oldPath) ? key + named(file.path) : whole)));
    }
    for (const note of unclear) if (!left.includes(note.path)) left.push(note.path);
    if (left.length) this.onLinksLeft(left);
  }

  async trashFile(file: TAbstractFile) {
    await this.app.vault.trash(file, true);
  }
}
