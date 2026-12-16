# Economy reference

Every number the simulation uses, and where it lives. Prices are rough late-2026 USD street prices.
When you change any of them, run `node tools/simulate.js 730 dal` and `node tools/simulate.js 730 lon` and compare.

## Time
- `tick()` runs once per in-game hour (1 s at 1x); `daily()` runs every 24 ticks (`js/core/sim.js`).
- Monthly amounts accrue as 1/30 per day into `S.ledger`; `monthEnd()` on day 30 pays the ledger into the bank and checks bankruptcy.
- One-time costs (purchases, setup, repairs) hit `S.money` immediately.

## Demand (`demand()`, per hour)
```
0.2 × presence × (1 + Σ marketing adds × ramp)^0.8 × (0.4 + rep/100) × (1 + 0.2 × stage) × panel sign-up mult × (1 + 0.1 × sales staff) × Σ catRate
presence = 2 at Reseller (upstream marketplace), else webMult() × (domain ? 1 : 0.6); domain and website unlock at Rented Dedicated
webMult() = builder design mult + Σ add-on adds + search rank × SEO_GAIN (see Website)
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

## Churn (daily, per customer, `CHURN` in `js/data/business.js`)
`0.009 × (price/market)³ × tenure × (0.5 + (100 − rep)/100)`; tenure ×1.3 in the first month, ×0.7 after six months. Contracts never churn.

## Price changes (`reprice()` at month end, `HIKE`)
Existing non-contract customers move to the plan's current price at the next bill. On a rise each leaves with chance
`min(0.9, rise × 0.8 + max(0, new/market − 1) × 0.4) × tenure × (0.5 + (100 − rep)/100)`. Drops never cost customers.

## Website (`js/data/web.js`, `js/core/web.js`)
| Part | Numbers |
|---|---|
| Builders (`BUILDERS`) | DIY template $0 + $19/mo, ×1.6, 1 day; freelancer $300, ×2, 7 days; studio $4,000 + $120/mo, ×3, 21 days; agency $15,000 + $450/mo, ×3.6, 45 days. Reputation 1/3/6/9. The old site stays live while a new one is built; monthly fees start at launch |
| Add-ons (`FEATURES`) | status page, order form, live chat, CDN, blog, trial: +0.1 to +0.4 sign-ups each, $0-1,500 setup, $12-350/mo; each needs a builder tier. Switching to a weaker builder cancels the ones it cannot run |
| SEO (`SEO`) | rank 0-1 moves toward the vendor cap (blog adds .2) by `speed` of the gap a day (down at half speed, min .3%); sign-ups + rank × `SEO_GAIN` (1). RankRiot: 6%/month penalty leaves 35% of the rank |

## Reputation
Each hour it moves 0.5% of the gap toward:
```
40 + min(25, 5 × support) − clamp((load − 1) × 10, 0, 25) + average DDoS tier rep where customers are hosted + backup tier rep + builder rep (1-9) + add-on rep
   + panel rep + average network quality of your locations
