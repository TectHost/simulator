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
Failover: with Offsite replicated backups, `FAILOVER` = 80% × min(1, free RAM at your other locations / RAM used here) of the damage is avoided.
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
- Selling an owned server returns 40% of its price. "Move clients & cancel" first moves every client to other servers that fit their plan (same location first; contract clients must stay in their location), then cancels or sells it.

## Products (`CATS` in `js/data/business.js`)
| Plan | Market $/GB | Share | Sizes (GB) | Needs |
|---|---|---|---|---|
| Budget | 1.75 | 30% | 1–4 | HDD, or CPU under 75 |
| Standard | 3.5 | 30% | 2–8 | SSD + CPU 75+, not Premium |
| Bedrock | 2.25 | 8% | 1–4 | any |
| Modded | 3.5 | 15% | 6–16 | SSD + CPU 90+ |
| Premium | 5.75 | 12% | 4–12 | NVMe + CPU 95+ |
| Networks | 2.9 | 6% | 16–48 | NVMe + 128 GB server |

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
