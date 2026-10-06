# TrackerWasher

GNOME Shell extension that strips tracking parameters (`utm_*`, `fbclid`, `gclid`…) from links you copy. A Linux take on [TrackerZapper](https://github.com/rknightuk/TrackerZapper) by Robb Knight.

Copy `https://example.com/?utm_source=x&fbclid=abc&id=3`, paste `https://example.com/?id=3`. A panel icon has a switch to turn washing off; the choice is remembered between sessions.

Targets GNOME Shell 50. It watches the clipboard through Mutter's selection API because `wl-paste --watch` doesn't work on GNOME (no `data-control` protocol). Default language is English, French is included. Version 0.1: it passes the headless tests but hasn't had much real-world use yet.

## Privacy

Everything happens locally, inside the Shell. The extension makes no network request, writes no log and stores nothing but one setting (the switch). It reads the clipboard only when it holds text starting with `http`, and rewrites it only when a tracking parameter was actually removed. Images and other content are never touched. Parameters that carry real state (`cid`, `ref`, `reference`…) are kept on purpose.

## Install

```sh
git clone git@github.com:jaz-on/TrackerWasher.git ~/.local/share/gnome-shell/extensions/trackerwasher@jaz-on
glib-compile-schemas ~/.local/share/gnome-shell/extensions/trackerwasher@jaz-on/schemas
```

For the French translation (optional, the interface is in English by default), build it from the clone with `scripts/pack.sh` and install the zip instead:

```sh
scripts/pack.sh /tmp
gnome-extensions install --force /tmp/trackerwasher@jaz-on-0.1.0.zip
gnome-extensions enable trackerwasher@jaz-on
```

On Wayland, log out and back in first so the Shell picks up the new extension.

The interface is in English; a French translation lives in `po/fr.po`. To add a language, copy `po/trackerwasher@jaz-on.pot` to `po/<lang>.po`.

`glib-compile-schemas` ships with `glib2-devel` (Fedora), `libglib2.0-bin` (Debian, Ubuntu) and `glib2` (Arch). The extension depends on GNOME Shell, not on a distribution: any distro shipping GNOME Shell 50 works. It does nothing on KDE, Xfce or other desktops.

## Tests

```sh
node --test "tests/unit/*.test.js"   # URL cleaning, no GNOME needed
tests/headless/run.sh                # clipboard round-trip in a throwaway headless GNOME Shell
```

The headless run needs `gnome-shell` and takes about a minute.

## Releases

`scripts/pack.sh` builds `trackerwasher@jaz-on-<version>.zip` from `version-name` in `metadata.json`. On GitHub, Release Drafter keeps a draft release up to date from merged PR labels; when the release is created or edited, a workflow checks that the tag matches `version-name`, runs the unit tests and attaches the zip.

## License

GPL-2.0-or-later. The list of tracking parameters comes from TrackerZapper (MIT), see [NOTICE](NOTICE).
