// Drives the extension in the shell that run.sh started: real key presses and pointer events, then a look at the result.
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import System from 'system';

const UUID = 'quiet-tasks@cr7pt0gr4ph7.github.io';
const [out] = System.programArgs;
let failures = 0;

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

function call(path, iface, method, args) {
    return Gio.DBus.session.call_sync(iface, path, iface, method, args, null, Gio.DBusCallFlags.NONE, 10000, null)
        .recursiveUnpack();
}

/** Run code in the shell and return its value */
function shell(code) {
    const [ok, result] = call('/org/gnome/Shell', 'org.gnome.Shell', 'Eval', new GLib.Variant('(s)', [code]));
    if (!ok)
        throw new Error(`${result}\n${code}`);
    return result === '' ? undefined : JSON.parse(result);
}

function check(name, actual, expected) {
    const ok = JSON.stringify(actual) === JSON.stringify(expected);
    if (!ok)
        failures++;
    print(ok ? `ok    ${name}` : `FAIL  ${name}\n      got      ${JSON.stringify(actual)}\n      expected ${JSON.stringify(expected)}`);
}

async function press(...keys) {
    shell(`{const t = GLib.get_monotonic_time(); const keys = ${JSON.stringify(keys)}.map(k => Clutter['KEY_' + k]);
        keys.forEach(k => qt.keyboard.notify_keyval(t, k, Clutter.KeyState.PRESSED));
        keys.reverse().forEach(k => qt.keyboard.notify_keyval(t, k, Clutter.KeyState.RELEASED));} 0`);
    await sleep(250);
}

async function type(text) {
    for (const char of text)
        await press({' ': 'space', '<': 'less', '>': 'greater'}[char] ?? char);
}

async function click(actor) {
    shell(`{const a = ${actor}; const [x, y] = a.get_transformed_position(); const [w, h] = a.get_transformed_size();
        const t = GLib.get_monotonic_time();
        qt.pointer.notify_absolute_motion(t, x + w / 2, y + h / 2);
        qt.pointer.notify_button(t, Clutter.BUTTON_PRIMARY, Clutter.ButtonState.PRESSED);
        qt.pointer.notify_button(t, Clutter.BUTTON_PRIMARY, Clutter.ButtonState.RELEASED);} 0`);
    await sleep(500);
}

const picture = name => call('/org/gnome/Shell/Screenshot', 'org.gnome.Shell.Screenshot', 'Screenshot',
    new GLib.Variant('(bbs)', [false, false, `${out}/${name}.png`]));

const rows = () => shell(`qt.button.menu._getMenuItems()[1].actor.get_first_child().child._delegate._getMenuItems()
    .filter(i => i.visible).map(i => (i.has_style_class_name('quiet-tasks-done') ? '[x] ' : '') + i.label.text)`);
const row = title => `qt.button.menu._getMenuItems()[1].actor.get_first_child().child._delegate._getMenuItems()
    .find(i => i.label.text === ${JSON.stringify(title)})`;
const isOpen = () => shell('qt.button.menu.isOpen');
const entryText = () => shell('qt.button._entry.text');
const entryFocused = () => shell('qt.button._entry.clutter_text.has_key_focus()');

/** Give a command to the mock server, see `pnpm -C packages/integrations/app-client mock` */
async function mock(command) {
    const pipe = Gio.File.new_for_path(`${out}/mock`).append_to(Gio.FileCreateFlags.NONE, null);
    pipe.write_all(new TextEncoder().encode(`${command}\n`), null);
    pipe.close(null);
    await sleep(400);
}
const mockLog = () => new TextDecoder().decode(GLib.file_get_contents(`${out}/mock.log`)[1]);

/** The link the stand-in for Obsidian was started with since the last call */
async function startedWith() {
    const file = Gio.File.new_for_path(`${out}/obsidian-started`);
    for (let i = 0; i < 20 && !file.query_exists(null); i++)
        await sleep(100);
    const link = file.query_exists(null) ? new TextDecoder().decode(file.load_contents(null)[1]).trim() : null;
    if (link !== null)
        file.delete(null);
    return link;
}

const windows = () => shell('global.get_window_actors().map(a => a.meta_window.title)');
const setting = key => shell(`qt.extension.stateObj._settings.get_value('${key}').recursiveUnpack()`);

async function until(condition) {
    for (let i = 0; i < 40 && !condition(); i++)
        await sleep(150);
}

