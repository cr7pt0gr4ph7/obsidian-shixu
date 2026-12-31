// The demo at quiet-tasks.md/demo/: the example vault in memory, on the page docs/website/src/pages/demo/index.astro
import "./forgetfulStorage";
import { exampleStorage } from "./exampleStorage";
import { startWebApp } from "./webApp.svelte";

const parent = document.getElementById("demo-app")!;
// Visitors have no files to look after, and no reason yet to let the site send notifications
await startWebApp({ storage: exampleStorage(), name: "Example vault", parent, features: ["openNotes"] });
// Until here it says that the demo is loading, or that it could not start
document.getElementById("demo-state")?.remove();
