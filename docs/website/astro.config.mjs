import sitemap from "@astrojs/sitemap";
import { defineConfig } from "astro/config";
import { buildDemo, buildVaultApp } from "../../packages/plugin/dev/build.mjs";

/** The scripts and the stylesheet of the demo and of the web app, built from the plugin when a page asks for them */
const BUILDS = { "virtual:demo-app": buildDemo, "virtual:vault-app": buildVaultApp };
const pluginApps = {
  name: "plugin-apps",
  resolveId: (id) => (id in BUILDS ? `\0${id}` : undefined),
  async load(id) {
    const build = id.startsWith("\0") && BUILDS[id.slice(1)];
    if (!build) return;
    const { sources, ...files } = await build();
    for (const file of sources) this.addWatchFile(file);
    return Object.entries(files).map(([name, file]) => `export const ${name} = ${JSON.stringify(file)};`).join("\n");
  },
};

export default defineConfig({
  site: "https://quiet-tasks.md",
  // The web app is a preview that nothing links to yet
  integrations: [sitemap({ filter: (page) => new URL(page).pathname !== "/app/" })],
  // English has no prefix, so its addresses stay when another language is added (`/de/`). See README.md
  i18n: { locales: ["en"], defaultLocale: "en" },
  devToolbar: { enabled: false },
  vite: { plugins: [pluginApps] },
});
