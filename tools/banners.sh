#!/usr/bin/env bash
# Copyright Joshua Garcia Nieves (Y0shm4st3r). Escrito con Claude.
# Writes _data/banners.json: for each public repo shown on the home page that has a custom
# social preview ("banner") on GitHub, its image URL. Repos without one are left out and the
# page falls back to GitHub's automatic card. Needs `gh` logged in (or GH_TOKEN in Actions).
# Usage: tools/banners.sh            (run from the repo root)
set -euo pipefail
USER_NAME="Y0shm4st3r"
EXTRA=("UnsyncLabs/dojo-learn" "UnsyncLabs/kyumoss")   # keep in sync with EXTRA in assets/js/home.js

repos=$(gh api "users/$USER_NAME/repos?per_page=100" --jq '.[] | select(.fork|not) | select(.private|not) | .full_name')
out="{"; first=1
for r in $repos "${EXTRA[@]}"; do
  owner=${r%/*}; name=${r#*/}
  # A private or missing repo (kyumoss today) makes gh print the error JSON and fail: skip it.
  line=$(gh api graphql -f query="{repository(owner:\"$owner\",name:\"$name\"){isPrivate usesCustomOpenGraphImage openGraphImageUrl}}" \
    --jq '.data.repository | select(.isPrivate|not) | select(.usesCustomOpenGraphImage) | .openGraphImageUrl' 2>/dev/null) || continue
  # only accept a plain image URL
  [[ "$line" =~ ^https://[A-Za-z0-9./_-]+$ ]] || continue
  [ $first -eq 1 ] || out+=","; first=0
  out+=$'\n'"  \"$r\": \"$line\""
done
out+=$'\n'"}"
printf '%s\n' "$out" > _data/banners.json
python3 -c 'import json,sys; json.load(open("_data/banners.json"))' || { echo "banners.json is not valid JSON" >&2; exit 1; }
echo "banners: $(grep -c '": "' _data/banners.json || true) custom"
