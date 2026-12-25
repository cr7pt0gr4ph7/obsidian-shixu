// The icon in the top bar and its menu.
import Clutter from 'gi://Clutter';
import Gio from 'gi://Gio';
import GObject from 'gi://GObject';
import Pango from 'gi://Pango';
import St from 'gi://St';

import {gettext as _, ngettext} from 'resource:///org/gnome/shell/extensions/extension.js';
import {ensureActorVisibleInScrollView} from 'resource:///org/gnome/shell/misc/animationUtils.js';
import * as PanelMenu from 'resource:///org/gnome/shell/ui/panelMenu.js';
import * as PopupMenu from 'resource:///org/gnome/shell/ui/popupMenu.js';

import {oneLine} from '../core/tasks.js';
import {canStartObsidian} from '../obsidian.js';
import {ActionRow, TaskRow} from './rows.js';

/** A line that only informs. It takes as many lines as it needs and never the keyboard focus */
function messageRow(text) {
    const row = new PopupMenu.PopupMenuItem(text, {
        reactive: false, can_focus: false, style_class: 'quiet-tasks-message',
    });
    row.label.x_expand = true;
    row.label.clutter_text.line_wrap = true;
    row.label.clutter_text.ellipsize = Pango.EllipsizeMode.NONE;
    return row;
}

