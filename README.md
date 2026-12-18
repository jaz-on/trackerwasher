# TrackerWasher

GNOME Shell extension that removes tracking parameters (`utm_*`, `fbclid`, `gclid`…) from the links you copy. A Linux take on [TrackerZapper](https://github.com/rknightuk/TrackerZapper) by Robb Knight.

Copy `https://example.com/?utm_source=x&fbclid=abc&id=3`, paste `https://example.com/?id=3`.

## Install

Works with GNOME Shell 50 and 51, on any distribution.

```sh
git clone https://github.com/jaz-on/trackerwasher.git ~/.local/share/gnome-shell/extensions/trackerwasher@jaz-on
glib-compile-schemas ~/.local/share/gnome-shell/extensions/trackerwasher@jaz-on/schemas
```

Log out and back in, then:

```sh
gnome-extensions enable trackerwasher@jaz-on
```

`glib-compile-schemas` comes with `glib2-devel` (Fedora), `libglib2.0-bin` (Debian, Ubuntu) or `glib2` (Arch). For the French interface, install the zip built by `scripts/pack.sh` with `gnome-extensions install` instead.

## Use

- The panel icon holds a switch, “Remove tracking from links”. Turned off, links are left as they are.
- `Super+Alt+W` turns it on and off as well.
- Your choice is kept between sessions.

## What it changes

Only plain text that starts with a link, and only when a tracking parameter is found. Images, formatted text and files are never touched. Parameters that carry real content (`id`, `ref`, `cid`…) are kept. Besides its own list, it uses the per-domain rules of [ClearURLs](https://github.com/ClearURLs/Rules), bundled with the extension.

Everything happens on your computer: no network request, nothing stored but the switch and the shortcut.

## Development

```sh
node --test "tests/unit/*.test.js"   # link cleaning, no GNOME needed
tests/headless/run.sh                # clipboard round-trip in a throwaway GNOME Shell
scripts/update-rules.sh              # refresh the ClearURLs rules
scripts/pack.sh <dir>                # build the extension zip
```

Translations live in `po/`: copy `po/trackerwasher@jaz-on.pot` to `po/<lang>.po` to add a language.

## License

GPL-2.0-or-later. The built-in parameter list comes from TrackerZapper (MIT) and the per-domain rules from ClearURLs (LGPL-3.0), see [NOTICE](NOTICE).
