import sitemap from "@astrojs/sitemap";
import { defineConfig } from "astro/config";
import { buildDemo } from "../../packages/plugin/dev/build.mjs";

/** `virtual:demo-app`: the script and the stylesheet of the demo, built from the plugin when a page asks for them */
const demoApp = {
  name: "demo-app",
  resolveId: (id) => (id === "virtual:demo-app" ? `\0${id}` : undefined),
  async load(id) {
    if (id !== "\0virtual:demo-app") return;
    const { script, styles, sources } = await buildDemo();
    for (const file of sources) this.addWatchFile(file);
    return `export const script = ${JSON.stringify(script)}; export const styles = ${JSON.stringify(styles)};`;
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