load = customers / (500 × support + 150)
```
Hits are multiplied by `(1 − backup cut) × (1 − 0.1 × sysadmins)`.

## Incidents (daily)
| Event | Chance | Effect |
|---|---|---|
| Facility incident (per location with traffic) | facility risk + city risk (type base per day: budget .02, green .01, hotel .004, own .003; × operator; cities .002-.04). Cause from `INCIDENTS` (business.js): power 40%, cooling 15%, core switch 15%, maintenance 15%, fiber cut 10%, fire 5% | each cause has a guard (`GUARDS`, state.js) that absorbs it with a chance: power/cooling = redundancy cut (0 / .4 / .65 / 1), core switch = dual core switches .97 (`NETCORE`, $300/mo), maintenance = 10% per sysadmin (10 = all), fiber cut = 1 − 0.25^(different paid carriers − 1) (2: .75, 3: .94, 4: .98), capped by the building type's `paths` (budget .95, green .97, hotel and own .99), fire = VESDA early smoke detection .95 (`FIREDET`, $200/mo). Otherwise offline for the cause's hours: rep −(3 + min(8, round(Gbps × 4))) × hurt × (1 − failover) |
| Carrier down (per carrier, all its units) | carrier `down` (0.002-0.03/day) × (1 − 0.15 × net engineers) | down for 0.5-8 hours (`CARRIER_HOURS`); the rest of your transit and cable spare carry the traffic; all down = offline |
| Congestion | traffic > what is left while a carrier is down | rep −2 × hurt |

Incidents last hours, mostly near the short end (min + (max − min) × random²). Damage scales with `hurt` = clamp(hours / 12, 0.15, 1) (`HURT_MIN`):
a short outage does 15% of a full day's damage, 12 hours or more all of it (`js/core/outages.js`).
Backups, cold storage and oversell are per location (`l.bk`, `l.cold`, `l.os`), falling back to `S.backups`, `S.cold`, `S.oversell` (`js/core/perpop.js`). Failover: with Offsite replicated backups at the location, `FAILOVER` = 80% × min(1, free RAM at your other locations / RAM used here) of the damage is avoided.
| Hardware fault (owned or rented server) | 8%/year owned (half with ECC, double if bought used), half that rented | a `FAULTS` type: owned pay parts × hardware index; 0-3 days offline, see below |
| DDoS (over 5 customers) | min(15%, 2% + customers/2000) | hits one location (weighted by customers), see below |
| Bankruptcy | cash below −$2,500 | game over |

Hardware faults (`js/core/repair.js`), most common first: one mirrored drive (no downtime, the mirror keeps running), fan (no downtime), PSU (none in 2U chassis: second PSU), RAM,
motherboard, both mirrored drives at once (data loss), CPU. About a third of faults take a server offline.
Rented servers are fixed by the provider in 1 day at no cost. While a server is offline it takes no customers and each of its customers leaves with `OUTAGE_LOSS` per day.
With backups, its customers are restored onto other servers with room (rep −1); without, they wait (rep −3, SLA credits), and lost drives
also cost the data: rep −8 and 60% of its non-contract customers leave.

BidBay (Colocation+): 8 listings a week. Working servers cost 45-65% of new and fail twice as often; 3% + 1% per seller rating point under 100 arrive dead.
Broken ones cost 12-30% of new: the repair costs the fault's parts and works with the listing's hidden odds (shown as a tier), otherwise the server is scrapped for 10% of its price.

Bad connectivity costs customers (`lostAt`, contracts excluded): each non-contract customer at the location leaves with `OUTAGE_LOSS` = 10% × hurt × (1 − failover) on a facility outage or all transit down,
10% on a DDoS knockout, and `LAG_LOSS` = 3% × min(3, traffic/capacity) × hurt while congested.
A toast warns once when a location passes 85% (`NET_WARN`) and again when it is full; the dashboard keeps the warning up.

DDoS size: `ATTACK_GBPS[stage] × 2^(0..4)` (stage 0: 0.5-8 Gbps, Datacenter Operator: 10-160 Gbps).
Each location filters its DDoS tier plus 40/60 Gbps per DDoS-filtered transit port (`ddosCap`). Each location has its own DDoS tier (`l.ddos`, bought in the map drawer, billed per location). It absorbs up to 0 / 5 / 50 / 500 Gbps. What gets past must fit in the location's spare transit plus cable spare (rep −1),
otherwise the location goes down: rep −(6 + min(10, overflow/5)), SLA breach, and each non-contract customer there leaves with 10% chance.

## Location costs (`js/data/world.js` `PRICES`, `js/data/facilities.js`)
Each city has `[kwh, rent, tr]`: industrial power $/kWh, space cost index, transit price index.
| Cost | Formula |
|---|---|
| Facility setup | `FAC.open × rent × (1 + 0.75 × locations you already have)`; own facilities skip the multiplier (`EXPAND`) |
| Presence fee / rack rent | `(FAC.fee + racks × FAC.rack) × rent` per month |
| Owned server power | `(CPU W + 0.375 W/GB × RAM + 40 W) / 1000 × 720 h × kwh × FAC.pue` per month |
| Rented / reseller server | `base price × (0.6 + 0.4 × rent)`, fixed at purchase |
| Transit | `carrier price × tr` per unit per month |
| Hardware purchase | `parts × city import mult (imp)` |

`costIndex = (kwh/0.15 + rent + min(tr, 3)/1.5) / 3`; tier `$` < 0.85 ≤ `$$` < 1.25 ≤ `$$$`.

Each city has its own datacenters (`FAC` is generated per city, ids like `fra-equilux`): an independent local budget colo, plus every fictional operator in `OPERATORS` whose `where` list includes the city.
An operator starts from a type in `FAC_TYPES`, multiplies setup/fee/rack by its `price`, outage risk by its `risk`, and may override `pue`, `kw` and `max`.
A fixed per-city hash adds -10% to +15% so the same operator costs a bit differently in each metro.

| Type (base) | Setup | Fee/mo | Rack/mo | kW/rack (max) | PUE | Outage/day | Carriers |
|---|---|---|---|---|---|---|---|
| Budget colo | $250 | $50 | $600 | 4 (9) | 1.8 | 2% | 4 budget |
| Green campus | $1,500 | $150 | $700 | 10 (35) | 1.15 | 1% | up to 6 mid/premium, -10% sign-ups |
| Carrier hotel | $3,000 | $400 | $1,500 | 8 (25) | 1.5 | 0.4% | all, +10% sign-ups |
| Own facility | $400,000 | $4,000 | $0 | 20 (45) | 1.2 | 0.3% | all (stage 3) |


### Rack power circuits
A rack draws its facility's `kw` on the standard feed. A bigger circuit (`CIRCUITS`, one per rack, `l.amp`) raises that, up to the facility's `max` (cooling density; Colognix and OVA 12, Vernal 45).
kW = V × A × (√3 on 3-phase) × load. North America uses 208 V (415 V at the top) loaded to 80% of the breaker (NEC continuous load): 3.3, 5, 8.6, 17.3, 34.5 kW.
Elsewhere 230/400 V IEC circuits at full rating: 3.7, 7.4, 11.1, 22.2, 43.6 kW.

| Cost | Formula |
|---|---|
| Monthly, per rack (rented colo) | `(circuit kW − kw) × max($40, rack / kw × 0.6) × rent`, about 60% of what a kW costs in a new rack, power still metered on top |
| One-time, per rack, on every change and every new rack | `$500 × rent` (electrician, breaker, whip, PDU) |
| Own facility, one-time | also `$1,000` per kW above the current circuit (switchgear, UPS, cooling); no monthly fee |
| Redundancy | `REDUNDANCY.mo` scales with `circuit kW / kw` (a bigger B feed) |

Prices follow TeleGeography Q2 2026: 10 GigE ~$0.07-0.08/Mbps in US/EU hubs; 1G commits cost 3-5x more per Mbps. $/mo is at transit index 1, times the city index. City indexes follow the same data: Singapore, Hong Kong and Tokyo ~3x US/EU hubs, Seoul ~10x (regulated peering), Mumbai ~12x.

| Carrier (fictional) | Tier | Gbps/unit | $/mo | Down/day | Quality | Where |
|---|---|---|---|---|---|---|
| Shared uplink (free, always 1) | - | 0.25 | 0 | 2% | −3 | everywhere |
| Cojenta Communications | 1 | 1 | 350 | 3% | −4 | budget, hotels, own |
| CoreSpine | 2 | 1 | 380 | 1.5% | −1 | EU |
| Init9 | 2 | 1 | 420 | 0.6% | +2 | EU |
| GXT Backbone | 1 | 1 | 450 | 1.5% | −1 | all types |
| Arcline Networks | 2 | 1 | 450 | 1% | 0 | all types |
| Andes Transit | 2 | 1 | 480 | 1.5% | 0 | SA |
| Vokus Networks | 2 | 1 | 500 | 1% | +1 | OC |
| Fluid Telecom | 2 | 1 | 520 | 2% | +1 | AF |
| Tatra Communications | 1 | 1 | 600 | 0.6% | +2 | green, hotels, own (EU, AS, AF, OC) |
| NTX Global IP | 1 | 1 | 650 | 0.4% | +3 | green, hotels, own (NA, EU, AS, OC) |
| Lumina Global | 1 | 1 | 700 | 0.3% | +4 | green, hotels, own |
| IX Peering port | IX | 10 | 800 | 0.8% | +3 | hotels, own |
| Cyclone Electric | 2 | 10 | 1,000 | 2% | −1 | budget, hotels, own |
| RETX Networks | 2 | 10 | 1,100 | 1.2% | 0 | green, hotels, own (EU, AS) |
| Zayra Fiber | 1 | 10 | 1,400 | 0.8% | +2 | green, hotels, own (NA, EU) |
| Arelia Carrier | 1 | 10 | 2,000 | 0.2% | +5 | hotels, own |
| Pathway Networks (filters 40 Gbps DDoS/port) | 2 | 10 | 2,200 | 1% | +1 | hotels, own (NA, EU) |
| Voxilla (filters 60 Gbps DDoS/port) | 2 | 10 | 2,400 | 1% | 0 | hotels, own (EU, NA) |
| Private interconnect (PNI) | PNI | 10 | 600 | 0.2% | +6 | hotels, own (Datacenter Operator) |
| Subsea Express (+10% cross-region reach/unit) | 2 | 1 | 1,500 | 1% | +2 | hotels, own |

Private cables (`CABLE` in `js/data/cables.js`, `js/core/cables.js`; Datacenter Operator, one end must be your own facility). Route = great-circle km × 1.2.
Setup = (fix + up × km) × hardware index, plus optics for a tier on fibre; monthly = rate × km × transit index. Subsea (cross-region): setup ×2, monthly ×2.5, +60 days, waves only.
| Kind | Setup | Monthly per km | Tiers | Ready in |
|---|---|---|---|---|
| Leased wave | $1,500 + $0.5/km | $2.5 / $9 / $22 | 10 / 100 / 400 Gbps | 30 + km/50 days |
| Dark fiber (land) | $5,000 + $450/km + optics | $4 | 10 / 100 / 400 / 1,600 Gbps | 120 + km/10 days |
| Own conduit (land) | $20,000 + $30,000/km + optics | $1.5 | same | 180 + km/5 days |
Optics (both ends, per tier): $6k / $30k / $110k / $380k. Upgrade: wave $1,500 in 14 days; fibre = new optics minus half the old, in 30 days.
Nothing is paid monthly until the cable is live (`cableTick()`, daily). A cable never uses IP transit units. Each end serves the other end's region at 90% of its reach,
and borrows up to the cable's capacity of the other end's spare transit against outages, congestion and DDoS.

## Selling transit (stage 4, `js/core/transit.js`, data in `js/data/transit.js`)
Tier 2 Carrier costs $750,000 and 5,000 customers. Loan limit $10M, DDoS 30 Gbps base.
- **Price** in $/Mbps per month of commit: `tsMarket(l, gbps) = max($0.30 × gbps^-0.35 × transit index × market transit multiplier, local wholesale × 1.15)`, so 1G $0.30, 10G $0.13, 100G $0.07 at index 1
  where carriers are cheap. Local wholesale = the cheapest carrier per Mbps in the building (`tsWholesale`, `TS_FLOOR`): in a budget colo with only 1G carriers it sets the price at every size.
  Estimated profit per buyer (`tsMargin`, Sell tab and Inbox offers): `bill − commit × use × your transit $/Gbps − router port`, use 63% on the Sell tab.
  Your list price is `pct% × tsMarket` (selling settings below). A buyer's price is fixed for the term.
- **Buyers** (`S.tsales`, kinds in `TS_KINDS`): regional ISPs, hosting companies, enterprises/campuses, CDNs. Each commits to a port size on a 12/24/36-month term
  and is billed at the 95th percentile: `max(commit, traffic) × 1000 × price`. Traffic starts at 15-85% of the commit (by kind) and grows 0.06% a day (~25%/year).
  Only traffic counts in `bwUsed`, so commits can add up to more than your transit (overselling); congestion is the risk.
- **Small buyers** (1-10 Gbps): one shared market for the whole company. Each day a buyer comes with chance
  `0.05 × brand × sqrt(Σ over PoPs of interest × (pct/100)^-sensitivity)` and picks a PoP weighted by that same pull, so more PoPs widen your reach
  but don't multiply buyers (one big hub ~2 a month, eight ~5). Brand = 40% when you start selling, growing to 100% over 360 days (`S.tsFrom`).
  Interest = market size (datacenters in the metro / 6, 0.3-1.5) × building (hotel 1, own 0.9, green 0.35, budget 0.12)
  × paid carriers (0, 0.25, 0.7, 1 for 3+; ×1.2 with an IX port) × rep/70 (0.3-1.4) × (1 + 0.1 × sales staff).
  Where selling is on they sign if their expected traffic fits under `bwCap × (1 − keep%) − bwUsed`; where it is off they send an Inbox request.
- **Big buyers** (10-100 Gbps): Inbox offers at 85-100% of the market, chance `0.025 × brand × min(1, best interest)` a day, needing spare transit for their traffic and 2-3 paid carriers.
  Haggling asks +8%; price-hungry kinds (hosts, CDNs) accept less often and walk away more.
- **SLA**: an outage, a DDoS that knocks the PoP offline or a congested day (`bwUsed > bwCap + cable spare`) credits every buyer there 10% of a month's bill.
  3 breaches in one term end the contract at once (chronic outage clause).
- **Renewal**: chance `stay × (price/market)^-sensitivity (max 1.15) × 0.7^breaches`, max 97% (ISP 0.88, host 0.72, enterprise 0.92, CDN 0.55). A buyer whose traffic passed 90% of the commit moves up a size. The new term uses your current list price.
- **Carrier costs** (`Carrier ops` in the cost breakdown): $2,000/mo of edge routers at each PoP that sells (selling on, or buyers left), plus a router port per buyer:
  $30 (1-2G), $60 (5G), $120 (10G), $250 (20G), $400 (40G), $700 (100G). Simulated, 8 hub PoPs lose money for ~18 months and earn ~18% after transit and carrier costs in year 3.
- **Selling settings** `{ on, keep, pct, max }` (max: the biggest commit in Gbps that signs by itself; bigger ones ask in the Inbox): the company policy `S.tsell` (Transit tab) or a PoP's own `l.ts` (Sell tab). keep = % of transit never sold (default 30), pct = price as % of the market (50-200).
  The company policy sells only from carrier hotels and your own facilities (`tsHubBldg`: building interest 0.9+); a budget colo or green campus sells only with its own settings turned on, so the policy never makes a weak building pay edge routers.
- **Profit per PoP** (`tsProfit`, Sell tab and Transit tab): sales − carrier costs − the buyers' traffic × your transit $/Gbps there (`tsCostG`). SLA credits not included.

## IP addresses (Colocation+, `js/data/ips.js`, `js/core/ips.js`, `js/core/ipmarket.js`)
Before Colocation, reseller slices and rented servers include their provider's IPs. From Colocation, IPv4 is counted per location:
| Use | IPv4 |
|---|---|
| Each own (built) server | 1 (`A.build` needs one free) |
| Customer with the dedicated IP add-on (`c.ip`, pays `c.ipp`) | 1 |
| Networks customer on own hardware (`IP_NEED`) | 1, included in the plan (`ipp` 0); no free IPv4 = no sign-up there |
| Contract with `ips` | `ips`, paid `ipp` each (80% of the add-on market) |

Usable = racks' included /29 (5, not in your own facility) + every routed block: `size − 3 × max(1, size/256)` (/29 5, /24 253).
Over capacity (`ipReconcile`, daily): newest add-ons are taken back, Networks customers leave, rep −1 a day while still short.

| Source | Price | Rules |
|---|---|---|
| Datacenter PA | $1.50/IP/mo × IPv4 index | /29-/26, 64 max per location, only in that building |
| Carrier PA | $0.75 (tier 1) / $0.60 (tier 2) per IP/mo | /29-/24, 256 max, needs a paid port with that carrier; returned if you drop it |
| Lease | $0.45/IP/mo for a clean /24 × lessor (Addrly 1, PrefixPool .88 with 12 months, NetRent .75 with 3) × size (.95 /23, .9 /22) | first month up front; routed only with your ASN and a paid carrier there |
| Buy | $/IP by prefix: /24 26, /22 25, /20 23, /16 21 × index ±6%, + broker fee (3-8%) + registry fee (ARIN $300, APNIC $100) | registry membership; transfer 2-8 weeks (registry days + broker days); hold before resale: ARIN 12 mo (waiting list 60), RIPE 24, others 12 |
| Waiting list | free | one block per newcomer (ARIN: while you hold a /20 or less there): RIPE /24 in 300-540 days, APNIC /23 360-720, ARIN /22 540-900, LACNIC /22 360-720, AFRINIC /22 90-240 |

Justification (`IP_JUSTIFY`): a provider assigns a new block only when 80% of the location's usable IPv4 is in use.
Registries: join once (ARIN 0, RIPE $1,100, APNIC $350, AFRINIC $1,000) and pay the yearly fee monthly (`IP registries`): RIPE $1,700, APNIC $1,300, LACNIC $1,250, AFRINIC $1,400,
ARIN by IPv4 held there ($250 to /24, $500 /22, $1,000 /20, $2,000 /18, $4,000 /16, $8,000 above). Membership includes an IPv6 /32; one ASN for the company (3-10 days).
Selling: `size × $/IP × index × (1 − 8%)`, ×0.8 if blocklisted.

### Selling IP space (`js/data/ipsales.js`, `js/core/ipdesk.js`)
**Leasing desk** (Colocation+, `S.ipdesk = { on, pct }`): own blocks marked for lease (`b.rent`), live and not announced, draw a tenant with chance
`0.03 × sqrt(size/256) × clamp((pct/100)^-price, 0.02, 3)` a day (×0.4 if blocklisted). Market `$0.45/IP × index` (×0.95 /23, ×0.9 /22 and up, ×0.65 blocklisted).
Below a /22 with the desk on they sign at your list price; a /22+ (or any block with the desk off) sends an Inbox offer (big: 85-100% of the market × pay). Haggle +8%.
| Tenant | Share | Abuse/day | Stay | Price exponent | Pays |
|---|---|---|---|---|---|
| VPS / cloud host | 35% | 0.05% | 0.8 | 2 | 1 |
| Regional ISP | 25% | 0.01% | 0.9 | 1.5 | 1 |
| SaaS / email platform | 20% | 0.1% | 0.85 | 1.2 | 1 |
| VPN / proxy provider | 20% | 0.3% | 0.6 | 3 | 1.15 |
Renewal: `min(0.97, stay × clamp((list/market)^-price, 0, 1.15) × (0.7 if blocklisted))`, at the current list price; never if you stopped offering it. Abuse blocklists the block; then you may evict.

**IP space with transit** (Tier 2, `S.tsip = { v4, v6 }`): buyer kinds ask with chance ISP 60%, host 50%, enterprise 40%, CDN 15% (×1.5 for big Inbox buyers):
IPv4 ISP /26-/24 (big /24-/22), host /28-/26, enterprise /29-/27, CDN /27; IPv6 ISP /40 or /36, host /44 or /40, enterprise /48, CDN /44.
IPv4 needs BGP at the PoP and own or leased usable space there not yet given out (`ownFree4`); buyers take it with chance `clamp((market/price)², 0, 1)`, market `$0.80/IP × index`.
IPv6 comes from the pool `65,536 /48s × Σ v6n` (v6n doubles per extension, max 16, once 75% is assigned); taken with chance `1/(1 + fee/20)`.
Billed with transit (`tsRev`), fixed for the term, repriced to the policy at renewal. In Inbox requests the IP space is optional.
Blocklisted blocks in use: rep −1.5 each (max −6); delisting $250, 30-60 days, 80% success. Listings: 5 to buy and 5 to lease every 7 days; brokers and lessors list 5-45% blocklisted ranges.
Add-on: market `$3 × IPv4 index`; a new customer on own hardware with a free IPv4 buys it with chance `ADDON_TAKE[cat] × clamp((market/price)², 0.1, 2)`: Budget/Bedrock 4%, Standard 10%, Modded 15%, Premium 30%.
IPv6 (`l.v6`, free): datacenter /56 = 256 /64s, carrier /48 or your own /48 = 65,536; one /64 per server and customer. Rep + 2 × share of customers covered.

Traffic: 1 Mbps per GB of hosted RAM (`GBPS_PER_GB`).

## Hardware (`js/data/hardware.js`)
- Reseller slices are local (`RESELL_BY_CITY` in `js/data/hardware.js`, ids like `fra-r7d-16`). Market size = operator datacenters in the city.
  Every city gets one old budget node (Xeon E5 v2/v4 or Ryzen 9 3900X) plus the newest nodes its market supports: 1 more in small markets, 2 from 3 operators, 3 from 7.
  A node needs `hub` operators to be sold (e.g. Ryzen 9 5900X 2, 7950X3D 4, Ryzen 9 9950X 7), so Buenos Aires or Auckland sell old/mid hardware and Frankfurt or Ashburn the newest.
  Price per GB = node base ($0.60 Xeon E5 v2 ... $2.00 Ryzen 9 9950X) × shortage mult × localMult × city import duties (`imp`) × a fixed ±12% per city. 64 GB slices only from 2 operators; 8% off from 32 GB.
- Rented: Xeon E3 32 GB $45 → dual EPYC 512 GB $557 per month (list price + shortage surcharge), plus setup fees.
- Builder: CPU $250–8,000, barebone 1U $900 / 2U $3,000, RAM $15/GB ($45 ECC RDIMM: the 2026 DRAM shortage, 64 GB RDIMM $1,500 contract / ~$3,000 spot), 2 drives ($140 HDD, $800 SATA, $1,000 NVMe, $2,300 Gen5: enterprise SSDs ~$0.55/GB after the NAND shortage).
- Shortage pass-through: rented servers add $0.15/GB/mo (DDR4) or $0.30 (DDR5) to their list price; reseller nodes cost ×1.1 (DDR4) or ×1.2 (DDR5).
- Moving an owned server to another location (the fleet's "Move to..." installs it there; the Inventory's "Move to..." ships it to that location's inventory without installing) costs shipping (`SHIP` in `js/data/hardware.js`): freight $2/kg + $0.0011/kg/km (great-circle × 1.2; 1U ~16 kg, 2U ~28 kg), $150 handling (remote hands at both sites), 1% insurance, plus the import-duty gap (`imp`) on the server's value when the destination is dearer. Installing a stored server in the location whose inventory holds it is free (inventories are per location). Examples for a 1U server worth $2,300: same city ~$205, Dallas to Frankfurt ~$380, to Sao Paulo ~$380 + $1,400 duty.
- Selling an owned server returns `RESALE` of its price: 55% new, -10 points a year, floor 10% (`resale()` in state.js). "Move clients & cancel" first moves every client to other servers that fit their plan (same location first; contract clients must stay in their location), then cancels or sells it.

## Products (`CATS` in `js/data/business.js`)
| Plan | Market $/GB | Share | Sizes (GB) | Needs |
|---|---|---|---|---|
| Budget | 1.82 | 30% | 1–4 | HDD, or CPU under 75 |
| Standard | 3.64 | 30% | 2–8 | SSD + CPU 75+, not Premium |
| Bedrock | 2.34 | 8% | 1–4 | any |
| Modded | 3.64 | 15% | 6–16 | SSD + CPU 90+ |
| Premium | 5.98 | 12% | 4–12 | NVMe + CPU 95+ |
| Networks | 3.02 | 6% | 16–48 | NVMe + 128 GB server |

Budget, Standard and Premium are exclusive grades (`grade()` in `js/data/hardware.js`): each server sells to exactly one of them,
so a full catalogue needs servers of all three. Bedrock, Modded and Networks overlap with them.
Every datacenter offers 6–10 reseller nodes and 6–10 dedicated models (`atSite`, `HOSTS.max`), with at least one of each grade the city sells.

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
  Each channel builds up linearly over 30 days (`MKT_RAMP`); the sum is raised to 0.8 (`MKT_OVERLAP`), because channels reach the same players: all five give ×4.6, not ×6.7.
- Website: $300 (×2), $3,000 (×3.5), $15,000 (×5). Domains $12–70/yr (charged once).
- DDoS, per location: $150 / $1,200 / $9,000 per month (absorbs 5 / 50 / 500 Gbps). Backups $0.03 or $0.08 per hosted GB per month.
- Panels: open-source $300 setup; commercial $1,000 setup + $5/server/mo (×1.2 sign-ups).
- Loans: 0.8%/month; limit $5k / $50k / $500k / $3M by stage.

## Overheads (`FEES`, `RESALE`, `CROSSCONNECT`, `WARRANTY_DAYS`, `REMOTE_HANDS` in `js/data/business.js`)
- Card fees: `monthlyRev() × FEES.card[stage]` (0 / 2.9% / 2.2% / 1.6% / 1.6%). Payroll taxes: 12% of salaries. Both are lines of `costs()`.
- Cross-connect: $150/mo per paid carrier at carrier hotels. Warranty: 1,080 days on built servers (not BidBay): no parts cost; remote hands $100 × space index per fault at rented colos unless a sysadmin is employed.
- Demand follows `seasonal(day)`: ±12% sine over 360 days, peak day 195, average 1.
- These cost about 4% of revenue; reference plan prices were raised 4% (Budget 1.75 → 1.82 ...) so `lon` keeps its margin (10 runs of 730 days: about the same median and bankruptcy rate as before).
- Insurance (`INSURANCE`, optional, `S.insured`): premium `1%/yr × price of owned servers`, repays 80% of `faultCost` above $200 when out of warranty. Expected claims are about the premium (8% fault rate × ~$450).
- Corporate tax (`TAX`, `js/core/tax.js`): at every 12th payday, `taxOn(profit of the last 12 months − hardware bought that year (S.capex) − loss carried (S.taxLoss))`, rate by region of the first location (NA 21%, EU 22%, AS 20%, OC/AF 25%, SA 30%), half rate on the first $50,000. A negative base is carried as loss. Only cash in the bank is paid; the rest waits in `S.taxDue`. Effective rate for a small host is about 10% of profit; 15-run means of 730-day `lon` runs vary from $9k to $19k with identical settings, so tax cannot be measured against them directly.
- Regional pricing (`S.reg`, `REGION_PRICE`, `priceFor()`): a customer from region r pays `plan price × factor`; the region draw weight is `share × clamp(factor^-2, .15, 3)`, so a cheaper region takes a bigger slice of the same sign-ups (total demand does not change). Seeded 20-run checks: discounting SA/AF/AS lowers `dal` from $19k to $14.5k, everything -20% to $9k, a +20% premium in NA/EU raises it to $22k (it also sends sign-ups to farther regions, which are often lost to latency).
- Competitors (`RIVALS`, `js/data/rivals.js`, display only): four fictional hosts whose per-plan factors average exactly 1, so the market price is their average and events move them together. They do not take or give customers; the sign-up maths still uses `marketPrice()`.
- RAM oversell (`S.oversell`, `OVERSELL`, `freeRam()`): servers accept customers up to `floor(RAM x factor)` GB (whole GB, so the `used` counters stay exact). A server past 100% multiplies its customers' daily churn by `1 + 4 x overshoot`, and `overload()` (GB sold beyond all RAM, as a share of it) subtracts `50 x` that from the reputation target. Seeded 20-run sweeps with the factor forced: 110% `dal` mean $27.4k (baseline $19.0k), 120% $17.0k, 130% $10.6k with 5/20 bankrupt; `lon` stays within $8-12k. The default (100%) reproduces the old results exactly.
- Backup add-on (`S.bkAddon`, `BK`, `js/core/addons.js`): a new customer buys it with chance `15% x clamp((1.5 / price)^2, .1, 2)` while the customer's location has backups and selling is on; it pays `c.bk` a month (`revenues()` line "Backup add-ons") and costs `$0.08 x GB of RAM`. Seeded 20-run sweeps with backups tier 1 forced for the bot: without the add-on `dal` $17.4k / `lon` $7.7k (the tier costs about $1.6k and $2.4k versus no backups: $19.0k / $10.0k); with it `dal` $19.0k / `lon` $18.0k. The `lon` jump is larger than the add-on alone should give (about 1.6% of revenue), so part of it is run-to-run noise; default games (no backups) are unchanged.
- Contract SLAs (`SLA`, `js/data/clients.js`): 30% of client offers (picked by `hash01(client + day)`, so no random numbers are used) carry a tier: 99.9% for +8% price and a 25% outage credit, or 99.95% for +15% and 50%; plain contracts credit 10%. The location needs `uptime(l)` (js/core/outages.js) at or above the tier to take the contract. Seeded 20-run sweeps: `dal` mean $18.3k (before $19.0k), `lon` $11.3k with 2/20 bankrupt (before $10.0k, 3/20): within noise.
- Refund requests (`REFUND`, `refunds()` in js/core/tax.js): a non-contract customer in their first 7 days asks for a refund with daily chance `0.2% x clamp(2 - rep/50, .5, 2) x (1 + 4 x overload)` (about 1.4% a week at reputation 50); the refund is the first month's fee (`ram x price`), booked as a cost, and the customer leaves. The draw is `hash01(id, day)`, not `Math.random`, but skipping the churn draw for refunded customers shifts later random numbers, so seeded runs differ from before. Seeded 20-run sweep afterwards: `dal` mean $22.1k, `lon` $11.5k with 2/20 bankrupt, against $18.3k and $11.3k before; the `dal` gap is about 1.6 standard errors of the mean, so I read it as noise, not an effect of refunds.
- Annual raises (`WAGE_RISE`, `wage(k)` in js/core/state.js): `STAFF[k].mo x 1.03^(completed years)`, used by the Staff and Payroll-tax cost lines and the Team cards; the listed price is year 1. Seeded 20-run sweep: `dal` $21.4k, `lon` $11.5k with 2/20 bankrupt, against $22.1k and $11.5k before: payroll is a small share of cost, so the effect is inside the noise.
- Finance basics (`js/core/finance.js`, `BANK_FEE`, `CASH`, `OWNER`, `HIRE`): $30/mo account fee; interest `3.5%/12` monthly on cash above $50k, added to the ledger revenue at month end; owner draw is a cost line and a year with profit over $100k and a draw under $3k a month adds 10% to the tax; recruiting costs 0.5 months of pay, letting go 1 month (idea says 1 and 2; at those values `lon` went bankrupt 5/20). 40-seed `lon` sweeps: with the fees $7.6k, 10/40 bankrupt; without $9.1k, 8/40. `lon` sits near the bankruptcy line, so a few dollars flip some seeds; the earlier 20-seed figure of 2/20 was lucky.
- Billing (`js/core/billing.js`, `PROMO`, `ANNUAL`, `PAY`): promotion +40% demand for 30 days (then 90 days off), first month 30% off, sign-ups churn 1.5x; annual billing share = 4 x discount (max 60%), 0.6x churn, price cut stored in the customer price (`custPrice` keeps it through reprices); contracts pay a month late 5% of months, never 0.5% of months (hash of contract and month, no `Math.random`), collections recovers 50% minus a 20% fee. Seeded 20-run sweeps with the bot forced to use each: annual 10% `dal` $15.5k / `lon` $4.9k, annual 15% $14.6k / $6.3k, promotion always on $14.0k / $3.3k, against $21.6k / $8.1k by default: both options cost money, nothing runs away. Late payers alone: `dal` $21.6k, `lon` $8.1k (unchanged).
- Risk costs (`CB`, `CYBER`, `chargebacks()`, `cyberCost()` in js/core/finance.js): disputes `0.5% x customers x (average bill + $15)`, x1.5 when support agents x 500 + 150 < customers, halved by a $99/mo filter (break-even about 700 customers at a $42 average bill (about 1,600 at $10)); cyber cover `0.5% of revenue`, $50-$1,500, halves the reputation and customer loss of a no-backup disk failure. First attempt (0.75%, $20) left `lon` at $4.2k, 7/20 bankrupt; with 0.5% / $15 it is $7.3k, 6/20 against $8.1k, 5/20 before. Costs keep adding up on `lon`, which has no slack.
- Inflation and pay (`INFLATION`, `infl()`, `WAGE_REG`): power and rent x1.025^years, market plan prices the same with a 180-day lag; staff pay x region factor of the first location (NA 1, EU .95, OC 1.05, AS .6, SA .5, AF .45). Seeded 20-run sweeps: `dal` $22.0k, `lon` $7.9k with 4/20 bankrupt (before $21.8k, $7.3k, 6/20), `sao` -$11.4k with 16/20 bankrupt (still a bad start, as intended).
- Plan add-ons (`EXTRAS`, js/data/addons.js; js/core/addons.js): DDoS $3.50 (take 9%, cost $0.12/GB), cores $6 (5%, $0.30/GB), domain $1 (20%, $0.01/GB), mods $2 (15%, $0.03/GB, Modded/Premium only), take scaled by `(market/price)^2` clamped .1-2, about 3% of revenue at market prices with about 85% margin. Forcing all four on for the bot: at first takes (12/7/30/20%) `dal` $25.0k, `lon` $15.3k (lon doubled because its margin is thin); after trimming takes `dal` $27.6k, `lon` $11.6k with 3/20 bankrupt, against $22.0k and $7.9k (4/20). It is always worth turning on, but modest.
- Sign-up tools (`ACQ`, `SUPPORT_TIERS`, js/core/acquire.js): trial +30% sign-ups / $4 each, referral up to +20% / $7.50 each from 500 customers, affiliate +60% / half a month each, fees charged in expectation on each sign-up; support tiers $0.15 and $0.45 per customer a month for 0.92x and 0.82x churn. First values (trial +50% for $2) made `lon` $17.2k vs $7.9k, a free win, so they were raised. Forced on for the bot (20 seeds): trial `dal` $17.3k / `lon` $6.9k, affiliate $14.5k / $4.3k, referral about equal, support chat $16.6k / $9.8k, dedicated $18.8k / $8.9k, against $22.0k / $7.9k; run-to-run noise is large, so read them as "not an exploit", not as precise values.
- Credit (`loanMult()`, `LINE`, js/core/finance.js): loan interest x clamp(1.3 - 0.6 x profitable share of last 12 months, .7, 1.3) once 6 months exist; credit line 1.3%/mo (also x rating) on drawn money, limit half the stage loan limit, draws at payday when the balance is negative, repays above $10k. The bot never borrows so defaults are unchanged (`dal` $22.0k, `lon` $7.9k, 4/20 bankrupt); with the line forced on `lon` is $9.4k with 1/20 bankrupt. Equipment loans and venture debt from the idea list were not built.
- Equity and exit (`EQUITY`, `EXIT`, js/core/equity.js): investors pay `pct x 2 x annual revenue` for `pct` of each profitable month (billed as a cost in `monthIncome`, so it also lowers the taxable profit, which is not realistic for dividends); max 40%, buy-out 1.5x. Sale price 8x the last 12 months profit, net of investor share and debt; it ends the game. The bot never raises or sells, so the default sweeps are unchanged. Valuation 2x revenue at a 25% margin equals 8x profit, matching the exit multiple.
- Compliance and currency (`TAXFILE`, `FX`, js/core/finance.js): $25/mo per region with more than $2,000 a month of customer revenue (this is a filing cost only; VAT itself passes through and is not modelled); currency per non-NA region moves by up to 4% a month from a hash of region and month, pulled 3% back toward 1, limited to 0.75-1.3, and multiplies power and rent. Seeded 20-run sweep: `dal` $21.5k, `lon` $6.4k with 4/20 bankrupt (before $22.0k, $7.9k, 4/20).
- Reviews (`reviews()` in js/ui/forecast.js): display only, 1 + 4 x (35% uptime + 25% support cover + 25% lag + 15% value). Resellers (`RES`, `res` in `CLIENT_KINDS`): contract price x0.6, exit chance 0.13% a day from a hash. Seeded 20-run sweep: `dal` $18.8k, `lon` $10.0k with 3/20 bankrupt (before $21.5k, $6.4k, 4/20): within noise.
- Noisy neighbours (`NOISY`, js/core/noisy.js): servers at least 85% full, 0.4% a day (hash of server and day), 7 days, customers there churn x1.5, TPS -6; moving the offender needs a server in the same location with enough free RAM. The bot never moves anyone, and 20-seed sweeps give `dal` $17.6k, `lon` $8.9k with 3/20 bankrupt (before $18.8k, $10.0k, 3/20), so a player who reacts loses less than that.
- Terms and wires (`WIRE`, `receivables()`): contracts invoice `ram x price` a month late (70%) or two (30%); in steady state revenue is the same, only delayed, so a 730-day run ends with one to two months of contract revenue still owed (not counted in final cash). Wire fee $25-45 from a hash. Modpack installer x1.1 Modded demand. Seeded 20-run sweep: `dal` $15.7k, `lon` $6.2k with 1/20 bankrupt (before $17.6k, $8.9k, 3/20); about $1-3k of that gap is unpaid invoices at the end.
- Tickets and reviews (`TICKETS.churn`, `unanswered()`, `reviewMult()`): churn x (1 + 0.4 x unanswered share); sign-ups x clamp((stars/4.5)^0.5, .97, 1.05), 1 under 20 customers; Lag = RAM-weighted TPS mapped 12-20. A wider penalty (down to -15%) made `lon` go bankrupt 8/20 while the bot grows with few support agents, so reviews mostly reward good service. Seeded 20-run sweep: `dal` $16.1k, `lon` $6.2k with 3/20 bankrupt (before $15.7k, $6.2k, 1/20).
- Segments (`SEGMENTS`, js/core/segments.js): 45% hobbyist (churn 1.2, 0.10 tickets, 2.5 players a GB), 35% community (0.95, 0.14, 5), 20% business (0.6, 0.28, 8): means churn 0.99, tickets 0.15, 4.5 players a GB; bandwidth `ram x 1 Mbps x density/4.475` keeps the total unchanged. Heavy modpack months double Modded sign-up RAM for 60 days after each update. By then the many small costs had pushed `lon` to 17/40 bankrupt (from 10/40), so plan reference prices went up about 4% (bud 1.89, std 3.79, bed 2.43, mod 3.79, pre 6.22, net 3.14): `lon` 12/40 bankrupt, mean $7.1k; `dal` $20.2k (20 seeds). Idea 37 (single-core CPU) already holds: `st` is the single-thread score and Modded needs 90+, Premium 95+.
- Peaks (`PEAK`, js/core/noisy.js): peak = max(1, 1.25 - 0.08 x (regions with 15%+ of a location's customers - 1)); stress = max(0, fill x peak - 1.15); TPS -25 per unit of stress, churn x(1 + 0.4 x stress). A full single-zone server: TPS 17.5, +4% churn. Seeded 20-run sweep: `dal` $21.3k, `lon` $7.0k with 4/20 bankrupt (before $20.2k, $7.1k, about 30% of 40).
- Financing and IPO (`EQLOAN`, `IPO`, js/core/equity.js): 20% down, 80% over 36 months at 8% APR (annuity), only the cash part is written off at once for tax; IPO sells 15% at 12x trailing profit, once, from $200k a year, public holders do not count toward the 40% private cap. With financing forced on for the bot: `dal` $26.5k, `lon` $10.3k with 4/20 bankrupt (against $21.3k and $7.0k); final cash does not subtract loans still owed, so part of that is borrowed money.
- Other games (`ter`, `val`, `rust` in `CATS`): w .04 / .03 / .03 on top of Minecraft's 1.01 (about +10% demand when all are on, 0 while off), reference prices $1.20 / $2.60 / $3.60 per GB. Bot with all three forced on (20 seeds): `dal` $20.0k, `lon` $10.4k with 4/20 bankrupt, against $18.1k and $9.5k off. Adding categories also changes how many random numbers the market drift uses, so seeded runs differ from before even with the games off.
- VAT (`VAT`, js/core/finance.js): 7% NA, 21% EU, 18% SA, 10% AS/OC, 15% AF on the revenue of every region over $2,000 a month; collected into the balance, paid out every 3rd month up to the cash you have, 7.5% penalty on the rest. Profit is unchanged; the held cash is a float: the bot ends about $3k richer in cash only because it spends the float (no penalties in test runs). Prepay (`PREPAY`, js/core/billing.js): half of the annual-discount customers prepay a quarter (churn 0.8x) or a year (0.6x); cash arrives up front and at renewals, revenue is recognised monthly, a departing customer is refunded the unused months. Forced on at a 10% discount with a year ahead (20 seeds, half of the discount customers prepaying) the bot ends at `dal` $24.9k and `lon` $28.6k with no bankruptcies, against $21.7k and $12.5k, because it keeps the float, so read it as a growth lever, not extra profit. Trials: conversion = 8% + 3% per support tier + 4% per star over 4 (6-16%); a trial user costs $0.50, so a sign-up costs 0.50 / conversion. Affiliate: 25% x 3 months = 0.75 months of the fee per sign-up, boost +60%; replaces the flat YouTuber sponsorship.
- Power (`COOL`, `GEN`, `OVER`, `FLAT`, `PPA`, `SPARES`, js/data/power.js): PUE of the day = typical PUE + 0.1 x min(1, lat/40) x season + (0.08 in the tropics, -0.06 beyond 50 degrees); a built server loses 4% CPU score and gains 10% power a year after year 2 (cap 1.4x); flat power bills 70% of the committed kW, overage 1.5x. All of these are neutral for a 730-day bot run (nothing ages past 2 years, metered billing is the default, and the only PUE change is the tropics +0.08 / cold -0.06 on the price per kWh).
- Brand (`BRAND`, js/data/brand.js): target = 20 + days/10 (max 36) + 8 per marketing channel + customers/40 (max 25), eased 2% a day; sign-ups x(1 + 0.15% per point above 60), clamped 0.98-1.06; outages cost up to 25% less reputation. Viral complaint: reputation -8 in 7 days, sign-ups x0.85 for 30 days, 60-day cool-down, PR $3 a customer ($500-5,000). Closing rival: 5% a month, 30-70 customers, $15 each. Green premium +5% on business customers. Own buildings: 300 days x permit factor, overrun up to 20%. Seeded sweeps are noisy at 20 seeds (the standard error of `lon` is about $3k), so compare 40-seed runs.

## Systems added after 0.12.0 (data in `js/data/*.js`, logic in `js/core/*.js`)
Billing and pay-ahead, brand, segments, rivals, add-ons, VAT, income tax, investors, IPO, financing, credit, power contracts, seasonal PUE and ageing are described above. The rest:

### Crew (`js/data/crew.js`, `js/core/crew.js`)
| Item | Value |
|---|---|
| Rank (`RANKS`) | junior: 70% pay, 80% effect; senior: 150% pay, 130% effect |
| Quits (`QUIT`) | 15% a year in support, 10% elsewhere; each 1% raise (`RAISES` 0/5/10%) cuts it 5%; bonus (`BONUS`): 25% of a month's payroll, odds halved for 3 months; offices cut it 10% / 20% |
| Certificates (`CERTS`) | RHCE $2,500 (sysadmin), CCNA $1,500 (network engineer): +10% effect |
| Night (`NIGHT`) | 1/3 of incidents start at night and last 1.5x unless a NOC operator, on-call (10% of each sysadmin's pay) or contractor cover is awake; follow the sun (2 regions, 2 sysadmins, 25% of sysadmin + network engineer pay) halves incidents |
| Contractors (`JOBS`) | audit 12 h x $120 (+2 rep), cover 40 h x $70, fix-up 20 h x $80 |
| Managed support (`MSP`) | $8 per customer up to 100, $6 up to 300, $4 beyond |
| Offices (`OFFICES`) | coworking $600/mo (+1 rep), small office $2,500/mo (+2) |
| Licences (`LICS`, per server/mo) | patch $5 (incidents -10%), hypervisor $12 (sysadmins +15%), Windows $25 (+6% sign-ups) |
| Hiring | recruiting costs half a month, letting go a full month (`HIRE`); pay rises 3% a year (`WAGE_RISE`) |

### Legal, security, owner time (`js/data/legal.js`)
| Item | Value |
|---|---|
| Legal notices (`LEGAL`) | from 40 customers, chance `(customers - 40) / 3000` a month (max 25%); DMCA $2,000-10,000, GDPR $1,000-6,000; lawyer $500 / $1,500 / $3,000 a month pays 50 / 65 / 80% |
| Audits (`AUDITS`, `AUDIT`) | SOC 2 $20,000 / 6 months / +2 rep; ISO 27001 $60,000 / 12 months / +3 rep; keep 20% of the price a year; incidents and breaches -35%; unlock School and Enterprise clients (+15% price) |
| Security (`SEC`) | panel compromise 0.25% a day from 10 customers (-5 rep); 2FA $50/mo halves it; breach 0.5% a year, $50-200 per record, cyber cover pays half |
| Owner time (`OWNER_TIME`) | 120 h a month + 6 per staff; each action costs hours (`ACT_HRS`); your first 150 customers take some hours (`own`); overwork costs up to -8 reputation, never blocks |
| Alerts (`ALERTS`) | outage, DDoS knock-out, negative month-end cash can pause the game (off by default) |
| Managers (`AGENT`) | Marketing manager $3,500/mo (stage 1), Procurement agent $3,000/mo (stage 2); every action is logged in the Team log (last 300) |

### Hardware details (`js/data/hw2.js`, `js/core/hw2.js`)
| Item | Value |
|---|---|
| Rack switch (`TOR`, 36 months) | 1G $1,500 (dies 0.04% a day, rack down that day), 10G $4,000 (0.02%), redundant 25G pair $8,000 (never) |
| Generators (`GENSET`) | fuel and upkeep 1.5% of the plant a year; test $150; after 30 days untested, start failure +0.4% a day up to 30% |
| Blade chassis (`CHASSIS 2U4N`) | 4 nodes in 2U ($975 chassis share per node, 0.5U each), faults x1.5 (`BLADE_FAIL`), shared PSUs |
| RAID (`RAID`) | rebuild 24 h HDD, 6 h SATA / NVMe, 10 h gen5; 6% chance of losing the data during it |
| Cold backups (`COLD`) | 35% of the price, restores cost 2 reputation |
| ECC | faults halved, builder shows the fault-rate preview and the ECC price; storage tiers shown as $/TB |

### Products and operations (`js/data/products2.js`, `js/core/rentals.js`, `js/core/hazards.js`)
| Item | Value |
|---|---|
| Dedicated rental (`DED`, Colocation+) | price `12 + 1.2 x GB + 8 x storage tier (+15 at CPU score 90+)`; renter found at 10% a day x (0.4 + rep/100); leaves 0.17% a day |
| VPS (`CATS.vps`) | 2-16 GB slices, $2.50 per GB, off by default, demand ignores Minecraft news |
| Monitoring (`MONITOR`) | IPMI $20/mo (outages -20%), KVM + alerts $80 (-35%), full suite $200 (-50%) |
| SLA stance (`S.slaMax`) | highest promise you accept: 99.9 / 99.95 / 99.99% or none; 99.99% is +22% price and credits 50% per outage; plain contracts credit 10% |
| Disasters (`DISASTERS`, `DISASTER_K`) | daily chance = city `risk` x 0.03; blackout 12-36 h, flood 48-96 h (15% of own server value lost), quake 72-168 h (20%); equipment insurance pays 80% above $200; -8 reputation |
| GPU hosting (`GPU`, `js/core/gpu.js`, Datacenter Operator) | node $96,000 (8 GPUs, 6.5 kW); revenue `8 x 720 h x rate x utilisation`; rate $1.40/GPU-h falling 15% a year (floor 40%); utilisation 40-85% around 62%; resale 50% minus 12 points a year (min 10%) |

### Network (`js/data/traffic.js`, `js/data/netsec.js`, `js/core/traffic.js`, `js/core/netsec.js`, `js/core/latency.js`)
| Item | Value |
|---|---|
| Fair use (`BW_GB`, `FAIR_*`) | 40 GB a month per GB of RAM; 1 in 10 servers uses 4x; cap 25-200 GB per GB of RAM, overage $0.005-0.05/GB; payers leave 25% faster (`OVER_CHURN`); off by default |
| Own transit billing | 95th percentile of the last 30 days (daily swing +-20%); commit 40-100% of ports x1.1, burst at 1.6x |
| Terms (`TERMS`) | 12 / 24 / 36 months: 5 / 12 / 20% off; leaving early costs `EXIT_FEE` of the discounted months left |
| Peering (`PEER_*`) | needs ASN, IX port and 5+ peers (10 per hub): 20-40% of traffic off paid transit |
| Traffic mix (`TRAFFIC_MIX`) | game 12%, map and mod downloads 38%, web and panel 15%, backups 35% (CDN absorbs 30% of web, 15% of downloads) |
| Anycast (`ANY_*`) | 3+ locations with own prefixes: every attack split across them; $350/mo per site |
| Latency (`latMs`) | ms = km / 100 + 10 from the region's centre; sign-up share 1 under 50 ms, then `exp(-(ms - 50) / 40)`, floor 0.08 |
| RPKI (`RPKI`) | $0, 14 days, stops 85% of route leaks; needs your ASN |
| BGP routers (`ROUTERS`) | edge 500k routes $0 (full table 1.05M +6% a year, crashes 2% a day for 1-3 h), core 1.2M $220/mo, carrier 4M $650/mo |
| Abuse (`ABUSE`) | 0.03% a day per customer (budget 0.06%, VPS 0.09%, none on contracts); score fades 4% a day; abuse desk cuts the damage to 30% |
| IPv6 adoption (`V6_ADOPT`) | 45% at start, +3 points a year, max 85%; scales the IPv6 reputation bonus |
| Maintenance (`MAINT`) | 2 h window announced 3 days ahead; for 45 days 60% fewer change, firmware, leak and fabric incidents |

### Events, modes, tools (`js/data/events2.js`, `js/data/hz2.js`, `js/core/mode.js`, `js/core/planner.js`)
| Item | Value |
|---|---|
| Offers (`OFFER`) | first after day 120, then every 50-90 days; unanswered in 12 days = declined. Buyout: 2 years of profit, -40% customers, -10 rep; exclusive: 6 months upfront, sign-ups x0.85 for 180 days; sponsor: fee for +5 rep |
| Regulation (`REGS`) | data localisation (30% sign-ups elsewhere, 360 days), power tax +20% (270), CPU export ban hardware +20% (270); every 150-300 days |
| Supply (`SUPPLY`, `LEAD`) | port strike 45 days (+8% hardware), chip shortage 120 days (+25%); lead time 1-5 days local, 7-21 abroad; first purchase and stock are instant |
| Pandemic (`PAND`) | first at day 300, then every 600-900 days: sign-ups x1.4 for 90 days, hardware +10% |
| Ransom (`RANSOM`) | from 40 customers; demand $2,000-10,000 (half a month of sales); pay stops it 40% of the time |
| Bad release (`GBUG`) | 5% of servers down a day; 70% fixed faster with a sysadmin; corrupted world (`WORLD`) 0.01% a day per customer, $8 of staff time with backups |
| Modes (`MODES`) | easy: $5,000, churn x0.75, risk x0.8, score x0.7; hard: loans x1.5, risk x1.5, incidents x1.5, score x1.5 |
| Scenarios (`SCENARIOS`) | garage $1,000; ex-employee $50,000 + one client; failing host $3,000, $25,000 debt, rep 15 |
| Score (`SCORE`) | `profit of last 12 months / 50 + 8 x customers + up to 1,000 for uptime above 95%`, x the mode; local top 10 (`mchost-board`); sandbox ($5,000,000, no bankruptcy) is never ranked; seeds repeat market and events |
| Planner | cost per GB spreads owned hardware over 36 months; refresh flags servers over 4 years old that would pay back in power within 36 months; "Match all" has a 10 s undo |
