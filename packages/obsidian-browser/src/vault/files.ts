// The files and folders the vault lists
import { nameOf, splitName } from "./path";
import type { FileStat } from "./storage";
import type { Vault } from "./vault";

export class TAbstractFile {
  path = "";
  name = "";
  parent: TFolder | null = null;
  vault!: Vault;
  deleted = false;

  setPath(path: string) {
    this.path = path;
    this.name = nameOf(path);
  }
}

export class TFile extends TAbstractFile {
  basename = "";
  extension = "";
  stat: FileStat = { ctime: 0, mtime: 0, size: 0 };

  setPath(path: string) {
    super.setPath(path);
    [this.basename, this.extension] = splitName(this.name);
  }
}

export class TFolder extends TAbstractFile {
  children: TAbstractFile[] = [];

  isRoot(): boolean {
    return this.path === "/";
  }
}
