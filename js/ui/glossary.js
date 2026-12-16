// Glossary: real hosting terms with a plain-English explanation. term(key, label) wraps a label in a hover/focus tooltip;
// the Glossary button in Settings > Header lists them all. The labels stay the English text the game already used, so translations still match.
const GLOSS = {
  PUE: 'Power usage effectiveness: everything a facility draws divided by what the servers use. 1.1 is excellent, 2.0 means half the power goes to cooling and losses. It multiplies your power bill.',
  '95th percentile': 'How carriers bill bandwidth: they sample your traffic every 5 minutes for a month, drop the top 5% and bill the highest remaining sample. Short spikes are free, steady load is not.',
  ASN: 'Autonomous System Number: your network\'s ID on the internet. You need one from a registry to announce your own IP blocks with BGP.',
  PNI: 'Private network interconnect: a direct cable between your network and another one, instead of going through a public exchange (IX). Cheaper per Gbps at volume, and more stable.',
  BGP: 'Border Gateway Protocol: how networks tell each other which IP blocks they can reach. It needs your own ASN and a router that holds the full routing table.',
  RPKI: 'Resource Public Key Infrastructure: a signature that proves you own your IP blocks, so neighbours reject forged routes (route leaks and hijacks).',
  SLA: 'Service level agreement: your uptime promise. When an outage breaks it, customers get credits, a share of the monthly fee back.',
  IX: 'Internet exchange: a shared switch where many networks peer. One port reaches lots of networks for a flat monthly fee.',
};
const term = (k, label = k) => `<abbr class="gl" tabindex="0" title="${esc(GLOSS[k])}">${label}</abbr>`;
const glossaryList = () => `<dl class="gloss">${Object.entries(GLOSS).sort((a, b) => a[0].localeCompare(b[0])).map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>`;

Object.assign(A, { glossary() { notice('Glossary', glossaryList()); } });
