// Starts Obsidian, however it was installed.
import Gio from 'gi://Gio';
import Meta from 'gi://Meta';
import Shell from 'gi://Shell';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';

// Flathub, Obsidian's own package and Snap. An AppImage has no desktop file unless a tool added one.
const DESKTOP_FILES = ['md.obsidian.Obsidian.desktop', 'obsidian.desktop', 'obsidian_obsidian.desktop'];

const handler = () => Gio.AppInfo.get_default_for_uri_scheme('obsidian');

/** @returns {Shell.App | null} */
function findObsidian() {
    const appSystem = Shell.AppSystem.get_default();
    return [handler()?.get_id(), ...DESKTOP_FILES]
        .map(id => id ? appSystem.lookup_app(id) : null)
        .find(app => app) ?? null;
}

export function canStartObsidian() {
    return findObsidian() !== null;
}

/**
 * The window of a vault that was used last. Obsidian's titles end with the vault's name and its own, such as
 * "Note - My vault - Obsidian 1.15.1".
 *
 * @param {string} vault
 */
function findWindow(vault) {
    return global.display.get_tab_list(Meta.TabList.NORMAL_ALL, null).find(window => {
        const title = window.get_title() ?? '';
        const end = title.lastIndexOf(' - Obsidian');
        return /obsidian/i.test(window.get_wm_class() ?? '') && end >= 0 &&
            ` - ${title.slice(0, end)}`.endsWith(` - ${vault}`);
    }) ?? null;
}

// @tg: implements:: [[openspec:gnome-extension#Starting Obsidian]]
// @tg: implements:: [[openspec:gnome-extension#Opening a task in Obsidian]]
/**
 * Bring the window of the connected vault to the front, or start Obsidian with that vault if it has none.
 *
 * @param {{vault: string, openUrl: string} | null | undefined} connection
 */
export function startObsidian(connection) {
    // On Wayland Obsidian cannot do this itself, not even when it gets the link
    const window = connection ? findWindow(connection.vault) : null;
    if (window) {
        Main.activateWindow(window);
        return;
    }
    const openUrl = connection?.openUrl;
    if (!openUrl || !handler()) {
        findObsidian()?.activate();
        return;
    }
    // The launch context lets the window take the focus
    Gio.AppInfo.launch_default_for_uri_async(openUrl, global.create_app_launch_context(0, -1), null, (_source, result) => {
        try {
            Gio.AppInfo.launch_default_for_uri_finish(result);
        } catch (error) {
            console.warn(`Quiet Tasks could not start Obsidian: ${error.message}`);
        }
    });
}
