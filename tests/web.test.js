// Website system: builders, add-ons, SEO rank, old saves.
const test = require('node:test'), assert = require('node:assert/strict');
const { setup } = require('./load');

const site = () => { const game = setup('dal', { stage: 1 }); game.g("S.domain = 'x.com'; S.money = 100000"); return game; };
const wait = (g, n) => g(`for (let i = 0; i < ${n}; i++) { S.hour += 24; webDaily(); }`);

test('a builder takes its build time, then goes live and starts billing', () => {
  const { g } = site();
  g("A.builder('studio')");
  assert.equal(g('S.money'), 100000 - g('BUILDERS.studio.up'));
  assert.equal(g('S.site.builder'), null, 'not live yet');
  assert.equal(g('webMo()'), 0, 'no bill before launch');
  wait(g, 20); assert.equal(g('S.site.builder'), null);
  wait(g, 2); assert.equal(g('S.site.builder'), 'studio');
  assert.equal(g('webMo()'), g('BUILDERS.studio.mo'));
  assert.match(g("S.mail[0].subject"), /website is live/);
});

test('ordering needs a domain and is refused while another build runs', () => {
  const { g } = site();
  g('S.domain = null; A.builder("diy")'); assert.equal(g('S.site.build'), null);
  g("S.domain = 'x.com'; A.builder('diy'); A.builder('agency')");
  assert.equal(g('S.site.build.id'), 'diy');
});

test('add-ons need a good enough builder, add sign-ups and fees, and can be cancelled', () => {
  const { g } = site();
  g("S.site.builder = 'diy'; A.feature('shop')");
  assert.equal(g('myFeats().length'), 0, 'template builders cannot run a shop');
  g("A.feature('status')");
  assert.equal(g('webMult()'), g('BUILDERS.diy.mult + FEATURES.status.add'));
  assert.equal(g('webRep()'), g('BUILDERS.diy.rep + FEATURES.status.rep'));
  g("A.feature('status')"); assert.equal(g('myFeats().length'), 0);
});

test('switching to a weaker builder drops add-ons it cannot run', () => {
  const { g } = site();
  g("S.site.builder = 'agency'; A.feature('trial'); A.feature('shop'); S.site.seo = 'apex'; A.builder('diy'); dlg.onOk({})");
  wait(g, 2);
  assert.equal(g('S.site.builder'), 'diy');
  assert.equal(g('myFeats().join()'), '', 'trial and shop need a better builder');
  assert.equal(g('S.site.seo'), 'none');
});

test('SEO rank climbs toward the vendor cap, fades without it, and spam packages can be penalised', () => {
  const { g } = site();
  g("S.site.builder = 'studio'; A.seo('summit')");
  wait(g, 200);
  assert.ok(g('S.site.rank') > .7 && g('S.site.rank') <= .8, 'near the 0.8 cap');
  g("A.seo('none')"); wait(g, 100);
  assert.ok(g('S.site.rank') < .6, 'fades');
  g("S.site.rank = .5; S.site.seo = 'riot'; Math.random = () => 0; webDaily()");
  assert.ok(g('S.site.rank') < .5 * g('SEO_PENALTY') + .02);
  assert.match(g('S.mail[0].subject'), /penalised/);
});

test('seo needs a live site and a builder tier', () => {
  const { g } = site();
  g("A.seo('diy')"); assert.equal(g('S.site.seo'), 'none');
  g("S.site.builder = 'diy'; A.seo('apex')"); assert.equal(g('S.site.seo'), 'none');
});

test('old saves keep their site level, and website bills show in the costs', () => {
  const { g } = site();
  g("delete S.site; S.web = 2; migrateSite()");
  assert.equal(g('S.site.builder'), 'studio');
  assert.equal(g('S.web'), undefined);
  assert.equal(g('costs().Website'), g('BUILDERS.studio.mo'));
  assert.match(g('VIEWS.site()'), /Brightline Studio[\s\S]*Order form and billing[\s\S]*SEO consulting/);
});
