// Double Exposure — the four paired plates.
//
// Every scene is painted twice by the same painter: side 0 is the archivist's
// original plate, side 1 is the "second exposure" where exactly eight details
// have quietly changed. A difference is data (where it sits, how generous the
// click ring is, what the archivist calls it) plus one conditional inside its
// painter, so the two panels can never drift apart anywhere else.
//
// Panel space is 560 x 470 logical units; painters draw in that space and the
// renderer scales. No images, no fonts, no network: canvas primitives only.

export const PANEL_W = 560;
export const PANEL_H = 470;

export const SCENES = [
  {
    id: 'night-market',
    name: 'Plate I — The Night Market',
    note: 'Lanterns, steam and one cat who may or may not be on duty.',
    diffs: [
      { id: 'moon', x: 472, y: 58, r: 34, label: 'the moon has thinned to a crescent' },
      { id: 'lantern', x: 280, y: 116, r: 30, label: 'the middle lantern burns teal, not red' },
      { id: 'sign', x: 92, y: 202, r: 30, label: 'the stall sign traded its ring for a star' },
      { id: 'window', x: 392, y: 176, r: 30, label: 'a lit window has gone dark' },
      { id: 'awning', x: 252, y: 270, r: 36, label: 'the awning stripes changed colour' },
      { id: 'umbrella', x: 500, y: 296, r: 32, label: 'the paper umbrella turned violet' },
      { id: 'fruit', x: 128, y: 400, r: 34, label: 'oranges became green apples' },
      { id: 'cat', x: 452, y: 394, r: 34, label: 'the crate cat has vanished' },
    ],
    paint: paintNightMarket,
  },
  {
    id: 'harbor-dawn',
    name: 'Plate II — Harbour at Dawn',
    note: 'First light, gulls, and a lighthouse keeping its own hours.',
    diffs: [
      { id: 'lamp', x: 84, y: 92, r: 30, label: 'the lighthouse lamp is out' },
      { id: 'band', x: 84, y: 217, r: 32, label: 'a lighthouse band changed colour' },
      { id: 'gull', x: 196, y: 84, r: 32, label: 'one gull has left the flock' },
      { id: 'cloud', x: 438, y: 66, r: 36, label: 'a cloud drifted over the sun' },
      { id: 'flag', x: 356, y: 188, r: 28, label: 'the pennant changed colour' },
      { id: 'sail', x: 302, y: 262, r: 38, label: 'the big sail gained red stripes' },
      { id: 'hull', x: 192, y: 384, r: 34, label: 'the rowboat hull was repainted' },
      { id: 'buoy', x: 474, y: 372, r: 30, label: 'the buoy lost its stripe' },
    ],
    paint: paintHarbor,
  },
  {
    id: 'greenhouse',
    name: 'Plate III — The Glasshouse',
    note: 'Warm glass, patient plants, and a snail with somewhere to be.',
    diffs: [
      { id: 'bird', x: 196, y: 80, r: 30, label: 'a bird appeared outside the glass' },
      { id: 'butterfly', x: 432, y: 118, r: 30, label: 'the butterfly has flown off' },
      { id: 'hanging', x: 282, y: 108, r: 32, label: 'the hanging basket bloomed' },
      { id: 'thermo', x: 508, y: 224, r: 28, label: 'the thermometer dropped' },
      { id: 'flower', x: 150, y: 298, r: 36, label: 'the great bloom turned violet' },
      { id: 'snail', x: 334, y: 352, r: 30, label: 'the snail moved on' },
      { id: 'cactus', x: 82, y: 334, r: 38, label: 'the cactus flowered' },
      { id: 'can', x: 454, y: 402, r: 34, label: 'the watering can changed colour' },
    ],
    paint: paintGreenhouse,
  },
  {
    id: 'observatory',
    name: 'Plate IV — The Alpine Observatory',
    note: 'Snow, aurora, and a telescope pointed at something patient.',
    diffs: [
      { id: 'aurora', x: 286, y: 66, r: 40, label: 'an aurora ribbon appeared' },
      { id: 'star', x: 78, y: 68, r: 30, label: 'the bright star is gone' },
      { id: 'dome', x: 404, y: 186, r: 38, label: 'the dome slit has closed' },
      { id: 'smoke', x: 260, y: 196, r: 44, label: 'the chimney smoke thinned out' },
      { id: 'window', x: 206, y: 304, r: 30, label: 'the cabin window went dark' },
      { id: 'pine', x: 494, y: 306, r: 48, label: 'the pine gained a star' },
      { id: 'snowman', x: 118, y: 378, r: 36, label: 'the snowman changed scarves' },
      { id: 'sled', x: 324, y: 414, r: 34, label: 'the sled has been taken away' },
    ],
    paint: paintObservatory,
  },
];

// ---- tiny painter's kit -----------------------------------------------------

