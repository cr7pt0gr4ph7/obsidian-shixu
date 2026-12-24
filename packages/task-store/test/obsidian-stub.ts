// The parts of Obsidian the modules under test run at import time or call. The store itself is tested in the plugin
// (packages/plugin/test), against its in-memory vault.
export function normalizePath(p: string): string {
  return p.replace(/\\/g, "/").replace(/\/+/g, "/").replace(/^\/|\/$/g, "") || "/";
}

export class Events {}
