import { beforeEach } from "vitest";
import { Platform } from "obsidian";
import { setLang } from "@quiet-tasks/i18n";
import { setStableSuggestPopups } from "#ui-obsidian/suggest/placement";

// The modules keep their configuration in module-level state: reset it before every test
beforeEach(() => {
  setLang("en");
  setStableSuggestPopups("on");
  Object.assign(Platform, { isMobile: false, isMacOS: false });
  document.body.replaceChildren();
});