function grad(c, x0, y0, x1, y1, stops) {
  const g = c.createLinearGradient(x0, y0, x1, y1);
  for (const [at, col] of stops) g.addColorStop(at, col);
  return g;
}
function rect(c, x, y, w, h, col) { c.fillStyle = col; c.fillRect(x, y, w, h); }
function rr(c, x, y, w, h, r, col) {
  c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill();
}
function circ(c, x, y, r, col) { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
function ell(c, x, y, rx, ry, col, rot = 0) {
  c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, 7); c.fill();
}
function poly(c, pts, col) {
  c.fillStyle = col; c.beginPath();
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.closePath(); c.fill();
}
function line(c, x0, y0, x1, y1, col, w = 2) {
  c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
}
function curve(c, pts, col, w = 2) {
  c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath();
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i + 2 < pts.length; i += 3) {
    c.bezierCurveTo(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], pts[i + 2][0], pts[i + 2][1]);
  }
  c.stroke();
}
// Deterministic scatter so both plates share every star, stone and leaf.
function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
function stars(c, seed, n, yMax, col = 'rgba(255,244,214,0.85)') {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const x = r() * PANEL_W, y = r() * yMax, s = 0.8 + r() * 1.7;
    circ(c, x, y, s, col);
  }
}
function glow(c, x, y, r, col) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
}
function lantern(c, x, y, r, col, core) {
  glow(c, x, y, r * 2.6, 'rgba(255,190,90,0.20)');
  ell(c, x, y, r, r * 0.82, col);
  ell(c, x, y, r * 0.55, r * 0.6, core);
  rect(c, x - r * 0.34, y - r * 0.95, r * 0.68, 4, '#3a2418');
  rect(c, x - r * 0.34, y + r * 0.8, r * 0.68, 4, '#3a2418');
  line(c, x, y + r * 0.85, x, y + r * 1.45, '#e8b34b', 2);
}
function pine(c, x, y, h, col, snow) {
  rect(c, x - 4, y - h * 0.12, 8, h * 0.14, '#4a3220');
  for (let i = 0; i < 3; i++) {
    const w = h * (0.52 - i * 0.13), top = y - h * (0.32 + i * 0.27);
    poly(c, [[x - w / 2, top + h * 0.34], [x + w / 2, top + h * 0.34], [x, top]], col);
    if (snow) poly(c, [[x - w * 0.2, top + h * 0.15], [x + w * 0.2, top + h * 0.15], [x, top]], 'rgba(240,248,255,0.9)');
  }
}

// ---- Plate I: night market ---------------------------------------------------

