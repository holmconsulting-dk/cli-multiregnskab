#!/usr/bin/env bash
set -euo pipefail

# Fetches the latest multiregnskab.dk OpenAPI spec. If its content differs from
# the committed spec, overwrites public-client-api-v1.yaml with it. Compares
# content, because upstream can add changes without a new `version` field.
#
# Does not run `bun run generate-api`; the caller does that.
#
# In GitHub Actions, writes `changed`, `version` and `note` to $GITHUB_OUTPUT.

cd "$(dirname "$0")/.."

SPEC_URL="${SPEC_URL:-https://www.multiregnskab.dk/open/clientapi/v1/yaml}"
SPEC_FILE="public-client-api-v1.yaml"

TMP_SPEC=$(mktemp)
trap 'rm -f "$TMP_SPEC"' EXIT

curl -fsSL "$SPEC_URL" -o "$TMP_SPEC"

FETCHED_VERSION=$(bash scripts/spec-version.sh "$TMP_SPEC")
CURRENT_VERSION=$(bash scripts/spec-version.sh "$SPEC_FILE")

echo "Fetched spec version: $FETCHED_VERSION"
echo "Committed spec version: $CURRENT_VERSION"

if cmp -s "$TMP_SPEC" "$SPEC_FILE"; then
  echo "No change."
  if [ -n "${GITHUB_OUTPUT:-}" ]; then
    echo "changed=false" >> "$GITHUB_OUTPUT"
  fi
  exit 0
fi

NOTE=""
if [ "$FETCHED_VERSION" = "$CURRENT_VERSION" ]; then
  NOTE=" (content changed, same version)"
fi

cp "$TMP_SPEC" "$SPEC_FILE"
echo "Updated $SPEC_FILE to version $FETCHED_VERSION$NOTE"

if [ -n "${GITHUB_OUTPUT:-}" ]; then
  echo "changed=true" >> "$GITHUB_OUTPUT"
  echo "version=$FETCHED_VERSION" >> "$GITHUB_OUTPUT"
  echo "note=$NOTE" >> "$GITHUB_OUTPUT"
fi
