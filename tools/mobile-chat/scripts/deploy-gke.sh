#!/usr/bin/env bash
set -euo pipefail

image_ref=$1
namespace=$2
deployment=$3
container=$4
base_url=$5
script_dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)
if [[ ! "$image_ref" =~ @sha256:[0-9a-f]{64}$ ]]; then
  echo "Deployment requires an immutable image digest" >&2
  exit 1
fi

current_image() {
  kubectl -n "$namespace" get "deployment/$deployment" \
    -o "jsonpath={.spec.template.spec.containers[?(@.name==\"$container\")].image}"
}
previous=$(current_image)
if [[ -z "$previous" ]]; then
  echo "Cannot locate current deployment image" >&2
  exit 1
fi
rollback_image=$previous
# The recovered first production deployment used a SHA-tagged legacy registry image.
# Its exact running image digest is recorded in the verified artifact manifest.
legacy_revision=$(node -p 'require(process.argv[1]).imageRevision' "$script_dir/../DEPLOYED-ARTIFACTS.json")
legacy_digest=$(node -p 'require(process.argv[1]).imageDigest' "$script_dir/../DEPLOYED-ARTIFACTS.json")
if [[ "$previous" == "gcr.io/inhotel-prod/inhotel-mobile-chat:$legacy_revision" ]]; then
  rollback_image="gcr.io/inhotel-prod/inhotel-mobile-chat@$legacy_digest"
fi

printf 'Previous image: %s\nNew image: %s\n' "$previous" "$image_ref"
if [[ "$rollback_image" != *@sha256:* ]]; then
  echo "Previous release is tagged rather than digest-pinned; its exact deployment reference will be restored if needed."
fi

if [[ "$previous" == "$image_ref" ]]; then
  kubectl -n "$namespace" rollout status "deployment/$deployment" --timeout=300s
  bash "$script_dir/check-http.sh" "$base_url"
  echo "Deployment already uses the requested image."
  exit 0
fi

if ! kubectl -n "$namespace" set image "deployment/$deployment" "$container=$image_ref"; then
  echo "Failed to update the deployment image" >&2
  exit 1
fi

if kubectl -n "$namespace" rollout status "deployment/$deployment" --timeout=300s \
  && [[ "$(current_image)" == "$image_ref" ]] \
  && bash "$script_dir/check-http.sh" "$base_url"; then
  echo "Mobile Chat deployment verified: $image_ref"
  exit 0
fi

# Restore the previous image explicitly; avoid rolling back unrelated spec changes.
echo "Release verification failed. Restoring the previous image: $rollback_image" >&2
if [[ "$(current_image)" != "$image_ref" ]]; then
  echo "Deployment was changed by another actor; refusing to overwrite their image." >&2
  exit 1
fi
if kubectl -n "$namespace" set image "deployment/$deployment" "$container=$rollback_image" \
  && kubectl -n "$namespace" rollout status "deployment/$deployment" --timeout=300s \
  && [[ "$(current_image)" == "$rollback_image" ]] \
  && bash "$script_dir/check-http.sh" "$base_url"; then
  echo "Previous image restored and verified." >&2
else
  echo "Rollback did not verify; inspect the deployment immediately." >&2
fi
exit 1
