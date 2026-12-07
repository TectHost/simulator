// House rules about files: every file under 250 lines (docs excluded), art only in assets/.
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const SKIP = new Set(['.git', 'docs', 'node_modules']);

function files(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => {
    if (SKIP.has(e.name) || e.name.startsWith('.')) return [];
    const p = path.join(dir, e.name);
    return e.isDirectory() ? files(p) : [p];
  });
}
const rel = f => path.relative(root, f).split(path.sep).join('/');

test('every file stays under 250 lines (docs, markdown and LICENSE excluded)', () => {
  for (const f of files(root).filter(f => /\.(js|css|html|svg|json)$/.test(f))) {
    const n = fs.readFileSync(f, 'utf8').split('\n').length;
    assert.ok(n <= 250, `${rel(f)} has ${n} lines: split it by topic`);
  }
});

test('images and art live in assets/', () => {
  const art = files(root).filter(f => /\.(png|jpe?g|gif|webp|svg|ico)$/i.test(f)).map(rel);
  assert.ok(art.length > 0);
  for (const f of art) assert.match(f, /^assets\//, f);
});
