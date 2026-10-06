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
    // The setting is the source of truth: flipping it (as the shortcut does) drives the switch.
    ['setting-off', 'https://example.com/?utm_source=x&id=3', 'https://example.com/?utm_source=x&id=3', () => setWashing(false)],
    ['setting-off-updates-switch', 'https://example.com/?utm_source=x&id=3', 'https://example.com/?utm_source=x&id=3', () => { if (switchItem().state !== false) throw new Error('switch not synced'); }],
    ['setting-on', 'https://example.com/?utm_source=x&id=3', 'https://example.com/?id=3', () => setWashing(true)],
    // Per-domain rules come from data/clearurls.json, loaded asynchronously at enable().
    ['per-domain', 'https://twitter.com/u/status/1?s=20&t=abc&id=3', 'https://twitter.com/u/status/1?id=3'],
    ['per-domain-local-rules', 'https://www.nytimes.com/a.html?emc=x&nl=y&te=1&id=3', 'https://www.nytimes.com/a.html?id=3'],
    ['per-domain-not-elsewhere', 'https://example.com/?s=20&t=abc', 'https://example.com/?s=20&t=abc'],
    ['ovh-fragment', "https://us.ovh.com/us/order/vps/?v=3#/vps/build?selection=~(flavor~'x)", "https://us.ovh.com/us/order/vps/?v=3#/vps/build?selection=~(flavor~'x)"],
];

const UUID = 'trackerwasher@jaz-on';

function switchItem() {
    return Main.panel.statusArea[UUID].menu._getMenuItems()[0];
}

function toggleSwitch() {
    switchItem().toggle();
}

function setWashing(value) {
    Main.extensionManager.lookup(UUID).stateObj._settings.set_boolean('washing', value);
}

// Rich content (HTML only here) must come back byte-for-byte.
function checkRichUntouched(r, done) {
    const html = '<a href="https://example.com/?utm_source=x">link</a> https://example.com/?utm_source=x';
    const cb = St.Clipboard.get_default();
    cb.set_content(St.ClipboardType.CLIPBOARD, 'text/html', new GLib.Bytes(new TextEncoder().encode(html)));
    GLib.timeout_add(GLib.PRIORITY_DEFAULT, 1200, () => {
        cb.get_content(St.ClipboardType.CLIPBOARD, 'text/html', (_c, bytes) => {
            const got = bytes ? new TextDecoder().decode(bytes.get_data()) : null;
            r.cases.push({name: 'rich-untouched', ok: got === html, got, expected: html});
            done();
        });
        return GLib.SOURCE_REMOVE;
    });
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
        if (i === CASES.length) {
            checkRichUntouched(r, () => this._run(r, i + 1));
            return;
        }
        if (i > CASES.length) {
            Gio.File.new_for_path(OUT).replace_contents(JSON.stringify(r, null, 1), null, false, Gio.FileCreateFlags.NONE, null);
            return;
        }
        const [name, input, expected, before] = CASES[i];
        try {
            before?.();
        } catch (e) {
            r.cases.push({name, ok: false, got: String(e), expected});
            this._run(r, i + 1);
            return;
        }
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
