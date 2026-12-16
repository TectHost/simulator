# Changelog

Every change to the game is listed here, newest first. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/)
and versions follow [Semantic Versioning](https://semver.org/).

New entries go under **Unreleased**. Publishing a GitHub release tagged `X.Y.Z` puts the Unreleased notes in the release description,
then moves them here under `## [X.Y.Z]` and sets the game version (`.github/workflows/release-notes.yml`).

## [Unreleased]

### Added
- **Backups per location** (Infrastructure > Backups, or the new Backups tab in the city drawer): each location picks None, Local snapshots or Offsite replicated and hot or cold storage, and pays only for the GB hosted there. A location without backups loses data when its drives die even if your other locations are covered; company-wide incidents are softened by the average over your customers. "Use everywhere" sets all of them at once, and existing games keep the setting they had.
- **Las Vegas** is a new location in North America: cheap space, $0.09/kWh, 0.2% daily disaster chance, but desert heat and -10% sign-ups. It has a QTX green campus, a LeaseNet budget colo and a local colo.
- **RAM oversell per location** (Infrastructure > Operations): sell 130% in your cheap location and keep 100% where your best customers are.

### Changed
- **The Business page is split up.** Sales gains Market (competitors, regional prices), Marketing (ads, sign-up tools, support tier), Products (game panel, add-ons, dedicated rentals, GPU hosting) and Billing (discounts, fair use, SLAs). Infrastructure gains Backups, Operations (oversell, monitoring, lead times, incidents, hazards) and Network (routing, abuse, maintenance windows). Fraud cover and equipment insurance moved to Risk and legal. Business keeps your brand, offers, score and profiles.

### Fixed
- The NOC operator only ever bought IP transit. It now also cancels spare ports when a location has 5 points more free room than your rule asks for, most expensive first (biggest carrier first on Spread). It keeps the last port of each carrier and DDoS-filtered ports, and leaves locations on a transit term alone.
- In very long games (about 23 years) the BGP table outgrew the Carrier router and crashed locations with nothing left to upgrade. The table now stops growing at 4M routes.

## [1.0.0] - 2026-12-16

### Added
- **Phoenix** is a new location in North America: cheap power ($0.08/kWh) and space, 0.3% daily disaster chance, with Digital Realm, a QTX green campus, LeaseNet and a local colo.
- **New York and Atlanta** are new locations in North America. New York: +10% sign-ups and transatlantic cables, but pricey power ($0.19/kWh) and space, with Equilux, Digital Realm, CoreSpot, LeaseNet and a local colo. Atlanta: fair prices ($0.08/kWh) as the Southeast's hub, 0.5% daily disaster chance (storms), with Equilux, Digital Realm, a QTX green campus, LeaseNet and a local colo.
- **Difficulty, start scenarios, seeds and a leaderboard** (New game dialog): pick Easy ($5,000 start, 25% less churn, facility incidents 20% rarer), Normal (as before) or Hard (loans cost 50% more, facility incidents 50% more likely, random events more often, and the game saves only at payday). Pick a start: Garage host ($1,000), Ex-employee ($50,000 and one loyal client paying 20% over your plan price once you have a server) or an inherited failing host ($3,000, a $25,000 loan, reputation 15). A seed makes the market and events repeat for the same choices. Business > Services shows your score (profit of the last 12 months, customers and uptime) and a local top-10 leaderboard, recorded every year and when you go bankrupt.
- **New incidents** (Business > Services): a pandemic lockdown (sign-ups +40% for about 3 months, parts arrive late and cost 10% more, a few times a game); ransom emails asking $2,000-$10,000 or an attack follows (paying stops it only 40% of the time, DDoS filtering makes the threat empty); bad game releases that crash about 5% of servers for a day (a sysadmin rolls them back in hours); and corrupted customer worlds ($8 of staff time with backups, a refund and a bad review without).
- **History charts**: toggle each cost category in "Where the money goes" and switch the revenue and costs chart between 12 and 24 months.
- **Stage tips**: each stage upgrade (Rented Dedicated, Colocation, Datacenter Operator, Tier 2 Carrier) opens a short explanation of the new systems, once per game.
- **Glossary**: hover PUE, 95th percentile, AS number, BGP and similar labels for a plain explanation; Settings > Header has the full Glossary.
- **Accessibility**: every button shows a gold focus ring when you use the keyboard, and Settings > Header has a colour-blind palette (blue and orange instead of green and red, with a shape in front of cost tiers).
- **Small screens**: below 700px the city drawer becomes a bottom sheet and the menus scroll sideways.
- **Share summary** (Settings > Saves): copies your company, day, stage, peak monthly revenue, customers and locations as one line of text.
- **Sandbox mode**: pick it in New game for $5,000,000 that never runs out and no bankruptcy, to learn the systems without pressure. Sandbox games are marked so they never count toward scores.
- **Planning tools**: Plans tab has a "Match market on all plans" button with a 10-second Undo, and a Cost per GB table (power, space, transit and hardware over 3 years) per location. Every datacenter card in the city drawer shows the monthly cost and break-even customer count for 5, 10, 20 or 50 servers. The Servers tab gains Bulk actions (filter by location, grade and age, cancel several), a Hardware refresh list for owned servers over 4 years old, and Saved builds you can buy again in one click.
- **Routing security and routers** (Business > Services): RPKI signing of your prefixes costs $0/mo, takes 14 days to set up (needs your own ASN) and stops 85% of BGP route leaks. A location that announces your prefixes now needs a router that holds the full BGP table (about 1.05M routes, +6% a year): the free edge router (500k routes) crashes it about once every 50 days for 1-3 hours, a core router ($220/mo, 1.2M routes) lasts about three years, a carrier router ($650/mo, 4M) a decade.
- **Abuse reports from hosted customers**: about one in 2,500 customers a day sends spam or runs a proxy (more on Budget and VPS plans, none on contracts). Support suspends them after days of complaints and each report costs up to 3 reputation points through your IP reputation; an abuse desk analyst suspends them at once for a fifth of the damage.
- **IPv6 adoption**: 45% of players have IPv6 when you start, rising 3 points a year up to 85%, and the reputation bonus for giving your customers IPv6 grows with it (up to 1.9x).
- **Website CDN now cuts your transit**: with the CDN add-on, 30% of web and panel traffic and 15% of map and mod downloads never reach your transit (about 16% less traffic without offsite backups).
- **Maintenance windows** (Business > Services): book a 2-hour window per location, announced 3 days ahead. It costs one SLA credit for contract clients and counts against uptime, but for 45 days after it about a fifth fewer surprise outages happen (60% of those caused by changes, firmware, route leaks and core switches).
- **Offers with a choice**: every couple of months a mail brings a buyout (2 years of profit in cash, but 40% of your customers and 10 reputation go), an exclusive contract (6 months paid upfront, 15% fewer sign-ups for 6 months) or a league sponsorship (reputation +5 for a fee). Answer within 12 days on Business > Services or it counts as declined.
- **Regulation and supply-chain events**: a data localisation law (customers from that region sign up at 30% elsewhere, 12 months), a power tax hike (+20% for 9 months) or a CPU export ban (hardware +20% for 9 months) hits now and then, and port strikes and chip shortages raise hardware prices (+8% / +25%) and lead times. They show up in the News tab.
- **Hardware lead time**: servers you build or buy on BidBay now ship, 1-5 days from a local supplier and 1-3 weeks when the hardware is imported (Sao Paulo, Buenos Aires...) or the seller is abroad. They take rack space and money at once but only go online on arrival. Your first server and everything in Inventory stay instant, so spares pay off.
- New Company page, Risk and legal: from 40 customers, DMCA takedown notices and GDPR complaints cost $1,000-10,000 a fine. A lawyer on retainer ($500-3,000/mo, four tiers) pays 50-80% of it.
- Security audits: SOC 2 ($20,000, 6 months) and ISO 27001 ($60,000, 12 months) add +2 and +3 reputation, cut panel incidents and breaches by 35%, and open school district and a new Enterprise client kind, who pay 15% above market. Keeping each report costs 20% of its price a year.
- Security incidents: a customer panel can be compromised (about once a year, -5 reputation and a day of bills credited). 2FA at the panel ($50/mo) halves the chance. A rare data breach (0.5% a year) costs $50-200 per customer record, and cyber cover pays half.
- Owner hours: you can work 120 hours a month, plus 6 for every person you hire. Buttons cost hours and your first 150 customers take some. Past your hours only reputation suffers (up to -8), nothing is blocked.
- Alert rules on the Risk and legal page: choose whether an outage, a DDoS knock-out or a month ending with negative cash pauses the game.
- New Team log page lists the last 300 things your staff did, with a filter per person.
- Two new managers: the Marketing manager ($3,500/mo) stops ad channels that cost too much per sign-up and starts cheap ones within your budget each month, and the Procurement agent ($3,000/mo) builds servers when the hardware index is low and a plan runs short of room.
- **Crew options** (Team tab, new Crew section): hire **junior** staff (70% of the pay, 80% of the effect) or **senior** staff (150% of the pay, 130% of the effect) for any job; staff now quit (10% a year, 15% in support, more when support is overworked): a quit leaves the seat empty for a month and costs a month of pay to recruit a replacement, and a raise (up to 10%, each 1% cuts quits by 5%), a bonus (a quarter of a month of payroll, halves quits for 3 months) or a coworking desk or office lowers the odds; a **RHCE** ($2,500) or **CCNA** ($1,500) certificate adds 10% to sysadmins or network engineers.
- **Night shifts**: a third of incidents start at night and last 1.5x longer unless a NOC operator, an on-call rota (10% of each sysadmin's pay) or a contractor week of cover ($2,800) is awake. **Follow the sun** (locations in 2 regions and 2 sysadmins, 25% of sysadmin and network engineer pay) halves every incident.
- **Contractors by the hour**: a security audit ($1,440, +2 reputation), a week of on-call cover or a hardware fix-up of every broken server ($1,600). **Managed support** takes over every ticket for $8 per customer for the first 100, $6 up to 300 and $4 beyond. **Offices**: coworking desks ($600/mo, +1 reputation) and a small office ($2,500/mo, +2). **Software licences** per server a month: patch management ($5, incidents 10% shorter), hypervisor support ($12, sysadmins do 15% more) and Windows Server ($25, +6% sign-ups).
- **GPU hosting** (Business → Services, from Datacenter Operator): an optional side business with no link to Minecraft. Buy 8-GPU nodes for $96,000 each (6.5 kW of rack power), rent them by the GPU-hour at $1.40 (about $5,000 a month at 62% demand, about $520 of power) and sell them later for 50% minus 12 points a year. Demand wanders between 40% and 85% and the rate falls 15% a year as newer cards ship, so a node pays back in about two and a half years.
- **Dedicated server rental (Colocation+)**: lease a whole idle server to one renter for a flat fee of about $40-250 a month (Business > Services). It leaves your game plans until you take it back; a renter takes about 11 days to find and stays about 20 months, a third of game-plan churn.
- **VPS plan**: 2-16 GB general-purpose slices at about $5-40 a month ($2.50 per GB, below Standard). Off by default; switch it on in Plans. Its demand ignores Minecraft news.
- **Monitoring tools (Colocation+)**: IPMI console ($20/mo, outages 20% shorter), remote KVM and alerts ($80/mo, 35%) or a full monitoring suite ($200/mo, 50%). Shorter outages mean less reputation lost and fewer customers leaving; the card counts the hours saved.
- **99.99% contract SLA and an SLA stance**: business clients can now ask for 99.99% uptime over the location's last year (+22% price, 50% of the month credited per outage). Choose the highest promise you accept, or none, in Business > Services; plain contracts credit 10%.
- **Regional disasters**: floods, earthquakes and grid blackouts can knock a whole location offline for 12 hours to a week (about 6% a year in a risky city). Floods and earthquakes destroy 15-20% of your own servers' value, 80% of it paid by equipment insurance above $200. Redundant power absorbs some blackouts.
- **Bandwidth fair use** (Business > Services): switch on a monthly traffic cap per GB of RAM (25-200 GB) and an overage fee ($0.005-0.05/GB). Heavy servers (about 1 in 10 uses 4x the average) pay overage, and those customers leave 25% faster. Off by default.
- **Your own transit is billed on the 95th percentile**: the map drawer's Transit tab shows the last 30 days' 95th percentile and the peak day, so a one-day DDoS lifts the peak but not the bill. Spend on a **commit** (40-100% of your ports, +10% metered, burst above it at 1.6x) to pay less when your traffic is steady.
- **Transit terms of 12, 24 or 36 months** take 5%, 12% or 20% off a location's carrier bill. Shortening the term or dropping a port early costs 50% of the discounted months left.
- **Peering share and traffic by type** per location: with your own ASN, an IX port and 5+ peers, 20-40% of the traffic stays off paid transit (it lowers burst fees). The Transit tab splits traffic into game packets, map downloads, panel and backups.
- **Latency replaces "reach"**: each city shows its ping to every region (1 ms per 100 km plus 10 ms). Under 50 ms everyone signs up; Dallas to Europe is about 95 ms and 32% of players. Cables and Subsea still help.
- **Anycast** (Protect tab): with 3+ locations announcing your own prefixes, every DDoS attack is split across all of them (a 30 Gbps attack on 3 sites is 10 Gbps each). $350/mo per site.
- **Hardware details (Servers tab, new card)**: a rack switch per rack (1G $1,500, 10G $4,000, redundant 25G pair $8,000, paid over 36 months; a single switch can drop a rack for a day), generator fuel and upkeep (1.5% of the plant a year) with a $150 test run (untested generators fail to start up to 30% of the time), 2U 4-node blade chassis (half a U each, 1.5x the faults, shared PSUs), drive mirrors that rebuild for 6-24 hours with a 1.5-6% chance of losing the data, a visible fault-rate preview with the ECC price, $/TB per storage tier, and cold HDD backups at 35% of the price (restores cost 2 more reputation).
- **Two new outage causes**: a forced firmware reboot window (30-60 minutes) and a BGP route leak by a neighbour (30-120 minutes). Sysadmins can catch both, like a botched maintenance.
- **IPv4 keeps getting cheaper**: block prices drift down about 8% a year, to a floor of 60% of today's, on top of the market events.
- **Brand and market** (Dashboard): brand is a slow score from 0 to 100 that grows with the age of the company, your marketing channels and your customers. It moves sign-ups from 2% fewer to 6% more, and soaks up to 25% of the reputation an outage costs, so one bad day hurts less when the brand is strong. The card also shows your share of the roughly 1.2 million GB of paid Minecraft servers and your rank among the four named hosts.
- **Viral complaints and PR**: if your reputation falls 8 points or more in a week, a post about your outages spreads: sign-ups drop 15% for 30 days. A PR campaign ($3 a customer, between $500 and $5,000) ends it at once. They can't come back to back (60 days between).
- **Closing rivals**: about once every 20 months a competitor shuts down and leaves 30-70 customers. Take them for $15 each in staff time and they sign over 30 days at your normal prices, if you have room.
- **Green premium**: business customers hosted at a green campus pay 5% more.
- **Building your own facility takes time**: permits and construction take 300 days times the city's factor (0.6 in Dallas and Kansas City, 1.5 in London, Tokyo and Mumbai), no racks or servers until it is ready, and the bill overruns by up to 20% when it opens.
- **Seasonal cooling**: a location's PUE now moves with the season, up to ±0.1 at high latitudes (worse in summer, reversed south of the equator). Tropical cities run 0.08 hotter all year and cold ones (north of 50°) 0.06 cooler. The location drawer shows the PUE of the day, and every power bill follows it.
- **Servers age**: after 2 years a server you built loses 4% of its CPU score a year against new parts (a very old one stops qualifying for Modded or Premium sign-ups) and draws 10% more power a year, up to 40% more. Its card shows both.
- **Power contracts** (location drawer, Status tab): choose **flat** power (you pay for 70% of the committed kW, used or not: cheaper than metering above 70% load) or fix the price for 3 years at 10% over today's, which protects you from power spikes. Power drawn beyond the committed kW (old servers draw more) is billed at 1.5 times, and the card warns from 90% load.
- **Spare-parts kits**: $800 each (up to 3 per location). A kit on the shelf cuts one repair's downtime to a quarter.
- **VAT and sales tax pass through**: in every region where you file (customers pay you more than $2,000 a month), customers pay 7% (North America) to 21% (Europe) on top. The cash lands in your balance but is the tax office's: it is paid every 3 months, and whatever your balance can't cover costs a 7.5% penalty. The Finance tab shows how much VAT you are holding.
- **Pay-ahead billing** (Business, Promotions and billing): choose whether annual-discount customers pay monthly, a quarter ahead or a year ahead. Half of them take the ahead option. The cash arrives at sign-up and at each renewal, and a customer who leaves is refunded the unused months. Quarterly customers leave 20% less often, yearly ones 40% less.
- **Free trials convert** at 6-16% depending on your support tier and review stars (8% plus 3% per support tier plus 4% per star over 4). Better support makes each sign-up it brings cheaper.
- **Affiliate codes replace the YouTuber sponsorship**: creators earn 25% of a customer's first 3 months, so the cost grows only with the sign-ups they bring instead of a flat $2,500 a month. Saves that ran the sponsorship now have affiliate codes switched on.
- **EBITDA** on the monthly statement: profit before loan interest.
- **Other games** (Plans): sell Terraria (1-3 GB, any hardware, $1.20/GB), Valheim (4-8 GB, SSD and CPU score 80+, $2.60/GB) and Rust (16-32 GB, NVMe, CPU score 90+ and 64 GB+, $3.60/GB) next to the Minecraft plans. They are off until you switch them on, and add about 10% more demand when you do. Old saves get them switched off.
- **Equipment financing** (Finance): switch it on and a server you build costs 20% up front, the rest paid over 36 months at 8% a year with your monthly costs. Rented servers are never financed. In test runs it sped growth up, at the cost of a payment every month.
- **Go public** (Finance, at the top stage): once, list the company and sell 15% of it to the public at 12 times a year's profit (needs $200,000 of profit a year). Public shareholders take their share of profit like investors, but cannot be bought out, and they don't count against the 40% investor limit.
- **Evening peaks**: a location whose customers all live in one time zone peaks at 1.25 times its average load, and every extra region that supplies 15%+ of its customers flattens that by 0.08. A server that is full at the peak now shows TPS 17.5 and its customers leave about 4% faster; with customers from three regions the peak is 1.09 and it is fine. The location drawer shows the peak. Multi-region customers are now worth planning for.
- **Customer segments** (Customers tab): every new customer is a Hobbyist (45%, price-sensitive, cancels 20% more), a Community (35%) or a Business (20%, cancels 40% less, files twice the tickets). The tab shows each segment's customers, RAM, players, traffic and churn, and each customer has a player count. Traffic follows player density: business customers use about three times the bandwidth per GB of hobbyists, so the total stays at about 1 Mbps a GB.
- **Heavy modpacks**: for 60 days after each big Minecraft update, new Modded customers ask for twice the RAM.
- **Tickets now matter**: the share of support tickets nobody can answer (customers above what your agents and your own time cover, about 500 per agent) makes customers leave up to 40% faster, so too little support costs you real customers.
- **Reviews move sign-ups**: the review score now changes demand, from 3% fewer sign-ups with poor service to 5% more with excellent service. The Lag part of the score follows your servers' TPS, so overselling and noisy neighbours cost stars.
- **Payment terms**: contract clients pay on net-30 (7 in 10) or net-60 terms, so a new contract's first invoices arrive a month or two late. The Finance card shows what clients still owe you. Keep a cash buffer when you grow on contracts.
- **Wire fees**: a bank wire of $25-45 on hardware bought in import-duty cities and on IPv4 block purchases.
- **Modpack installer** now also lifts Modded sign-ups by 10% while you sell it.
- **TPS and noisy neighbours**: every server card shows its TPS (20 is perfect; it falls 2.5 for every 10% sold beyond the RAM). A server that is 85% full or more can get a noisy neighbour (about once in 250 days): one customer hogs the CPU for a week, TPS drops by 6 and the customers there leave 1.5 times as often. Move Offender on the server card sends them to another server in the same location with room.
- **Reviews**: the Reputation card shows a 1-5 star score built from uptime (35%), support cover (25%), lag (25%) and value for money (15%), with each part's percentage. It is a readout; your reputation already counts these.
- **Panel resellers**: a new kind of contract client that wants 48-200 GB of Budget or Standard at 40% under the market price. They are a big steady base, but can leave on any day (about 4% a month) without notice or fee.
- **Tax compliance**: every region whose customers pay you more than $2,000 a month needs an accountant to file sales tax and VAT, $25/mo each.
- **Currencies**: power and rent outside North America are paid in the local currency, which wanders against the dollar (up to 4% a month, pulled back toward its start, between 0.75 and 1.3). The city drawer shows where it stands.
- **Investors** (Finance, from Colocation): sell a share of your future profit in 5% steps, up to 40%, for cash now (priced at 2 times your yearly revenue per 100%). They take their share of every profitable month until you buy them out for 1.5 times what they paid.
- **Sell the company** (Finance, at Tier 2 Carrier, after 12 months of accounts): a buyer offers 8 times your last 12 months' profit. After investors and debt you take home the rest, and the game ends with a "You sold the company" summary.
- **Credit rating**: after 6 months of history the bank prices your loan by how many of the last 12 months made money: every month profitable gives 30% off the interest (rating A), none gives 30% more (D). The rating shows on the Bank loan card.
- **Credit line** (Finance): switch it on and a payday that leaves you below zero draws the shortfall automatically (up to half your loan limit, at 1.3% a month before your rating), and it repays itself from cash above $10,000. In test runs it kept most would-be bankruptcies alive for a small interest bill.
- **Sign-up tools** (Business → Marketing): a free 24-hour trial (+30% sign-ups, about $4 of cost per sign-up), referral credits (opens at 500 customers, up to +20% sign-ups, $7.50 credit each) and affiliate codes (+60% sign-ups, half a month's fee per sign-up). They stack. In test runs none of them paid for itself on its own, so use them when capacity is idle.
- **Support quality** (Business → Marketing): upgrade from email only to 24/7 chat ($0.15 per customer a month, customers leave 8% less) or a dedicated engineer ($0.45, 18% less).
- **More plan add-ons** (Business → Services): sell premium DDoS filtering ($3.50, needs DDoS protection at the customer's location), dedicated CPU cores ($6), a custom domain ($1) and a modpack installer ($2, Modded and Premium plans only). You choose which to sell and at what price; 5-20% of new customers buy each at the market price, fewer when it costs more, and they keep their fee. Each shows in the revenue breakdown as "Plan add-ons" and costs a few cents per GB to run.
- **Inflation**: power and rent rise 2.5% a year, and the market's plan prices follow six months later. Prices you set yourself don't move, so reprice your plans now and then.
- **Regional pay**: staff pay follows the region of your first location: 5% less in Europe, 5% more in Oceania, 40% less in Asia, half in South America, 55% less in Africa, against North America.
- **Chargebacks**: each month 0.5% of customers dispute a card payment, and each costs the bill plus $15 (about 0.7% of revenue; 1.5 times as many when you have too few support agents). A **fraud filter** ($99/mo, Business → Services) halves them, which pays off from roughly 700 customers.
- **Cyber cover** (Business → Services): 0.5% of revenue a month ($50-$1,500). If a disk failure destroys a server's data because you run no backups, you lose half the reputation and half the customers you would have.
- **Corporate tax on the city drawer**: each city now shows its region's tax rate with a $ / $$ / $$$ tier next to its cost level.
- **Launch discount** (Business → Services): for 30 days new customers sign up 40% more often and pay 30% less in their first month, but they leave 1.5 times as fast. A 90-day wait follows. In test runs keeping it on all the time lost money.
- **Annual billing** (Business → Services): offer 5-15% off and a share of new customers (4 times the discount, up to 60%) pay yearly and cancel 40% less. In test runs the discount cost more than the lower churn saved.
- **Late-paying clients**: each month about 5% of contract invoices arrive a month late, and about 1 in 200 is never paid. Unpaid invoices appear in Finance, where Collections recovers half of one and keeps 20% of that as its fee.
- **Bank account fee** of $30/mo, **savings interest** of 3.5% a year on cash above $50,000 (paid at month end, taxed as income), and an **owner draw** you can set from $0 to $15,000/mo in Finance (it is a cost, so it lowers tax; a year with more than $100,000 profit and a draw under $3,000/mo pays 10% more tax).
- **Hiring and letting go cost money**: recruiting bills half a month of pay and letting someone go a full month, with the monthly costs. It stops hire-and-fire toggling.
- **Annual raises**: every staff member's pay rises 3% at the start of each game year (a $6,000 sysadmin costs $6,180 a month in year 2 and $6,365 in year 3), and the Team cards show the current pay. Payroll tax follows it.
- **Margin and cash runway on statements**: each monthly bank statement now shows your net margin, and in a losing month how many months your cash would last at that loss. The Finance history table has a Margin column.
- **Refund requests**: about 1.4% of new customers ask for their money back in their first week (about 3% if your reputation is 0, about 0.7% at 100, and much more on an overloaded server). The refund is their first month's fee, charged as a cost, and they leave. Contract clients never ask.
- **Season and update countdown** on the Dashboard's Demand card: it shows how much the school-year swing is moving sign-ups right now (from -12% in mid-winter to +12% in mid-summer) and how many days remain until the next big Minecraft update (+20% demand), so you can buy servers before the rush.
- **Uptime SLAs on client contracts**: about 3 in 10 offers in your Inbox now ask for a minimum uptime at the hosting location over the last year, either 99.9% (about 43 minutes of downtime a month) or 99.95%. The offer's checklist shows the uptime your location has, and it only turns green when the location meets it. In return the price is 8% (99.9%) or 15% (99.95%) higher, but every outage at that location credits 25% or 50% of a month's bill instead of the usual 10%. A location with a poor record can't take these contracts, so redundancy and reliable buildings now open better-paying clients.
- **Backup add-on** (Business → Services): once you run a backup service, you can sell backups to your customers for a flat monthly fee ($1.50 is the market price, you set yours from $0.50 to $6). About 15% of new customers buy it at the market price, more when it is cheaper and fewer when it costs more, and it costs you $0.08 per GB of their RAM. Customers keep the fee they signed up at, and it stops (with its cost) if you drop your backup service. It shows as its own line in the revenue breakdown.
- **RAM oversell** (Business → Services): sell up to 130% of each server's RAM, in 5% steps (off by default, 100%). Customers rarely use all the RAM they pay for, so every server earns more, but a server filled past 100% lags: its customers cancel more often (up to 2.2 times as often at 130% full), and RAM sold beyond what you own lowers your reputation. In test runs a small oversell (110%) paid, 120% was about break-even, and 130% lost money.
- **Competitors** table on the Plans tab: four fictional hosts (PixelHaven, NodeNook, StoneStack, CubeCloud) and what each charges per GB on every plan you sell, cheapest first, with your own prices on top (green at or under the market, red above) and a count of the plans where you are the cheapest. The market price is their average, so news events move them together. It is information only: nothing about sign-ups changes.
- **Regional pricing** (Plans tab, under the plan table): set a price factor from 50% to 150% for each of the six regions. A region at 80% draws about 1.6 times its normal share of sign-ups and its customers leave less; a region at 120% draws fewer. Customers pay your plan price times their region's factor, and existing ones move to it at the next bill (a rise can make some leave, as with any price rise). Every region starts at 100%, which plays exactly as before.
- **Support tickets** on the Dashboard's Reputation card: each customer files 0.15 tickets a month, and the card shows how many your team answers (you cover your first 150 customers, each support agent 500 more) and how many go unanswered, with a prompt to hire support. Reputation works as before; this just shows where the support penalty comes from.
- **Corporate income tax**, paid at the end of every 12th month (year 1, 2...) on the year's profit: 21% in North America, 22% Europe, 20% Asia, 25% Oceania and Africa, 30% South America, by the region of your first location. The first $50,000 of taxable profit pays half rate. Hardware you buy during the year is deducted from the profit (written off at once) and a loss carries forward to cut the next year's tax. The Tax office sends a statement to your Inbox, the Cash forecast card shows the tax you expect, and if the bank balance can't cover it you pay what you have and the rest waits for the next payday, so tax alone never closes your account.
- **Equipment insurance** (Business → Services, from Colocation): costs 1% a year of what your owned servers cost, and pays 80% of any repair above $200 (parts, not downtime). It doesn't cover servers under warranty. It roughly evens out over the years: it protects against a run of bad luck, it isn't a way to make money. Off by default.
- **"Still with you" table** on the Customers page: for each of the last 6 months, the GB that signed up, how much is still hosted, and the share kept (green from 85%, gold from 60%, red below). It shows what a price rise or an outage cost you. Months before this update have no data.
- **Servers you built show their age**, warranty left and resale value on the fleet card.
- **Uptime per location** in the map drawer: the share of the last year the location was online, green from 99.9% (about 43 minutes down a month), gold from 99.5%, red below.
- **Break-even price in Plans**: the tab shows what share of your sales goes to costs (for example 74%), and a plan priced under that share of its market price turns red with "below break-even $X".
- **Cash forecast** card on the Dashboard: your balance after the next 3 paydays at today's revenue and costs, in red with a warning if the bank would close your account (below -$2,500).
- **3-year warranty** on servers you build: repairs cost no parts while it lasts (BidBay servers have none). Fixing an owned server in a rented colo costs $100 × the city's space price per fault for the colo's remote hands, unless you employ a sysadmin.
- **Payment fees**: from Rented Dedicated, the card processor keeps 2.9% of your revenue (2.2% at Colocation, 1.6% from Datacenter Operator). Resellers pay nothing: the upstream bills for you.
- **Payroll taxes**: every salary costs 12% extra, shown as its own line in the cost breakdown.
- **Cross-connects**: carrier hotels bill $150/mo for every carrier you pay there (budget colos and green campuses include theirs). A hotel with 3 carriers adds $450/mo.
- **Each server card shows what it earns** (its customers' payments) next to what it costs, green when it pays for itself.
- **School-year demand**: sign-ups rise and fall 12% over the 360-day year, peaking in mid-summer (day 195) and lowest in mid-winter. The yearly average is unchanged.

### Changed
- **The big Minecraft update is on a schedule**: it lands on day 60 and every 180 days after (twice a year, like the real game), with +20% demand on every plan that fades over about two months. It used to be a random news item at +25%, about once every two years.
- **Market plan prices rose about 4%** (Budget $1.75 → $1.82 per GB, Standard $3.50 → $3.64, Bedrock $2.25 → $2.34, Modded $3.50 → $3.64, Premium $5.75 → $5.98, Networks $2.90 → $3.02) to cover the new fees and taxes. Your own plan prices are unchanged: press Match to follow the market.
- **Servers lose resale value with age.** An owned server sells for 55% of its price when new, 10 points less each year, never under 10% (it was a flat 40%). Servers from old saves start ageing when you load them.

### Fixed
- A contract's bandwidth on the Customers page no longer shows long decimals such as 0.30000000000000004 Gbps.

## [0.12.0] - 2026-12-11

### Added
- **Seven new staff who do routine work for you** (Company → Staff). The Staff page lists staff in the order they unlock (cheapest first within a stage); staff that open at a later stage show the stage they need until then.
  - **Pricing analyst** ($2,500/mo, from Rented Dedicated): on the last day of each month, sets every plan you sell to the market price, before the bill goes out.
  - **CFO** ($3,000/mo, from Rented Dedicated): repays loans with any cash above the buffer you set (default $5,000), counting this month's revenue and costs, and borrows up to that buffer on the last day of a month that would end overdrawn, so the bank doesn't close your account. Both can be turned off in its **Rules**.
  - **Capacity planner** ($3,500/mo, from Rented Dedicated): rents servers or reseller slices whenever a plan you sell has less free room than you set (default 15%), at the location where that plan has the most customers. Its **Rules** set the free room (5-60%), what it adds (cheapest per GB, rented only or reseller slices only) and a monthly budget for the new monthly costs it may add (default $1,000).
  - **Field technician** ($3,000/mo, from Colocation): repairs servers you bought broken when the odds are 60% or better and you have the money.
  - **NOC operator** ($5,000/mo, from Colocation): buys IP transit for every location whose network runs low on free room. Its **Rules** button sets how much of each network to keep free (5-80%, default 15%), the port size (any, 1 Gbps only or 10 Gbps only), who to buy from (cheapest per Gbps, best route quality, spread over carriers, or one carrier you name first) and the most one carrier may hold at a location (10-100%, e.g. 50% keeps you on at least two carriers). It buys up to 20 ports per location per day. Subsea Express is never bought automatically.
  - **Abuse desk analyst** ($2,000/mo, from Colocation): watches the IPv4 you lease out. Half of the spam your tenants send is caught before any blocklist lists the block. Its **Rules** button sets what happens to tenants who spam (evicted under the abuse clause, or warned and kept), which blocklisted blocks get a delisting request ($250 each, sent again if refused: none, blocks on the leasing desk, or all) and who you lease to (anyone, no VPN / proxy providers, or no VPN / proxy and no SaaS / email platforms). Turning tenant kinds away means fewer tenants and emptier blocks.
  - **Facility manager** ($7,000/mo, from Datacenter Operator): keeps power redundancy, core switches and smoke detection at every location at the minimum tiers set in its **Rules** (default A+B power feeds, dual core switches, VESDA). It never lowers a tier you set yourself, and in your own facility it waits until you can pay for the power plant.

### Changed
- **Each staff member's card shows their last 3 actions** (ports bought, loans repaid, repairs done, plans repriced). When one can't act, you get a warning once instead of silence: the field technician can't afford a repair, the capacity planner has no room in its budget or no affordable server, or the facility manager is waiting for money. The warning repeats only if the problem changes.
- **Selling IP transit loses less money.** The company policy now sells only from carrier hotels and your own facilities. Budget colos and green campuses drew about a tenth of the buyers for the same $2,000/mo of edge routers, so 8 budget-colo PoPs lost about $16,000 a month; selling there now stays off unless you turn it on in that PoP's Sell tab.
- The Sell tab and the Transit tab show each PoP's **transit profit**: sales minus carrier costs and the transit your buyers' traffic uses. The Transit tab also shows the total.
- The NOC operator now lets one carrier hold at most **50%** of a location's paid transit by default. Buying only the cheapest carrier piled everything onto Cyclone Electric, which fails 10 times more often than Arelia, and each failure congested the PoP and breached every transit buyer there.

### Fixed
- Saves from before the Account manager existed can now hire one.

## [0.11.0] - 2026-12-10

### Added
- **IP addresses** page in Infrastructure, from Colocation on (before that, reseller slices and rented servers come with their provider's IPs). Its sections (IPv4 by location, ordering, your blocks, the add-on, the leasing desk) fold with a click, each showing a one-line summary when folded. Registries, the AS number and the IPv4 market are on their own **IP market** page, which opens with a 5-step checklist to your own announced IPv4. Every server you build takes one IPv4. Your racks include a /29 (5 usable), and the builder says "No free IPv4 here" when you run out.
- **Provider IPs**: rent /29 to /26 blocks from the datacenter ($1.50/IP/mo), or up to a /24 from any tier 1 or 2 carrier you pay at that location ($0.75 or $0.60/IP/mo). Providers want justification: they assign more only once 80% of what you have there is in use. The IPs only work with their provider, so dropping the carrier or moving to another building gives them back.
- **Regional registries**: join ARIN ($250-8,000/yr by how much you hold), RIPE NCC ($1,100 to join + $1,700/yr), APNIC, LACNIC or AFRINIC. Membership gives a free IPv6 /32 and an AS number (ready in 3-10 days), which you need to announce your own or leased blocks at a location with a paid carrier. Each registry has an IPv4 waiting list: one small block (RIPE a /24, APNIC a /23, the others a /22) after months or years, and it can't be sold for 1-5 years.
- **IPv4 market**: 5 broker listings and 5 lease offers every week. Buying costs about $21-26 per IP (bigger blocks are cheaper per IP; a /24 is about $7,000 with fees), needs membership in the block's registry, and the transfer takes 2-8 weeks. Leasing costs about $0.30-0.45 per IP a month, first month up front. Three brokers and three lessors trade off fees, speed, minimum terms and how many of their ranges are on spam blocklists.
- Your own blocks can be announced at any location, split into halves, or sold to a broker (8% commission) once the registry hold ends. Blocklisted ranges cost up to 6 reputation while in use, until a $250 delisting request works (80% chance, 30-60 days).
- **Dedicated IP add-on**: sell dedicated IPv4 to game servers on your own hardware (market price $3/mo). Premium customers buy it most (30% at the market price) and Budget the least (4%). Networks plans always need a dedicated IP, included in the plan, so they can't sign on your own servers without a free one. When a location runs out, the newest add-ons are taken back and Networks customers leave.
- **IPv6** for each location: a free /56 from the datacenter (256 customers), a /48 from a carrier you pay, or a /48 from your own registry block. Up to +2 reputation when every customer has IPv6.
- Some business clients now ask for 4-32 dedicated IPv4 addresses in their contract offers and pay 80% of the add-on price for each.
- **Leasing desk** on the IP addresses page: offer your own blocks for lease and set your price as a % of the lease market ($0.45/IP a month for a clean /24, about $115/mo). Named tenants (VPS hosts, ISPs, SaaS and email platforms, VPN and proxy providers) sign 1-12 month leases and renew if your price is fair. Blocks up to a /23 sign by themselves (or ask in the Inbox if you prefer), and a /22 or bigger always comes as an Inbox offer at 85-100% of the market that you can accept or haggle (+8%). VPN and proxy tenants pay 15% more but are the most likely to get a block blocklisted; once they do, you can evict them under the abuse clause. Tenant emails can be hidden in Settings. Tenants are scarce: a clean /24 at the market price waits about 3 months for one, a lower price can at most double that pace, and the more blocks you offer at once the longer each one waits (4 blocks: about twice as long).
- **IP space with transit** (Tier 2 Carrier): 15-60% of transit buyers want IPv4 and IPv6 with it. IPv4 comes from your own or leased blocks announced at their PoP (provider IPs can't be passed on), at your price per IP (market $0.80/IP a month). IPv6 comes from your registry /32: ISPs ask for a /40 or /36, hosts a /44 or /40, companies a /48. It is free by default, or you can set a monthly fee per assignment that fewer buyers accept. Big buyers ask for it in their Inbox requests as an optional extra: what you can provide is included. The Transit tab has a policy card and an IP space column for every buyer.
- A /32 holds 65,536 /48s, so sixteen /36s fill it. Once 75% of your IPv6 is assigned, a registry extends your allocation one bit at a time (to a /31, /30... up to a /28).
- Two new market events move IPv4 prices: a cloud giant buying /16s (+15%) and a registry recovering space (-10%).

### Changed
- The Dashboard's Monthly run-rate card lists revenue by source once you earn from more than one: hosting plans, transit sales, Transit IPs, dedicated IPs and IP leasing. The Finance tab's Income card always shows the same breakdown. Transit income was already counted in the total, but it never had its own line. In Profit per location, each location's Money in now lists Transit sales and Transit IPs, so the lines add up to the location's profit. Income from the leasing desk shows as Money in on the Company-wide card and now counts toward Total profit, which used to leave it out.
- Selling IP transit at the market price no longer loses money on big buyers. The local market never prices transit below what the cheapest carrier in that building costs plus 15%, so a 100 Gbps CDN in a Dallas carrier hotel now pays about $20,700/mo instead of $5,400 (it used to cost you about $7,900/mo). The 3× cap on a city's transit index is gone, so Seoul (×6) and Mumbai (×5) prices follow their expensive transit.
- The Sell tab shows the estimated **profit per buyer** at 1, 10, 40 and 100 Gbps (green or red), after transit and the router port, and every transit offer in the Inbox shows its estimated profit.
- New transit setting: the **biggest commit that signs by itself** (1-100 Gbps). Bigger buyers ask in the Inbox instead, so you can check the profit before you accept.
- Offers the **Account manager** signs for you arrive already handled: marked as read (no red Inbox count) and without the "New email" or "Contract signed" toasts. They still show in the Inbox and the Log. Offers he leaves for you still announce themselves.
- Saves with servers you built get enough datacenter IPs for them, so nothing stops working. New costs show up as **IP addresses** (per location) and **IP registries** (company-wide).

## [0.10.0] - 2026-12-10

### Added
- Settings has a **Header** tab: show or hide each header stat (balance, payday, date, reputation, customers, RAM used, stage). The choice is kept per browser. A new **Status** card at the top of the Dashboard always shows all seven. The same tab turns off the red count badges for unread mail, unread news and the inventory, on their page and their section.
- **Power circuits** for your racks (Servers tab, under Racks): instead of renting another rack just for power, wire bigger circuits. North America uses 208 V circuits loaded to 80% of the breaker (208 V 30 A 3-phase = 8.6 kW, 60 A = 17.3 kW, 415 V 60 A = 34.5 kW); elsewhere 230/400 V (400 V 32 A 3-phase = 22.2 kW). Each extra kW costs about 60% of what it costs in a new rack (Equilux Dallas: 8 to 17.3 kW for +$1,084/mo per rack), plus a one-time install of $500 per rack (times the city's space price). Cooling caps the density: budget colos 9 kW, carrier hotels 25 kW, green campuses 35 kW, your own facility 45 kW (it pays $1,000 per extra kW once instead of a monthly fee). Moving to another datacenter goes back to the standard feed.
- New **Transit** tab (Tier 2 Carrier): one policy sells transit at every PoP. Choose how much of each PoP's transit to keep free for your servers (30% by default) and your price as a % of each local market (50-200%). It shows every PoP's buyer interest, transit use, committed Gbps and revenue, and every buyer, with a button to add the cheapest transit per Gbps at a PoP or at all of them. **Carriers** opens a PoP's full carrier list in a dialog, any carrier, not only the cheapest, so you can spread transit over several, and each PoP shows what its biggest carrier failing would do.
- Transit buyers come through the **Inbox**: where you sell, each new customer, renewal, upgrade or cancellation sends an email; where you don't, buyers send a request you can accept or haggle (+8%). Big buyers (CDNs, large ISPs and hosts, 10-100 Gbps) always ask in the Inbox, at 85-100% of the market, and want 2-3 upstream carriers. These emails can be hidden in Settings.
- Salt Lake City is a new location in North America: cheap power ($0.08/kWh) and the cheapest space in the US, dry air for free cooling, transit a bit pricier than Dallas, 0.4% daily disaster chance (earthquakes on the Wasatch Fault). It has a QTX green campus, a LeaseNet budget colo and a local colo.
- **Advancements** tab: 57 to unlock. 25 milestones, from opening your first location to hosting 5,000 customers, a $100,000 month, 2N redundancy, a location on every continent and selling IP transit. 32 harder challenges, such as 12 profitable months in a row, getting back to $50,000 after going broke, absorbing 10 DDoS attacks, a "Fortress" location (2N power, dual core switches, VESDA and in-house scrubbing), 5 live cables, a $1,000,000 revenue month and 10,000 customers. Each one shows the day you got it, and a toast plays when you unlock it. Existing saves unlock everything they already reached on the next day.

### Changed
- The Settings window looks like the game's other dialogs: a title bar with a bigger close button (38×38, pixel-art X, turns red on hover), and the tabs as game buttons that wrap to a second row instead of pushing the close button out of the window. The fake browser address bar and window buttons are gone.
- The 15 tabs are grouped into 6 sections: **Map**, **Overview** (Dashboard, News, Log), **Inbox**, **Infrastructure** (Servers, Inventory), **Sales** (Plans, Customers, Transit) and **Company** (Staff, Business, Website, Finance). The open section's pages show in a second row, and each section reopens the page you used last, even after reloading the game. Unread mail, news and inventory counts add up on their section. Pages of a later stage stay hidden until you reach it (Website at Rented Dedicated, Inventory at Colocation, Transit at Tier 2 Carrier), then show a gold New badge and a toast. Advancements moved to a button in the header with your count (for example 23/57).
- The Customers tab lists every customer in pages of 50, newest first, instead of only the latest 150, and contracts in pages of 20. The Transit tab pages its PoPs (15) and buyers (25), and the Sell tab its buyers (15).
- The "If a carrier fails" line turns red above 85%: at 99.3% it now says the rest of your transit *barely* carries it and suggests another carrier, instead of saying all is fine.
- Selling IP transit works like the real market. Buyers (regional ISPs, hosting companies, enterprises, CDNs) sign 12-36 month contracts and pay for their 95th-percentile traffic, so you can sell more Gbps than you have, at the risk of congestion. Bigger commits pay less per Mbps: about $0.30 at 1 Gbps, $0.13 at 10 Gbps, $0.07 at 100 Gbps in Frankfurt or Dallas. Buyers choose PoPs in big markets and carrier hotels with 3+ upstream carriers: a budget colo or a single carrier sells almost nothing. Outages and congested days cost 10% of each buyer's monthly bill in SLA credits, and 3 in one contract lose the buyer. They no longer leave at random: they decide at renewal, based on your price and your outages, and move up a size when their traffic outgrows the commit. Buyers in older saves keep their price on 12-month contracts already running.
- Selling IP transit is a slower, thinner business. Buyers come from one shared market instead of separately at every PoP: about 2 a month with one big hub and 5 with eight, instead of 3-4 per PoP (28 a month with eight). A new carrier starts at 40% of the buyers and reaches 100% after a year of selling. Big Inbox offers are rarer. Selling now has carrier costs, shown as **Carrier ops**: $2,000/mo of edge routers at each PoP that sells, plus a router port per buyer ($30 for 1 Gbps to $700 for 100 Gbps). Eight PoPs take about 18 months to pay off and then earn around 18% after costs, where before they made about $300,000/mo after three years.
- Hosting customers arrive more slowly. Each stage now adds +20% sign-ups instead of +50% (Tier 2 Carrier ×1.8 instead of ×3). Marketing takes 30 days to reach full effect, and channels overlap: all five together give ×4.6 instead of ×6.7.
- Power redundancy (A+B feeds, UPS, 2N) costs more on racks with bigger circuits, in proportion to their kW.

## [0.9.0] - 2026-12-10

### Fixed
- In the map drawer the tab strip (Status, Transit, Protect, Cables, Sell, Move) scrolls by itself when the tabs don't fit, instead of the whole drawer scrolling sideways. The open tab stays in view.

### Changed
- Inventory is now per location: the tab lists only the servers waiting in the location you pick (each button shows its count). **Install** puts a server in a rack there for free; the new **Move to...** ships it to another location's inventory and charges the shipping, without installing it. A location with servers in its inventory can't be closed.
- The first-visit tutorial grows from 5 to 9 steps: it now waits for your first customer, and covers network transit, payday and loans, the Inbox and News, and the stages ahead (including Tier 2 Carrier).

### Added
- New hire in Staff: an **Account manager** ($4,500/mo, one only). Every day he signs the contract offers in your Inbox that meet all their requirements (location, free RAM, bandwidth, DDoS tier) at the listed price. Offers missing anything stay for you to handle or haggle.

## [0.8.0] - 2026-12-09

### Changed
- Cables now cost realistic prices: a 100 Gbps wave Frankfurt - Amsterdam is about $4,000/mo (it used to be $650/mo). Cables laid in older saves become 100 Gbps leased waves.

### Added
- New stage after Datacenter Operator: **Tier 2 Carrier** ($750,000 and 5,000 customers). Each of your locations gets a Sell tab: set how many Gbps you sell and your price per Mbps (market is about $0.25/Mbps at transit index 1). ISPs and hosts buy 1-20 Gbps commits, pay monthly, and leave if you charge above the market. Sold Gbps use your own transit, so they compete with your servers. Loan limit $10M, DDoS attacks up to 30 Gbps.
- Private cables come in three kinds. A leased wave (from $1,500 + 5 cents/km setup, ~$9/km/mo at 100 Gbps, ready in about 5 weeks) is fast and pricey per Gbps. Dark fiber ($450/km + optics, $4/km/mo, ~4 months) and an own conduit ($30,000/km, $1.50/km/mo, ~7 months) are land only and cheaper to run. Pick one when you lay a cable.
- Cables have a capacity (10, 100, 400 or 1,600 Gbps) and can be upgraded from the location's Cables tab: a wave in 2 weeks, fibre by buying optics in 1 month. A cable never uses your IP transit, and the Gbps it lets a location borrow from the other end are capped by its capacity.
- A cable under construction shows as a dashed gold line on the map and costs nothing monthly until it is ready.
- Each server in the Fleet has a provisioning switch. Turned off, no new customers or contracts are placed on it; the clients already there stay. A server with it off gets its own card.

## [0.7.0] - 2026-12-09

### Added
- "Move to..." on an empty owned server in the fleet: pick another location (any city) and it is installed there at once, keeping its value, if the racks and power there can take it. You pay shipping by distance (each location shows its price in the list).
- Inventory (its own tab): an owned server you remove, or one you empty with "Move clients & cancel", now waits in the inventory instead of being sold for 40% at once. From there you can sell it (40% of what you paid) or install it in the location picked on that tab, which is how you move hardware to another datacenter or city for free. Installing it elsewhere costs shipping (freight by distance, $150 handling, 1% insurance and import duty): about $200 in the same city, ~$380 from Dallas to Frankfurt for a $2,300 server; putting it back where it came from is free. Works for BidBay and built servers; rented and reseller servers are still cancelled. Servers under repair can only be sold.
- Website tab: the preview of your site moved to its own page. The new "Preview website" button opens it in a new tab at `/website/`, full screen like a visitor sees it (it reads your latest save, so open it in the browser you play in).
- Website tab: every section (Your site, Who builds it, Add-ons, SEO) folds like the ones in Servers, with a one-line summary in the title.
- "Move clients & cancel" on a fleet card of identical servers (×2 or more) now has a "Move & cancel all" button in its confirmation window: it empties and cancels every server of the card, least used first. Servers with no room left for their clients stay, and you are told how many.
- The website update: the Website tab is now where you build and grow your site. Pick who builds it (BlockSite Builder: free setup and $19/mo, live in 1 day; Pixel Pete the freelancer: $300, 7 days; Brightline Studio: $4,000 + $120/mo, 21 days; Northwind Digital agency: $15,000 + $450/mo, 45 days). Better builders give more sign-ups (×1.6 to ×3.6) and more reputation, and the old site stays up while the new one is built.
- Website add-ons from different companies, each with a setup price and monthly fee: status page, order form and billing, live chat, CDN, blog and a free 24-hour trial. Cheaper builders can only run the simpler ones. Add-ons are shown on the live preview of your site.
- SEO: pay no one (free, slow), cheap link packages (fast but a 6% monthly chance of a spam penalty that cuts your rank by 65%), consulting ($1,200/mo, safe) or a search partner ($4,000/mo, best). Your search rank climbs over months, adds up to +1 to the sign-up multiplier and fades if you stop.
- Website bills (builder retainer, add-ons, SEO) appear as their own line in costs; builders email you when your site is live.
- Mailbox: hosting requests for "a location in <region>" have a new **Choose location** button. It lists your locations with their free GB, bandwidth used out of total transit (as on the map) and DDoS level, marks the recommended one, and lets you sign the contract at any location that meets the request. **Accept contract** still signs at the recommended one.

### Changed
- The link preview (Discord, Twitter...) has a new image and text that mention BidBay, your website and the full feature list.
- The browser tab title now shows your company: "Your Company | BlockHost".
- The three flat website levels are gone. Saves keep their old level as the matching builder (×2, ×3.5 and ×5 become Pixel Pete ×2, Brightline Studio ×3 and Northwind Digital ×3.6), already live; add-ons and SEO can push a site past the old ×5.
- Map: hovering or selecting a pin shows a pulsing yellow aura around it, and your locations no longer pulse on their own. Your pins are green now, and the one you have selected is bigger, so you can still tell it apart. A pin turns yellow when its IP transit is 75% used and red at 90% (blinking when full); it used to turn red at 85%.
- The game opens faster on a slow connection: the pixel fonts now download at the same time as the page instead of after its styles. Until they arrive the text shows in a plain monospace font.
- A "What's new" window opens once when you load the game after an update, with the first changes of that version and links to its release notes on GitHub. New players don't see it, and it shows only once per browser however many profiles you have.

## [0.6.0] - 2026-12-09

### Added
- Kansas City is a new location in North America: cheap power ($0.07/kWh) and space, transit a bit pricier than Dallas, 0.5% daily disaster chance (tornadoes). It has a budget colo, Colognix and QTX.
- Dashboard: profit per location. Each location gets a card with its monthly profit and margin, what brings money in (each plan sold there, and contracts) and what takes it out (servers, power, space and racks, transit, protection, its half of each cable, and backups and panels for what it hosts), most profitable first. A last card shows the company-wide costs no location carries (staff, marketing, loan interest) and the total profit.
- Servers tab: click a plan tag (Standard, Bedrock, Premium...) on any server to show only servers that fit it. Pick several to see only servers that fit all of them; click a chosen tag again or "Clear filters" to remove them. Filters reseller nodes, rented offers, BidBay listings and your fleet.
- Power redundancy for each location, in the map drawer: A+B power feeds (absorb 40% of power and cooling failures), N+1 UPS and generators (65%) or 2N full redundancy (100%). Rented datacenters bill it per rack: $120, $300 or $700/mo. In your own facility you build it yourself ($15k, $60k or $180k, and upgrading pays only the difference), then run it at 2.5x the monthly price. The drawer shows the outage chance at that location.
- Dashboard charts under Trends: cash and customers over the last 90 days, revenue against costs for the last 12 months, and what your monthly costs are spent on. Hover a day or bar to see its value. Cash and customer charts start filling from your next in-game day.
- Settings > Mail: choose which emails reach your inbox. You can hide new hosting requests, contract renewals and endings, SLA breach notices and monthly bank statements. Hidden emails still take effect (credits, renewals, payday), and the choice is remembered in this browser.
- Scrollbars match the game's look: square, dark track and a bevelled block thumb that turns green on hover.
- This changelog, and a workflow that copies each version's notes into its GitHub release.
- The game version shows at the bottom of the Settings menu.

### Changed
- The world map has 4x the detail: blocks are a quarter degree instead of half, so coastlines, islands and lakes are sharper. You can zoom in to 40x (was 24x).
- Outages work like real ones. Each incident has a cause and a length in hours instead of always a whole day: power failure (40% of incidents, 1-8h), cooling failure (2-10h), core switch failure (0.5-4h), botched maintenance (0.5-3h), fiber cut (3-12h) or fire alarm and gas suppression (6-24h). A failed carrier is down 0.5-8h. Lost customers and reputation scale with the hours: a short outage costs 15% of a full-day one, 12 hours or more the full amount (10% of the customers there). How often they happen is unchanged.
- Every outage cause can now be prevented, to at least 95%, and the Protect tab lists each cause with its share, how long it lasts and how much this location absorbs: power redundancy absorbs power and cooling failures (2N all of them), new dual core switches ($300/mo per location) absorb 97% of core switch failures, each sysadmin stops 10% of botched maintenance (10 stop all of it), each different paid carrier after the first routes around more fiber cuts (2: 75%, 3: 94%, 4: 98%) up to what the building's fiber entrances allow (budget colo 95%, green campus 97%, carrier hotel and own facility 99%), and new VESDA early smoke detection ($200/mo per location) stops 95% of fire alarms before the gas goes off. With Offsite replicated backups, customers of a location that goes down are restored on free room at your other locations, avoiding up to 80% of the damage.
- The Transit tab shows what happens if your biggest carrier fails, e.g. "If Cojenta Communications fails: network at 160%". Two units of the same carrier fail together, so they do not protect each other.
- Hardware fails far less often, at real-world rates: an owned server now needs a fix about once every 12 years on average (8% a year; ECC halves it, used hardware doubles it), down from about once a year. Most faults are now a single dead drive in the mirror, swapped with no downtime; both drives failing at once (data loss), dead motherboards and dead CPUs are rare. About a third of faults take a server offline.
- The world map loops: keep dragging east and you come back from the west, so the Pacific (Tokyo to Seattle) shows in one piece. Cables across the Pacific take the short way.
- Map terrain blends instead of meeting in straight lines: new tundra, mixed forest, savanna and jungle bands, ragged natural borders, and a lighter coastal water band.
- The world map is bigger and sharper: it now uses a Mercator projection like web maps, so Europe, the US and East Asia get about 1.5x more room between cities, and the blocks are half a degree instead of one (4x the detail). Zoomed out, the map fills the whole screen with no empty bands, and you can zoom in to 24x. Pins and labels stay the same size on screen at any zoom. The Network panel has a Hide button to clear the map.
- The city drawer on the map is split into tabs, so it is no longer one long scroll. Your locations: Status (servers, network, racks, protection and outage chance at a glance), Transit, Protect (DDoS and power redundancy), Cables and Move. Other cities: Datacenters and City. The tabs stay on top while you scroll, and Transit turns red when the network is over 85%.
- The world map now uses real coastlines: islands like Taiwan, Sri Lanka and the Caribbean, lakes and seas show up, and every city sits where it is on a real map.
- The Settings menu is now a bigger window in the centre of the screen, styled like a little browser: tabs (Audio, Language, Mail, Saves), window buttons and an address bar showing the open page. Click X or outside it to close it. The dimmed background no longer flickers lighter when you change a setting. Labels like "Language" are no longer cut off.
- Dialogs and the Settings menu pop in with a short animation (off when your system asks for reduced motion).
- Stage upgrades need more customers: Rented Dedicated 100 (was 25), Colocation 400 (was 150), Datacenter Operator 3,000 (was 1,500). Prices are unchanged.

### Fixed
- Switching to the Map tab no longer lags: the browser used to decode the whole land picture (about 44 MB) again on every switch, every click on the map and every in-game day. It now keeps one decoded copy.
- The map opens without a pause: the terrain draws about 4x faster (about 0.13s instead of 0.56s) and starts right after the game loads, so it is usually ready before you open the Map tab.
- Server builder CPU scores now match their clock speeds, so some builds land in the right plan: Ryzen 5 7600X 93 → 95 (Premium with NVMe, like the 7700X), EPYC 9124 74 → 80 (Standard with an SSD, like the EPYC 9654), EPYC 9175F 92 → 96 (Premium with NVMe). Also EPYC 4564P 98 → 100 (same chip as the Ryzen 9 7950X) and Xeon Silver 4510 62 → 72. Servers you already built keep their old score.
- Arctic land no longer jumps straight from tundra to snow: a new frost band (snow patches over tundra) blends them, and Greenland lost the straight line on its east coast where the ice sheet used to end.
- Zoomed out, the map no longer shows an uneven grid of dark lines over the land: it now scales down smoothly and only shows sharp blocks once you zoom in.
- New customers no longer all pile into one location: datacenters about as close to a player (within 10% sign-up chance, e.g. Frankfurt and Amsterdam, or Ashburn and Miami) now share them by free room, instead of the first one filling up before the other gets any.
- The map no longer hides Asia and Oceania behind the city drawer: zoomed out, the whole world (Sydney included) now fits next to the drawer.
- The inbox mail list and the server list in the Servers tab no longer jump back to the top every time the game updates (every in-game day or after any click).
- Servers with a contract client could not be cancelled when no single other server had room for the whole contract. Contract RAM now splits over several servers in the same location, as it does when the contract is signed.
- Client requests for a specific city now check your location in that city. Before, another location that met more of the other requirements could be shown instead, so the request said you had no location there.
- "No room to move clients" now opens a message naming the client that doesn't fit and why: a game server needs its RAM on one machine, so the Stock total can be enough while no single server has room.

## [0.5.0] - 2026-12-08

### Added
- BidBay, a used-hardware marketplace (Colocation stage): working servers at 45-65% of the new price, and broken ones at 12-30% that you can try to repair or lose to scrap.
- Hardware faults on owned and rented servers: fan, power supply, RAM, drives, motherboard and CPU, each with its own repair cost and 0-3 days of downtime. Backups move customers to other servers; without them they wait, and a drive failure loses their data.
- Two market events: "Cloud hardware refresh" and "Counterfeit RAM scandal".
- 2x and 8x game speeds; the keys 1 to 5 now pick 1x, 2x, 4x, 8x and 16x.
- Export and import saves from the Settings menu and the profile list. An import becomes a new profile.
- The move-datacenter cards list the carriers on site and whether the building has an IX port.

### Changed
- Identical servers share one card in the fleet panel.
- Used servers fail twice as often as new ones.

## [0.4.0] - 2026-12-08

### Added
- Button to clear unread mail.
- Kick clients from a location.
- End client contracts early.

### Changed
- More realistic hardware prices.
- No toast when a client joins.

## [0.3.0] - 2026-12-07

### Added
- Spanish translation.
- Locations with high bandwidth use turn red on the map.
- Servers you already bought get a gold tag in the shop; click it to clear it.

## [0.2.0] - 2026-12-07

### Added
- Tutorial for new players.
- Clear the mailbox.
- Page metadata for link previews.
- Profile picker when the game opens.

### Changed
- Redesigned Servers page.
- Every extra datacenter costs more to open.

### Fixed
- Contract offers only checked one location per continent.
- Timing error in contract requirements.

## [0.1.0] - 2026-12-07

### Added
- First playable version: run a Minecraft hosting company on a world map.

[Unreleased]: ../../compare/1.0.0...HEAD
[1.0.0]: ../../releases/tag/1.0.0
[0.12.0]: ../../releases/tag/0.12.0
[0.11.0]: ../../releases/tag/0.11.0
[0.10.0]: ../../releases/tag/0.10.0
[0.9.0]: ../../releases/tag/0.9.0
[0.8.0]: ../../releases/tag/0.8.0
[0.7.0]: ../../releases/tag/0.7.0
[0.6.0]: ../../releases/tag/0.6.0
[0.5.0]: ../../releases/tag/0.5.0
[0.4.0]: ../../releases/tag/0.4.0
[0.3.0]: ../../releases/tag/0.3.0
[0.2.0]: ../../releases/tag/0.2.0
[0.1.0]: ../../releases/tag/0.1.0
