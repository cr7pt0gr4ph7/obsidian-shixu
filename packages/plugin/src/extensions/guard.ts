// Calls into extensions: one that throws is left out and reported once, so it cannot break the view or keep a task
// from being saved
import type { Extension } from "./types";

const reported = new WeakSet<Extension>();

/** Log an error of an extension, the first one only: a row item can fail for every row on every update */
export function reportExtensionError(extension: Extension, error: unknown) {
  if (reported.has(extension)) return;
  reported.add(extension);
  console.error(`[Quiet Tasks] The extension "${extension.id}" failed:`, error);
}

/** The result of `call`, or `fallback` if it throws */
// @tg: implements:: [[openspec:extension-system#Feature that fails]] {confidence: partial}
export function guarded<T>(extension: Extension, call: () => T, fallback: T): T {
  try {
    return call();
  } catch (e) {
    reportExtensionError(extension, e);
    return fallback;
  }
}