// @tg: implements:: [[openspec:gnome-extension#Today's tasks in the top bar]]
export const Indicator = GObject.registerClass(
class QuietTasksIndicator extends PanelMenu.Button {
    /**
     * @param {object} options
     * @param {import('../core/model.js').TaskModel} options.model
     * @param {Gio.Settings} options.settings
     * @param {(name: string) => Gio.Icon} options.iconOf
     * @param {() => void} options.openPreferences
     * @param {() => void} options.startObsidian
     * @param {(ref: string) => void} options.openTask
     */
    _init({model, settings, iconOf, openPreferences, startObsidian, openTask}) {
        super._init(0.5, _('Quiet Tasks'));
        this._model = model;
        this._openTask = openTask;
        this._closeAfterAdding = false;
        /** Rows by key, so that a change does not take the focus away */
        this._rows = new Map();

        const box = new St.BoxLayout({style_class: 'panel-status-menu-box'});
        this._icon = new St.Icon({style_class: 'system-status-icon'});
        box.add_child(this._icon);
        this._count = new St.Label({style_class: 'quiet-tasks-count', y_align: Clutter.ActorAlign.CENTER});
        box.add_child(this._count);
        this.add_child(box);
        // @tg: implements:: [[openspec:gnome-extension#Choice of the icon]]
        const syncIcon = () => {
            this._icon.gicon = iconOf(settings.get_string('icon'));
        };
        syncIcon();
        settings.connectObject('changed::show-count', () => this._syncCount(), 'changed::icon', syncIcon, this);
        this._settings = settings;

        this._addEntry();
        this._addList();
        this.menu.addMenuItem(new PopupMenu.PopupSeparatorMenuItem());
        this._startRow = new ActionRow('media-playback-start-symbolic', '', () => {
            this.menu.close();
            startObsidian();
        });
        this.menu.addMenuItem(this._startRow);
        this._settingsRow = new ActionRow('preferences-system-symbolic', _('Settings'), () => {
            this.menu.close();
            openPreferences();
        });
        this.menu.addMenuItem(this._settingsRow);

        // The shell gives the focus to the menu itself when it opens; the field is the place to start
        this.menu.actor.connect('key-focus-in', () => this._entry.grab_key_focus());
        this.menu.connect('open-state-changed', (_menu, open) => this._onOpenChanged(open));
        this.sync();
    }

    /** Open the menu with the cursor in the field; it closes again when the task was added */
    openQuickAdd() {
        this.menu.open();
        this._closeAfterAdding = true;
    }

    /** Show the model's state */
    sync() {
        this._syncCount();
        if (this.menu.isOpen)
            this._syncMenu();
    }

    _addEntry() {
        const item = new PopupMenu.PopupBaseMenuItem({reactive: false, can_focus: false});
        this._entry = new St.Entry({
            style_class: 'quiet-tasks-entry',
            hint_text: _('New task'),
            accessible_name: _('New task'),
            can_focus: true,
            x_expand: true,
        });
        this._entry.clutter_text.max_length = 500;
        this._entry.clutter_text.connect('activate', () => {
            if (!this._entry.text.trim())
                return;
            this._model.add(this._entry.text);
            this._entry.text = '';
            if (this._closeAfterAdding)
                this.menu.close();
        });
        item.add_child(this._entry);
        this.menu.addMenuItem(item);
    }

    _addList() {
        this._list = new PopupMenu.PopupMenuSection();
        this._scroll = new St.ScrollView({
            style_class: 'quiet-tasks-scroll',
            hscrollbar_policy: St.PolicyType.NEVER,
            vscrollbar_policy: St.PolicyType.AUTOMATIC,
            overlay_scrollbars: true,
            child: this._list.actor,
        });
        const section = new PopupMenu.PopupMenuSection();
        section.actor.add_child(this._scroll);
        this.menu.addMenuItem(section);
    }

    _onOpenChanged(open) {
        if (open) {
            this._closeAfterAdding = false;
            this._startRow.visible = canStartObsidian();
            this._model.wake();
            this._syncMenu();
            this._scroll.vadjustment.value = 0;
        } else {
            this._model.menuClosed();
        }
    }

    _syncCount() {
        const {count} = this._model;
        this._count.text = `${count ?? ''}${this._model.truncated ? '+' : ''}`;
        this._count.visible = Boolean(count) && this._settings.get_boolean('show-count');
        this.accessible_name = count === null
            ? _('Quiet Tasks')
            : ngettext('Quiet Tasks, %d open task', 'Quiet Tasks, %d open tasks', count).replace('%d', `${count}`);
    }

    /** Bring the rows in line with the model, keeping those that stay */
    _syncMenu() {
        this._startRow.label.text = this._model.connection === 'online' ? _('Show Obsidian') : _('Start Obsidian');
        const wanted = this._wantedRows();
        const keys = new Set(wanted.map(row => row.key));
        for (const [key, row] of this._rows) {
            if (!keys.has(key)) {
                if (row.has_key_focus())
                    this._entry.grab_key_focus();
                row.destroy();
                this._rows.delete(key);
            }
        }
        wanted.forEach(({key, create, update}, index) => {
            let row = this._rows.get(key);
            if (!row) {
                row = create();
                row.connect('key-focus-in', () => ensureActorVisibleInScrollView(this._scroll, row));
                this._rows.set(key, row);
                this._list.addMenuItem(row, index);
            } else {
                this._list.box.set_child_at_index(row, index);
            }
            update?.(row);
        });
    }

    _wantedRows() {
        const {connection, queue, groups, context, truncated, addedTo} = this._model;
        const rows = [];
        const message = text => rows.push({
            key: `message:${text}`,
            create: () => messageRow(text),
        });
        const heading = text => rows.push({
            key: `heading:${text}`,
            create: () => new PopupMenu.PopupSeparatorMenuItem(text),
        });

        if (addedTo !== null)
            message(_('Added to %s').replace('%s', () => oneLine(addedTo)));
        if (connection === 'offline')
            message(_('Obsidian is not running'));
        else if (connection === 'unpaired')
            message(_('Not connected to Obsidian yet. Open the settings to connect.'));

        if (queue.length > 0) {
            heading(_('Waiting to be sent'));
            for (const {id, text, rejected} of queue) {
                rows.push({
                    key: `queued:${id}`,
                    create: () => new ActionRow('document-edit-symbolic', oneLine(text), () => this._edit(id)),
                    update: row => {
                        row.icon.icon_name = rejected ? 'dialog-warning-symbolic' : 'document-edit-symbolic';
                    },
                });
            }
        }

        if (connection !== 'online')
            return rows;
        if (context !== null)
            message(_('Only tasks of the context %s').replace('%s', () => oneLine(context)));
        if (groups.overdue.length > 0) {
            heading(_('Overdue'));
            rows.push(...groups.overdue.map(task => this._taskRow(task)));
        }
        heading(_('Today'));
        rows.push(...groups.today.map(task => this._taskRow(task)));
        if (groups.today.length === 0)
            message(_('No tasks for today'));
        if (truncated)
            message(_('Obsidian has more tasks for today'));
        return rows;
    }

    _taskRow({ref, title, status, closed, list, time}) {
        const mark = closed ? '' : status === 'in-progress' ? _('In progress') : status === 'waiting' ? _('Waiting') : '';
        return {
            key: `task:${ref}`,
            create: () => new TaskRow(() => this._model.toggle(ref), () => {
                this.menu.close();
                this._openTask(ref);
            }),
            update: row => row.update({
                title: oneLine(title),
                detail: [mark, time, oneLine(list)].filter(Boolean).join(' · '),
                done: closed,
            }),
        };
    }

    /** Put a waiting task's text back into the field */
    _edit(id) {
        if (this._entry.text.trim())
            return;
        const text = this._model.takeBack(id);
        if (text === null)
            return;
        this._entry.text = text;
        this._entry.grab_key_focus();
    }
});
