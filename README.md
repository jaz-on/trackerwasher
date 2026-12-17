# TrackerWasher

GNOME Shell extension that strips tracking parameters (`utm_*`, `fbclid`, `gclid`…) from links you copy. A Linux take on [TrackerZapper](https://github.com/rknightuk/TrackerZapper) by Robb Knight.

Copy `https://example.com/?utm_source=x&fbclid=abc&id=3`, paste `https://example.com/?id=3`. A panel icon has a switch to turn washing off; the choice is remembered between sessions.

Besides a built-in list of generic parameters, it applies per-domain rules from [ClearURLs](https://github.com/ClearURLs/Rules) (for example `s` and `t` on twitter.com, `_trksid` on eBay), bundled as a snapshot in `data/clearurls.json`, plus a few of our own in `data/local-rules.json` (x.com, NYT and Bloomberg parameters that people asked TrackerZapper for). A shortcut (`Super+Alt+W` by default) turns washing on and off.

Targets GNOME Shell 50 and 51. It watches the clipboard through Mutter's selection API because `wl-paste --watch` doesn't work on GNOME (no `data-control` protocol). Default language is English, French is included. Version 0.1: it passes the headless tests but hasn't had much real-world use yet.

## Privacy

Everything happens locally, inside the Shell. The extension makes no network request and stores nothing but its settings (the switch and the shortcut). It logs one error line only if its bundled rules file can't be read. It reads the clipboard only when it holds text starting with `http`, and rewrites it only when a tracking parameter was actually removed. Anything richer than plain text (HTML, RTF, images, files) is left untouched, because rewriting would flatten it. Parameters that carry real state (`cid`, `ref`, `reference`…) are kept on purpose.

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

`glib-compile-schemas` ships with `glib2-devel` (Fedora), `libglib2.0-bin` (Debian, Ubuntu) and `glib2` (Arch). The extension depends on GNOME Shell, not on a distribution: any distro shipping GNOME Shell 50 or 51 works. It does nothing on KDE, Xfce or other desktops.

## Tests

```sh
node --test "tests/unit/*.test.js"   # URL cleaning, no GNOME needed
tests/headless/run.sh                # clipboard round-trip in a throwaway headless GNOME Shell
```

The headless run needs `gnome-shell` and takes about a minute.

## Rules

`scripts/update-rules.sh` refreshes `data/clearurls.json` from ClearURLs/Rules (needs `curl` and `python3`). It keeps only each provider's URL pattern, parameter rules and exceptions, and drops ClearURLs' referral-marketing rules, raw rules, redirections and a few overly broad patterns (and Amazon's `th`, which selects a product variant), so that parameters like `ref` stay. The shortcut can be changed with `dconf-editor` (`/org/gnome/shell/extensions/trackerwasher/toggle-washing`).

## Releases

`scripts/pack.sh` builds `trackerwasher@jaz-on-<version>.zip` from `version-name` in `metadata.json`. On GitHub, Release Drafter keeps a draft release up to date from merged PR labels; when the release is created or edited, a workflow checks that the tag matches `version-name`, runs the unit tests and attaches the zip.

## License

GPL-2.0-or-later. The built-in list of tracking parameters comes from TrackerZapper (MIT) and `data/clearurls.json` from ClearURLs/Rules (LGPL-3.0), see [NOTICE](NOTICE).
