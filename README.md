# TrackerWasher

GNOME Shell extension that strips tracking parameters (`utm_*`, `fbclid`, `gclid`…) from links you copy. A Linux take on [TrackerZapper](https://github.com/rknightuk/TrackerZapper) by Robb Knight.

Copy `https://example.com/?utm_source=x&fbclid=abc&id=3`, paste `https://example.com/?id=3`. A panel icon has a switch to turn washing off.

Targets GNOME Shell 50. It watches the clipboard through Mutter's selection API because `wl-paste --watch` doesn't work on GNOME (no `data-control` protocol).

## Install

```sh
git clone git@github.com:jaz-on/TrackerWasher.git ~/.local/share/gnome-shell/extensions/trackerwasher@jaz-on
gnome-extensions enable trackerwasher@jaz-on
```

On Wayland, log out and back in first so the Shell picks up the new extension.

## Tests

`tests/headless/run.sh` loads the extension in a throwaway headless GNOME Shell and checks the clipboard round-trip (needs `gnome-shell`; takes about a minute).

## License

GPL-2.0-or-later. The list of tracking parameters comes from TrackerZapper (MIT), see [NOTICE](NOTICE).
