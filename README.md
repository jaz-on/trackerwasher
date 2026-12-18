<p align="center"><img src="icons/trackerwasher.svg" alt="TrackerWasher logo: a washing machine with a link and soap bubbles in its door" width="160"></p>

# TrackerWasher

[![CI](https://github.com/jaz-on/trackerwasher/actions/workflows/ci.yml/badge.svg)](https://github.com/jaz-on/trackerwasher/actions/workflows/ci.yml) [![Release](https://img.shields.io/github/v/release/jaz-on/trackerwasher)](https://github.com/jaz-on/trackerwasher/releases/latest) [![License: GPL-2.0](https://img.shields.io/badge/license-GPL--2.0-blue)](LICENSE) [![GNOME Extensions](https://img.shields.io/badge/GNOME-Extensions-4a86cf?logo=gnome&logoColor=white)](https://extensions.gnome.org/extension/12400/trackerwasher/) [![Downloads](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fextensions.gnome.org%2Fextension-info%2F%3Fuuid%3Dtrackerwasher%40jaz-on&query=%24.downloads&label=downloads)](https://extensions.gnome.org/extension/12400/trackerwasher/)

GNOME Shell extension that removes tracking parameters (`utm_*`, `fbclid`, `gclid`…) from the links you copy.

Copy `https://example.com/?utm_source=x&fbclid=abc&id=3`, paste `https://example.com/?id=3`.

The idea, and the original list of tracking parameters, come from [TrackerZapper](https://github.com/rknightuk/TrackerZapper), a macOS menu bar app by [Robb Knight](https://rknight.me/). TrackerWasher brings it to GNOME on Linux; all credit for the concept is Robb's.

> [!WARNING]
> **Experimental hobby project.** I'm learning GNOME extension development with it, using AI (Claude) as a learning aid. Tested only on Fedora with GNOME. No heavy support planned, but forks, issues and pull requests are welcome! :)

## Install

Needs GNOME Shell 49, 50 or 51. Tested on Fedora only.

<a href="https://extensions.gnome.org/extension/12400/trackerwasher/"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/get-it-on-ego-dark.svg"><img src="docs/get-it-on-ego-light.svg" alt="Get it on GNOME Extensions" height="100"></picture></a>

> [!NOTE]
> This badge switches between light and dark with your GitHub theme. Both variants are proposed in [jaz-on/gnome-shell-extensions-badge](https://github.com/jaz-on/gnome-shell-extensions-badge) and not yet approved by the GNOME Foundation.

Or from source:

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
