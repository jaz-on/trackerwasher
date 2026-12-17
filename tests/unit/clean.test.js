// SPDX-License-Identifier: GPL-2.0-or-later
// Run: node --test "tests/unit/*.test.js"
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {cleanText, cleanUrl, createCleaner, isTracker} from '../../lib/clean.js';
import {isWashable} from '../../lib/mime.js';

const cases = [
    ['strips utm and fbclid', 'https://example.com/?utm_source=x&fbclid=abc&id=3', 'https://example.com/?id=3'],
    ['drops "?" when nothing is left', 'https://example.com/a?utm_medium=m&gclid=1', 'https://example.com/a'],
    ['keeps the fragment', 'https://example.com/a?utm_medium=m#top', 'https://example.com/a#top'],
    ['keeps legit look-alikes', 'https://example.com/?reference=ok&cidr=1&page=2', 'https://example.com/?reference=ok&cidr=1&page=2'],
    ['keeps cid, ref and otc', 'https://example.com/?cid=7&ref=main&otc=1', 'https://example.com/?cid=7&ref=main&otc=1'],
    ['strips mailchimp ids', 'https://example.com/?mc_cid=a&mc_eid=b&x=1', 'https://example.com/?x=1'],
    ['is case-insensitive', 'https://example.com/?UTM_Source=x&FBCLID=1&id=3', 'https://example.com/?id=3'],
    ['leaves untouched URLs byte-identical', 'https://example.com/?q=caf%C3%A9&a=1+2', 'https://example.com/?q=caf%C3%A9&a=1+2'],
    ['keeps remaining params byte-for-byte', 'https://example.com/?q=caf%C3%A9&utm_x=1&a=1+2', 'https://example.com/?q=caf%C3%A9&a=1+2'],
    ['cleans several URLs in a text', 'a https://a.fr/?utm_x=1 b https://b.fr/?id=2&gclid=3 c', 'a https://a.fr/ b https://b.fr/?id=2 c'],
    ['ignores non-URL text', 'bonjour ?utm_source=x', 'bonjour ?utm_source=x'],
    ['handles empty segments', 'https://example.com/?&&utm_x=1&id=2&', 'https://example.com/?id=2'],
];

for (const [name, input, expected] of cases) {
    test(name, () => assert.equal(cleanText(input), expected));
}

test('cleanUrl without query returns the input', () => {
    assert.equal(cleanUrl('https://example.com/path#x'), 'https://example.com/path#x');
});

test('isTracker: exact names and prefixes', () => {
    assert.ok(isTracker('fbclid'));
    assert.ok(isTracker('utm_campaign'));
    assert.ok(!isTracker('utm'));
    assert.ok(!isTracker('sr_page'));
});

test('keeps a "?" inside the fragment untouched (single-page app routes)', () => {
    const url = 'https://us.ovh.com/us/order/vps/?v=3#/vps/build?selection=~(flavor~\'vps-starter-1-2-20~datacenters~(BHS~1))';
    assert.equal(cleanText(url), url);
    assert.equal(cleanText(url.replace('?v=3', '?v=3&utm_source=x')), url);
});

test('per-domain parameters are left alone without the ClearURLs data', () => {
    assert.equal(cleanText('https://www.ebay.fr/itm/1?_trksid=p1&id=2'), 'https://www.ebay.fr/itm/1?_trksid=p1&id=2');
});

// Per-domain rules, from the bundled ClearURLs snapshot.
const load = f => JSON.parse(readFileSync(new URL(`../../data/${f}`, import.meta.url), 'utf8')).providers;
const data = {providers: {...load('clearurls.json'), ...load('local-rules.json')}};
const withRules = createCleaner(data).cleanText;

test('per-domain: Twitter "s" and "t" are stripped on twitter.com only', () => {
    assert.equal(withRules('https://twitter.com/u/status/1?s=20&t=abc'), 'https://twitter.com/u/status/1');
    assert.equal(withRules('https://example.com/?s=search&t=1'), 'https://example.com/?s=search&t=1');
});

test('per-domain: eBay _trksid', () => {
    assert.equal(withRules('https://www.ebay.fr/itm/1?_trksid=p1&id=2'), 'https://www.ebay.fr/itm/1?id=2');
});

test('per-domain: Amazon tracking, keeps the product', () => {
    assert.equal(
        withRules('https://www.amazon.fr/dp/B000ABC?pd_rd_r=x&qid=1&language=fr_FR'),
        'https://www.amazon.fr/dp/B000ABC?language=fr_FR');
});

test('per-domain: Amazon keeps "th" (variant selection)', () => {
    assert.equal(withRules('https://www.amazon.fr/dp/B000ABC?th=1&qid=1'), 'https://www.amazon.fr/dp/B000ABC?th=1');
});

test('per-domain rules still keep cid, ref and otc', () => {
    const u = 'https://example.com/?cid=7&ref=main&otc=1';
    assert.equal(withRules(u), u);
});

