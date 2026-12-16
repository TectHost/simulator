// Free trial, referral credits, affiliate codes and support tiers.
const test = require('node:test'), assert = require('node:assert/strict');
const { setup } = require('./load');
const near = (a, b) => Math.abs(a - b) < 1e-9;

test('nothing is on by default: no boost, no fee, no support cost', () => {
  const { g } = setup('dal');
  assert.equal(g('acqBoost()'), 1); assert.equal(g('supCost()'), 0); assert.equal(g('supTier().churn'), 1);
  assert.equal(g('acqFee({ ram: 4, price: 2 })'), 0);
});

test('the tools stack in demand and charge their fee on each sign-up', () => {
  const { g } = setup('dal');
  g("A.acq('trial')"); assert.ok(near(g('acqBoost()'), 1.3)); assert.ok(near(g('promoBoost()'), 1.3 * g('brandMult()')), 'demand picks it up');
  assert.ok(near(g('acqFee({ ram: 4, price: 2 })'), .3 / 1.3 * g('TRIAL.cost / trialConv()')));
  g("A.acq('affiliate')"); assert.ok(near(g('acqBoost()'), 1.3 * 1.6));
  g("A.acq('affiliate')"); g("A.acq('trial')"); assert.equal(g('acqBoost()'), 1, 'toggles back off');
});

test('referral credits open at 500 customers and grow with them up to +20%', () => {
  const { g } = setup('dal');
  g("A.acq('referral')");
  assert.equal(g("acqOn('referral')"), false, 'locked below 500 customers');
  g("S.customers = Array.from({ length: 600 }, (_, i) => ({ id: i }))");
  assert.equal(g("acqOn('referral')"), true); assert.ok(near(g('acqBoost()'), 1.12));
  g("S.customers = Array.from({ length: 5000 }, (_, i) => ({ id: i }))"); assert.ok(near(g('acqBoost()'), 1.2));
});

test('a sign-up with the affiliate on costs 0.75 months, added to the monthly costs', () => {
  const { g } = setup('dal');
  g("A.acq('affiliate'); S.ledger.cost = 0; onSignup({ id: 1, cat: 'bud', ram: 4, price: 2 })");
  assert.ok(near(g('S.ledger.cost'), .6 / 1.6 * .75 * 8));
});

test('support tiers cost per customer and cut churn', () => {
  const { g } = setup('dal');
  g("S.customers = Array.from({ length: 100 }, (_, i) => ({ id: i }))");
  g('A.support(1)'); assert.ok(near(g('supCost()'), 15)); assert.ok(near(g('churnMod({})'), .92));
  g('A.support(1)'); assert.ok(near(g('supCost()'), 45)); assert.ok(near(g('churnMod({})'), .82));
  g('A.support(1)'); assert.equal(g('S.supTier'), 2, 'capped');
  assert.ok(near(g("costs()['Support tier']"), 45));
  g('A.support(-5)'); assert.equal(g('S.supTier'), 0);
});

test('the card renders', () => {
  const html = setup('dal').g('acqCard()');
  for (const n of ['Free 24-hour trial', 'Referral credits', 'Affiliate codes', 'Email only']) assert.ok(html.includes(n), n);
});
