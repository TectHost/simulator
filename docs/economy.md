# Economy reference

Every number the simulation uses, and where it lives. Prices are rough late-2026 USD street prices.
When you change any of them, run `node tools/simulate.js 730 dal` and `node tools/simulate.js 730 lon` and compare.

## Time
- `tick()` runs once per in-game hour (1 s at 1x); `daily()` runs every 24 ticks (`js/core/sim.js`).
- Monthly amounts accrue as 1/30 per day into `S.ledger`; `monthEnd()` on day 30 pays the ledger into the bank and checks bankruptcy.
- One-time costs (purchases, setup, repairs) hit `S.money` immediately.

## Demand (`demand()`, per hour)
```
0.2 × website mult × (1 + Σ marketing adds) × (0.4 + rep/100) × (1 + 0.5 × stage)
    × (domain ? 1 : 0.6) × panel sign-up mult × (1 + 0.1 × sales staff) × Σ catRate
catRate(k) = share_k × market demand_k × clamp((market price_k / your price_k)², 0.15, 3)   (0 if the plan is off)
market price_k = base price_k × S.market.cat[k].p
```
Each arrival picks a category (weighted by catRate) and a region (weighted by region share),
then signs with probability `bestChance(region)`:
```
signChance(region, location) = min(1, max(reach(region, city region), city.bridge[region])
                                      + 0.1 × subsea units (max 2, other regions only))
                               × facility sign mult × city sign mult
```
`reach` is 1 within a region and lower across regions (`NEAR` in `js/data/world.js`, default 0.12).
The customer goes to the best-reaching location that has a server with free RAM that meets the plan's `req`.

## Churn (daily, per customer)
`0.004 + max(0, price/market − 1) × 0.03 + (100 − rep)/100 × 0.01`

## Reputation
Each hour it moves 0.5% of the gap toward:
```
40 + min(25, 5 × support) − clamp((load − 1) × 10, 0, 25) + DDoS tier rep + backup tier rep + 3 × website level
   + panel rep + average network quality of your locations
load = customers / (500 × support + 150)
```
Hits are multiplied by `(1 − backup cut) × (1 − 0.1 × sysadmins)`.

## Incidents (daily)
| Event | Chance | Effect |
|---|---|---|
| Facility outage (per location with traffic) | facility risk + city risk | rep −(3 + min(8, round(Gbps × 4))) |
| Carrier down (per carrier unit) | carrier `down` × (1 − 0.15 × net engineers) | capacity lost that day; all down = outage |
| Congestion | traffic > remaining capacity | rep −2 |
| Hardware failure (owned server) | 0.3%, half with ECC | −$400, rep −3 if it hosts anyone |
| DDoS (over 5 customers) | min(15%, 2% + customers/2000) | blocked by DDoS tier, else rep −6 |
| Bankruptcy | cash below −$2,500 | game over |

## Location costs (`js/data/world.js` `PRICES`, `js/data/facilities.js`)
Each city has `[kwh, rent, tr]`: industrial power $/kWh, space cost index, transit price index.
| Cost | Formula |
|---|---|
| Facility setup | `FAC.open × rent` |
| Presence fee / rack rent | `(FAC.fee + racks × FAC.rack) × rent` per month |
| Owned server power | `(CPU W + 0.375 W/GB × RAM + 40 W) / 1000 × 720 h × kwh × FAC.pue` per month |
| Rented / reseller server | `base price × (0.6 + 0.4 × rent)`, fixed at purchase |
| Transit | `carrier price × tr` per unit per month |
| Hardware purchase | `parts × city import mult (imp)` |

`costIndex = (kwh/0.15 + rent + min(tr, 3)/1.5) / 3`; tier `$` < 0.85 ≤ `$$` < 1.25 ≤ `$$$`.

Each city has its own datacenters (`FAC` is generated per city, ids like `fra-equilux`): an independent local budget colo, plus every fictional operator in `OPERATORS` whose `where` list includes the city.
An operator starts from a type in `FAC_TYPES`, multiplies setup/fee/rack by its `price`, outage risk by its `risk`, and may override `pue` and `kw`.
A fixed per-city hash adds -10% to +15% so the same operator costs a bit differently in each metro.

| Type (base) | Setup | Fee/mo | Rack/mo | kW/rack | PUE | Outage/day | Carriers |
|---|---|---|---|---|---|---|---|
| Budget colo | $250 | $50 | $600 | 4 | 1.8 | 2% | 2 |
| Green campus | $1,500 | $150 | $700 | 10 | 1.15 | 1% | 2, -10% sign-ups |
| Carrier hotel | $3,000 | $400 | $1,500 | 8 | 1.5 | 0.4% | all, +10% sign-ups |
| Own facility | $400,000 | $4,000 | $0 | 20 | 1.2 | 0.3% | all (stage 3) |

