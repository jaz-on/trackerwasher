#!/bin/sh
# Builds the extension zip (same layout extensions.gnome.org expects).
# Usage: scripts/pack.sh [output-dir]   (default: current directory)
set -eu
root=$(cd "$(dirname "$0")/.." && pwd)
out=$(cd "${1:-.}" && pwd)
uuid=$(python3 -c 'import json,sys; print(json.load(open(sys.argv[1]))["uuid"])' "$root/metadata.json")
version=$(python3 -c 'import json,sys; print(json.load(open(sys.argv[1]))["version-name"])' "$root/metadata.json")
zip="$out/$uuid-$version.zip"
rm -f "$zip"
cd "$root"
# Schemas ship as XML: extensions.gnome.org compiles them on upload.
zip -qr "$zip" extension.js metadata.json lib schemas/*.gschema.xml LICENSE NOTICE
echo "$zip"
