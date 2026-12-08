// The version shown in Settings is the newest released version in CHANGELOG.md.
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('fs'), path = require('path');
const { loadGame } = require('./load');

test('VERSION matches the newest released section of CHANGELOG.md and shows in Settings', () => {
  const log = fs.readFileSync(path.join(__dirname, '..', 'CHANGELOG.md'), 'utf8');
  const newest = log.match(/^## \[(\d+\.\d+\.\d+)\]/m)?.[1];
  assert.ok(log.includes('## [Unreleased]'), 'CHANGELOG.md keeps an Unreleased section');
  const { g } = loadGame({ 'mchost-name': 'X' });
  assert.equal(g('VERSION'), newest, 'bump VERSION in js/core/state.js when you release');
  assert.equal(g("$('#ver').textContent"), 'v' + newest);
});
