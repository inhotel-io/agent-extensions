#!/usr/bin/env bash
set -euo pipefail

base_url="${1%/}"
response_file=$(mktemp)
trap 'rm -f "$response_file"' EXIT
curl_args=(--silent --show-error --fail --max-time 20 --retry 5 --retry-delay 3 --retry-all-errors -A 'MobileChat-Deployment-Smoke/1.0')

curl "${curl_args[@]}" --output "$response_file" "$base_url/"
grep -Fq 'Mobile Chat' "$response_file"

redirect=$(curl "${curl_args[@]}" --output /dev/null --write-out '%{http_code} %{redirect_url}' "$base_url/chat")
if [[ "$redirect" != "307 $base_url/" ]]; then
  echo "Unexpected missing-card redirect: $redirect" >&2
  exit 1
fi

# This is a read-only HTTP request to the page. No assistant request or message is sent.
curl "${curl_args[@]}" --output "$response_file" \
  "$base_url/chat?agent_card_url=https%3A%2F%2Fexample.com%2F.well-known%2Fagent-card.json&skill_name=guest-directory&source_channel=deployment-check"
grep -Fq 'Mobile Chat' "$response_file"
echo "Mobile Chat HTTP checks passed: $base_url"
