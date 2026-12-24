import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import Meta from 'gi://Meta';
import Shell from 'gi://Shell';

import {Extension, gettext as _} from 'resource:///org/gnome/shell/extensions/extension.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';

import {parseConnection} from './core/api.js';
import {HttpAdapter} from './core/http-adapter.js';
import {TaskModel} from './core/model.js';
import {startObsidian} from './obsidian.js';
import {createPlatform} from './soup.js';
import {Indicator} from './ui/indicator.js';

const SHORTCUT = 'quick-add-shortcut';

// @tg: implements:: [[openspec:gnome-extension#Quick-add shortcut]]
// @tg: implements:: [[openspec:gnome-extension#Language of the extension]]
export default class QuietTasksExtension extends Extension {
    enable() {
        this._settings = this.getSettings();
        this._connection = parseConnection(this._settings.get_string('connection'));
        this._adapter = new HttpAdapter(createPlatform(), this._connection);
        this._settings.connectObject('changed::connection', () => {
            this._connection = parseConnection(this._settings.get_string('connection'));
            this._adapter.setConnection(this._connection);
            this._model.reconnect();
        }, this);
        this._model = new TaskModel({
            adapter: this._adapter,
            queue: this._settings.get_string('queue'),
            saveQueue: queue => this._settings.set_string('queue', queue),
            newId: () => GLib.uuid_string_random(),
            onChange: () => this._indicator.sync(),
            onRejected: action => Main.notify(_('Quiet Tasks'), this._rejectedText(action)),
        });
        this._indicator = new Indicator({
            model: this._model,
            settings: this._settings,
            icon: Gio.icon_new_for_string(this.dir.resolve_relative_path('icons/quiet-tasks-symbolic.svg').get_path()),
            openPreferences: () => this.openPreferences(),
            startObsidian: () => {
                startObsidian(this._connection?.openUrl);
                this._model.expectObsidian();
            },
            openTask: async ref => {
                const focused = await this._model?.open(ref);
                if (focused === false)
                    startObsidian(this._connection?.openUrl);
            },
        });
        Main.panel.addToStatusArea(this.uuid, this._indicator);

        Main.wm.addKeybinding(SHORTCUT, this._settings, Meta.KeyBindingFlags.IGNORE_AUTOREPEAT,
            Shell.ActionMode.NORMAL | Shell.ActionMode.OVERVIEW, () => this._indicator.openQuickAdd());

        this._model.start();
    }

    disable() {
        Main.wm.removeKeybinding(SHORTCUT);
        this._settings.disconnectObject(this);
        this._model.stop();
        this._model = null;
        this._adapter = null;
        this._connection = null;
        this._indicator.destroy();
        this._indicator = null;
        this._settings = null;
    }

    _rejectedText(action) {
        switch (action) {
        case 'complete':
            return _('Obsidian could not complete the task.');
        case 'reopen':
            return _('Obsidian could not reopen the task.');
        case 'open':
            return _('Obsidian could not open the task.');
        default:
            return _('Obsidian could not add the task. It is kept in the menu.');
        }
    }
}
