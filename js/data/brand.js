// Brand, viral complaints, stranded customers, green premium and facility construction. Logic: js/core/brand.js, js/core/power.js.
const BRAND = { start: 20, age: 36, perChannel: 8, custPer: 40, custMax: 25, ease: .02, neutral: 60, slope: .0015, min: .98, max: 1.06, cushion: .25 }; // brand 0-100 grows slowly with age, marketing and customers; sign-ups x(1 + 0.15% per point from 60); outages cost it up to 25% less reputation
const VIRAL = { drop: 8, days: 30, mult: .85, cool: 60, pr: [500, 5000] }; // a reputation fall of 8+ points in a week: sign-ups -15% for 30 days; PR costs $3 a customer between $500 and $5,000
const RESCUE = { chance: .05, per: 15, min: 30, max: 70, days: 30 }; // each month 5%: a rival closes and leaves 30-70 customers; moving them costs $15 each in staff time
const GREEN = { prem: .05 }; // business customers at a green campus pay 5% more
const MARKET = { gb: 1200000, rivals: { PixelHaven: .12, NodeNook: .09, StoneStack: .07, CubeCloud: .05 } }; // about 1.2 million GB of paid Minecraft RAM; the top four named hosts hold 33%
const CONSTRUCT = { days: 300, over: .2 }; // an own building takes 300 days times the city's permit factor; the bill overruns by up to 20% when it opens
const PERMIT = { lon: 1.5, tyo: 1.5, bom: 1.5, ams: 1.4, par: 1.4, lax: 1.4, sel: 1.3, sin: 1.3, syd: 1.3, hkg: 1.3, mex: 1.2, sea: 1.2, ist: 1.2, nyc: 1.5, ash: 1.1, mtl: 1.1,
  hel: .8, waw: .8, dxb: .7, slc: .7, atl: .8, lvs: .7, phx: .7, dal: .6, kc: .6 }; // permit time by city, 1 where not listed