function paintNightMarket(c, side) {
  rect(c, 0, 0, PANEL_W, PANEL_H, grad(c, 0, 0, 0, PANEL_H, [[0, '#141b3d'], [0.55, '#2b2350'], [1, '#3d2340']]));
  stars(c, 1101, 70, 190);
  // moon (diff)
  glow(c, 472, 58, 64, 'rgba(255,240,200,0.25)');
  circ(c, 472, 58, 26, '#f7ead0');
  circ(c, 462, 50, 5, '#e3d3ae'); circ(c, 482, 68, 4, '#e3d3ae');
  if (side === 1) circ(c, 488, 48, 23, '#1a2048');
  // rooftops
  poly(c, [[0, 210], [0, 150], [70, 118], [150, 150], [150, 210]], '#1d1838');
  poly(c, [[150, 215], [150, 140], [250, 108], [340, 140], [340, 215]], '#241c42');
  poly(c, [[340, 210], [340, 132], [440, 104], [560, 140], [560, 210]], '#1d1838');
  // windows; one goes dark on side 1 (diff at 392,176)
  const wins = [[46, 168], [96, 186], [196, 162], [262, 184], [306, 156], [392, 176], [452, 160], [508, 184]];
  for (const [x, y] of wins) {
    const dark = side === 1 && x === 392;
    rr(c, x - 11, y - 14, 22, 28, 3, dark ? '#171233' : '#ffd98a');
    if (!dark) glow(c, x, y, 26, 'rgba(255,205,110,0.28)');
    line(c, x, y - 14, x, y + 14, '#2b2350', 2);
  }
  // lantern strings; middle lantern changes colour (diff at 280,116)
  for (const [y0, sag] of [[86, 34], [140, 26]]) {
    curve(c, [[-10, y0], [180, y0 + sag * 2], [380, y0 + sag * 2], [570, y0 - 6]], 'rgba(20,14,34,0.9)', 2.5);
  }
  const stringCols = ['#e84f3d', '#f2a03d', '#e84f3d', '#f2a03d', '#e84f3d'];
  for (let i = 0; i < 5; i++) {
    const x = 70 + i * 105, y = 104 + Math.sin(i / 4 * Math.PI) * 22;
    const col = (side === 1 && i === 2) ? '#2ec4b6' : stringCols[i];
    lantern(c, x, y + (i === 2 ? -10 : 0), 17, col, '#ffe9b8');
  }
  for (let i = 0; i < 4; i++) lantern(c, 118 + i * 112, 168 + Math.sin(i / 3 * Math.PI) * 14, 12, i % 2 ? '#f2a03d' : '#e84f3d', '#ffe9b8');
  // ground
  rect(c, 0, 392, PANEL_W, 78, grad(c, 0, 392, 0, 470, [[0, '#4a2c3a'], [1, '#2e1a28']]));
  const r = rng(77);
  for (let i = 0; i < 26; i++) ell(c, r() * PANEL_W, 404 + r() * 58, 16 + r() * 22, 4.5, 'rgba(255,190,120,0.10)');
  // left stall + sign (diff at 92,202)
  rect(c, 34, 236, 128, 160, '#5a3524');
  poly(c, [[22, 240], [174, 240], [150, 206], [46, 206]], '#8c3b2e');
  for (let i = 0; i < 5; i++) poly(c, [[34 + i * 28, 238], [48 + i * 28, 238], [44 + i * 28, 210], [38 + i * 28, 210]], 'rgba(255,220,170,0.35)');
  rr(c, 62, 172, 60, 60, 8, '#f4e3c2');
  rect(c, 62, 172, 60, 60, 8, 'rgba(0,0,0,0)'); c.strokeStyle = '#8c3b2e'; c.lineWidth = 4; c.strokeRect(64, 174, 56, 56);
  if (side === 0) { c.strokeStyle = '#c73e2c'; c.lineWidth = 7; c.beginPath(); c.arc(92, 202, 15, 0, 7); c.stroke(); }
  else {
    c.fillStyle = '#c73e2c'; c.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? 8 : 19;
      const x = 92 + Math.cos(a) * rad, y = 202 + Math.sin(a) * rad;
      i ? c.lineTo(x, y) : c.moveTo(x, y);
    }
    c.closePath(); c.fill();
  }
  // centre stall, striped awning (diff at 196,258)
  rect(c, 196, 286, 176, 112, '#63402a');
  rect(c, 196, 330, 176, 10, '#7d5233');
  for (let i = 0; i < 8; i++) {
    const col = side === 1 ? (i % 2 ? '#2e7f86' : '#e9f2e4') : (i % 2 ? '#c73e2c' : '#f4e3c2');
    poly(c, [[186 + i * 25, 292], [211 + i * 25, 292], [204 + i * 25, 250], [193 + i * 25, 250]], col);
  }
  // steam pots on the counter
  for (const x of [232, 284, 336]) {
    ell(c, x, 322, 22, 9, '#2c2c34'); rr(c, x - 22, 322, 44, 20, 6, '#45454f');
    curve(c, [[x - 6, 310], [x - 14, 296], [x + 4, 286], [x - 4, 272]], 'rgba(240,240,255,0.55)', 3);
    curve(c, [[x + 8, 310], [x + 16, 298], [x - 2, 288], [x + 6, 274]], 'rgba(240,240,255,0.4)', 3);
  }
  // fruit crate (diff at 128,400)
  rect(c, 78, 398, 100, 44, '#7d5233');
  for (let i = 0; i < 4; i++) line(c, 78, 408 + i * 10, 178, 408 + i * 10, '#5f3d24', 2);
  const fruit = side === 1 ? '#8fce4e' : '#f28c28';
  for (let i = 0; i < 5; i++) { circ(c, 94 + i * 18, 396, 11, fruit); circ(c, 103 + i * 18, 384, 11, fruit); }
  for (let i = 0; i < 5; i++) ell(c, 98 + i * 18, 374, 5, 2.6, '#4e9a3d', -0.6);
  // right stall + paper umbrella (diff at 500,296)
  rect(c, 398, 300, 140, 98, '#54301f');
  poly(c, [[388, 304], [548, 304], [524, 268], [412, 268]], '#6d4a7a');
  line(c, 500, 296, 500, 398, '#3a2418', 4);
  const umb = side === 1 ? '#9b5de5' : '#e84f3d';
  c.fillStyle = umb; c.beginPath(); c.moveTo(438, 300);
  c.quadraticCurveTo(500, 238, 562, 300);
  for (let i = 0; i < 5; i++) c.quadraticCurveTo(550 - i * 25, 288, 537 - i * 25, 300);
  c.closePath(); c.fill();
  for (let i = 0; i < 5; i++) line(c, 500, 262, 450 + i * 25, 298, 'rgba(0,0,0,0.22)', 2);
  circ(c, 500, 258, 5, '#f2c14e');
  // jars on right counter
  for (const [x, col] of [[424, '#2ec4b6'], [456, '#f2a03d'], [488, '#e84f3d']]) {
    rr(c, x - 12, 344, 24, 34, 7, col); rect(c, x - 8, 336, 16, 9, '#3a2418');
  }
  // crates + cat (diff at 452,394)
  rect(c, 398, 398, 62, 44, '#6d4527'); rect(c, 462, 410, 52, 32, '#7d5233');
  line(c, 398, 398, 460, 442, '#54351d', 3); line(c, 460, 398, 398, 442, '#54351d', 3);
  if (side === 0) {
    ell(c, 446, 388, 26, 15, '#23202e'); circ(c, 470, 376, 13, '#23202e');
    poly(c, [[461, 368], [464, 354], [470, 366]], '#23202e');
    poly(c, [[474, 366], [481, 354], [483, 368]], '#23202e');
    curve(c, [[422, 390], [404, 384], [402, 362], [414, 352]], '#23202e', 7);
    circ(c, 466, 375, 2.2, '#ffd98a'); circ(c, 476, 375, 2.2, '#ffd98a');
  }
  // hanging sign lanterns at edges
  lantern(c, 30, 320, 13, '#f2a03d', '#ffe9b8');
  lantern(c, 372, 226, 12, '#e84f3d', '#ffe9b8');
}

