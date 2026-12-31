// The metadata of all notes, and which note a link leads to
import { Events } from "../events";
import { TFile, type TAbstractFile } from "./files";
import { parseMetadata, type CachedMetadata } from "./metadata";
import type { Vault } from "./vault";

export class MetadataCache extends Events {
  private caches = new Map<TFile, CachedMetadata>();
  /** How often each note was read, to drop a read that a later one overtook */
  private reads = new Map<TFile, number>();

  constructor(protected vault: Vault) {
    super();
    const isNote = (f: TAbstractFile): f is TFile => f instanceof TFile && f.extension === "md";
    const update = async (f: TAbstractFile) => {
      if (!isNote(f)) return;
      const text = await this.index(f);
      if (text !== null) this.trigger("changed", f, text, this.getFileCache(f));
    };
    vault.on("create", (f: TAbstractFile) => void update(f));
    vault.on("modify", (f: TAbstractFile) => void update(f));
    vault.on("delete", (f: TAbstractFile) => {
      if (!isNote(f)) return;
      const before = this.caches.get(f) ?? null;
      this.caches.delete(f);
      this.reads.delete(f);
      this.trigger("deleted", f, before);
    });
  }

  /** Reads all notes */
  async load() {
    await Promise.all(this.vault.getMarkdownFiles().map((f) => this.index(f)));
    this.trigger("resolved");
  }

  /** Reads a note again; null if it is gone or read anew by now */
  private async index(file: TFile): Promise<string | null> {
    let text: string;
    const read = (this.reads.get(file) ?? 0) + 1;
    this.reads.set(file, read);
    try {
      text = await this.vault.read(file);
    } catch {
      return null;
    }
    if (file.deleted || this.reads.get(file) !== read) return null;
    this.caches.set(file, parseMetadata(text));
    return text;
  }

  getFileCache(file: TFile): CachedMetadata | null {
    return this.caches.get(file) ?? null;
  }
  getCache(path: string): CachedMetadata | null {
    const file = this.vault.getFileByPath(path);
    return file && this.getFileCache(file);
  }

  /** The note a link leads to: a path from the root (with or without `.md`), else the name of a note, where the shortest path wins */
  getFirstLinkpathDest(linkpath: string, _sourcePath: string): TFile | null {
    const link = linkpath.trim().replace(/^\//, "").toLowerCase();
    if (!link) return null;
    const files = this.vault.getFiles();
    // A name with a dot need not have an extension: "Dr. Who" is a note
    for (const path of [link, `${link}.md`]) {
      const exact = files.find((f) => f.path.toLowerCase() === path);
      if (exact) return exact;
      const ending = files.filter((f) => f.path.toLowerCase().endsWith(`/${path}`));
      if (ending.length) return ending.sort((a, b) => a.path.length - b.path.length)[0];
    }
    return null;
  }

  /** The shortest link text that leads to the file: its name if no other file has it, else its path */
  fileToLinktext(file: TFile, _sourcePath: string, omitMdExtension = true): string {
    const name = file.name.toLowerCase();
    const isUnique = this.vault.getFiles().filter((f) => f.name.toLowerCase() === name).length <= 1;
    const text = isUnique ? file.name : file.path;
    return omitMdExtension ? text.replace(/\.md$/i, "") : text;
  }
}
