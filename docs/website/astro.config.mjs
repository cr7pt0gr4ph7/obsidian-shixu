import sitemap from "@astrojs/sitemap";
import { defineConfig } from "astro/config";
import { buildDemo } from "../../packages/plugin/dev/build.mjs";

/** `virtual:demo-app`: the scripts and the stylesheet of the demo, built from the plugin when a page asks for them */
const demoApp = {
  name: "demo-app",
  resolveId: (id) => (id === "virtual:demo-app" ? `\0${id}` : undefined),
  async load(id) {
    if (id !== "\0virtual:demo-app") return;
    const { sources, ...files } = await buildDemo();
    for (const file of sources) this.addWatchFile(file);
    return Object.entries(files).map(([name, file]) => `export const ${name} = ${JSON.stringify(file)};`).join("\n");
  },
};

export default defineConfig({
  site: "https://quiet-tasks.md",
  integrations: [sitemap()],
  // English has no prefix, so its addresses stay when another language is added (`/de/`). See README.md
  i18n: { locales: ["en"], defaultLocale: "en" },
  devToolbar: { enabled: false },
  vite: { plugins: [demoApp] },
});
