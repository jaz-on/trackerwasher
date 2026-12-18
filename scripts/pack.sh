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
# Translations: compile po/<lang>.po into locale/<lang>/LC_MESSAGES/<uuid>.mo (needs msgfmt,
# from the gettext package). English is the source language and needs no catalog.
rm -rf locale
for po in po/*.po; do
    lang=$(basename "$po" .po)
    mkdir -p "locale/$lang/LC_MESSAGES"
    msgfmt --check -o "locale/$lang/LC_MESSAGES/$uuid.mo" "$po"
done
# Schemas ship as XML: extensions.gnome.org compiles them on upload.
zip -qr "$zip" extension.js metadata.json lib data locale schemas/*.gschema.xml icons/trackerwasher-symbolic.svg LICENSE NOTICE
echo "$zip"
