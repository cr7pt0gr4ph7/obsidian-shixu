import Gio from 'gi://Gio';

/** By the values of the setting `icon` */
const FILES = {
    square: 'quiet-tasks-square-symbolic.svg',
    circle: 'quiet-tasks-symbolic.svg',
    calendar: 'quiet-tasks-calendar-symbolic.svg',
};

/**
 * An icon the user can choose for the top bar, for the shell and the settings window
 *
 * @param {Gio.File} dir The extension's folder
 * @param {keyof typeof FILES} name
 */
export function iconOf(dir, name) {
    return new Gio.FileIcon({file: dir.resolve_relative_path(`icons/${FILES[name]}`)});
}
