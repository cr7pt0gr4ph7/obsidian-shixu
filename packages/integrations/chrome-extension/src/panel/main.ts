import { mount } from "svelte";
import { createBackend } from "#chrome-extension/backend/index";
import { localStorageOf } from "@quiet-tasks/webextension-client/storage";
import { lang } from "#chrome-extension/i18n";
import "./panel.css";
import Panel from "./Panel.svelte";

document.documentElement.lang = lang();
mount(Panel, {
  target: document.body,
  props: { backend: createBackend(), storage: localStorageOf(chrome.storage.local), showSettings: location.search === "?settings" },
});
