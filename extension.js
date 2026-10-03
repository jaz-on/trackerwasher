// SPDX-License-Identifier: GPL-2.0-or-later
// Parameter list adapted from TrackerZapper © Robb Knight (MIT), see NOTICE.

import Meta from 'gi://Meta';
import Shell from 'gi://Shell';
import St from 'gi://St';

import * as PanelMenu from 'resource:///org/gnome/shell/ui/panelMenu.js';
import * as PopupMenu from 'resource:///org/gnome/shell/ui/popupMenu.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';

// Parameter list from TrackerZapper (itself from newhouse/url-tracking-stripper).
// Trailing "_" = prefix match, otherwise exact match: the original prefix-matched
// everything, which also ate legit params such as "reference" or "cidr".
const PREFIXES = [
    'hsa_', 'matomo_', 'mc_', 'mtm_', 'ns_', 'piwik_', 'pk_', 'sr_', 'stm_',
    'trk_', 'utm_', 'vero_',
];
const EXACT = new Set([
    '_bta_c', '_bta_tid', '_ga', '_hsenc', '_hsmi', '_ke', '_openstat', 'cid',
    'dm_i', 'ef_id', 'epik', 'fbclid', 'gclid', 'gclsrc', 'gdffi', 'gdfms',
    'gdftrk', 'igshid', 'mkwid', 'msclkid', 'oly_anon_id', 'oly_enc_id', 'otc',
    'pcrid', 'rb_clickid', 'redirect_log_mongo_id', 'redirect_mongo_id', 'ref',
    's_kwcid', 'sb_referer_host', 'scrolla', 'soc_src', 'soc_trk', 'spm',
    'srcid',
]);

const URL_RE = /https?:\/\/[^\s<>"']+/g;

function isTracker(name) {
    const n = name.toLowerCase();
    return EXACT.has(n) || PREFIXES.some(p => n.startsWith(p));
}

function cleanUrl(url) {
    const hashAt = url.indexOf('#');
    const fragment = hashAt === -1 ? '' : url.slice(hashAt);
    const beforeHash = hashAt === -1 ? url : url.slice(0, hashAt);
    const qAt = beforeHash.indexOf('?');
    if (qAt === -1)
        return url;

    const params = beforeHash.slice(qAt + 1).split('&');
    // Raw string filtering keeps the remaining params byte-for-byte (no re-encoding).
    const kept = params.filter(p => p !== '' && !isTracker(p.split('=')[0]));
    if (kept.length === params.length)
        return url;

    const base = beforeHash.slice(0, qAt);
    return base + (kept.length ? `?${kept.join('&')}` : '') + fragment;
}

export function cleanText(text) {
    return text.replace(URL_RE, m => cleanUrl(m));
}

export default class TrackerWasherExtension extends Extension {
    enable() {
        this._enabled = true;
        this._clipboard = St.Clipboard.get_default();
        this._selection = Shell.Global.get().get_display().get_selection();

        this._indicator = new PanelMenu.Button(0.0, 'TrackerWasher', false);
        this._icon = new St.Icon({icon_name: 'edit-clear-symbolic', style_class: 'system-status-icon'});
        this._indicator.add_child(this._icon);

        this._toggle = new PopupMenu.PopupSwitchMenuItem('Zapping', true);
        this._toggle.connect('toggled', (_item, state) => {
            this._enabled = state;
            this._icon.opacity = state ? 255 : 110;
        });
        this._indicator.menu.addMenuItem(this._toggle);
        Main.panel.addToStatusArea('trackerwasher@jaz-on', this._indicator);

        this._ownerChangedId = this._selection.connect('owner-changed', (_sel, type) => {
            if (type === Meta.SelectionType.SELECTION_CLIPBOARD)
                this._onClipboardChanged();
        });
    }

    disable() {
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
    }

    _onClipboardChanged() {
        if (!this._enabled)
            return;
        this._clipboard.get_text(St.ClipboardType.CLIPBOARD, (_clip, text) => {
            if (!this._enabled || !text || !text.startsWith('http'))
                return;
            const cleaned = cleanText(text);
            // Unchanged -> no re-copy, so our own set_text can't loop.
            if (cleaned !== text)
                this._clipboard.set_text(St.ClipboardType.CLIPBOARD, cleaned);
        });
    }
}
