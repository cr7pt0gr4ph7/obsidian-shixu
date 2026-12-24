import { mount } from "svelte";
import { createBackend } from "#chrome/backend/index";
import { chromeStorage } from "#chrome/backend/storage";
import { lang } from "#chrome/i18n";
import "./panel.css";
import Panel from "./Panel.svelte";

document.documentElement.lang = lang();
mount(Panel, {
  target: document.body,
  props: { backend: createBackend(), storage: chromeStorage(), showSettings: location.search === "?settings" },
});
