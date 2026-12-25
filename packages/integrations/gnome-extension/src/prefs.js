import Adw from 'gi://Adw';
import Gdk from 'gi://Gdk';
import Gio from 'gi://Gio';
import Gtk from 'gi://Gtk';

import {HttpAdapter} from './core/http-adapter.js';
import {parseConnection} from './core/api.js';
import {pair} from './core/pairing.js';
import {iconOf} from './icons.js';
import {createPlatform} from './soup.js';

import {ExtensionPreferences, gettext as _} from 'resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js';

const SHORTCUT = 'quick-add-shortcut';

/** The shortcut as the user reads it, e.g. "Super+Alt+N" */
function shortcutText(settings) {
    const [accelerator] = settings.get_strv(SHORTCUT);
    const [ok, key, modifiers] = accelerator ? Gtk.accelerator_parse(accelerator) : [false, 0, 0];
    return ok ? Gtk.accelerator_get_label(key, modifiers) : _('Off');
}

/** Ask for a key combination and store it. Backspace turns the shortcut off, Escape keeps the old one */
function askShortcut(parent, settings) {
    const dialog = new Adw.Dialog({title: _('Shortcut for a new task'), content_width: 380, content_height: 240});
    const view = new Adw.ToolbarView({
        content: new Adw.StatusPage({
            icon_name: 'preferences-desktop-keyboard-shortcuts-symbolic',
            title: _('Press the new shortcut'),
            description: _('Backspace turns it off, Escape cancels.'),
        }),
    });
    view.add_top_bar(new Adw.HeaderBar());
    dialog.child = view;

    const keys = new Gtk.EventControllerKey({propagation_phase: Gtk.PropagationPhase.CAPTURE});
    keys.connect('key-pressed', (_keys, key, _code, state) => {
        const modifiers = state & Gtk.accelerator_get_default_mod_mask() & ~Gdk.ModifierType.LOCK_MASK;
        if (modifiers === 0 && key === Gdk.KEY_Escape) {
            dialog.close();
        } else if (modifiers === 0 && key === Gdk.KEY_BackSpace) {
            settings.set_strv(SHORTCUT, []);
            dialog.close();
        } else if ((modifiers & ~Gdk.ModifierType.SHIFT_MASK) !== 0 && Gtk.accelerator_valid(key, modifiers)) {
            settings.set_strv(SHORTCUT, [Gtk.accelerator_name(Gdk.keyval_to_lower(key), modifiers)]);
            dialog.close();
        }
        return Gdk.EVENT_STOP;
    });
    dialog.add_controller(keys);
    dialog.present(parent);
}

/** Show the code and ask Obsidian. The dialog stays open with the reason if it does not work */
function askObsidian(parent, settings) {
    const platform = createPlatform();
    const page = new Adw.StatusPage();
    const again = new Gtk.Button({label: _('Try again'), halign: Gtk.Align.CENTER, css_classes: ['pill']});
    page.child = again;
    const view = new Adw.ToolbarView({content: page});
    view.add_top_bar(new Adw.HeaderBar());
    const dialog = new Adw.Dialog({title: _('Connect to Obsidian'), content_width: 420, content_height: 340, child: view});

    let attempt = null;
    const start = async () => {
        const current = attempt = pair(platform);
        again.visible = false;
        // As Obsidian writes it, so that the two are easy to compare
        page.title = attempt.code.replace(/^(\d{3})(?=\d{3}$)/, '$1\u00a0');
        page.description = _('Obsidian now asks whether to allow GNOME Shell. Allow it if it shows the same code.');
        const result = await current.result;
        if (current !== attempt)
            return;
        if (typeof result === 'object') {
            settings.set_string('connection', JSON.stringify(result));
            dialog.close();
            return;
        }
        page.title = _('Not connected');
        page.description = failureText(result);
        again.visible = true;
    };
    again.connect('clicked', start);
    dialog.connect('closed', () => {
        attempt?.cancel();
        attempt = null;
    });
    dialog.present(parent);
    start();
}

