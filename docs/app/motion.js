// One set of springs moves everything, so every small movement feels like the same material.
// The CSS curves in ui.css come from the same numbers: quick for presses and icons, flow for things that travel, calm for heights.
const { tween, flow, pop, arrive, rearrange, unfold, fillRing, stilled } = (() => {
const stilled = () => matchMedia('(prefers-reduced-motion: reduce)').matches, TIME = { quick: 300, flow: 460, calm: 420 };
const curve = (name) => getComputedStyle(document.documentElement).getPropertyValue('--' + name).trim() || 'ease-out';
const tween = (n, frames, name = 'flow', more = {}) => { if (stilled() || !n?.isConnected) return null; try { return n.animate(frames, { duration: TIME[name], easing: curve(name), ...more }); } catch { return null; } };
try { for (const [name, syntax, initialValue] of [['--wet', '<number>', '0'], ['--rip', '<percentage>', '0%']]) CSS.registerProperty({ name, syntax, inherits: false, initialValue }); } catch { /* the ripple is left out */ }

// ---------- a highlight that travels ----------
// Each edge is its own spring. The edge in front is tighter, so the shape stretches as it leaves and gathers as it lands.
// Speed is kept when you change your mind half way, and a redraw carries on from where it was.
const flows = new Map(), moving = new Set(); let beat = 0, then = 0;
function tick(now) {
  const dt = Math.min(.032, Math.max(0, now - then) / 1000 || .016); then = now;
  for (const s of moving) {
    if (!s.n.isConnected) { moving.delete(s); continue; } let rest = true;
    for (const [a, b] of [[0, 1], [2, 3]]) { const ahead = s.to[a] + s.to[b] - s.at[a] - s.at[b] > 0 ? b : a;
      for (const i of [a, b]) { const [k, c] = i === ahead ? [430, 33] : [235, 25]; for (let q = 0; q < 4; q++) { s.v[i] += ((s.to[i] - s.at[i]) * k - s.v[i] * c) * dt / 4; s.at[i] += s.v[i] * dt / 4; } if (Math.abs(s.to[i] - s.at[i]) > .15 || Math.abs(s.v[i]) > 3) rest = false; } }
    if (rest) { s.at = [...s.to]; s.v = [0, 0, 0, 0]; moving.delete(s); } paintFlow(s);
  }
  beat = moving.size ? requestAnimationFrame(tick) : 0;
}
// Moving fast, it gets a little thinner.
function paintFlow({ n, at: [l, r, t, b], v }) { const x = Math.min(3, Math.abs(v[2] + v[3]) / 900), y = Math.min(3, Math.abs(v[0] + v[1]) / 900); Object.assign(n.style, { transform: `translate(${(l + x).toFixed(2)}px, ${(t + y).toFixed(2)}px)`, width: Math.max(2, r - l - x * 2).toFixed(2) + 'px', height: Math.max(2, b - t - y * 2).toFixed(2) + 'px' }); }
function flow(box, target, key, kind = '', pad = 0) {
  if (!box || !target) return null; let n = [...box.children].find((x) => x.dataset.flow === key), s = flows.get(key); if (!n) { n = el('i', { className: 'flow ' + kind, 'aria-hidden': 'true' }); n.dataset.flow = key; box.append(n); }
  const x = target.offsetParent === box ? target.offsetLeft : null, a = box.getBoundingClientRect(), b = target.getBoundingClientRect(), left = x ?? b.left - a.left - box.clientLeft + box.scrollLeft, top = x === null ? b.top - a.top - box.clientTop + box.scrollTop : target.offsetTop, w = target.offsetWidth, h = target.offsetHeight; if (!w) return n;
  const to = [left - pad, left + w + pad, top - pad, top + h + pad], fresh = !s || stilled() || s.w !== box.clientWidth; if (fresh) { if (s) moving.delete(s); flows.set(key, s = { at: [...to], v: [0, 0, 0, 0] }); } Object.assign(s, { n, to, w: box.clientWidth }); paintFlow(s);
  if (!fresh) { moving.add(s); if (!beat) { then = performance.now(); beat = requestAnimationFrame(tick); } } return n;
}

// ---------- the pointer ----------
// One soft highlight per list. It follows you from row to row, and fades when you leave.
const LISTS = '.menu:not(.pop) > button, #menu > button, .rowbtn, .row, .act:not(.main)'; let lit = null, count = 0;
function light(n) {
  if (lit?.n === n && lit.glow.isConnected) return; const box = n && (n.matches('.row') ? n.closest('.rows') : n.parentElement); if (lit && (lit.box !== box || !lit.glow.isConnected)) { lit.glow.classList.remove('on'); flows.delete(lit.key); lit = null; } if (!box || stilled() || n.disabled) return;
  const key = (box.dataset.glow ||= 'glow' + ++count), glow = flow(box, n, key, 'glow'); lit = { n, box, glow, key }; glow.classList.add('on');
}
addEventListener('pointerover', (e) => { if (e.pointerType !== 'touch') light(e.target.closest?.(LISTS)); }, { passive: true });
addEventListener('focusin', (e) => { if (e.target.matches?.('.menu:not(.pop) > button')) light(e.target); });
document.documentElement.addEventListener('pointerleave', () => light(null));
{ const set = () => document.documentElement.classList.toggle('fluid', !stilled()); set(); matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', set); }
// Everything gives by about four pixels, large or small, and a ripple starts where you pressed.
addEventListener('pointerdown', (e) => {
  const n = e.target.closest?.('button, .btn, a.row, .roles a, .soc a'); if (!n || n.disabled || e.button) return; const r = n.getBoundingClientRect(); n.style.setProperty('--press', (1 - Math.min(.09, 4 / Math.max(r.width, r.height))).toFixed(4));
  if (stilled() || n.matches('.ring, .theme, .grip, .t, .ways button, .seg button')) return; n.style.setProperty('--px', Math.round(e.clientX - r.left) + 'px'); n.style.setProperty('--py', Math.round(e.clientY - r.top) + 'px'); n.classList.add('wet');
  const a = tween(n, [{ '--rip': '0%', '--wet': 1 }, { '--rip': '120%', '--wet': 0 }], 'flow', { duration: 620, easing: 'cubic-bezier(.2, .7, .3, 1)' }), dry = () => n.classList.remove('wet'); if (a) a.finished.then(dry, dry); else dry();
}, { passive: true });

// ---------- things that arrive, leave and change places ----------
const pop = (n) => tween(n, [{ scale: .5, rotate: '-24deg' }, { scale: 1, rotate: '0deg' }]);
const show1 = (n, more) => tween(n, [{ opacity: 0 }, { opacity: 1 }], 'calm', { duration: 220, easing: 'ease-out', ...more });
// Arrives from the side you are heading to, one just after the other.
function arrive(nodes, x = 0, y = 18) { if (stilled()) return; nodes.filter((n) => n?.nodeType === 1 && !n.hidden && !n.matches('.flow')).slice(0, 9).forEach((n, i) => { const more = { delay: i * 26, fill: 'backwards' }; tween(n, [{ translate: `${x}px ${y}px` }, { translate: '0px 0px' }], 'flow', more); show1(n, more); }); }
// Runs a change, then lets everything glide from its old place to its new one. What was taken away shrinks out.
function rearrange(find, change, keyOf = (n) => n.dataset.id || n.textContent) {
  if (stilled()) return change(); const seen = new Map(); for (const n of find()) if (!seen.has(keyOf(n))) seen.set(keyOf(n), { n, r: n.getBoundingClientRect(), up: n.closest('.preview, .surface') || document.body }); const had = seen.size, out = change();
  for (const n of find()) { const k = keyOf(n), was = seen.get(k), r = n.getBoundingClientRect(); seen.delete(k); if (r.bottom < -200 || r.top > innerHeight + 200) continue;
    if (was) { const dx = was.r.left - r.left, dy = was.r.top - r.top; if (Math.abs(dx) + Math.abs(dy) > 1) tween(n, [{ translate: `${dx}px ${dy}px` }, { translate: '0px 0px' }]); } else if (had) { tween(n, [{ scale: .92 }, { scale: 1 }]); show1(n); } }
  if (seen.size < 7) for (const { n, r, up } of seen.values()) { if (n.isConnected || !r.width || r.bottom < 0 || r.top > innerHeight) continue; const c = n.cloneNode(true); c.inert = true; c.setAttribute('aria-hidden', 'true'); c.classList.add('going'); up.append(c); Object.assign(c.style, { position: 'fixed', left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', margin: 0, zIndex: 3 }); const a = tween(c, [{ opacity: 1, scale: 1 }, { opacity: 0, scale: .92 }], 'calm', { duration: 170, fill: 'forwards' }), end = () => c.remove(); if (a) a.finished.then(end, end); else end(); }
  return out;
}
// Opens or closes any block by its real height.
function unfold(n, open) {
  const h = n.hidden ? 0 : n.offsetHeight; n.getAnimations().forEach((a) => { a.onfinish = null; a.cancel(); }); n.hidden = false; const full = n.offsetHeight; if (stilled()) { n.hidden = !open; return; }
  n.style.overflow = 'clip'; const a = tween(n, [{ height: h + 'px', paddingBlock: h ? '' : '0px', opacity: open ? .2 : 1 }, { height: (open ? full : 0) + 'px', paddingBlock: open ? '' : '0px', opacity: open ? 1 : 0 }].map((f) => (f.paddingBlock || delete f.paddingBlock, f)), 'calm', { fill: 'forwards' }), end = () => { n.style.overflow = ''; n.hidden = !open; a?.cancel(); }; if (a) a.onfinish = end; else end();
}
// The ring fills on the same spring, and the number counts up with it.
function fillRing(lens, from = 0) {
  const b = lens?.querySelector('b'), arc = lens?.querySelector('.arc'), p = parseFloat(lens?.style.getPropertyValue('--p')), text = b?.textContent || ''; if (stilled() || !arc || !p || !/^\d/.test(text)) return; const unit = text.replace(/[\d.]+/, ''), top = parseFloat(text), dots = (text.match(/\.(\d+)/) || ['', ''])[1].length, t0 = performance.now();
  tween(arc, [{ strokeDasharray: `${from} 100` }, { strokeDasharray: `${p} 100` }], 'flow', { duration: 900 });
  const go = (now) => { const t = Math.max(0, now - t0) / 650; if (!b.isConnected) return; if (t >= 1) { b.textContent = text; return; } b.textContent = (top * (from / p + (1 - from / p) * (1 - (1 - t) ** 3))).toFixed(dots) + unit; requestAnimationFrame(go); }; go(t0);
}
return { tween, flow, pop, arrive, rearrange, unfold, fillRing, stilled };
})();
