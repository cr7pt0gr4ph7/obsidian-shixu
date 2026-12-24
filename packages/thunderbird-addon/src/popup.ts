import { createClient } from "./client";
import { TaskPopup, type PopupEnv } from "./popupView";
import { showQueued } from "./queue";

const lang = browser.i18n.getUILanguage();
document.documentElement.lang = lang;
// @tg: implements:: [[openspec:thunderbird-extension#Language and look]] {confidence: partial, note: "the texts; colors are in popup.css"}
const env: PopupEnv = { t: browser.i18n.getMessage, lang, showQueued };
new TaskPopup(document.getElementById("app")!, createClient(), env).start();
