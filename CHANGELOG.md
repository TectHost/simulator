# Changelog

Every change to the game is listed here, newest first. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/)
and versions follow [Semantic Versioning](https://semver.org/).

New entries go under **Unreleased**. Publishing a GitHub release tagged `X.Y.Z` puts the Unreleased notes in the release description,
then moves them here under `## [X.Y.Z]` and sets the game version (`.github/workflows/release-notes.yml`).

## [Unreleased]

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

[Unreleased]: ../../compare/0.12.0...HEAD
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
