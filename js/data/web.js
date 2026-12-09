// The website system: who builds your site (BUILDERS), what you bolt onto it (FEATURES) and who gets it ranked on search (SEO). All names are fictional.
// Sign-ups from your site = design mult + feature adds + SEO rank x SEO_GAIN, times 0.6 without a domain (webMult() in js/core/web.js).
// Old flat tiers were x2, x3.5 and x5 for $300, $3,000 and $15,000; a full build now peaks near x5.9 but costs monthly fees as well.
const BUILDERS = {
  diy: { name: 'BlockSite Builder', kind: 'Template builder (do it yourself)', tier: 1, up: 0, mo: 19, days: 1, mult: 1.6, rep: 1,
    pro: 'No setup fee, live tomorrow', con: 'Every template looks the same, a few add-ons only' },
  freelance: { name: 'Pixel Pete', kind: 'Freelance designer', tier: 2, up: 300, mo: 0, days: 7, mult: 2, rep: 3,
    pro: 'One-time fee, no monthly bill', con: 'Slow to answer, only simple add-ons' },
  studio: { name: 'Brightline Studio', kind: 'Small web studio', tier: 3, up: 4000, mo: 120, days: 21, mult: 3, rep: 6,
    pro: 'Custom design and most add-ons', con: 'Monthly maintenance retainer' },
  agency: { name: 'Northwind Digital', kind: 'Full-service agency', tier: 4, up: 15000, mo: 450, days: 45, mult: 3.6, rep: 9,
    pro: 'Brand site, every add-on and the best SEO partners', con: 'Slow and expensive, 45 days to launch' },
};

// tier: the best builder tier the add-on needs; add: extra sign-up multiplier; rep: reputation target
const FEATURES = {
  status: { name: 'Status page', by: 'UptimeBeacon', tier: 1, up: 0, mo: 12, add: .1, rep: 2, desc: 'Customers see your uptime live: fewer panicked tickets' },
  shop: { name: 'Order form and billing', by: 'PayLane', tier: 2, up: 200, mo: 25, add: .4, desc: 'Customers pick a plan and pay on the site instead of emailing you' },
  chat: { name: 'Live chat', by: 'ChatNest', tier: 2, up: 100, mo: 45, add: .2, desc: 'Answer questions while visitors are deciding' },
  cdn: { name: 'CDN and speed tuning', by: 'EdgeCache', tier: 2, up: 400, mo: 30, add: .15, desc: 'Pages load in under a second, fewer visitors leave' },
  blog: { name: 'Blog and guides', by: 'WordSmiths Content', tier: 3, up: 0, mo: 350, add: .1, seo: .2, desc: 'Two articles a week; lifts how high SEO can rank you' },
  trial: { name: 'Free 24-hour trial', by: 'in-house development', tier: 3, up: 1500, mo: 60, add: .3, desc: 'Try before you buy; some abuse it, hence the monthly cost' },
};

// cap: the best rank (0-1) this vendor can reach, speed: share of the gap closed a day, risk: monthly chance of a search penalty, tier: best builder tier needed
const SEO = {
  none: { name: 'No SEO', mo: 0, cap: 0, speed: .003, risk: 0, tier: 1, desc: 'Your rank slowly fades' },
  diy: { name: 'Do it yourself', by: 'you, after work', mo: 0, cap: .25, speed: .004, risk: 0, tier: 1, desc: 'Free but slow, caps at a quarter of the possible rank' },
  riot: { name: 'Cheap link packages', by: 'RankRiot', mo: 250, cap: .55, speed: .02, risk: .06, tier: 1, desc: 'Fast, but 6% a month chance of a spam penalty that cuts your rank by 65%' },
  summit: { name: 'SEO consulting', by: 'Summit Search Consulting', mo: 1200, cap: .8, speed: .012, risk: 0, tier: 2, desc: 'Safe and steady: about 3 months to get most of the way' },
  apex: { name: 'Search partner', by: 'Apex Search Partners', mo: 4000, cap: 1, speed: .02, risk: 0, tier: 3, desc: 'Technical SEO, PR and content: the best rank, fastest' },
};
const SEO_GAIN = 1; // sign-up multiplier added at rank 1
const SEO_PENALTY = .35; // rank left after a spam penalty
