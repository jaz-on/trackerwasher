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

// In prose, punctuation right after a link belongs to the sentence, not to the URL: set it
// aside so it is not dropped along with a tracking parameter. A closing parenthesis stays
// in the URL when it balances an opening one (Wikipedia-style "Foo_(bar)" links).
function splitTrailingPunctuation(match) {
    let end = match.length;
    while (end > 0) {
        const ch = match[end - 1];
        if (ch === ')') {
            const body = match.slice(0, end);
            if (body.split('(').length >= body.split(')').length)
                break;
        } else if (!'.,;:!?]'.includes(ch)) {
            break;
        }
        end--;
    }
    return [match.slice(0, end), match.slice(end)];
}

export function isTracker(name) {
    const n = name.toLowerCase();
    return EXACT.has(n) || PREFIXES.some(p => n.startsWith(p));
}

// Per-domain rules (data/clearurls.json, from ClearURLs/Rules, LGPL-3.0). A provider applies to
// a URL when its urlPattern matches and none of its exceptions does; its rules are anchored
// regexes tested against each parameter name. Regexes are compiled on first use.
function compileProviders(data) {
    const providers = [];
    for (const p of Object.values(data?.providers ?? {})) {
        try {
            providers.push({
                url: new RegExp(p.urlPattern, 'i'),
                exceptions: (p.exceptions ?? []).map(e => new RegExp(e, 'i')),
                sources: p.rules ?? [],
                rules: null,
            });
        } catch (_e) {
            // A pattern JS can't parse is skipped; the built-in list still applies.
        }
    }
    return providers;
}

function providerRules(provider) {
    if (!provider.rules) {
        provider.rules = [];
        for (const r of provider.sources) {
            try {
                provider.rules.push(new RegExp(`^(?:${r})$`, 'i'));
            } catch (_e) {
                // Skip this rule only.
            }
        }
    }
    return provider.rules;
}

export function createCleaner(data = null) {
    const providers = compileProviders(data);

    function trackerTest(url) {
        const active = providers.filter(p => p.url.test(url) && !p.exceptions.some(e => e.test(url)));
        return name => isTracker(name) || active.some(p => providerRules(p).some(r => r.test(name)));
    }

    function cleanUrl(url) {
        const hashAt = url.indexOf('#');
        const fragment = hashAt === -1 ? '' : url.slice(hashAt);
        const beforeHash = hashAt === -1 ? url : url.slice(0, hashAt);
        const qAt = beforeHash.indexOf('?');
        if (qAt === -1)
            return url;

        const isTrackerParam = trackerTest(url);
        const params = beforeHash.slice(qAt + 1).split('&');
        // Raw string filtering keeps the remaining params byte-for-byte (no re-encoding).
        // The fragment is never touched: single-page apps keep their routes (and their "?") there.
        const kept = params.filter(p => p !== '' && !isTrackerParam(p.split('=')[0]));
        if (kept.length === params.length)
            return url;

        const base = beforeHash.slice(0, qAt);
        return base + (kept.length ? `?${kept.join('&')}` : '') + fragment;
    }

    function cleanText(text) {
        return text.replace(URL_RE, m => {
            const [url, tail] = splitTrailingPunctuation(m);
            return cleanUrl(url) + tail;
        });
    }

    return {cleanUrl, cleanText};
}

// Built-in list only, no per-domain rules.
export const {cleanUrl, cleanText} = createCleaner();