test('per-domain rules: exceptions are respected (GitHub keeps ref)', () => {
    const u = 'https://github.com/o/r/blob/main/x?ref=abc';
    assert.equal(withRules(u), u);
});

test('invalid provider patterns are skipped, built-in list still works', () => {
    const bad = createCleaner({providers: {x: {urlPattern: '(', rules: ['('], exceptions: ['(']}}});
    assert.equal(bad.cleanText('https://example.com/?utm_x=1&id=2'), 'https://example.com/?id=2');
});

test('isWashable: plain text flavours only', () => {
    const plain = ['text/plain;charset=utf-8', 'text/plain', 'UTF8_STRING', 'STRING', 'TEXT', 'COMPOUND_TEXT'];
    assert.ok(isWashable(plain));
    assert.ok(isWashable([]));
});

test('isWashable: refuses rich, image and file flavours', () => {
    for (const rich of ['text/html', 'text/rtf', 'application/rtf', 'image/png', 'text/uri-list',
        'x-special/gnome-copied-files', 'application/pdf', 'audio/ogg'])
        assert.ok(!isWashable(['text/plain', rich]), rich);
});

// Requests from TrackerZapper's issues (#13, #14, #19, #23), the project that inspired this one.
test('TrackerZapper #14: eBay _trksid', () => {
    assert.equal(withRules('https://www.ebay.co.uk/itm/Mug-/284485984549?&_trksid=p2056016.m2516.l5255'),
        'https://www.ebay.co.uk/itm/Mug-/284485984549');
});

test('TrackerZapper #19: New York Times newsletter parameters', () => {
    assert.equal(withRules('https://www.nytimes.com/2022/02/03/opinion/a.html?emc=edit_nn_20220203&nl=the-morning&te=1'),
        'https://www.nytimes.com/2022/02/03/opinion/a.html');
});

test('TrackerZapper #23: Bloomberg srnd and leadSource', () => {
    assert.equal(withRules('https://www.bloomberg.com/opinion/articles/2023-06-27/x?srnd=premium&leadSource=reddit_wall'),
        'https://www.bloomberg.com/opinion/articles/2023-06-27/x');
});

test('TrackerZapper #13: "s" on twitter.com and x.com only', () => {
    assert.equal(withRules('https://twitter.com/u/status/1?s=19&lang=en'), 'https://twitter.com/u/status/1?lang=en');
    assert.equal(withRules('https://x.com/u/status/1?s=20&t=abc'), 'https://x.com/u/status/1');
    assert.equal(withRules('https://box.com/?s=1&t=2'), 'https://box.com/?s=1&t=2');
});

test('#7: punctuation after a link stays with the sentence', () => {
    assert.equal(cleanText('https://example.com/?id=1&utm_source=x, voir la suite.'), 'https://example.com/?id=1, voir la suite.');
    assert.equal(cleanText('https://example.com/?utm_source=x). fin'), 'https://example.com/). fin');
    assert.equal(cleanText('(voir https://example.com/?utm_source=x)'), '(voir https://example.com/)');
    assert.equal(cleanText('https://example.com/?id=1&utm_source=x!?;:]'), 'https://example.com/?id=1!?;:]');
});

test('#7: a parenthesis that belongs to the URL is kept', () => {
    assert.equal(cleanText('https://en.wikipedia.org/wiki/Foo_(bar)?utm_source=x'), 'https://en.wikipedia.org/wiki/Foo_(bar)');
    assert.equal(cleanText('https://en.wikipedia.org/wiki/Foo_(bar)'), 'https://en.wikipedia.org/wiki/Foo_(bar)');
    assert.equal(cleanText('https://example.com/?q=a.b&id=1'), 'https://example.com/?q=a.b&id=1');
});

test('#7: local rules stop at the end of the domain', () => {
    const c = createCleaner(data);
    assert.equal(c.cleanText('https://x.company.fr/page?s=42&t=abc'), 'https://x.company.fr/page?s=42&t=abc');
    assert.equal(c.cleanText('https://xycom.example/a?s=1'), 'https://xycom.example/a?s=1');
    assert.equal(c.cleanText('https://twitter.community.example/a?s=1'), 'https://twitter.community.example/a?s=1');
    assert.equal(c.cleanText('https://twitter.com/u/status/1?s=19'), 'https://twitter.com/u/status/1');
    assert.equal(c.cleanText('https://bloomberg.community.example/a?srnd=1'), 'https://bloomberg.community.example/a?srnd=1');
    assert.equal(c.cleanText('https://x.com/a/status/1?s=20&t=abc'), 'https://x.com/a/status/1');
    assert.equal(c.cleanText('https://www.x.com/a?s=20'), 'https://www.x.com/a');
    assert.equal(c.cleanText('https://x.com:443/a?s=20'), 'https://x.com:443/a');
    assert.equal(c.cleanText('https://x.com?s=20'), 'https://x.com');
    assert.equal(c.cleanText('https://www.nytimes.com/2026/a.html?page=2&emc=y'), 'https://www.nytimes.com/2026/a.html?page=2');
});
