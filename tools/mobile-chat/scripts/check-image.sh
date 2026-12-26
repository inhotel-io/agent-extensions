#!/usr/bin/env bash
set -euo pipefail

image=$1
verify_baseline=${2:-false}
script_dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)
container=$(docker run -d --publish 127.0.0.1::3000 "$image")
image_root=''
cleanup() {
  docker rm -f "$container" >/dev/null 2>&1 || true
  if [[ -n "$image_root" ]]; then rm -rf -- "$image_root"; fi
}
trap cleanup EXIT

address=$(docker port "$container" 3000/tcp)
bash "$script_dir/check-http.sh" "http://$address"

if [[ "$verify_baseline" == true ]]; then
  image_root=$(mktemp -d)
  mkdir -p "$image_root/.next/static" "$image_root/.next/server" "$image_root/public"
  docker cp "$container:/app/.next/static/chunks" "$image_root/.next/static/chunks"
  docker cp "$container:/app/.next/server/chunks" "$image_root/.next/server/chunks"
  docker cp "$container:/app/.next/server/app" "$image_root/.next/server/app"
  docker cp "$container:/app/public/." "$image_root/public/"
  node "$script_dir/verify-deployed-artifacts.mjs" --image-root "$image_root"
fi
