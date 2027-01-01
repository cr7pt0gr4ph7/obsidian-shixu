# Integrations

Apps that connect other programs to Quiet Tasks, and the packages behind that connection. [`docs/external-apps.md`](../../docs/external-apps.md) describes installing and using the apps.

## Apps

- [`chrome-extension`](chrome-extension/README.md): An extension for Chrome that creates tasks from text on web pages, and shows and completes tasks in the side panel.
- [`gnome-extension`](gnome-extension/README.md): An extension for GNOME Shell that shows, completes and adds tasks from the top bar.
- [`thunderbird-addon`](thunderbird-addon/README.md): An add-on for Thunderbird that turns mails into tasks, and shows and completes tasks.

## Shared packages

- [`app-client`](app-client/README.md): The contract between the apps and the plugin, with a client, a mock server to develop against, and tests that every server has to pass.
- [`app-server`](app-server/README.md): The local HTTP server that runs in the plugin and decides which apps may connect.
- [`webextension-client`](webextension-client/README.md): What the extensions for Chrome and Thunderbird share on top of `app-client`, such as the saved connection.
