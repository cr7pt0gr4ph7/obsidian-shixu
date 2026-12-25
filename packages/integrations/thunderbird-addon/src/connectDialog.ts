import { showConnectDialog } from "./connectDialogView";

document.documentElement.lang = browser.i18n.getUILanguage();
showConnectDialog(document.getElementById("app")!, new URLSearchParams(location.search).get("title") ?? "");
