// SPDX-License-Identifier: GPL-2.0-or-later

import Gio from 'gi://Gio';
import Meta from 'gi://Meta';
import Shell from 'gi://Shell';
import St from 'gi://St';

import * as PanelMenu from 'resource:///org/gnome/shell/ui/panelMenu.js';
import * as PopupMenu from 'resource:///org/gnome/shell/ui/popupMenu.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';

import {createCleaner} from './lib/clean.js';
import {isWashable} from './lib/mime.js';

Gio._promisify(Gio.File.prototype, 'load_contents_async', 'load_contents_finish');

const KEYBINDING = 'toggle-washing';

export default class TrackerWasherExtension extends Extension {
    enable() {
        // _active tracks the extension lifecycle (cleared in disable(), so in-flight
        // async callbacks stop); the on/off state lives in the "washing" setting.
        this._active = true;
        this._settings = this.getSettings();
        this._clipboard = St.Clipboard.get_default();
        this._selection = Shell.Global.get().get_display().get_selection();
        // Built-in parameter list right away; per-domain rules are swapped in once loaded.
        this._cleaner = createCleaner();
        this._loadRules();

        this._indicator = new PanelMenu.Button(0.0, this.metadata.name, false);
        this._icon = new St.Icon({
            gicon: new Gio.FileIcon({file: this.dir.get_child('icons').get_child('trackerwasher-symbolic.svg')}),
            style_class: 'system-status-icon',
        });
        this._indicator.add_child(this._icon);

        // Keep this switch the first menu item: tests/headless toggles it by index.
        this._toggle = new PopupMenu.PopupSwitchMenuItem(this.gettext('Remove tracking from links'), true);
        this._toggle.connect('toggled', (_item, state) => this._settings.set_boolean('washing', state));
        this._indicator.menu.addMenuItem(this._toggle);
        Main.panel.addToStatusArea(this.uuid, this._indicator);

        // The setting is the single source of truth: switch, icon and shortcut all go through it.
        this._settingsChangedId = this._settings.connect('changed::washing', () => this._syncWashing());
        this._syncWashing();

        Main.wm.addKeybinding(KEYBINDING, this._settings, Meta.KeyBindingFlags.NONE, Shell.ActionMode.NORMAL | Shell.ActionMode.OVERVIEW,
            () => this._settings.set_boolean('washing', !this._settings.get_boolean('washing')));

        this._ownerChangedId = this._selection.connect('owner-changed', (_sel, type) => {
            if (type === Meta.SelectionType.SELECTION_CLIPBOARD)
                this._onClipboardChanged();
        });
    }

    disable() {
        this._active = false;
        Main.wm.removeKeybinding(KEYBINDING);
        if (this._ownerChangedId) {
            this._selection.disconnect(this._ownerChangedId);
            this._ownerChangedId = null;
        }
        if (this._settingsChangedId) {
            this._settings.disconnect(this._settingsChangedId);
            this._settingsChangedId = null;
        }
        this._toggle?.destroy();
        this._toggle = null;
        this._icon?.destroy();
        this._icon = null;
        this._indicator?.destroy();
        this._indicator = null;
        this._clipboard = null;
        this._selection = null;
        this._settings = null;
        this._cleaner = null;
    }

    _syncWashing() {
        const washing = this._settings.get_boolean('washing');
        this._toggle.setToggleState(washing);
        this._icon.opacity = washing ? 255 : 110;
    }

    // Reads the bundled per-domain rules: ClearURLs snapshot + our own additions.
    async _loadRules() {
        try {
            const providers = {};
            for (const name of ['clearurls.json', 'local-rules.json']) {
                const file = this.dir.get_child('data').get_child(name);
                const [bytes] = await file.load_contents_async(null);
                Object.assign(providers, JSON.parse(new TextDecoder().decode(bytes)).providers);
            }
            if (this._active)
                this._cleaner = createCleaner({providers});
        } catch (e) {
            console.error(`${this.metadata.name}: per-domain rules not loaded, using the built-in list (${e.message})`);
        }
    }

    _onClipboardChanged() {
        if (!this._settings.get_boolean('washing'))
            return;
        if (!isWashable(this._selection.get_mimetypes(Meta.SelectionType.SELECTION_CLIPBOARD)))
            return;
        this._clipboard.get_text(St.ClipboardType.CLIPBOARD, (_clip, text) => {
            // The extension may have been disabled while the async read was in flight.
            if (!this._active || !text || !text.startsWith('http'))
                return;
            const cleaned = this._cleaner.cleanText(text);
            // Unchanged -> no re-copy, so our own set_text can't loop.
            if (cleaned !== text)
                this._clipboard.set_text(St.ClipboardType.CLIPBOARD, cleaned);
        });
    }
}