// ---- Plate II: harbour ---------------------------------------------------------

function paintHarbor(c, side) {
  rect(c, 0, 0, PANEL_W, PANEL_H, grad(c, 0, 0, 0, 300, [[0, '#7fb2d9'], [0.6, '#c9d9e8'], [1, '#f6d9a8']]));
  // sun + cloud (diff at 438,66)
  glow(c, 438, 74, 90, 'rgba(255,214,140,0.55)');
  circ(c, 438, 74, 30, '#ffdf8e'); circ(c, 438, 74, 24, '#ffeec0');
  const cloud = (x, y, s, col) => {
    ell(c, x, y, 44 * s, 15 * s, col); ell(c, x - 30 * s, y + 5 * s, 30 * s, 11 * s, col);
    ell(c, x + 32 * s, y + 5 * s, 32 * s, 12 * s, col); ell(c, x + 2 * s, y - 10 * s, 28 * s, 13 * s, col);
  };
  cloud(120, 52, 0.9, 'rgba(255,255,255,0.9)');
  cloud(300, 38, 0.7, 'rgba(255,255,255,0.8)');
  if (side === 1) cloud(438, 66, 1.05, 'rgba(244,247,252,0.96)');
  else cloud(520, 120, 0.65, 'rgba(255,255,255,0.75)');
  // gulls; one missing on side 1 (diff at 196,84)
  const gull = (x, y, s) => {
    curve(c, [[x - 16 * s, y], [x - 7 * s, y - 8 * s], [x, y - 2 * s], [x, y - 2 * s]], '#33506b', 2.6);
    curve(c, [[x, y - 2 * s], [x, y - 2 * s], [x + 8 * s, y - 8 * s], [x + 17 * s, y]], '#33506b', 2.6);
  };
  gull(150, 96, 1); gull(238, 66, 0.8); gull(330, 104, 0.9);
  if (side === 0) gull(196, 84, 1.05);
  // distant headland
  poly(c, [[330, 292], [430, 238], [560, 262], [560, 292]], '#6d8aa5');
  poly(c, [[0, 292], [0, 258], [90, 244], [170, 292]], '#7d9ab2');
  // sea
  rect(c, 0, 292, PANEL_W, 178, grad(c, 0, 292, 0, 470, [[0, '#4e86a8'], [1, '#2c5a7c']]));
  const r = rng(4242);
  for (let i = 0; i < 60; i++) {
    const x = r() * PANEL_W, y = 300 + r() * 160, w = 12 + r() * 30;
    line(c, x, y, x + w, y, `rgba(255,240,210,${0.10 + r() * 0.22})`, 2.4);
  }
  // sun glitter path
  for (let i = 0; i < 22; i++) {
    const y = 300 + i * 7.5, w = 14 + i * 2.6;
    line(c, 438 - w / 2 + (r() - 0.5) * 16, y, 438 + w / 2, y, 'rgba(255,220,150,0.5)', 3);
  }
  // lighthouse on rocks; lamp (84,92) and band (84,196) diffs
  poly(c, [[18, 330], [52, 292], [118, 292], [152, 330], [140, 352], [30, 352]], '#5b6672');
  poly(c, [[30, 330], [70, 306], [104, 330]], '#6e7a86');
  const bandCol = side === 1 ? '#2e7f86' : '#c73e2c';
  poly(c, [[58, 292], [110, 292], [102, 118], [66, 118]], '#f2ede2');
  poly(c, [[62, 238], [106, 238], [104, 196], [64, 196]], bandCol);
  poly(c, [[66, 160], [102, 160], [101, 132], [67, 132]], bandCol);
  rect(c, 58, 106, 52, 12, '#33506b');
  rr(c, 66, 76, 36, 32, 4, side === 1 ? '#46586a' : '#ffd98a');
  if (side === 0) glow(c, 84, 92, 52, 'rgba(255,220,140,0.5)');
  poly(c, [[60, 78], [108, 78], [84, 54]], '#c73e2c');
  rr(c, 76, 252, 16, 26, 7, '#33506b');
  // big sailboat; pennant (356,188) and sail stripes (302,262) diffs
  line(c, 322, 176, 322, 352, '#5a3d24', 5);
  poly(c, [[330, 196], [330, 330], [408, 330]], '#f6efdd');
  poly(c, [[314, 206], [314, 330], [238, 330]], '#fdf8ea');
  if (side === 1) {
    c.save(); c.beginPath(); c.moveTo(314, 206); c.lineTo(314, 330); c.lineTo(238, 330); c.closePath(); c.clip();
    for (let i = 0; i < 4; i++) rect(c, 232, 232 + i * 28, 90, 13, '#c73e2c');
    c.restore();
  }
  line(c, 322, 190, 238, 330, 'rgba(51,80,107,0.6)', 1.6);
  line(c, 322, 190, 408, 330, 'rgba(51,80,107,0.6)', 1.6);
  poly(c, [[322, 176], [322, 196], [356, 186]], side === 1 ? '#2ec4b6' : '#e84f3d');
  poly(c, [[226, 338], [420, 338], [392, 372], [254, 372]], '#7a4a2a');
  rect(c, 226, 332, 194, 9, '#96603a');
  circ(c, 300, 352, 7, '#f2ede2'); circ(c, 332, 352, 7, '#f2ede2'); circ(c, 364, 352, 7, '#f2ede2');
  // rowboat; hull colour diff (192,384)
  poly(c, [[128, 378], [258, 378], [238, 404], [148, 404]], side === 1 ? '#2e7f86' : '#b5502f');
  rect(c, 128, 372, 130, 8, '#8a5a34');
  line(c, 196, 374, 236, 348, '#8a5a34', 4); ell(c, 242, 345, 10, 4, '#8a5a34', -0.7);
  rr(c, 168, 356, 26, 18, 3, '#c9a35f');
  // dock foreground
  poly(c, [[0, 470], [0, 424], [210, 424], [252, 470]], '#6d4c2e');
  for (let i = 0; i < 5; i++) line(c, 6 + i * 44, 428, 26 + i * 48, 468, '#543a20', 3);
  rect(c, 18, 392, 10, 38, '#543a20'); rect(c, 168, 392, 10, 38, '#543a20');
  rr(c, 44, 398, 34, 28, 3, '#a9763f'); rr(c, 84, 406, 28, 20, 3, '#96603a');
  curve(c, [[23, 404], [60, 420], [110, 412], [173, 402]], '#c9a35f', 3);
  // buoy; stripe diff (474,372)
  ell(c, 474, 388, 26, 6, 'rgba(255,255,255,0.35)');
  poly(c, [[456, 384], [492, 384], [484, 356], [464, 356]], '#e84f3d');
  if (side === 0) rect(c, 460, 366, 28, 8, '#f6efdd');
  circ(c, 474, 350, 6, '#f2c14e'); line(c, 474, 356, 474, 350, '#33506b', 3);
  // small distant sail
  poly(c, [[492, 292], [492, 258], [516, 292]], 'rgba(246,239,221,0.9)');
  poly(c, [[484, 296], [524, 296], [516, 304], [492, 304]], '#5b6672');
}