| Carrier | Gbps/unit | $/mo | Down/day | Quality |
|---|---|---|---|---|
| Shared uplink (free, always 1) | 0.25 | 0 | 2% | −3 |
| Bargain Transit | 1 | 150 | 3% | −4 |
| Arcline Networks | 1 | 300 | 1% | 0 |
| Tier-1 Global | 1 | 550 | 0.3% | +4 |
| IX Peering port | 10 | 450 | 0.8% | +3 |
| Subsea Express | 1 | 1,200 | 1% | +2, +10% cross-region reach |

Traffic: 1 Mbps per GB of hosted RAM (`GBPS_PER_GB`).

## Hardware (`js/data/hardware.js`)
- Reseller slices are local (`RESELL_BY_CITY` in `js/data/hardware.js`, ids like `fra-r7d-16`). Market size = operator datacenters in the city.
  Every city gets one old budget node (Xeon E5 v2/v4 or Ryzen 9 3900X) plus the newest nodes its market supports: 1 more in small markets, 2 from 3 operators, 3 from 7.
  A node needs `hub` operators to be sold (e.g. Ryzen 9 5900X 2, 7950X3D 4, Ryzen 9 9950X 7), so Buenos Aires or Auckland sell old/mid hardware and Frankfurt or Ashburn the newest.
  Price per GB = node base ($0.60 Xeon E5 v2 ... $2.00 Ryzen 9 9950X) × localMult × city import duties (`imp`) × a fixed ±12% per city. 64 GB slices only from 2 operators; 8% off from 32 GB.
- Rented: Xeon E3 32 GB $40 → dual EPYC 512 GB $480 per month, plus setup fees.
- Builder: CPU $250–8,000, barebone 1U $900 / 2U $3,000, RAM $4/GB ($6 ECC), 2 drives ($110–650 each).
- Selling an owned server returns 40% of its price.

## Products (`CATS` in `js/data/business.js`)
| Plan | Market $/GB | Share | Sizes (GB) | Needs |
|---|---|---|---|---|
| Budget | 1.5 | 30% | 1–4 | any |
| Standard | 3 | 30% | 2–8 | SSD |
| Bedrock | 2 | 8% | 1–4 | any |
| Modded | 3 | 15% | 6–16 | SSD + CPU 90+ |
| Premium | 5 | 12% | 4–12 | NVMe + CPU 95+ |
| Networks | 2.5 | 6% | 16–48 | NVMe + 128 GB server |

## Market (`js/data/market.js`, `js/core/market.js`)
- An event from `EVENTS` every 20-40 days multiplies category price `p` / demand `d`, hardware `hw`, transit `tr` or a region's `power`.
- Every day, `d`, `hw`, `tr` and `power` move 1.5% of the way back to 1. Category prices `p` don't fade but wobble ±3% each month (clamped 0.6-1.6).
- `hw` multiplies builder prices; `tr` multiplies transit; `power` multiplies $/kWh of cities in that region.

## Client contracts (`js/data/clients.js`, `js/core/mail.js`)
- Daily offer chance: 10% + rep/1000, once you have a location.
- RAM: client range × (1 + 0.75 × stage), rounded to 8 GB. Price: market × 0.95-1.30. 50% ask for dedicated bandwidth (RAM × 1 Mbps × 3-8), 35% a DDoS tier, 30% a specific city.
- Haggle once: success chance 35% + rep/250 (price +12%); otherwise 30% they walk away.
- SLA: any outage or congestion at the location credits 10% of the contract's monthly value.
- Renewal at term end: chance clamp(rep/100 + 0.1, 0.2, 0.9).

## Company costs
- Staff per month: support $1,500 (~500 customers each), sysadmin $6,000, network engineer $8,000, sales $3,500.
- Marketing per month: forum $100 (+30%), server lists $400 (+60%), Discord $600 (+80%), YouTube $2,500 (+150%), search $6,000 (+250%).
- Website: $300 (×2), $3,000 (×3.5), $15,000 (×5). Domains $12–70/yr (charged once).
- DDoS: $150 / $1,200 / $9,000 per month (blocks 60 / 90 / 99%). Backups $0.03 or $0.08 per hosted GB per month.
- Panels: open-source $300 setup; commercial $1,000 setup + $5/server/mo (×1.2 sign-ups).
- Loans: 0.8%/month; limit $5k / $50k / $500k / $3M by stage.
