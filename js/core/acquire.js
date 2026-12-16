// Acquisition tools that scale with results (free trial, referral credits, affiliate codes) and support quality tiers.
// Each adds to demand and charges a fee per sign-up it brings. Constants and text: ACQ and SUPPORT_TIERS in js/data/addons.js.
const acqOn = k => !!S.acq?.[k] && ACQ[k].need?.() !== false;
const acqBoost = () => Object.keys(ACQ).reduce((m, k) => m * (acqOn(k) ? 1 + ACQ[k].boost() : 1), 1);
// per-customer fee charged when one signs up, in expectation (a share of them came through the tool)
const acqFee = c => sum(Object.keys(ACQ).filter(acqOn), k => { const b = ACQ[k].boost(); return b / (1 + b) * ACQ[k].fee(c); });
const trialConv = () => clamp(TRIAL.conv + TRIAL.tier * (S.supTier || 0) + TRIAL.stars * (reviews().stars - 4), TRIAL.min, TRIAL.max); // js/ui/forecast.js
const supTier = () => SUPPORT_TIERS[S.supTier || 0];
const supCost = () => supTier().perCust * S.customers.length;

Object.assign(A, {
  acq(k) { if (ACQ[k]) (S.acq ??= {})[k] = !S.acq?.[k]; },
  support(d) { S.supTier = clamp((S.supTier || 0) + +d, 0, SUPPORT_TIERS.length - 1); },
});
