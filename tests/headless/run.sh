#!/bin/sh
# Runs TrackerWasher inside a throwaway headless GNOME Shell and checks the clipboard
# round-trip with a helper extension. Needs gnome-shell + dbus-run-session; takes ~1 min
# (gvfs startup is slow). Exit 0 = all cases passed.
set -eu
here=$(cd "$(dirname "$0")" && pwd)
root=$(cd "$here/../.." && pwd)
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
glib-compile-schemas "$root/schemas"
mkdir -p "$tmp/xdg/gnome-shell/extensions" "$tmp/cfg/glib-2.0/settings"
ln -s "$root" "$tmp/xdg/gnome-shell/extensions/trackerwasher@jaz-on"
ln -s "$here/tw-test@local" "$tmp/xdg/gnome-shell/extensions/tw-test@local"
cat > "$tmp/cfg/glib-2.0/settings/keyfile" <<KEYS
[org/gnome/shell]
enabled-extensions=['tw-test@local']
disable-user-extensions=false
KEYS
export XDG_DATA_HOME="$tmp/xdg" XDG_CONFIG_HOME="$tmp/cfg" GSETTINGS_BACKEND=keyfile TW_RESULT="$tmp/result.json"
dbus-run-session -- timeout 90 gnome-shell --headless --wayland --no-x11 --virtual-monitor 1280x720 >"$tmp/shell.log" 2>&1 || true
[ -f "$TW_RESULT" ] || { echo "no result: shell did not run the test" >&2; tail -20 "$tmp/shell.log" >&2; exit 2; }
python3 - "$TW_RESULT" <<'PY'
import json, sys
r = json.load(open(sys.argv[1]))
if r.get("enabled") != 1:
    sys.exit(f"extension not active: state={r.get('enabled')} error={r.get('error')}")
bad = [c for c in r["cases"] if not c["ok"]]
for c in r["cases"]:
    print("ok  " if c["ok"] else "FAIL", c["name"], "" if c["ok"] else f"got {c['got']!r} expected {c['expected']!r}")
sys.exit(1 if bad else 0)
PY
