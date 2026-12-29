#!/bin/bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
EMACSCLIENT="${EMACSCLIENT:-$(command -v emacsclient || echo /Applications/Emacs.app/Contents/MacOS/bin/emacsclient)}"

if [ ! -x "$EMACSCLIENT" ]; then
  echo "Error: emacsclient not found at $EMACSCLIENT" >&2
  exit 1
fi

if ! "$EMACSCLIENT" -e 't' >/dev/null 2>&1; then
  echo "Error: Emacs server is not running. Please start Emacs (with server-start) and try again." >&2
  exit 1
fi

FORCE="nil"
if [ "${1:-}" = "--force" ] || [ "${1:-}" = "-f" ]; then
  FORCE="t"
fi

"$EMACSCLIENT" -e "(progn
  (dolist (buf (buffer-list))
    (let ((f (buffer-file-name buf)))
      (when (and f
                 (string-prefix-p \"$SCRIPT_DIR/org/\" (expand-file-name f))
                 (not (buffer-modified-p buf))
                 (not (verify-visited-file-modtime buf)))
        (with-current-buffer buf
          (revert-buffer t t t)))))
  (load-file \"$SCRIPT_DIR/org/publish.el\")
  (org-publish \"all\" $FORCE))"
