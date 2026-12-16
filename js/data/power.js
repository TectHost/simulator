// Power, cooling and hardware age. Text and effects: js/core/power.js, js/ui/power.js.
const COOL = { swing: .1, hot: .08, free: -.06, hotLat: 25, freeLat: 50, min: 1.05 }; // PUE moves +-0.1 with the season at high latitudes; the tropics add 0.08, cold cities save 0.06
const GEN = { free: 2, slow: .04, watts: .1, cap: 1.4 }; // after 2 years a server you built loses 4% CPU score a year against new parts and draws 10% more power a year, up to 1.4x
const OVER = { mult: 1.5, warn: .9 }; // power beyond the committed kW is billed 1.5x; the card warns from 90% load
const FLAT = { rate: .7 }; // flat power: pay for 70% of the committed kW at the metered price, used or not (cheaper than metering above 70% load)
const PPA = { years: 3, prem: .1 }; // fixed power price for 3 years, 10% over today's
const SPARES = { cost: 800, cut: .25, max: 3 }; // a kit of spare drive, PSU and RAM cuts one repair's downtime to a quarter