// ---- Plate III: glasshouse -----------------------------------------------------

function leaf(c, x, y, len, ang, col) {
  c.save(); c.translate(x, y); c.rotate(ang);
  c.fillStyle = col; c.beginPath();
  c.moveTo(0, 0); c.quadraticCurveTo(len * 0.5, -len * 0.28, len, 0);
  c.quadraticCurveTo(len * 0.5, len * 0.28, 0, 0); c.fill();
  c.restore();
}
function flower(c, x, y, r, petal, core) {
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3;
    ell(c, x + Math.cos(a) * r * 0.72, y + Math.sin(a) * r * 0.72, r * 0.62, r * 0.4, petal, a);
  }
  circ(c, x, y, r * 0.42, core);
}
function pot(c, x, y, w, col = '#b5502f') {
  poly(c, [[x - w / 2, y], [x + w / 2, y], [x + w * 0.36, y + w * 0.78], [x - w * 0.36, y + w * 0.78]], col);
  rect(c, x - w / 2 - 3, y - 9, w + 6, 11, '#96603a');
}

function paintGreenhouse(c, side) {
  rect(c, 0, 0, PANEL_W, PANEL_H, grad(c, 0, 0, 0, PANEL_H, [[0, '#bfe0d8'], [0.55, '#e6efd2'], [1, '#cfe0b4']]));
  // garden beyond the glass
  ell(c, 90, 300, 150, 90, 'rgba(110,170,110,0.5)');
  ell(c, 480, 280, 160, 100, 'rgba(90,160,100,0.45)');
  ell(c, 290, 330, 200, 90, 'rgba(130,185,115,0.4)');
  circ(c, 486, 56, 26, 'rgba(255,236,170,0.95)'); glow(c, 486, 56, 70, 'rgba(255,236,170,0.5)');
  // bird outside the glass (diff at 196,80)
  if (side === 1) {
    ell(c, 196, 84, 17, 11, '#33506b', -0.25); circ(c, 212, 74, 8.5, '#33506b');
    poly(c, [[219, 72], [232, 76], [219, 80]], '#f2a03d');
    poly(c, [[181, 88], [162, 98], [184, 96]], '#2a4258');
    ell(c, 196, 82, 11, 6, '#5b84a8', -0.4); circ(c, 214, 72, 1.8, '#fff');
  }
  // glasshouse frame
  c.strokeStyle = 'rgba(70,110,95,0.85)'; c.lineWidth = 5;
  c.beginPath(); c.moveTo(24, 470); c.lineTo(24, 150); c.quadraticCurveTo(24, 34, 280, 26);
  c.quadraticCurveTo(536, 34, 536, 150); c.lineTo(536, 470); c.stroke();
  c.lineWidth = 3; c.strokeStyle = 'rgba(70,110,95,0.55)';
  for (const x of [110, 196, 282, 368, 454]) line(c, x, x === 282 ? 28 : 62, x, 470, 'rgba(70,110,95,0.55)', 3);
  for (const y of [150, 252, 354]) line(c, 24, y, 536, y, 'rgba(70,110,95,0.45)', 3);
  // light shafts
  poly(c, [[330, 30], [430, 30], [300, 470], [180, 470]], 'rgba(255,250,210,0.16)');
  poly(c, [[470, 60], [530, 120], [430, 470], [360, 470]], 'rgba(255,250,210,0.12)');
  // hanging basket (diff at 282,108): blooms on side 1
  line(c, 282, 30, 252, 96, '#6d4c2e', 2.5); line(c, 282, 30, 312, 96, '#6d4c2e', 2.5);
  const hr = rng(31);
  for (let i = 0; i < 16; i++) leaf(c, 282 + (hr() - 0.5) * 64, 104 + (hr() - 0.5) * 26, 26, hr() * 6.3, i % 2 ? '#4e9a3d' : '#67b34f');
  if (side === 1) for (const [x, y] of [[258, 96], [282, 86], [306, 98], [270, 116], [296, 118]]) flower(c, x, y, 10, '#e86aa8', '#ffd98a');
  poly(c, [[246, 108], [318, 108], [304, 140], [260, 140]], '#8a5a34');
  // butterfly (diff at 432,118)
  if (side === 0) {
    ell(c, 420, 110, 15, 9, '#9b5de5', -0.6); ell(c, 444, 110, 15, 9, '#9b5de5', 0.6);
    ell(c, 422, 126, 11, 7, '#c39bf0', 0.5); ell(c, 442, 126, 11, 7, '#c39bf0', -0.5);
    ell(c, 432, 118, 3.4, 12, '#33244a');
    curve(c, [[432, 108], [426, 98], [420, 94], [416, 92]], '#33244a', 1.8);
    curve(c, [[432, 108], [438, 98], [444, 94], [448, 92]], '#33244a', 1.8);
    circ(c, 418, 108, 3, '#ffd98a'); circ(c, 446, 108, 3, '#ffd98a');
  }
  // thermometer (diff at 508,224)
  rr(c, 499, 168, 18, 112, 9, '#f6efdd'); c.strokeStyle = '#6d4c2e'; c.lineWidth = 2.5;
  c.beginPath(); c.roundRect(499, 168, 18, 112, 9); c.stroke();
  const level = side === 1 ? 238 : 196;
  rect(c, 505, level, 6, 268 - level, '#e84f3d'); circ(c, 508, 268, 9, '#e84f3d');
  for (let i = 0; i < 5; i++) line(c, 512, 182 + i * 18, 517, 182 + i * 18, '#6d4c2e', 1.8);
  // bench
  rect(c, 40, 392, 480, 14, '#8a5a34'); rect(c, 40, 406, 480, 8, '#6d4527');
  rect(c, 64, 414, 14, 56, '#6d4527'); rect(c, 482, 414, 14, 56, '#6d4527');
  rect(c, 0, 448, PANEL_W, 22, '#a8bf8a');
  // great bloom (diff at 150,298)
  pot(c, 150, 352, 74);
  curve(c, [[150, 352], [146, 330], [148, 318], [150, 306]], '#3e7d32', 5);
  leaf(c, 148, 336, 44, 2.7, '#4e9a3d'); leaf(c, 150, 330, 40, 0.5, '#67b34f');
  flower(c, 150, 292, 34, side === 1 ? '#9b5de5' : '#e86aa8', '#ffd98a');
  flower(c, 108, 322, 15, '#f2a03d', '#8c5a1d'); flower(c, 194, 326, 13, '#e84f3d', '#ffd98a');
  // monstera centre
  pot(c, 292, 356, 66, '#2e7f86');
  const mr = rng(97);
  for (let i = 0; i < 9; i++) {
    const a = -2.6 + i * 0.32, x = 292 + Math.cos(a) * 52, y = 316 + Math.sin(a) * 44;
    line(c, 292, 356, x, y, '#3e7d32', 3.4);
    leaf(c, x, y, 40 + mr() * 14, a, i % 2 ? '#3f9142' : '#55a84e');
  }
  // snail on a leaf (diff at 334,352)
  leaf(c, 306, 366, 62, -0.25, '#67b34f');
  if (side === 0) {
    ell(c, 334, 358, 17, 7, '#d9b380');
    circ(c, 330, 346, 12, '#c98a4b'); circ(c, 330, 346, 7.5, '#e0aa66'); circ(c, 330, 346, 3.6, '#c98a4b');
    line(c, 348, 354, 356, 340, '#d9b380', 2.6); line(c, 344, 354, 348, 339, '#d9b380', 2.6);
    circ(c, 356, 339, 2.6, '#6d4c2e'); circ(c, 348, 338, 2.6, '#6d4c2e');
  }
  // cactus (diff at 82,382): flowers on side 1
  pot(c, 82, 404, 48, '#c97b4a');
  rr(c, 68, 322, 28, 86, 14, '#3f9142');
  rr(c, 44, 348, 16, 40, 8, '#3f9142'); rr(c, 44, 348, 34, 15, 7, '#3f9142');
  rr(c, 104, 338, 16, 44, 8, '#3f9142'); rr(c, 86, 368, 34, 15, 7, '#3f9142');
  for (let i = 0; i < 12; i++) circ(c, 74 + (i % 3) * 8, 336 + Math.floor(i / 3) * 18, 1.6, '#e6efc8');
  if (side === 1) flower(c, 82, 314, 13, '#e84f3d', '#ffd98a');
  // fern + small pots right
  pot(c, 404, 360, 56);
  const fr = rng(53);
  for (let i = 0; i < 12; i++) leaf(c, 404, 356, 52 + fr() * 22, -2.9 + i * 0.24, i % 2 ? '#4e9a3d' : '#7cc46a');
  pot(c, 238, 372, 40, '#c97b4a');
  for (let i = 0; i < 7; i++) leaf(c, 238, 368, 30, -2.8 + i * 0.42, '#67b34f');
  // watering can (diff at 454,402)
  const canCol = side === 1 ? '#e86aa8' : '#2e7f86';
  rr(c, 428, 386, 52, 42, 9, canCol);
  poly(c, [[428, 396], [398, 376], [392, 388], [428, 412]], canCol);
  ell(c, 394, 380, 10, 6, canCol, -0.7);
  c.strokeStyle = canCol; c.lineWidth = 6; c.beginPath(); c.arc(454, 384, 20, Math.PI, 0); c.stroke();
  line(c, 480, 394, 496, 380, canCol, 6);
  circ(c, 454, 406, 9, 'rgba(255,255,255,0.35)');
  // seed trays + tools on bench
  rr(c, 486, 374, 40, 18, 3, '#6d4527');
  for (let i = 0; i < 4; i++) leaf(c, 494 + i * 9, 374, 13, -1.9 + i * 0.25, '#7cc46a');
  line(c, 356, 390, 380, 372, '#8a5a34', 5); poly(c, [[380, 372], [392, 362], [386, 378]], '#9aa5ad');
}

