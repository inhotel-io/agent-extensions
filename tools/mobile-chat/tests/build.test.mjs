import { readFileSync, existsSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';

test('production build contains the home and mobile chat routes and standalone server', () => {
  const manifest = JSON.parse(readFileSync(new URL('../.next/server/app-paths-manifest.json', import.meta.url), 'utf8'));
  assert.ok(manifest['/page']);
  assert.ok(manifest['/chat/page']);
  assert.ok(existsSync(new URL('../.next/standalone/server.js', import.meta.url)));
});