/** Click into the settings window, where the button of the first row and the other rows are to the right */
async function clickWindow(y) {
    // The window notices the pointer only when it moves inside
    for (const x of [130, 122]) {
        shell(`{const r = global.get_window_actors()[0].meta_window.get_frame_rect();
            qt.pointer.notify_absolute_motion(GLib.get_monotonic_time(), r.x + r.width - ${x}, r.y + ${y}); 0}`);
        await sleep(150);
    }
    for (const state of ['PRESSED', 'RELEASED']) {
        shell(`qt.pointer.notify_button(GLib.get_monotonic_time(), Clutter.BUTTON_PRIMARY, Clutter.ButtonState.${state}); 0`);
        await sleep(100);
    }
    await sleep(700);
}

/** In the settings window */
async function recordShortcut() {
    for (const [name, keys, expected] of [
        ['a new shortcut is recorded', ['Control_L', 'Alt_L', 'j'], ['<Control><Alt>j']],
        ['Escape keeps it', ['Escape'], ['<Control><Alt>j']],
        ['Backspace turns it off', ['BackSpace'], []],
        ['the first one is recorded again', ['Super_L', 'Alt_L', 'n'], ['<Alt><Super>n']],
    ]) {
        await clickWindow(229);
        await press(...keys);
        await sleep(600);
        check(name, setting('quick-add-shortcut'), expected);
    }
}

const LINK = `obsidian://open?vault=${Array.from('Mock vau', c => c.charCodeAt(0).toString(16)).join('')}`;

