import GLib from 'gi://GLib';
import Gio from 'gi://Gio';
import St from 'gi://St';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';

// Result path comes from run.sh.
const OUT = GLib.getenv('TW_RESULT');
const CASES = [
    ['strip', 'https://example.com/?utm_source=x&fbclid=abc&id=3', 'https://example.com/?id=3'],
    ['keep-legit', 'https://example.com/?reference=ok&page=2', 'https://example.com/?reference=ok&page=2'],
    ['plain-text', 'bonjour ?utm_source=x', 'bonjour ?utm_source=x'],
    ['fragment', 'https://example.com/a?utm_medium=m#top', 'https://example.com/a#top'],
    // The panel switch is the first menu item; toggle() flips it and emits 'toggled'.
    ['switch-off', 'https://example.com/?utm_source=x&id=3', 'https://example.com/?utm_source=x&id=3', toggleSwitch],
    ['switch-on', 'https://example.com/?utm_source=x&id=3', 'https://example.com/?id=3', toggleSwitch],
];

function toggleSwitch() {
    const button = Main.panel.statusArea['trackerwasher@jaz-on'];
    button.menu._getMenuItems()[0].toggle();
}

export default class T extends Extension {
    enable() {
        this._results = [];
        this._id = GLib.timeout_add_seconds(GLib.PRIORITY_DEFAULT, 3, () => {
            this._id = 0;
            const r = {enabled: null, cases: []};
            try {
                Main.extensionManager.enableExtension('trackerwasher@jaz-on');
            } catch (e) { r.enableError = String(e); }
            GLib.timeout_add_seconds(GLib.PRIORITY_DEFAULT, 2, () => {
                const ext = Main.extensionManager.lookup('trackerwasher@jaz-on');
                r.enabled = ext ? ext.state : 'missing'; // 1 = ACTIVE
                r.error = ext?.error ?? null;
                this._run(r, 0);
                return GLib.SOURCE_REMOVE;
            });
            return GLib.SOURCE_REMOVE;
        });
    }
    _run(r, i) {
        if (i >= CASES.length) {
            Gio.File.new_for_path(OUT).replace_contents(JSON.stringify(r, null, 1), null, false, Gio.FileCreateFlags.NONE, null);
            return;
        }
        const [name, input, expected, before] = CASES[i];
        before?.();
        const cb = St.Clipboard.get_default();
        cb.set_text(St.ClipboardType.CLIPBOARD, input);
        GLib.timeout_add(GLib.PRIORITY_DEFAULT, 1200, () => {
            cb.get_text(St.ClipboardType.CLIPBOARD, (_c, text) => {
                r.cases.push({name, ok: text === expected, got: text, expected});
                this._run(r, i + 1);
            });
            return GLib.SOURCE_REMOVE;
        });
    }
    disable() {
        if (this._id) GLib.source_remove(this._id);
    }
}
