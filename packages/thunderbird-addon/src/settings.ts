import { SettingsPage } from "./settingsPage";

document.documentElement.lang = browser.i18n.getUILanguage();
void new SettingsPage(document.getElementById("app")!).start(location.hash === "#connect");