async function main() {
    for (let i = 0; ; i++) {
        try {
            shell('Main.layoutManager._startingUp ? null.x : 1');
            break;
        } catch (error) {
            if (i > 60)
                throw error;
            await sleep(250);
        }
    }
    shell(`globalThis.Clutter = imports.gi.Clutter; globalThis.GLib = imports.gi.GLib; globalThis.qt = {
        extension: Main.extensionManager.lookup('${UUID}'),
        get button() { return Main.panel.statusArea['${UUID}']; },
        get model() { return this.extension.stateObj._model; },
    };
    const seat = (global.stage.context?.get_backend?.() ?? Clutter.get_default_backend()).get_default_seat();
    qt.keyboard = seat.create_virtual_device(Clutter.InputDeviceType.KEYBOARD_DEVICE);
    qt.pointer = seat.create_virtual_device(Clutter.InputDeviceType.POINTER_DEVICE);
    Main.overview.hide(); 0`);
    // The first event of a new pointer does not always arrive where it should
    shell('qt.pointer.notify_absolute_motion(GLib.get_monotonic_time(), 640, 400); 0');
    for (let i = 0; i < 40 && shell('Main.overview.visible || Main.layoutManager._startingUp'); i++)
        await sleep(250);
    await sleep(500);
    check('enabled without an error', shell('[qt.extension.state, qt.extension.error || null]'), [1, null]);
    check('no count before it is connected', shell('qt.button._count.visible'), false);

    await click('qt.button');
    check('a click opens the menu', isOpen(), true);
    check('it says that it is not connected', rows(), ['Not connected to Obsidian yet. Open the settings to connect.']);
    check('and all of it can be read', shell('qt.button.menu._getMenuItems()[1].actor.get_first_child().child._delegate._getMenuItems()[0].label.clutter_text.get_layout().is_ellipsized()'), false);
    picture('unpaired');
    await click('qt.button._settingsRow');
    await until(() => windows().length > 0);
    await sleep(1500);
    check('the settings open', windows(), ['Quiet Tasks']);
    // The first click into a new window does not always arrive; this one goes to an empty place
    await clickWindow(540);
    await clickWindow(97);
    await until(() => mockLog().includes('Code '));
    await sleep(1500);
    picture('pairing');
    await mock('a');
    await until(() => setting('connection'));
    await sleep(700);
    picture('settings');
    check('the extension is connected', shell('[qt.model.connection, qt.button._count.text]'), ['online', '5']);
    await clickWindow(97);
    check('"Disconnect" forgets the vault here and in Obsidian',
        [setting('connection'), shell('qt.model.connection'), mockLog().includes('DELETE /v1/app 20')], ['', 'unpaired', true]);
    const questions = () => mockLog().split('Code ').length;
    const before = questions();
    await clickWindow(97);
    await until(() => questions() > before);
    await mock('a');
    await until(() => shell('qt.model.count') !== null);
    await sleep(700);
    check('it can be connected again', shell('qt.model.connection'), 'online');
    await recordShortcut();
    const shownIcon = () => shell("qt.button._icon.gicon.to_string().split('/').pop()");
    // @tg: verifies:: [[openspec:gnome-extension#Choice of the icon#Default icon]]
    check('the icon is the circle', [shownIcon(), setting('icon')], ['quiet-tasks-symbolic.svg', 'circle']);
    // @tg: verifies:: [[openspec:gnome-extension#Choice of the icon#Choose an icon]]
    for (const [name, y, file] of [
        ['square', 348, 'quiet-tasks-square-symbolic.svg'],
        ['circle', 403, 'quiet-tasks-symbolic.svg'],
        ['calendar', 458, 'quiet-tasks-calendar-symbolic.svg'],
    ]) {
        await clickWindow(y);
        check(`the ${name} is chosen in the settings and shown at once`, [setting('icon'), shownIcon()], [name, file]);
    }
    picture('icons');
    shell('global.get_window_actors().forEach(a => a.meta_window.delete(global.get_current_time())); 0');
    await sleep(500);

    await click('qt.button');
    check('the field has the focus', entryFocused(), true);
    const all = ['Overdue', 'Pay the electricity bill', 'Today', 'Read the release notes', 'Call Anna',
        'Prepare the slides for the meeting', 'Water the plants'];
    check('tasks in groups', rows(), all);
    check('a task is one line high', shell(`${row('Call Anna')}.height < 48`), true);
    picture('menu');

    await click(row('Water the plants'));
    check('a click completes and the menu stays open', [isOpen(), rows()[6], shell('qt.button._count.text')],
        [true, '[x] Water the plants', '4']);
    picture('completed');
    await click(row('Water the plants'));
    check('a second click takes it back', [rows()[6], mockLog().includes('/v1/undo/')], ['Water the plants', true]);
    await press('Down');
    await press('space');
    check('Space completes', rows()[1], '[x] Pay the electricity bill');
    await press('space');
    check('Space reopens', rows()[1], 'Pay the electricity bill');

    await click(`${row('Call Anna')}.openButton`);
    // @tg: verifies:: [[openspec:gnome-extension#Opening a task in Obsidian#Open a task]]
    check('the button shows the task in Obsidian', [isOpen(), await startedWith(), mockLog().includes('/v1/open 200')],
        [false, LINK, true]);
    check('and does not complete it', shell('qt.model.count'), 5);
    await click('qt.button');
    await press('Down');
    await press('Tab');
    check('Tab moves to the button', shell(`${row('Pay the electricity bill')}.openButton.has_key_focus()`), true);
    await press('Left');
    check('Left moves back', shell(`${row('Pay the electricity bill')}.has_key_focus()`), true);
    await press('Right');
    await press('Return');
    check('Return presses it', [isOpen(), await startedWith(), shell('qt.model.count')], [false, LINK, 5]);
    await click('qt.button');

    await press('Escape');
    check('Escape closes', isOpen(), false);

    await press('Super_L', 'Alt_L', 'n');
    check('the shortcut opens the menu with the focus in the field', [isOpen(), entryFocused()], [true, true]);
    await type('buy <b>milk today');
    check('typing goes into the field', entryText(), 'buy <b>milk today');
    await press('Return');
    // @tg: verifies:: [[openspec:gnome-extension#Quick-add shortcut#Add from another window]]
    check('Enter adds the task and closes the menu', [isOpen(), shell('qt.button._count.text')], [false, '6']);
    await click('qt.button');
    check('it says where the task is', rows()[0], 'Added to Inbox');
    check('markup in a title is shown as typed', rows().includes('buy <b>milk'), true);
    picture('added');
    await press('Down');
    check('Down goes from the field to the first task', shell(`${row('Pay the electricity bill')}.has_key_focus()`), true);

    await press('Escape');
    await click('qt.button');
    await mock('s');
    check('Obsidian is gone', rows(), ['Obsidian is not running']);
    check('the focus is back in the field', entryFocused(), true);
    await type('later today');
    await press('Return');
    check('a task is kept', rows(), ['Obsidian is not running', 'Waiting to be sent', 'later today']);
    check('and stored', JSON.parse(shell("qt.extension.stateObj._settings.get_string('queue')")).map(t => t.text), ['later today']);
    // @tg: verifies:: [[openspec:gnome-extension#Notification about a waiting task#Obsidian is not running]]
    const notice = 'qt.extension.stateObj._waitingNotice';
    check('a notification says so', shell(`[${notice}.title, ${notice}.body]`),
        ['Obsidian is not running', '“later today” will be sent once Obsidian is open.']);
    picture('offline');
    await press('Escape');
    await sleep(500);
    picture('notification');
    await click('Main.messageTray._banner');
    check('a click on it opens the menu', [isOpen(), rows()], [true, ['Obsidian is not running', 'Waiting to be sent', 'later today']]);
    await click(row('later today'));
    check('a click on it gives the text back', [entryText(), rows()], ['later today', ['Obsidian is not running']]);
    await press('Return');
    await click('qt.button._startRow');
    // @tg: verifies:: [[openspec:gnome-extension#Starting Obsidian#Start from the menu]]
    check('Obsidian is started', [isOpen(), await startedWith()], [false, LINK]);
    shell("qt.extension.stateObj._tellWaiting('<b>soon</b>', 'offline'); 0");
    await sleep(500);
    check('the notification shows markup as typed', shell('Main.messageTray._banner._bodyLabel.clutter_text.text').includes('<b>soon</b>'), true);
    await mock('s');
    await until(() => shell('qt.model.queue.length') === 0);
    check('the notification goes once the tasks are sent', shell(`${notice} === null`), true);
    await click('qt.button');
    check('it is sent once Obsidian is back', [rows().includes('later'), shell('qt.model.queue.length')], [true, 0]);

    await press('Escape');
    // @tg: verifies:: [[openspec:gnome-extension#Opening a task in Obsidian#Obsidian is minimized]]
    // Obsidian's window, minimized: only the shell can bring it back on Wayland
    const window = Gio.Subprocess.new(['gjs', '-m', `${GLib.getenv('here')}/window.js`, 'Note - Mock vault - Obsidian 1.15.1'],
        Gio.SubprocessFlags.NONE);
    const focused = () => shell('global.display.focus_window?.title ?? null');
    await until(() => focused() !== null);
    shell('global.display.focus_window.minimize(); 0');
    await until(() => focused() === null);
    await click('qt.button');
    await click(`${row('later')}.openButton`);
    await until(() => focused() !== null);
    check('the open window of the vault comes to the front', [focused(), await startedWith()],
        ['Note - Mock vault - Obsidian 1.15.1', null]);
    window.force_exit();
    await until(() => focused() === null);

    await mock('c');
    await until(() => shell('qt.model.count') === 8);
    check('a change in Obsidian is noticed', shell('qt.model.count'), 8);

    shell("for (let i = 0; i < 60; i++) qt.model.add(`Task ${i} ${'long '.repeat(30)} today`); 0");
    await until(() => shell('qt.model.queue.length') === 0);
    await sleep(500);
    check('many waiting tasks are sent', shell('qt.model.count'), 68);
    await click('qt.button');
    // @tg: verifies:: [[openspec:gnome-extension#Today's tasks in the top bar#Many tasks]]
    check('a long list scrolls inside the screen', shell(`[qt.button._scroll.vadjustment.upper > qt.button._scroll.vadjustment.page_size,
        qt.button.menu.actor.height < global.stage.height, qt.button.menu.actor.width < 700]`), [true, true, true]);
    for (let i = 0; i < 16; i++)
        await press('Down');
    check('the focused task is scrolled into view', shell('qt.button._scroll.vadjustment.value > 0'), true);
    picture('long');
    await press('Escape');

    Gio.Settings.new('org.gnome.desktop.interface').set_string('color-scheme', 'prefer-light');
    await click('qt.button');
    picture('light');
    await press('Escape');

    shell("Main.sessionMode.pushMode('unlock-dialog'); 0");
    await sleep(500);
    check('nothing is left on the lock screen', shell('[qt.button === undefined, qt.model]'), [true, null]);
    shell("Main.sessionMode.popMode('unlock-dialog'); 0");
    await until(() => shell('qt.model.count') !== null);
    check('it is back after unlocking', shell('qt.button._count.text'), '68');
    for (let i = 0; i < 5; i++) {
        shell(`Main.extensionManager.disableExtension('${UUID}'); 0`);
        await sleep(100);
        shell(`Main.extensionManager.enableExtension('${UUID}'); 0`);
        await sleep(100);
    }
    await until(() => shell('qt.model.count') !== null);
    check('it can be turned off and on', shell('[qt.extension.state, qt.button._count.text]'), [1, '68']);
    check('the chosen icon is kept', shownIcon(), 'quiet-tasks-calendar-symbolic.svg');

    await mock('r');
    await click('qt.button');
    check('the user disconnected it in Obsidian', rows()[0], 'Not connected to Obsidian yet. Open the settings to connect.');
    await press('Escape');

    const log = new TextDecoder().decode(GLib.file_get_contents(`${out}/shell.log`)[1]);
    check('no errors of the extension in the log', log.split('\n').filter(line =>
        line.includes(UUID) || /quiet-tasks/i.test(line)), []);
}

const loop = new GLib.MainLoop(null, false);
main().catch(error => {
    failures++;
    printerr(`FAIL  ${error.message}\n${error.stack}`);
}).finally(() => loop.quit());
loop.run();
System.exit(failures ? 1 : 0);
