# CLAUDE.md

This file provides guidance to Claude Code when working with code in this repository.

## What this is

**`trackerwasher`**: a GNOME Shell 49, 50 and 51 extension that strips tracking parameters (`utm_*`, `fbclid`, `gclid`…) from URLs copied to the clipboard. It watches the clipboard through Mutter's selection API (not `wl-paste --watch`, which does not work on GNOME) and rewrites it only when text starting with `http` actually lost a parameter. Everything is local: no network request. `README.md` documents behavior, install and releases.

## Naming

`TrackerWasher` wherever people read the name (README title, `name` in `metadata.json`, extensions.gnome.org, prose). `trackerwasher` for every technical identifier (repo, uuid `trackerwasher@jaz-on`, schema id, gettext domain, URLs). Never `Tracker Washer` or `Trackerwasher`. Decided by Jason on 18 December 2026.

## Stack

GJS (GNOME JavaScript) for the extension, plain JS in `lib/` that also runs under Node, GSettings schema in `schemas/`, gettext translations in `po/`, bash scripts in `scripts/`. No `package.json`, no dependencies.

## Commands

```bash
node --test "tests/unit/*.test.js"   # URL cleaning, no GNOME needed (use the glob, the bare folder fails on Node 22)
tests/headless/run.sh                # clipboard round-trip in a throwaway headless GNOME Shell, needs gnome-shell
scripts/update-rules.sh              # refresh data/clearurls.json from ClearURLs/Rules (curl, python3)
scripts/pack.sh <dir>                # build the release zip (needs msgfmt)
```

## Architecture

`extension.js` is the Shell side (panel icon, switch, shortcut, clipboard watcher). `lib/clean.js` holds the cleaning logic (`createCleaner(data)`) and `lib/mime.js` decides whether a clipboard is plain text safe to rewrite. Rules come from `data/clearurls.json` plus our own `data/local-rules.json`.

## Files never to modify

- `data/clearurls.json`: generated snapshot, regenerate with `scripts/update-rules.sh`. Our own rules go in `data/local-rules.json`.
- `data/ClearURLs-LICENSE` and `NOTICE`: license texts.
- `schemas/gschemas.compiled`: build output, git-ignored.

## Git workflow

Default branch: `main`. Public repo: an issue is optional, open a draft PR and mark it ready once tests pass. Write issues, PRs and commit messages in English and keep them short: a few sentences, no section headings unless really needed. Releases: Release Drafter runs only by hand with the next version as input (Jason picks it), then `create-release-zip.yml` builds the zip on publish; immutable releases are off (a tag used by an immutable release can never be reused, which burned `0.1.0`). Never change `version-name` in `metadata.json`, edit release notes or create a tag without Jason's explicit go.
