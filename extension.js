// SPDX-License-Identifier: GPL-2.0-or-later

import Meta from 'gi://Meta';
import Shell from 'gi://Shell';
import St from 'gi://St';

import * as PanelMenu from 'resource:///org/gnome/shell/ui/panelMenu.js';
import * as PopupMenu from 'resource:///org/gnome/shell/ui/popupMenu.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';

import {cleanText} from './lib/clean.js';

export default class TrackerWasherExtension extends Extension {
    enable() {
        // _active tracks the extension lifecycle (cleared in disable(), so in-flight
        // clipboard callbacks stop); the panel switch lives in the "washing" setting.
        this._active = true;
        this._settings = this.getSettings();
        this._clipboard = St.Clipboard.get_default();
        this._selection = Shell.Global.get().get_display().get_selection();

        const washing = this._settings.get_boolean('washing');
        this._indicator = new PanelMenu.Button(0.0, this.metadata.name, false);
        this._icon = new St.Icon({icon_name: 'edit-clear-symbolic', style_class: 'system-status-icon'});
        this._icon.opacity = washing ? 255 : 110;
        this._indicator.add_child(this._icon);

        // Keep this switch the first menu item: tests/headless toggles it by index.
        this._toggle = new PopupMenu.PopupSwitchMenuItem(this.gettext('Wash copied links'), washing);
        this._toggle.connect('toggled', (_item, state) => {
            this._settings.set_boolean('washing', state);
            this._icon.opacity = state ? 255 : 110;
        });
        this._indicator.menu.addMenuItem(this._toggle);
        Main.panel.addToStatusArea(this.uuid, this._indicator);

        this._ownerChangedId = this._selection.connect('owner-changed', (_sel, type) => {
            if (type === Meta.SelectionType.SELECTION_CLIPBOARD)
                this._onClipboardChanged();
        });
    }

    disable() {
        this._active = false;
        if (this._ownerChangedId) {
            this._selection.disconnect(this._ownerChangedId);
            this._ownerChangedId = null;
        }
        this._indicator?.destroy();
        this._indicator = null;
        this._icon = null;
        this._toggle = null;
        this._clipboard = null;
        this._selection = null;
        this._settings = null;
    }

    _onClipboardChanged() {
        if (!this._settings.get_boolean('washing'))
            return;
        this._clipboard.get_text(St.ClipboardType.CLIPBOARD, (_clip, text) => {
            // The extension may have been disabled while the async read was in flight.
            if (!this._active || !text || !text.startsWith('http'))
                return;
            const cleaned = cleanText(text);
            // Unchanged -> no re-copy, so our own set_text can't loop.
            if (cleaned !== text)
                this._clipboard.set_text(St.ClipboardType.CLIPBOARD, cleaned);
        });
    }
}
