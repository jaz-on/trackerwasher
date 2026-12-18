<p align="center"><img src="icons/trackerwasher.svg?v=machine" alt="TrackerWasher logo: a washing machine with a link and soap bubbles in its door" width="160"></p>

# TrackerWasher

[![CI](https://github.com/jaz-on/trackerwasher/actions/workflows/ci.yml/badge.svg)](https://github.com/jaz-on/trackerwasher/actions/workflows/ci.yml) [![Release](https://img.shields.io/github/v/release/jaz-on/trackerwasher)](https://github.com/jaz-on/trackerwasher/releases/latest) [![License](https://img.shields.io/github/license/jaz-on/trackerwasher)](LICENSE)

GNOME Shell extension that removes tracking parameters (`utm_*`, `fbclid`, `gclid`…) from the links you copy.

Copy `https://example.com/?utm_source=x&fbclid=abc&id=3`, paste `https://example.com/?id=3`.

The idea, and the original list of tracking parameters, come from [TrackerZapper](https://github.com/rknightuk/TrackerZapper), a macOS menu bar app by [Robb Knight](https://rknight.me/). TrackerWasher brings it to GNOME on Linux; all credit for the concept is Robb's.

> [!WARNING]
> **Experimental project.** TrackerWasher is written with the help of AI (Claude), and is also a way for me to learn. I have only tested it for my own use, on Fedora with GNOME. It should work on other Linux distributions running GNOME Shell 50 or 51, but that is untested and comes with no support. Feel free to fork it, or to open issues and pull requests if you know the topic and want to help.

## Install

Needs GNOME Shell 50 or 51. Tested on Fedora only.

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
