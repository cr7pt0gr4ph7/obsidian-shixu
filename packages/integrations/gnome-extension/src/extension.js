import GLib from 'gi://GLib';
import Meta from 'gi://Meta';
import Shell from 'gi://Shell';

import {Extension, gettext as _} from 'resource:///org/gnome/shell/extensions/extension.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as MessageTray from 'resource:///org/gnome/shell/ui/messageTray.js';

import {parseConnection} from './core/api.js';
import {HttpAdapter} from './core/http-adapter.js';
import {TaskModel} from './core/model.js';
import {iconOf} from './icons.js';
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
            onChange: () => {
                this._indicator.sync();
                if (!this._model.hasWaiting)
                    this._waitingNotice?.destroy();
            },
            onRejected: action => Main.notify(_('Quiet Tasks'), this._rejectedText(action)),
            onWaiting: (text, connection) => this._tellWaiting(text, connection),
        });
        this._indicator = new Indicator({
            model: this._model,
            settings: this._settings,
            iconOf: name => iconOf(this.dir, name),
            openPreferences: () => this.openPreferences(),
            startObsidian: () => {
                startObsidian(this._connection);
                this._model.expectObsidian();
            },
            openTask: async ref => {
                const focused = await this._model?.open(ref);
                if (focused === false)
                    startObsidian(this._connection);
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
        this._waitingNotice?.destroy();
        this._adapter = null;
        this._connection = null;
        this._indicator.destroy();
        this._indicator = null;
        this._settings = null;
    }

    // @tg: implements:: [[openspec:gnome-extension#Notification about a waiting task]]
    _tellWaiting(text, connection) {
        this._waitingNotice?.destroy();
        const offline = connection === 'offline';
        const source = new MessageTray.Source({title: _('Quiet Tasks'), icon: iconOf(this.dir, this._settings.get_string('icon'))});
        Main.messageTray.add(source);
        // The text of a notification is no markup unless `useBodyMarkup` is set
        const notice = new MessageTray.Notification({
            source,
            title: offline ? _('Obsidian is not running') : _('Not connected to Obsidian'),
            body: (offline
                ? _('“%s” will be sent once Obsidian is open.')
                : _('“%s” is waiting. Click to connect.')).replace('%s', () => text),
        });
        notice.connect('activated', () => offline ? this._indicator.menu.open() : this.openPreferences());
        notice.connect('destroy', () => {
            this._waitingNotice = null;
        });
        this._waitingNotice = notice;
        source.addNotification(notice);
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
