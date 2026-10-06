#!/bin/sh
# Refreshes data/clearurls.json from the ClearURLs rules (LGPL-3.0, https://github.com/ClearURLs/Rules).
# Keeps only what TrackerWasher uses: urlPattern, rules, exceptions. Dropped on purpose:
# referralMarketing (would strip "ref"-style params), rawRules and redirections (rewrite whole
# URLs), completeProvider (blocks whole domains, not relevant to a copied link).
# Needs curl and python3. Run it, review `git diff --stat`, commit.
set -eu
root=$(cd "$(dirname "$0")/.." && pwd)
src=https://raw.githubusercontent.com/ClearURLs/Rules/master/data.min.json
tmp=$(mktemp)
trap 'rm -f "$tmp"' EXIT
curl -sfL "$src" -o "$tmp"
sha=$(curl -sf https://api.github.com/repos/ClearURLs/Rules/commits/master | python3 -c 'import json,sys; print(json.load(sys.stdin)["sha"])')
python3 - "$tmp" "$root/data/clearurls.json" "$sha" <<'PY'
import json, sys
src, out, sha = sys.argv[1:4]
# Rules judged too broad for a clipboard tool (they match ordinary short parameter names), or
# that change what the page shows: "th" preselects an Amazon product variant (size, colour).
SKIP_RULES = {"(?:%3F)?[a-z]?mc", "(?:%3F)?__s", "th"}
providers = {}
for name, p in json.load(open(src))["providers"].items():
    if p.get("completeProvider"):
        continue
    rules = [r for r in p.get("rules", []) if r not in SKIP_RULES]
    if not rules:
        continue
    entry = {"urlPattern": p["urlPattern"], "rules": rules}
    if p.get("exceptions"):
        entry["exceptions"] = p["exceptions"]
    providers[name] = entry
data = {"source": "https://github.com/ClearURLs/Rules", "commit": sha, "license": "LGPL-3.0", "providers": providers}
json.dump(data, open(out, "w"), separators=(",", ":"), ensure_ascii=False)
print(f"{len(providers)} providers from ClearURLs/Rules@{sha[:7]}")
PY
