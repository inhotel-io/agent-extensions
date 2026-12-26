import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const manifest = JSON.parse(readFileSync(path.join(root, 'DEPLOYED-ARTIFACTS.json'), 'utf8'));
const args = process.argv.slice(2);
assert.ok(args.length === 0 || (args.length === 2 && args[0] === "--image-root"), "Usage: verify-deployed-artifacts.mjs [--image-root PATH]");
const imageRoot = args.length ? path.resolve(args[1]) : null;
const categories = [
  ['.next/static/chunks', '.next/static/chunks', () => true],
  ['.next/server/chunks', '.next/standalone/.next/server/chunks', file => file.endsWith('.js')],
  ['.next/server/app', '.next/standalone/.next/server/app', file => file.endsWith('.js')],
  ['public', 'public', () => true],
];

function files(directory) {
  return readdirSync(directory, { recursive: true, withFileTypes: true })
    .filter(entry => entry.isFile())
    .map(entry => path.relative(directory, path.join(entry.parentPath, entry.name)));
}

for (const [deployedPrefix, builtPrefix, include] of categories) {
  const builtDirectory = imageRoot ? path.join(imageRoot, deployedPrefix) : path.join(root, builtPrefix);
  const actual = files(builtDirectory).filter(include).map(file => path.posix.join(deployedPrefix, ...file.split(path.sep))).sort();
  const expected = Object.keys(manifest.sha256).filter(file => file.startsWith(`${deployedPrefix}/`)).sort();
  assert.deepEqual(actual, expected, `${deployedPrefix} artifact inventory differs`);
  for (const deployedFile of expected) {
    const file = path.join(builtDirectory, deployedFile.slice(deployedPrefix.length + 1));
    const digest = createHash('sha256').update(readFileSync(file)).digest('hex');
    assert.equal(digest, manifest.sha256[deployedFile], `${deployedFile} differs`);
  }
  console.log(`${deployedPrefix}: ${expected.length} byte-identical artifacts`);
}

console.log(`Application artifacts match deployed image ${manifest.imageDigest}`);