// ---- Plate IV: observatory ------------------------------------------------------

function paintObservatory(c, side) {
  rect(c, 0, 0, PANEL_W, PANEL_H, grad(c, 0, 0, 0, PANEL_H, [[0, '#101a38'], [0.5, '#24365e'], [1, '#3d5a7a']]));
  stars(c, 2024, 110, 250);
  // aurora (diff at 286,66): extra ribbon on side 1
  const ribbon = (y, col, amp) => {
    c.fillStyle = col; c.beginPath(); c.moveTo(60, y);
    c.bezierCurveTo(200, y - amp, 330, y + amp, 520, y - amp * 0.6);
    c.lineTo(520, y + 26); c.bezierCurveTo(340, y + amp + 26, 200, y - amp + 26, 60, y + 26);
    c.closePath(); c.fill();
  };
  ribbon(96, 'rgba(80,230,170,0.20)', 34);
  ribbon(122, 'rgba(120,180,255,0.14)', 26);
  if (side === 1) ribbon(56, 'rgba(190,120,255,0.22)', 30);
  // bright star (diff at 78,68)
  if (side === 0) {
    glow(c, 78, 68, 34, 'rgba(255,244,200,0.6)');
    c.fillStyle = '#fff3cf'; c.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4, rad = i % 2 ? 5 : 17;
      const x = 78 + Math.cos(a) * rad, y = 68 + Math.sin(a) * rad;
      i ? c.lineTo(x, y) : c.moveTo(x, y);
    }
    c.closePath(); c.fill();
  }
  circ(c, 512, 52, 17, '#eef3fb'); circ(c, 504, 46, 14, '#16224a');
  // mountains
  poly(c, [[0, 300], [90, 168], [170, 262], [250, 150], [340, 276], [430, 182], [560, 286], [560, 330], [0, 330]], '#5d7ba3');
  poly(c, [[62, 206], [90, 168], [120, 208], [102, 200], [90, 214], [76, 198]], '#eef3fb');
  poly(c, [[216, 192], [250, 150], [286, 194], [264, 184], [250, 200], [234, 182]], '#eef3fb');
  poly(c, [[402, 216], [430, 182], [458, 218], [442, 208], [430, 222], [416, 206]], '#eef3fb');
  // snowfield
  rect(c, 0, 316, PANEL_W, 154, grad(c, 0, 316, 0, 470, [[0, '#dfeaf6'], [1, '#b9cfe4']]));
  const r = rng(808);
  for (let i = 0; i < 40; i++) circ(c, r() * PANEL_W, 330 + r() * 130, 1.6, 'rgba(255,255,255,0.9)');
  ell(c, 120, 452, 150, 22, 'rgba(160,190,220,0.35)');
  ell(c, 450, 438, 160, 26, 'rgba(160,190,220,0.3)');
  // pines; star on the tall pine (diff at 494,330)
  pine(c, 36, 356, 96, '#2c5a4a', true); pine(c, 74, 372, 72, '#356854', true);
  pine(c, 300, 352, 66, '#2c5a4a', true); pine(c, 540, 366, 88, '#2c5a4a', true);
  pine(c, 494, 392, 128, '#2c5a4a', true);
  if (side === 1) {
    glow(c, 494, 268, 26, 'rgba(255,220,130,0.55)');
    c.fillStyle = '#f2c14e'; c.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? 6 : 14;
      const x = 494 + Math.cos(a) * rad, y = 268 + Math.sin(a) * rad;
      i ? c.lineTo(x, y) : c.moveTo(x, y);
    }
    c.closePath(); c.fill();
    for (const [x, y, col] of [[476, 320, '#e84f3d'], [512, 330, '#2ec4b6'], [490, 352, '#f2a03d'], [516, 362, '#e86aa8']]) circ(c, x, y, 5, col);
  }
  // cabin; window (206,304) and chimney smoke (262,232) diffs
  rect(c, 150, 292, 128, 84, '#6d4527');
  for (let i = 0; i < 4; i++) line(c, 150, 312 + i * 18, 278, 312 + i * 18, '#57371e', 3);
  poly(c, [[136, 296], [292, 296], [214, 240]], '#4a3220');
  poly(c, [[150, 284], [278, 284], [214, 240]], '#eef3fb');
  rect(c, 250, 238, 20, 34, '#7a4a3a');
  const puffs = side === 1 ? [[262, 226, 8]] : [[262, 224, 9], [252, 204, 12], [264, 182, 15], [250, 158, 18]];
  for (const [x, y, rad] of puffs) circ(c, x, y, rad, 'rgba(235,242,250,0.75)');
  rr(c, 188, 286, 36, 36, 4, side === 1 ? '#2c3e57' : '#ffd98a');
  if (side === 0) glow(c, 206, 304, 40, 'rgba(255,210,120,0.45)');
  line(c, 206, 286, 206, 322, '#4a3220', 3); line(c, 188, 304, 224, 304, '#4a3220', 3);
  rr(c, 240, 306, 28, 70, 4, '#4a3220'); circ(c, 262, 342, 3, '#f2c14e');
  // observatory; dome slit diff (404,186)
  rect(c, 356, 258, 108, 104, '#8d99a8');
  for (let i = 0; i < 4; i++) line(c, 356, 284 + i * 22, 464, 284 + i * 22, '#75828f', 3);
  c.fillStyle = '#c7d2de'; c.beginPath(); c.arc(410, 258, 58, Math.PI, 0); c.fill();
  c.strokeStyle = '#8d99a8'; c.lineWidth = 3; c.beginPath(); c.arc(410, 258, 58, Math.PI, 0); c.stroke();
  if (side === 0) {
    poly(c, [[392, 258], [428, 258], [440, 196], [404, 196]], '#22314d');
    line(c, 416, 238, 462, 176, '#d9e4ee', 13);
    line(c, 416, 238, 462, 176, '#8d99a8', 5);
    circ(c, 464, 173, 9, '#f2c14e');
  } else {
    poly(c, [[398, 258], [422, 258], [430, 204], [406, 204]], '#aebccb');
    line(c, 410, 204, 410, 258, '#8d99a8', 3);
  }
  rr(c, 396, 306, 28, 56, 12, '#4a5a6e');
  circ(c, 376, 290, 8, '#ffd98a'); glow(c, 376, 290, 24, 'rgba(255,215,140,0.4)');
  // snowman; scarf colour diff (118,386)
  circ(c, 118, 424, 30, '#f4f8fc'); circ(c, 118, 380, 21, '#f8fbfe'); circ(c, 118, 348, 15, '#ffffff');
  poly(c, [[118, 348], [142, 353], [118, 357]], '#f28c28');
  circ(c, 112, 344, 2.4, '#22314d'); circ(c, 124, 344, 2.4, '#22314d');
  circ(c, 118, 378, 3, '#22314d'); circ(c, 118, 392, 3, '#22314d');
  const scarf = side === 1 ? '#2ec4b6' : '#e84f3d';
  rr(c, 100, 358, 36, 10, 5, scarf); rr(c, 126, 364, 11, 30, 5, scarf);
  line(c, 98, 382, 66, 362, '#6d4527', 4); line(c, 76, 368, 68, 352, '#6d4527', 3);
  line(c, 138, 382, 168, 364, '#6d4527', 4);
  // sled (diff at 324,414)
  if (side === 0) {
    curve(c, [[286, 428], [330, 436], [364, 432], [372, 414]], '#8a5a34', 5);
    for (let i = 0; i < 4; i++) rect(c, 292 + i * 18, 404, 13, 20, i % 2 ? '#b5502f' : '#c97b4a');
    rect(c, 288, 400, 80, 7, '#8a5a34');
    curve(c, [[368, 406], [388, 398], [398, 404], [404, 412]], '#c73e2c', 3);
  }
  // lantern path
  for (const [x, y] of [[196, 412], [258, 432], [356, 444]]) {
    line(c, x, y, x, y - 26, '#4a3220', 4); lantern(c, x, y - 34, 9, '#f2a03d', '#ffe9b8');
  }
  // footprints
  const fr = rng(19);
  for (let i = 0; i < 9; i++) ell(c, 210 + i * 16, 398 + Math.sin(i) * 8 + fr() * 4, 6, 3.4, 'rgba(140,170,205,0.55)', 0.4);
}
