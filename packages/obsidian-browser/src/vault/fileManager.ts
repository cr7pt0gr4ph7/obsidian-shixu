// Changes of files as the user makes them: renaming with the links to the note, and deleting to the trash
import type { App } from "../workspace/app";
import { TFile, type TAbstractFile } from "./files";

export class FileManager {
  constructor(protected app: Pick<App, "vault" | "metadataCache">) {}

  /** Whether links follow a renamed note. Obsidian asks if its setting was never touched; here they follow */
  protected get followsLinks(): boolean {
    return this.app.vault.getConfig?.("alwaysUpdateLinks") !== false;
  }

  async renameFile(file: TAbstractFile, newPath: string) {
    const { vault, metadataCache } = this.app;
    // Which links lead to the note can only be told before it moves
    const links = new Map<TFile, Set<string>>();
    if (this.followsLinks && file instanceof TFile) {
      for (const note of vault.getMarkdownFiles()) {
        const targets = new Set((metadataCache.getFileCache(note)?.links ?? []).map(({ link }) => link.split("#")[0]));
        for (const t of targets) if (metadataCache.getFirstLinkpathDest(t, note.path) !== file) targets.delete(t);
        if (targets.size) links.set(note, targets);
      }
    }
    await vault.rename(file, newPath);
    for (const [note, targets] of links) {
      await vault.process(note, (text) =>
        text.replace(/\[\[([^\][|#]+)(?=[\]|#])/g, (whole, target: string) => {
          if (!targets.has(target)) return whole;
          const renamed = file as TFile;
          return `[[${target.includes("/") ? renamed.path.replace(/\.md$/i, "") : metadataCache.fileToLinktext(renamed, note.path)}`;
        })
      );
    }
  }

  async trashFile(file: TAbstractFile) {
    await this.app.vault.trash(file, true);
  }
}
