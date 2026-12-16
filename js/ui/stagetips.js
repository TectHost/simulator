// Guided tips at each stage unlock: what the new systems are and where to find them. Each shows once per game (S.tips).
const STAGE_TIPS = {
  1: { title: 'Rented Dedicated: your own company', text: 'You left the reseller marketplace. Register a domain and build a website in Business: without one you get 40% fewer sign-ups. The Website, Team log and Risk and legal pages are open now, and you can rent whole dedicated machines in Servers.' },
  2: { title: 'Colocation: racks and IP addresses', text: 'You can build your own servers and rent racks in a datacenter: you pay a rack fee, power per kWh (the facility PUE multiplies it) and the transit that carries your traffic. Keep spare parts in Inventory. The IP addresses and IP market pages open too: customers need IPs, and your own ASN and BGP come later.' },
  3: { title: 'Datacenter Operator: your own facilities', text: 'Build or lease whole facilities and lay private cables between your locations on the Map. A facility has fixed costs and cooling limits, so fill it before you expand. Redundant power and a good ASN-plus-BGP setup keep outages away from your SLA credits.' },
  4: { title: 'Tier 2 Carrier: sell IP transit', text: 'Open the Transit page: you buy IP transit and peering, and now you can sell it to ISPs and hosts from your own locations. Carriers bill your 95th percentile, so watch peaks. Selling more than your commit is the margin and the risk.' },
};
function stageTip(n) {
  const t = STAGE_TIPS[n];
  if (!t || S.tips?.[n]) return;
  (S.tips ??= {})[n] = 1;
  notice(t.title, t.text);
}
