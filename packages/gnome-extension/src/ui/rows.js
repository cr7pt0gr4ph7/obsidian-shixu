// The entries of the menu. Task text comes from notes and is only ever shown as plain text, never as markup.
import Atk from 'gi://Atk';
import Clutter from 'gi://Clutter';
import GObject from 'gi://GObject';
import Pango from 'gi://Pango';
import St from 'gi://St';

import {gettext as _} from 'resource:///org/gnome/shell/extensions/extension.js';
import * as PopupMenu from 'resource:///org/gnome/shell/ui/popupMenu.js';

/** An entry that does not take the keyboard focus from the text field when the pointer moves over it */
export const ActionRow = GObject.registerClass(
class QuietTasksActionRow extends PopupMenu.PopupBaseMenuItem {
    _init(iconName, text, onActivate) {
        super._init({hover: false, style_class: 'quiet-tasks-row'});
        this._onActivate = onActivate;

        this.icon = new St.Icon({icon_name: iconName, style_class: 'popup-menu-icon', y_align: Clutter.ActorAlign.CENTER});
        this.add_child(this.icon);

        this.label = new St.Label({text, x_expand: true, y_align: Clutter.ActorAlign.CENTER});
        this.label.clutter_text.ellipsize = Pango.EllipsizeMode.END;
        this.add_child(this.label);
        this.label_actor = this.label;
    }

    /** Does not emit `activate`, which would close the menu */
    activate() {
        this._onActivate();
    }
});

export const TaskRow = GObject.registerClass(
class QuietTasksTaskRow extends ActionRow {
    _init(onToggle, onOpen) {
        super._init('', '', onToggle);
        this.accessible_role = Atk.Role.CHECK_MENU_ITEM;
        this.icon.add_style_class_name('quiet-tasks-check');

        this._detail = new St.Label({style_class: 'quiet-tasks-detail', y_align: Clutter.ActorAlign.CENTER});
        this.add_child(this._detail);

        // A button inside the entry: a click on it does not reach the entry
        const open = new St.Button({
            style_class: 'quiet-tasks-open',
            // With `icon_name` the button would pick a much larger icon
            child: new St.Icon({icon_name: 'go-next-symbolic', style_class: 'popup-menu-icon'}),
            accessible_name: _('Show in Obsidian'),
            can_focus: true,
            y_align: Clutter.ActorAlign.CENTER,
        });
        open.connect('clicked', onOpen);
        this.add_child(open);
        this.openButton = open;
    }

    /** Move between the entry and its button. The shell never moves the focus into an entry that has it itself */
    vfunc_key_press_event(event) {
        const key = event.get_key_symbol();
        const rtl = this.get_text_direction() === Clutter.TextDirection.RTL;
        const onButton = this.openButton.has_key_focus();
        if (!onButton && (key === Clutter.KEY_Tab || key === (rtl ? Clutter.KEY_Left : Clutter.KEY_Right))) {
            this.openButton.grab_key_focus();
            return Clutter.EVENT_STOP;
        }
        if (onButton && (key === Clutter.KEY_ISO_Left_Tab || key === (rtl ? Clutter.KEY_Right : Clutter.KEY_Left))) {
            this.grab_key_focus();
            return Clutter.EVENT_STOP;
        }
        return onButton ? Clutter.EVENT_PROPAGATE : super.vfunc_key_press_event(event);
    }

    /** @param {{title: string, detail: string, done: boolean}} task */
    update({title, detail, done}) {
        this.label.text = title;
        this._detail.text = detail;
        this._detail.visible = detail !== '';
        this.icon.icon_name = done ? 'object-select-symbolic' : '';
        if (done) {
            this.add_style_class_name('quiet-tasks-done');
            this.add_accessible_state(Atk.StateType.CHECKED);
        } else {
            this.remove_style_class_name('quiet-tasks-done');
            this.remove_accessible_state(Atk.StateType.CHECKED);
        }
    }
});
