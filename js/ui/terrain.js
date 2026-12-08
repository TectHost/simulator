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

// drawn once (LAND_SC px a cell) and shown as one pixelated image: far lighter than an SVG shape per cell
let landURL;
const LAND_SC = 3; // 3 px a block keeps the 1 px seam and the canvas (about 4300 x 2500) small enough to draw at boot
function land() {
  if (landURL === undefined) {
    const SC = LAND_SC, cv = document.createElement('canvas'), g = cv.getContext?.('2d');
    if (!g) return landURL = ''; // headless tests have no canvas
    cv.width = COLS * SC; cv.height = ROWS * SC;
    const wrap = c => (c + COLS) % COLS, landAt = (c, r) => isLand(wrap(c), r);
    const near = (c, r, k) => { for (let i = -k; i <= k; i++) for (let j = -k; j <= k; j++) if (landAt(c + i, r + j)) return true; return false; };
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const kind = isLand(c, r) ? biome(LON0 + (c + .5) * CELL, mercLat(Y0 - (r + .5) * CELL), jitter(c, r))
        : near(c, r, 1) ? 'coast' : near(c, r, 2) ? 'shallow' : null;
      if (!kind) continue;
      g.fillStyle = TERRAIN[kind][Math.floor(hash2(c, r) * 3)];
      g.fillRect(c * SC, r * SC, SC, SC);
    }
    // darker seam on the right and bottom of every block: reads as voxels without the ocean showing through as a mesh
    g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(0,0,0,.22)';
    for (let c = 1; c <= COLS; c++) g.fillRect(c * SC - 1, 0, 1, cv.height);
    for (let r = 1; r <= ROWS; r++) g.fillRect(0, r * SC - 1, cv.width, 1);
    const bin = atob(cv.toDataURL().split(',')[1]), bytes = Uint8Array.from(bin, ch => ch.charCodeAt(0));
    landURL = URL.createObjectURL(new Blob([bytes], { type: 'image/png' })); // short URL, so re-renders stay cheap
  }
  return landURL ? `<image href="${landURL}" width="${MW}" height="${MH}" preserveAspectRatio="none"/>` : '';
}
