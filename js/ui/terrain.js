// Terrain for the pixel map: which biome each land cell gets, and the land drawn once to a canvas.
// Biome borders follow latitude and the DESERTS boxes, bent by smooth noise and dithered at the edge,
// with in-between biomes (frost, tundra, mixed forest, savanna, two water depths) so colours blend instead of meeting in straight lines.

// Three shades each so blocks read as voxels; picked by a fixed hash so they never flicker.
const TERRAIN = {
  ice: ['#d4dedc', '#e4ebe8', '#c3cfcc'], frost: ['#a9b3a2', '#b9c2b2', '#9ba693'], tundra: ['#7d8a5c', '#87946a', '#737f52'],
  taiga: ['#2c5e24', '#336b29', '#28541f'], mixed: ['#336f25', '#3c7f2d', '#2f6621'], grass: ['#3b7d27', '#4a9132', '#356f23'],
  jungle: ['#2f8a2c', '#36993a', '#2a7a27'], dry: ['#8fa047', '#9cad52', '#84953f'], sand: ['#b89b55', '#c4a862', '#a98d4b'],
  coast: ['#21496a', '#234d70', '#1f4463'], shallow: ['#1b3a55', '#1d3f5c', '#193650'],
};

// stable hash of two integers to [0,1)
const hash2 = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
// smooth value noise with lattice step s half-degree cells (scaled to CELL); repeats every COLS columns so the map loops without a seam
function smooth(c, r, s) {
  s *= .5 / CELL;
  const P = Math.round(COLS / s), fx = c / s, fy = r / s, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0;
  const u = tx * tx * (3 - 2 * tx), v = ty * ty * (3 - 2 * ty), at = (x, y) => hash2(((x % P) + P) % P, y);
  const a = at(x0, y0), b = at(x0 + 1, y0), d = at(x0, y0 + 1), e = at(x0 + 1, y0 + 1);
  return a + (b - a) * u + (d - a) * v + (a - b - d + e) * u * v;
}
// degrees a border moves at this cell: broad bends (+-5) plus a little per-cell dither (+-1)
const jitter = (c, r) => (smooth(c, r, 16) * .65 + smooth(c, r, 5) * .35 - .5) * 10 + (hash2(c, r + 7919) - .5) * 2;

function biome(lon, lat, j) {
  // Greenland (Iceland and Baffin Island excluded) counts as 10 degrees farther north: its ice sheet gets the same blended bands as the poles
  const gl = lon > -58 && lon < -10 && lat > 59 && !(lon > -25 && lat < 67);
  const L = Math.abs(lat) + j + (gl ? 10 : 0);
  if (L > ICE_LAT + 2) return 'ice';
  if (L > ICE_LAT - 1) return 'frost'; // snow patches between tundra and ice
  if (L > ICE_LAT - 6) return 'tundra';
  // how far inside the nearest desert box, in degrees (negative: outside)
  const dd = Math.max(...DESERTS.map(([a, b, c, d]) => Math.min(lon - a, c - lon, lat - b, d - lat))) + j * .8;
  if (dd > 1.5) return 'sand';
  if (dd > -2.5) return 'dry';
  if (L > TAIGA_LAT + 2) return 'taiga';
  if (L > TAIGA_LAT - 3) return 'mixed';
  return L < 11 ? 'jungle' : 'grass';
}

// drawn once (LAND_SC px a block) into one pixel buffer and shown as one pixelated image: far lighter than an SVG shape per block.
// The PNG encodes in the background (toBlob); until it is ready the map shows plain ocean.
// The map is rebuilt from HTML on every render, so the <image> is one node made once and moved into each new map (mountLand):
// a fresh <image> would make the browser fetch and decode the ~44 MB picture again before it can paint.
let landURL, landEl; // landURL undefined: not started, null: encoding, '': no canvas (headless tests), else the image URL
const LAND_SC = 3; // 3 px a block keeps the 1 px seam and the image (about 4300 x 2500) small enough to draw at boot
// '#rrggbb' to a canvas pixel, k darkens; shortcut: assumes a little-endian CPU (ABGR words), true of every browser platform today
const px = (h, k = 1) => { const n = parseInt(h.slice(1), 16), ch = s => Math.round((n >> s & 255) * k); return (255 << 24 | ch(0) << 16 | ch(8) << 8 | ch(16)) >>> 0; };
// land grown by one block in every direction (east-west wraps)
function grow(m) {
  const h = new Uint8Array(m.length), o = new Uint8Array(m.length);
  for (let r = 0; r < ROWS; r++) for (let c = 0, i = r * COLS; c < COLS; c++) h[i + c] = m[i + c] | m[i + (c + 1) % COLS] | m[i + (c + COLS - 1) % COLS];
  for (let i = 0; i < m.length; i++) o[i] = h[i] | (i >= COLS && h[i - COLS]) | (i + COLS < m.length && h[i + COLS]);
  return o;
}
function land() {
  if (landURL === undefined) {
    const SC = LAND_SC, cv = document.createElement('canvas'), g = cv.getContext?.('2d');
    if (!g) return landURL = '';
    landURL = null;
    cv.width = COLS * SC; cv.height = ROWS * SC;
    const img = g.createImageData(cv.width, cv.height), buf = new Uint32Array(img.data.buffer), W = cv.width;
    // each terrain: its three shades, then the same darkened 22% for the seam on the right and bottom of every block (reads as voxels)
    const pal = Object.fromEntries(Object.entries(TERRAIN).map(([k, v]) => [k, [...v.map(h => px(h)), ...v.map(h => px(h, .78))]]));
    const mask = Uint8Array.from(LAND.flat()), near1 = grow(mask), near2 = grow(near1);
    for (let r = 0; r < ROWS; r++) {
      const lat = mercLat(Y0 - (r + .5) * CELL);
      for (let c = 0; c < COLS; c++) {
        const i = r * COLS + c;
        const kind = mask[i] ? biome(LON0 + (c + .5) * CELL, lat, jitter(c, r)) : near1[i] ? 'coast' : near2[i] ? 'shallow' : null;
        if (!kind) continue;
        const s = Math.floor(hash2(c, r) * 3), col = pal[kind][s], seam = pal[kind][s + 3];
        for (let y = 0, o = r * SC * W + c * SC; y < SC; y++, o += W) for (let x = 0; x < SC; x++) buf[o + x] = x === SC - 1 || y === SC - 1 ? seam : col;
      }
    }
    g.putImageData(img, 0, 0);
    cv.toBlob(b => {
      landURL = URL.createObjectURL(b);
      landEl = document.createElementNS('http://www.w3.org/2000/svg', 'image');
      for (const [k, v] of Object.entries({ href: landURL, width: MW, height: MH, preserveAspectRatio: 'none' })) landEl.setAttribute(k, v);
      landEl.decode?.().catch(() => {}); // decode now, off the click that opens the map
      mountLand();
    });
  }
}
// put the land image under the current map's #world group (the wrap-around <use> copies follow it)
function mountLand() {
  const w = landEl && document.getElementById('world');
  if (w && landEl.parentNode !== w) w.prepend(landEl);
}
