// The development page: a copy of the example vault in memory, new with every reload
import exampleVault from "example-vault";
import { MemoryStorage } from "@quiet-tasks/obsidian-browser/vault/memory";
import { startWebApp } from "./webApp.svelte";

declare const LIVE_RELOAD: boolean | undefined;
if (typeof LIVE_RELOAD !== "undefined") new EventSource("/esbuild").addEventListener("change", () => location.reload());

/** The day the dates in the example vault are set around (docs/website/README.md) */
const VAULT_DAY = Date.UTC(2026, 11, 30);
const DAY = 86_400_000;

/** Moves the dates so that the vault's day is today, and there is always something to do */
function around(today: Date, text: string): string {
  const days = Math.round((Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()) - VAULT_DAY) / DAY);
  return text.replace(/\b(\d{4})-(\d{2})-(\d{2})\b/g, (_, y: string, m: string, d: string) =>
    new Date(Date.UTC(+y, +m - 1, +d) + days * DAY).toISOString().slice(0, 10)
  );
}

const files = Object.entries(exampleVault).map(([path, text]) => [path, path.endsWith(".md") ? around(new Date(), text) : text]);
const storage = new MemoryStorage(Object.fromEntries(files));
const { app } = await startWebApp({ storage, name: "Example vault" });

// For the console, and for the check in test/dev-page.test.ts
Object.assign(window, { app, storage });
