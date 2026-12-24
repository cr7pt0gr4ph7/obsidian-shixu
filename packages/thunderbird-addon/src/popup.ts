import { TaskPopup } from "./popupView";

document.documentElement.lang = browser.i18n.getUILanguage();
new TaskPopup(document.getElementById("app")!).start();
