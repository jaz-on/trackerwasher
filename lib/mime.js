// SPDX-License-Identifier: GPL-2.0-or-later
// Pure JS, no GNOME imports: runs under gjs and under node (tests/unit).

// Rewriting the clipboard with set_text() keeps only plain text. So when the clipboard also
// carries something richer (HTML, RTF, an image, files), leave it alone instead of flattening it.
const RICH = /^(image|audio|video)\/|html|rtf|richtext|pdf|uri-list|^x-special\/|^application\/(x-kde|vnd\.)/i;

export function isWashable(mimetypes) {
    return !mimetypes.some(m => RICH.test(m));
}
