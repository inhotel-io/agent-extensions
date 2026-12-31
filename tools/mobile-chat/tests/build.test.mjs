import { readFileSync, existsSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import matcher from 'next/dist/shared/lib/match-remote-pattern.js';

test('production build contains the home and mobile chat routes and standalone server', () => {
  const manifest = JSON.parse(readFileSync(new URL('../.next/server/app-paths-manifest.json', import.meta.url), 'utf8'));
  assert.ok(manifest['/page']);
  assert.ok(manifest['/chat/page']);
  assert.ok(existsSync(new URL('../.next/standalone/server.js', import.meta.url)));
});

test('production build shows agent pictures from the hosts that agent cards name', () => {
  const { config } = JSON.parse(readFileSync(new URL('../.next/required-server-files.json', import.meta.url), 'utf8'));
  const accepts = address => matcher.hasRemoteMatch(config.images.domains, config.images.remotePatterns, new URL(address));
  assert.ok(accepts('https://www.inhotel.io/images/website/assistants/gm-square.webp'));
  assert.ok(accepts('https://backend.inhotel.io/static/images/avatar.webp'));
  assert.ok(accepts('https://storage.googleapis.com/bucket/avatar.png'));
  assert.equal(accepts('https://example.com/avatar.png'), false);
});
