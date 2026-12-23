import type { TFolder } from "obsidian";
import { PathSuggest } from "./path";

/** Folder input in the settings page: suggests the vault's folders */
// @tg: implements:: [[openspec:settings#Folder settings]]
export class FolderSuggest extends PathSuggest<TFolder> {
  protected candidates(): TFolder[] {
    return this.app.vault.getAllFolders(true);
  }
}
