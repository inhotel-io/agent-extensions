import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const deploy = fileURLToPath(new URL('../scripts/deploy-gke.sh', import.meta.url));
const legacy = 'gcr.io/inhotel-prod/inhotel-mobile-chat:2136bf73d46942fa01db24dce7738e0415060cfe';
const legacyPinned = 'gcr.io/inhotel-prod/inhotel-mobile-chat@sha256:07094a09584282c7ac8b1610b4da2c8546621651db149a767c44c515233015e4';
const next = `europe-west6-docker.pkg.dev/inhotel-prod/containers/inhotel-mobile-chat@sha256:${'a'.repeat(64)}`;

function simulatedRelease(t, { previous = legacy, failure = '' } = {}) {
  const dir = mkdtempSync(path.join(tmpdir(), 'mobile-chat-deploy-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const state = path.join(dir, 'state');
  const log = path.join(dir, 'log');
  writeFileSync(state, previous);
  writeFileSync(log, '');
  writeFileSync(path.join(dir, 'kubectl'), `#!/usr/bin/env bash
set -euo pipefail
case "$3" in
  get) cat "$TEST_STATE" ;;
  set) image="\${6#*=}"; printf '%s' "$image" > "$TEST_STATE"; printf '%s\\n' "$image" >> "$TEST_LOG" ;;
  rollout) if [[ "$TEST_FAILURE" == rollout && "$(cat "$TEST_STATE")" == "$TEST_NEW" ]]; then exit 1; fi ;;
  *) exit 99 ;;
esac
`, { mode: 0o755 });
  writeFileSync(path.join(dir, 'curl'), `#!/usr/bin/env bash
set -euo pipefail
if [[ "$TEST_FAILURE" == http && "$(cat "$TEST_STATE")" == "$TEST_NEW" ]]; then exit 22; fi
while (( $# )); do
  case "$1" in
    --output) shift; printf '<title>Mobile Chat</title>' > "$1" ;;
    --write-out) shift; printf '307 https://example.test/' ;;
  esac
  shift
done
`, { mode: 0o755 });
  const result = spawnSync('bash', [deploy, next, 'inhtoel-agent-app', 'inhotel-mobile-chat', 'mobile-chat', 'https://example.test'], {
    encoding: 'utf8', env: { ...process.env, PATH: `${dir}:${process.env.PATH}`, TEST_STATE: state, TEST_LOG: log, TEST_FAILURE: failure, TEST_NEW: next },
  });
  return { ...result, finalImage: readFileSync(state, 'utf8'), patches: readFileSync(log, 'utf8').trim().split('\n').filter(Boolean) };
}

test('successful release advances the existing deployment to the new image digest', t => {
  const r = simulatedRelease(t);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.finalImage, next);
  assert.deepEqual(r.patches, [next]);
});

for (const failure of ['rollout', 'http']) {
  test(`${failure} failure restores and verifies the previous immutable image`, t => {
    const r = simulatedRelease(t, { failure });
    assert.equal(r.status, 1);
    assert.equal(r.finalImage, legacyPinned);
    assert.deepEqual(r.patches, [next, legacyPinned]);
    assert.match(r.stderr, /Previous image restored and verified/);
  });
}

test('releasing the current image repeats verification without patching the deployment', t => {
  const r = simulatedRelease(t, { previous: next });
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(r.patches, []);
});
