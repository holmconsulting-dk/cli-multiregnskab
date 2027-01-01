#!/usr/bin/env bash
set -euo pipefail

# Prints the version of the spec file given as $1.
#
# Upstream can add API changes without a new `version` field. So we print the
# highest of the field and the changelog entries.

FIELD=$(sed -n 's/^[[:space:]]*version:[[:space:]]*"\([^"]*\)".*/\1/p' "$1" | head -1)
if [ -z "$FIELD" ]; then
  echo "Could not find a version field in $1" >&2
  exit 1
fi

# Changelog lines look like "1.0.26 : text".
CHANGELOG=$(sed -n 's/^[[:space:]]*\([0-9][0-9]*\.[0-9][0-9]*\.[0-9][0-9]*\)[[:space:]]*:.*/\1/p' "$1")

printf '%s\n%s\n' "$FIELD" "$CHANGELOG" | sort -V | tail -1
