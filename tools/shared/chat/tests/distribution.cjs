const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');

const source = path.resolve(__dirname, '..');

test('both independently buildable consumers match one shared source and detect changes', (t) => {
  const fixture = fs.mkdtempSync(path.join(os.tmpdir(), 'shared-chat-'));
  t.after(() => fs.rmSync(fixture, {recursive: true, force: true}));
  const tools = path.join(fixture, 'tools');
  const shared = path.join(tools, 'shared/chat');
  const floating = path.join(tools, 'floating-chat');
  const focus = path.join(tools, 'focus-chat');
  fs.cpSync(source, shared, {recursive: true});
  fs.mkdirSync(path.join(floating, 'styles'), {recursive: true});
  fs.mkdirSync(focus, {recursive: true});
  const css = path.join(floating, 'styles/global.css');
  const markdown = fs.readFileSync(path.join(shared, 'styles/markdown.css'), 'utf8');
  const originalCss = '.product-before {}\n' + markdown + '\n.CloseIcon {}\n.product-after {}\n';
  fs.writeFileSync(css, originalCss);
  fs.writeFileSync(path.join(floating, 'product-only.txt'), 'keep');
  const sync = (target, check = false) => execFileSync(process.execPath, [
    path.join(shared, 'sync.cjs'), '--target', target, ...(check ? ['--check'] : []),
  ], {stdio: 'pipe'}).toString();
  sync('floating-chat');
  sync('focus-chat');
  assert.equal(fs.readFileSync(css, 'utf8'), originalCss);
  assert.equal(fs.readFileSync(path.join(floating, 'product-only.txt'), 'utf8'), 'keep');
  assert.doesNotThrow(() => sync('floating-chat', true));
  assert.doesNotThrow(() => sync('focus-chat', true));

  // Generated file modifications are rejected both in a standalone consumer
  // and when verifying against the canonical source.
  const icon = path.join(focus, 'vendor/shared-chat/components/SendIcon.tsx');
  fs.appendFileSync(icon, '\n// changed');
  assert.throws(() => sync('focus-chat', true));
  assert.throws(() => execFileSync(process.execPath, [path.join(focus, 'vendor/shared-chat/verify-distribution.cjs')], {stdio: 'pipe'}));
  sync('focus-chat');
  assert.doesNotThrow(() => sync('focus-chat', true));

  // A canonical stylesheet change replaces only the managed region.
  fs.appendFileSync(path.join(shared, 'styles/markdown.css'), '/* verified shared style */\n');
  sync('floating-chat');
  assert.equal(fs.readFileSync(css, 'utf8'), originalCss.replace(markdown, markdown + '/* verified shared style */\n'));
  assert.doesNotThrow(() => sync('floating-chat', true));

  // A removed upstream file disappears from both generated distributions.
  const files = JSON.parse(fs.readFileSync(path.join(shared, 'source-files.json'), 'utf8'));
  const removed = 'components/SendIcon.tsx';
  fs.writeFileSync(path.join(shared, 'source-files.json'), JSON.stringify(files.filter((file) => file !== removed)));
  fs.rmSync(path.join(shared, removed));
  sync('floating-chat');
  sync('focus-chat');
  assert.equal(fs.existsSync(path.join(floating, removed)), false);
  assert.equal(fs.existsSync(path.join(focus, 'vendor/shared-chat', removed)), false);
  assert.doesNotThrow(() => sync('floating-chat', true));
});
