// SPDX-License-Identifier: GPL-2.0-or-later
// Run: node --test "tests/unit/*.test.js"
import test from 'node:test';
import assert from 'node:assert/strict';
import {cleanText, cleanUrl, isTracker} from '../../lib/clean.js';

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
