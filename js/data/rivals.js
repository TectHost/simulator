// Fictional competitor hosts. Each plan's price is the market price times their factor; in every plan the four factors average exactly 1,
// so the market price the game uses is their average and news events move them together. Display only (Plans tab).
const RIVALS = [
  { name: 'PixelHaven', note: 'Cheapest on Budget and Bedrock', mult: { bud: .88, std: .90, bed: .85, mod: .95, pre: .92, net: .90 } },
  { name: 'NodeNook', note: 'Mid-priced all-rounder', mult: { bud: .95, std: 1.0, bed: .95, mod: .97, pre: .98, net: .96 } },
  { name: 'StoneStack', note: 'Fair prices, few frills', mult: { bud: 1.04, std: 1.02, bed: 1.05, mod: 1.03, pre: 1.02, net: 1.04 } },
  { name: 'CubeCloud', note: 'Premium brand, highest prices', mult: { bud: 1.13, std: 1.08, bed: 1.15, mod: 1.05, pre: 1.08, net: 1.10 } },
];
