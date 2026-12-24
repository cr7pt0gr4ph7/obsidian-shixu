// Starts Obsidian, however it was installed.
import Gio from 'gi://Gio';
import Shell from 'gi://Shell';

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

// @tg: implements:: [[openspec:gnome-extension#Starting Obsidian]]
/**
 * Start Obsidian, or bring its window to the front if it is running.
 *
 * @param {string | undefined} openUrl The `obsidian://` link of the connected vault
 */
export function startObsidian(openUrl) {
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
