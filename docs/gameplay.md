# How to play

You run a Minecraft hosting company. Players buy server plans by the GB of RAM; you find the hardware, the locations and the network to host them,
and try to stay profitable while you grow. Time runs by itself: 1x = one in-game hour per second (a day takes 24 s), with pause, 2x, 4x, 8x and 16x.
A month is 30 days. Revenue and costs build up during the month and are paid into your bank account at the end of it, with a statement in your Inbox.
One-time purchases (hardware, setup fees, upgrades) are paid immediately.
The Settings button in the header opens a menu: switch music and sound effects on or off, set each volume, and pick the language (English or Español; the page reloads). Audio starts after your first click.

Every list with prices (datacenters, transit, servers, parts, plans, staff, marketing) is shown cheapest first.

## First steps
1. **Map**: click a city. The drawer on the right shows its costs (`$` cheap → `$$$` pricey), advantages and drawbacks.
   Every city has its own datacenters. Open a budget colo (the local one, or Hertzberg / LeaseNet / OVA Cloud where they exist): that is all you can afford at the start ($1,000 cash).
2. **Servers**: rent reseller slices from a local upstream host. What is on sale depends on the city: big hubs (Frankfurt, Ashburn, Singapore) sell the newest Ryzen 9 9950X and 7950X3D nodes,
   small markets (Buenos Aires, Auckland) only older Xeon and Ryzen nodes, and import taxes make Sao Paulo or Buenos Aires slices pricier.
3. **Business**: register a domain (×0.6 sign-ups without one), then in the Website tab pick who builds your site (from a $0 template builder to an agency), add add-ons such as a shop, status page or live chat, and pay for SEO so your search rank grows over the months.
4. Watch the **Dashboard**. Buy more capacity before you run out: every sale you can't host is lost.

## Stages
| Stage | Unlock | What opens up |
|---|---|---|
| Reseller | start | reseller slices on 2-4 local shared nodes, from an old Xeon E5 to a Ryzen 9 9950X depending on the city |
| Rented Dedicated | $1,000 + 100 customers | 8 rented machines from Xeon E3 to dual EPYC |
| Colocation | $10,000 + 400 customers | server builder, racks, power bills |
| Datacenter Operator | $100,000 + 3,000 customers | own facilities, EPYC 9654, in-house DDoS scrubbing |

Each stage also raises demand (+50% per stage) and the bank's loan limit.

## Locations
- Players come from 6 regions (Europe and North America are the biggest). Players far from your nearest location often go elsewhere ("too far" on the dashboard).
  Cities that are cable landing points reach other regions better, e.g. Miami for South America or Madrid for Latin America and Africa.
  As a Datacenter Operator you lay your own private cables: press Lay cable on the map, click one of your locations, then another, and confirm the price.
  Nothing links your locations until you do.
- **Datacenters**: each city lists its own, from fictional operators with their own prices, cooling (PUE), rack power and reliability.
  Budget colos (cheap, less reliable), green campuses (efficient, fewer sign-ups), carrier hotels like Equilux or Digital Realm (every carrier, more sign-ups, expensive),
  and your own facility (Datacenter Operator stage only). Big operators only exist in big hubs: Auckland has 2 datacenters, Frankfurt 10.
- **IP transit**: every location has a small shared uplink. Buy carrier units in the drawer before traffic outgrows it; congestion costs reputation.
  Two carriers keep you online when one fails; budget colos sell only budget carriers, carrier hotels sell them all. Subsea Express improves reach into other regions.

## Plans (Plans tab)
Six categories, each with its own price per GB and hardware requirement:
Budget, Standard and Premium are separate grades: a server sells to only one of them. Budget runs on HDD or CPU score under 75, Standard on SSD with CPU score 75+,
Premium on NVMe with CPU score 95+. Bedrock (any hardware), Modded (SSD + CPU score 90+) and Networks (NVMe server with 128 GB+) can share a server with them.
Turn categories on to reach more players, but only if you own hardware that can host them, or you'll lose those sales.
Pricing below market brings more sign-ups; above market brings more cancellations. Existing customers keep their signup price.

