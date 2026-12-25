// Authoritative source synchronization for independently buildable chat tools.
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const source = __dirname;
const tools = path.resolve(source, '../..');
const targetIndex = process.argv.indexOf('--target');
const kind = targetIndex === -1 ? 'floating-chat' : process.argv[targetIndex + 1];
const check = process.argv.includes('--check');

if (!['floating-chat', 'focus-chat'].includes(kind))
  throw new Error('Use --target floating-chat or --target focus-chat');
const product = path.join(tools, kind);
if (!fs.existsSync(product)) throw new Error(`Missing tool: ${kind}`);
const target = kind === 'floating-chat' ? product : path.join(product, 'vendor/shared-chat');
const manifestName = 'shared-chat.upstream.json';
const manifestPath = path.join(target, manifestName);
const sourceFiles = require('./source-files.json');
const version = require('./package.json').version;
const {verifyDistribution, readEntry, regionBounds} = require('./verify-distribution.cjs');
const digest = (bytes) => createHash('sha256').update(bytes).digest('hex');
const files = sourceFiles.map((name) => {
  const isMarkdownRegion = kind === 'floating-chat' && name === 'styles/markdown.css';
  return {
    source: name,
    path: isMarkdownRegion ? 'styles/global.css' : name,
    ...(isMarkdownRegion ? {region: 'markdown'} : {}),
  };
});
const verifier = kind === 'floating-chat' ? 'scripts/check-shared-chat.cjs' : 'verify-distribution.cjs';
files.push({source: 'verify-distribution.cjs', path: verifier});
if (kind === 'focus-chat') {
  for (const name of ['LICENSE', 'NOTICE', 'THIRD_PARTY_NOTICES.md'])
    files.push({source: name, path: name});
}

const entries = files.map((entry) => ({
  ...entry,
  sha256: digest(fs.readFileSync(path.join(source, entry.source))),
}));
const manifest = {
  package: '@inhotel-io/shared-chat',
  version,
  source: 'inhotel-io/agent-extensions/tools/shared/chat',
  files: entries,
};
const manifestText = JSON.stringify(manifest, null, 2) + '\n';

if (check) {
  if (fs.readFileSync(manifestPath, 'utf8') !== manifestText)
    throw new Error(`${kind} shared-chat manifest is out of date. Run sync.cjs --target ${kind}.`);
  verifyDistribution(target);
  console.log(`${kind} matches canonical shared chat ${version}.`);
  process.exit(0);
}

if (fs.existsSync(manifestPath)) {
  const previous = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  for (const entry of previous.files) {
    // Only remove paths explicitly tracked by the previous distribution.
    if (!entry.region && !entries.some((next) => next.path === entry.path)) {
      const resolved = path.resolve(target, entry.path);
      if (!resolved.startsWith(target + path.sep)) throw new Error('Invalid generated path');
      fs.rmSync(resolved, {force: true});
    }
  }
}
for (const entry of entries) {
  const bytes = fs.readFileSync(path.join(source, entry.source));
  const dest = path.join(target, entry.path);
  fs.mkdirSync(path.dirname(dest), {recursive: true});
  if (fs.existsSync(dest) && readEntry(target, entry).equals(bytes)) continue;
  if (entry.region) {
    const text = fs.readFileSync(dest, 'utf8');
    const {start, end} = regionBounds(text);
    fs.writeFileSync(dest, text.slice(0, start) + bytes.toString('utf8') + '\n' + text.slice(end));
  } else {
    fs.writeFileSync(dest, bytes);
  }
}
fs.writeFileSync(manifestPath, manifestText);
verifyDistribution(target);
console.log(`Synchronized ${kind} shared chat ${version}.`);
