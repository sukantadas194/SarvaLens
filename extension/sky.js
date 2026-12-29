// Every theme has a living scene behind the glass. Everything is drawn by code, so there are no pictures to load. These are the shared drawing tools.
const SKY = { midnight: 'space', graphite: 'night', globe: 'sea', marigold: 'fire', orchid: 'orchard' };
const seeded = (a) => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ramp = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
const lattice = (x, y, s) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1274126177) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
function smoke(x, y, s, n = 5) { let v = 0, a = .5; for (let i = 0; i < n; i++) { const X = Math.floor(x), Y = Math.floor(y), u = ramp(0, 1, x - X), w = ramp(0, 1, y - Y), p = lattice(X, Y, s), q = lattice(X, Y + 1, s); v += a * ((p + (lattice(X + 1, Y, s) - p) * u) * (1 - w) + (q + (lattice(X + 1, Y + 1, s) - q) * u) * w); a /= 2; x = x * 2.03 + 17; y = y * 2.03 + 9; s++; } return v; }
// Colour worked out for every point at a quarter of the size, then smoothed up. Clouds have no sharp edges, so nothing is lost.
function wash(g, w, h, at) { const W = Math.max(2, Math.ceil(w / 4)), H = Math.max(2, Math.ceil(h / 4)), c = Object.assign(document.createElement('canvas'), { width: W, height: H }), k = c.getContext('2d'), im = k.createImageData(W, H), o = [0, 0, 0]; for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i += 4) { o[0] = o[1] = o[2] = 0; at(x * 4, y * 4, o); const d = lattice(x, y, 99) - .5; for (let j = 0; j < 3; j++) im.data[i + j] = o[j] + d; im.data[i + 3] = 255; } k.putImageData(im, 0, 0); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, W * 4, H * 4); }
const plus = (o, r, g, b, k) => { o[0] += r * k; o[1] += g * k; o[2] += b * k; };
function glow(g, x, y, r, rgb, a) { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${rgb},${a})`); q.addColorStop(.35, `rgba(${rgb},${a * .32})`); q.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
const TINT = ['255,255,255', '205,219,255', '255,233,205', '183,204,255', '255,214,190'];
function star(g, x, y, r, a, rgb, spikes) { if (r > .8) glow(g, x, y, r * 6, rgb, a * .34); g.fillStyle = `rgba(${rgb},${a})`; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); if (spikes) for (const [dx, dy] of [[1, 0], [0, 1]]) { const L = r * 8, q = g.createLinearGradient(x - dx * L, y - dy * L, x + dx * L, y + dy * L); q.addColorStop(0, `rgba(${rgb},0)`); q.addColorStop(.5, `rgba(${rgb},${a * .7})`); q.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = q; g.fillRect(x - (dx ? L : .3), y - (dy ? L : .3), dx ? L * 2 : .6, dy ? L * 2 : .6); } }
function stars(g, w, h, rnd, per, lo, hi, a, spikes = 0) { const n = Math.round(w * h / per); for (let i = 0; i < n; i++) { const m = rnd() ** 4; star(g, rnd() * w, rnd() * h, lo + (hi - lo) * m, a * (.4 + .6 * rnd()), TINT[rnd() * 5 | 0], m > .72 && rnd() < spikes); } }
function spiral(g, x, y, r, rot, rnd) { g.save(); g.translate(x, y); g.rotate(rot); g.scale(1, .42); glow(g, 0, 0, r, '190,180,255', .3); glow(g, 0, 0, r * .34, '255,232,206', .8); for (let i = 0; i < r * 12; i++) { const t = rnd(), th = t * 5.4 + (i % 2) * Math.PI, R = r * (.1 + t * .85), j = r * .1; g.fillStyle = `rgba(${rnd() < .3 ? '255,205,225' : '196,208,255'},${(1 - t) * .6 + .06})`; g.beginPath(); g.arc(Math.cos(th) * R + (rnd() - .5) * j, Math.sin(th) * R + (rnd() - .5) * j, .5, 0, 7); g.fill(); } g.restore(); }

// ---- the night sky ----
// The real phase of the moon: 0 is new, .5 is full.
const moonPhase = (t = Date.now()) => ((t / 864e5 - 10962.76) / 29.530588853 % 1 + 1) % 1;
function moon(g, x, y, r, p = moonPhase()) {
  p = clamp(p, .06, .94); const lit = (1 - Math.cos(p * 6.283)) / 2; // a new moon can't be seen, so the thinnest crescent stands in
  glow(g, x, y, r * 7, '176,196,240', .1 + .16 * lit); glow(g, x, y, r * 2.6, '226,232,250', .16 + .22 * lit);
  g.strokeStyle = 'rgba(206,218,250,.05)'; g.lineWidth = Math.max(1, r * .12); g.beginPath(); g.arc(x, y, r * 3.3, 0, 7); g.stroke(); // halo
  g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip(); g.fillStyle = '#1D2233'; g.fillRect(x - r, y - r, r * 2, r * 2);
  const c = Math.cos(p * 6.283) * r, way = p < .5 ? 1 : -1; g.beginPath(); g.arc(x, y, r, -Math.PI / 2, Math.PI / 2, way < 0); g.ellipse(x, y, Math.abs(c), r, 0, Math.PI / 2, -Math.PI / 2, way > 0 ? c > 0 : c < 0); g.clip();
  const f = g.createRadialGradient(x + way * r * .4, y - r * .3, 0, x, y, r * 1.2); f.addColorStop(0, '#FBF7EA'); f.addColorStop(1, '#C3C7D3'); g.fillStyle = f; g.fillRect(x - r, y - r, r * 2, r * 2);
  for (const [u, v, s, a] of [[-.3, -.36, .34, .2], [.22, -.3, .24, .2], [.42, .02, .2, .17], [-.5, .06, .28, .17], [-.1, .1, .15, .1]]) { g.fillStyle = `rgba(96,104,130,${a})`; g.beginPath(); g.ellipse(x + u * r, y + v * r, s * r, s * r * .85, .3, 0, 7); g.fill(); } // seas
  if (r > 7) for (const [u, v, s] of [[-.12, .62, .11], [.36, .5, .08], [-.5, .5, .07], [.1, .34, .06], [.62, -.36, .07], [-.02, -.68, .08], [-.68, -.2, .06]]) { g.fillStyle = 'rgba(84,92,118,.42)'; g.beginPath(); g.arc(x + u * r, y + v * r, s * r, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = r * .022; g.beginPath(); g.arc(x + u * r, y + v * r, s * r, .3, 2.6); g.stroke(); } // craters
  g.restore();
}
// The zodiac pattern that stands high in the evening this season, from the real places of its stars: [hours, degrees, brightness].
const ZODIAC = {
  Taurus: { s: [[4.6, 16.5, 1], [5.44, 28.6, .8], [5.63, 21.1, .6], [4.48, 19.2, .5], [4.38, 17.5, .45], [4.33, 15.6, .5], [4.48, 15.9, .5], [4.01, 12.5, .5], [3.41, 9, .5]], l: '1-3-4-5-6-0-2,5-7-8', c: [3.79, 24.1] },
  Leo: { s: [[10.14, 12, 1], [10.12, 16.8, .55], [10.33, 19.8, .8], [10.28, 23.4, .5], [9.88, 26, .5], [9.76, 23.8, .55], [11.24, 20.5, .7], [11.24, 15.4, .55], [11.82, 14.6, .8]], l: '0-1-2-3-4-5,2-6-8-7-0,6-7', c: [9.35, 13] },
  Scorpius: { s: [[16.49, -26.4, 1], [16.35, -25.6, .5], [16.6, -28.2, .5], [16, -22.6, .7], [16.09, -19.8, .6], [15.98, -26.1, .5], [16.84, -34.3, .6], [16.86, -38, .5], [16.91, -42.4, .5], [17.2, -43.2, .5], [17.62, -43, .65], [17.79, -40.1, .5], [17.71, -39, .5], [17.56, -37.1, .8]], l: '4-3-5,3-1-0-2-6-7-8-9-10-11-12-13', c: [17.9, -34.8] },
  Capricornus: { s: [[20.3, -12.5, .7], [20.35, -14.8, .7], [20.77, -25.3, .5], [20.86, -26.9, .5], [21.44, -22.4, .55], [21.78, -16.1, .8], [21.67, -16.7, .55], [21.37, -16.8, .5], [21.1, -17.2, .5]], l: '0-1-2-3-4-5-6-7-8-1', c: [21.67, -23.2] },
};
const zodiac = (m = new Date().getMonth()) => ZODIAC[m > 9 || m < 2 ? 'Taurus' : m < 5 ? 'Leo' : m < 8 ? 'Scorpius' : 'Capricornus'];
function zodiacPlaces(x, y, w) {
  const z = zodiac(), all = [...z.s, z.c], cos = Math.cos(z.s[0][1] / 57.3), X = all.map((s) => -s[0] * 15 * cos), Y = all.map((s) => -s[1]), x0 = Math.min(...X), y0 = Math.min(...Y), k = w / Math.max(Math.max(...X) - x0, Math.max(...Y) - y0), P = all.map((_, i) => [x + (X[i] - x0) * k, y + (Y[i] - y0) * k]), rnd = seeded(8), [cx, cy] = P.pop();
  return { s: z.s.map((s, i) => [...P[i], s[2]]), l: z.l.split(',').map((r) => r.split('-').map(Number)), c: { x: cx, y: cy, mx: P.reduce((a, p) => a + p[0], 0) / P.length, my: P.reduce((a, p) => a + p[1], 0) / P.length, dots: Array.from({ length: 16 }, () => { const a = rnd() * 6.3, d = w * .055 * Math.sqrt(rnd()); return [cx + Math.cos(a) * d, cy + Math.sin(a) * d, .4 + rnd() * .6]; }) } };
}
function ridge(g, w, h, base, tall, seed, fill, rough) { const top = []; for (let x = 0; x <= w + 2; x += 2) top.push(base - tall * (Math.abs(smoke(x / rough, 3.7, seed, 5) * 2 - 1) * -1 + 1) ** 1.6); g.fillStyle = fill; g.beginPath(); g.moveTo(0, h); top.forEach((y, i) => g.lineTo(i * 2, y)); g.lineTo(w + 2, h); g.fill(); return (x) => top[clamp(Math.round(x / 2), 0, top.length - 1)]; }
// b bends it: the top moves most, as a real tree does
function pine(g, x, y, s, b = 0) { const at = (u, v) => g.lineTo(x + u * s + b * s * (1 - v) ** 1.7, y - s + v * s + Math.abs(b) * s * .12 * (1 - v)); g.beginPath(); g.moveTo(x + b * s, y - s + Math.abs(b) * s * .12); for (let i = 1; i <= 4; i++) { at(.065 * i, .23 * i); at(.03 * i, .22 * i); } g.lineTo(x, y + 3); for (let i = 4; i; i--) { at(-.03 * i, .22 * i); at(-.065 * i, .23 * i); } g.fill(); }
function night(g, w, h, o = {}) {
  const rnd = seeded(29), head = o.head, land = head ? h * .3 : clamp(h * .17, 12, 170), hz = h - land * .55, u = Math.max(150, Math.min(w, 560)), mx = o.mx ?? w * .76, my = o.my ?? h * (o.small ? .22 : .655), ax = head ? .22 : .5, slope = head ? -.42 : -1.25;
  ridge(g, w, h, hz + land * .12, land * .95, 7, '#222743', head ? 90 : u * .42); const z = g.createLinearGradient(0, hz - land * .4, 0, h); z.addColorStop(0, 'rgba(92,88,128,0)'); z.addColorStop(1, 'rgba(92,88,128,.3)'); g.fillStyle = z; g.fillRect(0, hz - land * .4, w, h); ridge(g, w, h, hz + land * .3, land * .62, 17, '#151A2E', head ? 60 : u * .3);
  const y = ridge(g, w, h, hz + land * .44, land * .26, 27, '#090C17', head ? 80 : u * .36); g.fillStyle = '#090C17'; for (let x = 0; x < w; x += land * (.05 + rnd() * .12)) if (smoke(x / (land * .9), 9, 37, 2) > .3) { const s = land * (.14 + rnd() * .2); if (o.trees) o.trees.push({ x, y: y(x) + 1, s }); else if (!o.land) pine(g, x, y(x) + 1, s); }
}
const tinySky = (id) => SKY[id] ? el('i', { className: 'tiny t-' + SKY[id] }) : '';