## Inbox: client deals
Business clients (networks, modpack studios, schools, streamers...) email you with contract requests: a RAM amount for a plan category, a region or a specific city,
sometimes dedicated bandwidth (Gbps) or a minimum DDoS tier, a price per GB and a 3-12 month term. The email shows a checklist against your best location.
- **Accept** when every line is OK: the RAM is reserved on your servers and the bandwidth on that location.
- **Ask for +12%** once: they may agree, refuse, or walk away.
- Offers expire after 7 days. Contract clients never cancel early, but an outage or congestion where they are hosted costs a 10% SLA credit.
  At the end of the term they renew or leave, depending on your reputation.

## News: a moving market
Every 20-40 days an announcement changes the market: plan prices and demand, hardware prices (e.g. a DRAM shortage), transit prices or a region's power prices.
Effects fade back over a few weeks; plan prices also wobble a little every month. Use **Match** in Plans to follow the market price.

## Owning hardware (Colocation)
Pick a CPU, RAM and storage in the builder. Servers need rack space (42U per rack) and rack power (kW depends on the facility).
Your power bill is watts × PUE × the city's $/kWh, so the same server costs much less to run in Montreal than in London.
Owned servers can fail (ECC CPUs half as often); you pay for the repair.

## Reputation
Reputation drifts toward a target set by support staffing, DDoS protection, backups, website, game panel and network quality.
Outages, congestion, DDoS attacks and hardware failures knock it down; backups and sysadmins soften the hits.
Low reputation means fewer sign-ups and more cancellations.

## Money
The Finance tab breaks down every monthly cost. You can borrow up to a limit set by your stage (about 10% a year in interest).
If your balance is below -$2,500 after a month is settled, you go bankrupt. The Finance tab keeps your monthly statements. The game autosaves daily in your browser; Business → Reset game starts over.

## Later systems (all optional, most appear with a stage)
| Topic | What you do |
|---|---|
| New game | pick difficulty (Easy, Normal, Hard), a start (Garage, Ex-employee, Failing host), a seed, or Sandbox (no bankruptcy, never scored). Score and a local top 10 are in Business > Services |
| Money | pay-ahead billing, VAT held for the tax office, yearly income tax, equipment financing, credit line, investors (Finance), go public or sell the company at the top stage |
| Market | brand and market share on the Dashboard, competitors and regional prices on Plans, add-ons, free trials, referrals, affiliates, support tiers, VPS and other games, customer segments, viral complaints and PR, closing rivals |
| Hardware | switches, generators and tests, blades, RAID rebuilds, ECC, storage tiers (Servers > Hardware details), power contracts and spare kits (city drawer), servers age and lose resale value, build and import lead times |
| Network | fair-use caps, 95th percentile and commit, terms, peering, anycast, RPKI and BGP routers, IPv6 adoption, CDN, latency per region, maintenance windows |
| Products | dedicated server rental, monitoring tools, SLA stance and contract SLAs, GPU hosting (Datacenter Operator, a side business) |
| People | junior and senior hires, quits, raises and bonuses, certificates, night shifts and follow the sun, contractors, managed support, offices, licences, Marketing manager and Procurement agent, Team log |
| Risk | lawyer, DMCA and GDPR, SOC 2 and ISO 27001, compromised panels and breaches, owner hours, alert rules that pause the game, disasters, pandemic, ransom emails, bad releases, corrupted worlds, offers with a choice, regulation, supply chain |
| Tools | cost per GB, new-location calculator, hardware refresh list, bulk actions, saved builds, undo for Match all, history charts, glossary hovers, stage tips, share summary, colour-blind palette, small-screen layout |

## Tips
- Start in a `$` city (Dallas, Montreal, Chicago, Ashburn, Helsinki). Expensive cities only pay off for the players they reach.
- Add a second region early: Europe and North America together cover most players.
- Rented machines and support staff are the biggest costs. Owning hardware in cheap-power cities is how margins grow.
