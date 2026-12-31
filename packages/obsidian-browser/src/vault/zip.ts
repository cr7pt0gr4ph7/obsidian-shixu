// The files of a vault as a ZIP file. It reads any `VaultStorage`. A page should load this module only when it is used: it
// brings the library that packs the files, and nothing else of this package needs that
import { zipSync, type Zippable } from "fflate";
import { isHidden } from "./path";
import type { VaultStorage } from "./storage";

/** The dates that a ZIP file can hold */
const [EARLIEST, LATEST] = [new Date(1980, 0, 2).getTime(), new Date(2099, 11, 30).getTime()];

/**
 * The files in their folders, as they are now. Hidden files and folders are left out, such as `.obsidian` and the trash:
 * unpacked into another vault, they would replace its settings
 */
// @tg: implements:: [[decisions#Demo exports the visible files as ZIP]]
export async function zipVault(storage: VaultStorage): Promise<Uint8Array<ArrayBuffer>> {
  const files: Zippable = {};
  const add = async (folder: string) => {
    for (const entry of await storage.list(folder)) {
      if (isHidden(entry.path)) continue;
      if (entry.type === "folder") await add(entry.path);
      else files[entry.path] = [await storage.read(entry.path), { mtime: Math.min(Math.max(entry.mtime, EARLIEST), LATEST) }];
    }
  };
  await add("/");
  return zipSync(files) as Uint8Array<ArrayBuffer>;
}
