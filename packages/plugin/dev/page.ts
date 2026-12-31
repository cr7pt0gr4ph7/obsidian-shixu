// The development page: a copy of the example vault in memory, new with every reload
import { exampleStorage } from "./exampleStorage";
import { startWebApp } from "./webApp.svelte";

declare const LIVE_RELOAD: boolean | undefined;
if (typeof LIVE_RELOAD !== "undefined") new EventSource("/esbuild").addEventListener("change", () => location.reload());

const storage = exampleStorage();
const { app } = await startWebApp({ storage, name: "Example vault", features: ["openNotes", "vaultFiles", "notifications"] });

// For the console, and for the check in test/dev-page.test.ts
Object.assign(window, { app, storage });
