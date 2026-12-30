import { mergeConfig } from "vitest/config";
import base from "./vitest.config.mts";

// Renders the plugin's views for the website: see test/website/render.ts
const config = mergeConfig(base, {});
config.test!.include = ["test/website/render.ts"];
export default config;
