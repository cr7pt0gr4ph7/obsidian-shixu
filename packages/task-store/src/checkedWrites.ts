// Writes that replace a whole file by a text made from an earlier one, e.g. an undo step. Obsidian's `modify` writes over
// whatever the file holds by then. The vault of packages/obsidian-browser can also check, if its host asks for it, that the file still has the
// text the new one was made from, which matters where other programs write the same files
import type { TFile, Vault } from "obsidian";

interface CheckingVault {
  checksWrites: true;
  /** Fails with the code `changed`, and leaves the file alone, if it holds another text than `before` */
  replaceText(file: TFile, before: string, text: string): Promise<void>;
}

const checking = (vault: Vault) => ((vault as Partial<CheckingVault>).checksWrites ? (vault as unknown as CheckingVault) : null);

/** Whether `replaceText` checks the file, and `replaceTexts` writes all files or none */
export const checksWrites = (vault: Vault) => checking(vault) !== null;

/** Whether a write failed because the file has another text by now, and which file it was */
export function changedFile(err: unknown): string | null {
  const { code, path } = (err ?? {}) as { code?: unknown; path?: unknown };
  return code === "changed" && typeof path === "string" ? path : null;
}

/** Write `text`, which was made from `before`. In Obsidian the same as `vault.modify` */
// @tg: implements:: [[decisions#Text replaces only the text it came from]]
export async function replaceText(vault: Vault, file: TFile, before: string, text: string): Promise<void> {
  const own = checking(vault);
  if (own) await own.replaceText(file, before, text);
  else await vault.modify(file, text);
}

/**
 * Replace the texts of several files that belong together. Nothing is written if one of them has changed, and if a later
 * one can't be written, the earlier ones get their text back. Only for a vault that checks its writes
 */
// @tg: implements:: [[decisions#Text replaces only the text it came from]]
export async function replaceTexts(vault: Vault, changes: { file: TFile; before: string; text: string }[]): Promise<void> {
  for (const { file, before } of changes) {
    if ((await vault.read(file)) !== before) throw Object.assign(new Error(`${file.path} has changed`), { code: "changed", path: file.path });
  }
  const done: typeof changes = [];
  try {
    for (const change of changes) {
      await replaceText(vault, change.file, change.before, change.text);
      done.push(change);
    }
  } catch (err) {
    for (const { file, before, text } of done.reverse()) await replaceText(vault, file, text, before).catch(() => {});
    throw err;
  }
}
