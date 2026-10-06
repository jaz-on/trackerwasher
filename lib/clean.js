// SPDX-License-Identifier: GPL-2.0-or-later
// Parameter list adapted from TrackerZapper © Robb Knight (MIT), see NOTICE.
// Pure JS, no GNOME imports: runs under gjs and under node (tests/unit).

// Parameter list from TrackerZapper (itself from newhouse/url-tracking-stripper).
// Trailing "_" = prefix match, otherwise exact match: the original prefix-matched
// everything, which also ate legit params such as "reference" or "cidr".
// Dropped from the original on purpose because they often carry real state:
// "cid", "ref", "otc", and the "sr_" prefix.
const PREFIXES = [
    'hsa_', 'matomo_', 'mtm_', 'ns_', 'piwik_', 'pk_', 'stm_',
    'trk_', 'utm_', 'vero_',
];
const EXACT = new Set([
    '_bta_c', '_bta_tid', '_ga', '_hsenc', '_hsmi', '_ke', '_openstat',
    'dm_i', 'ef_id', 'epik', 'fbclid', 'gclid', 'gclsrc', 'gdffi', 'gdfms',
    'gdftrk', 'igshid', 'mc_cid', 'mc_eid', 'mkwid', 'msclkid', 'oly_anon_id',
    'oly_enc_id', 'pcrid', 'rb_clickid', 'redirect_log_mongo_id',
    'redirect_mongo_id', 's_kwcid', 'sb_referer_host', 'scrolla', 'soc_src',
    'soc_trk', 'spm', 'srcid',
]);

const URL_RE = /https?:\/\/[^\s<>"']+/g;

export function isTracker(name) {
    const n = name.toLowerCase();
    return EXACT.has(n) || PREFIXES.some(p => n.startsWith(p));
}

export function cleanUrl(url) {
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
