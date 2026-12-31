import exampleVault from "example-vault";
import { MemoryStorage } from "@quiet-tasks/obsidian-browser/vault/memory";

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

/** A copy of the website's example vault in memory */
export function exampleStorage(): MemoryStorage {
  const files = Object.entries(exampleVault).map(([path, text]) => [path, path.endsWith(".md") ? around(new Date(), text) : text]);
  return new MemoryStorage(Object.fromEntries(files));
}
