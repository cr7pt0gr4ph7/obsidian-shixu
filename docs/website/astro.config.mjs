import sitemap from "@astrojs/sitemap";
import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://quiet-tasks.md",
  integrations: [sitemap()],
  // English has no prefix, so its addresses stay when another language is added (`/de/`). See README.md
  i18n: { locales: ["en"], defaultLocale: "en" },
  devToolbar: { enabled: false },
});