/** @param {import('./core/pairing.js').PairingFailure} failure */
function failureText(failure) {
    switch (failure) {
    case 'denied':
        return _('It was not allowed in Obsidian.');
    case 'expired':
        return _('Obsidian got no answer in time.');
    case 'busy':
        return _('Obsidian is asking about another app, or has just refused one. Try again in a minute.');
    default:
        return _('Open your vault in Obsidian and turn on “Allow external apps” in the settings of Quiet Tasks.');
    }
}

/** Forget the vault here, and the extension there if Obsidian is running */
async function disconnect(settings) {
    const adapter = new HttpAdapter(createPlatform(), parseConnection(settings.get_string('connection')));
    settings.reset('connection');
    // Without an answer the token stays valid until the user removes it in Obsidian; nobody has it any more
    await adapter.disconnect().catch(() => {});
}

function connectionGroup(window, settings) {
    const group = new Adw.PreferencesGroup();
    const row = new Adw.ActionRow({title: _('Vault')});
    const button = new Gtk.Button({valign: Gtk.Align.CENTER});
    row.add_suffix(button);
    group.add(row);

    const connection = () => parseConnection(settings.get_string('connection'));
    const sync = () => {
        const vault = connection()?.vault;
        // Names of vaults are not markup
        row.use_markup = false;
        row.subtitle = vault ?? _('Not connected');
        button.label = vault === undefined ? _('Connect…') : _('Disconnect');
    };
    settings.connect('changed::connection', sync);
    sync();
    button.connect('clicked', () => {
        if (connection())
            disconnect(settings);
        else
            askObsidian(window, settings);
    });
    return group;
}

// @tg: implements:: [[openspec:gnome-extension#Choice of the icon]]
function iconGroup(dir, settings) {
    const group = new Adw.PreferencesGroup({title: _('Icon')});
    const labels = {square: _('Square'), circle: _('Circle'), calendar: _('Calendar')};
    let first = null;
    const buttons = Object.entries(labels).map(([name, title]) => {
        const button = new Gtk.CheckButton({group: first, valign: Gtk.Align.CENTER});
        first ??= button;
        const row = new Adw.ActionRow({title, activatable_widget: button});
        row.add_prefix(new Gtk.Image({gicon: iconOf(dir, name)}));
        row.add_suffix(button);
        group.add(row);
        return {name, button};
    });
    const sync = () => {
        for (const {name, button} of buttons)
            button.active = name === settings.get_string('icon');
    };
    settings.connect('changed::icon', sync);
    sync();
    for (const {name, button} of buttons) {
        button.connect('toggled', () => {
            if (button.active)
                settings.set_string('icon', name);
        });
    }
    return group;
}

export default class QuietTasksPreferences extends ExtensionPreferences {
    fillPreferencesWindow(window) {
        const settings = this.getSettings();
        const page = new Adw.PreferencesPage();
        const group = new Adw.PreferencesGroup();

        const count = new Adw.SwitchRow({
            title: _('Number of open tasks'),
            subtitle: _('Shows next to the icon how many tasks are open today, overdue ones included.'),
        });
        settings.bind('show-count', count, 'active', Gio.SettingsBindFlags.DEFAULT);
        group.add(count);

        const shortcut = new Adw.ActionRow({
            title: _('Shortcut for a new task'),
            subtitle: _('Opens the menu with the cursor in the text field.'),
            activatable: true,
        });
        const label = new Gtk.Label({css_classes: ['dim-label']});
        shortcut.add_suffix(label);
        const sync = () => {
            label.label = shortcutText(settings);
        };
        settings.connect(`changed::${SHORTCUT}`, sync);
        sync();
        shortcut.connect('activated', () => askShortcut(window, settings));
        group.add(shortcut);

        page.add(connectionGroup(window, settings));
        page.add(group);
        page.add(iconGroup(this.dir, settings));
        window.add(page);
    }
}
