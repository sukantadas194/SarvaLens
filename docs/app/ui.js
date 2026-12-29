// Shared by the panel and the settings page, so previews always show the real thing.

// Everything from pages and AI is added as text, never as HTML.
function el(tag, props = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) if (v !== undefined && v !== null) k in n ? (n[k] = v) : n.setAttribute(k, v);
  n.append(...kids.flat(3).filter((x) => x !== null && x !== undefined && x !== '' && x !== false));
  return n;
}
function icon(name, size = 16) {
  const ns = 'http://www.w3.org/2000/svg', n = document.createElementNS(ns, 'svg'), p = document.createElementNS(ns, 'path');
  for (const [k, v] of Object.entries({ viewBox: '0 0 256 256', width: size, height: size, fill: 'currentColor', 'aria-hidden': 'true', class: 'i', 'data-i': name })) n.setAttribute(k, v);
  p.setAttribute('d', ICONS[name] || ICONS.info); n.append(p); return n;
}
const iconButton = (name, label, onclick, props = {}) => el('button', { type: 'button', className: 'ib', title: label, 'aria-label': label, onclick, ...props }, icon(name, props.size || 16));
const webUrl = (u) => { try { const x = new URL(/^https?:/i.test(u) ? u : 'https://' + u); return /^https?:$/.test(x.protocol) ? x.href : ''; } catch { return ''; } };
const link = (u, label) => webUrl(u) ? el('a', { href: webUrl(u), target: '_blank', rel: 'noreferrer' }, label || u.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')) : u;
function toast(t, action, run) { let n = document.getElementById('toast'); if (!n) document.body.append(n = el('div', { id: 'toast', role: 'status' })); n.replaceChildren(el('span', {}, t), action ? el('button', { onclick: () => { n.classList.remove('show'); run(); } }, action) : ''); void n.offsetWidth; n.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => n.classList.remove('show'), action ? 7000 : 2400); }
function download(name, text, type) { const a = el('a', { href: URL.createObjectURL(new Blob([text], { type })), download: name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); }
const copy = (t) => navigator.clipboard.writeText(t).then(() => toast('Copied'), () => toast('Chrome blocked copying'));
// The icon turns into a tick, so you see what was copied.
const copyBtn = (label, text) => { const b = iconButton('copy', 'Copy ' + label.toLowerCase(), () => copy(text).then(() => { b.replaceChildren(icon('check', 16)); pop(b.firstChild); b.classList.add('ok'); setTimeout(() => { b.replaceChildren(icon('copy', 16)); pop(b.firstChild); b.classList.remove('ok'); }, 1400); })); return b; };

// ---------- menus ----------
// Opens beside what you pressed. Turns round when there is no room, slides in from an edge, and follows if the page moves.
function place(menu, at, gap = 8, edge = 8) {
  const a = at.getBoundingClientRect(), W = innerWidth, H = innerHeight; menu.style.maxHeight = ''; const w = menu.offsetWidth, full = menu.scrollHeight;
  const below = H - a.bottom - gap - edge, above = a.top - gap - edge, up = full > below && above > below, h = Math.min(full, Math.max(up ? above : below, 80));
  const x = Math.max(edge, Math.min(a.right > W / 2 ? a.right - w : a.left, W - w - edge)), y = up ? a.top - gap - h : a.bottom + gap, mid = a.left + a.width / 2;
  Object.assign(menu.style, { left: x + 'px', top: y + 'px', maxHeight: h + 'px' }); menu.style.setProperty('--ox', Math.max(12, Math.min(mid - x, w - 12)) + 'px'); menu.style.setProperty('--oy', up ? '100%' : '0'); menu.dataset.side = up ? 'top' : 'bottom';
}
let shutMenu = null;
function openMenu(at, items, name) {
  if (shutMenu) { const same = shutMenu.at === at; shutMenu(); if (same) return; }
  const card = items instanceof Node, m = el('div', { className: card ? 'menu pop' : 'menu', role: card ? 'dialog' : 'menu', tabIndex: -1, popover: 'manual', 'aria-label': name || at.getAttribute('aria-label') || at.textContent }), list = () => [...m.querySelectorAll('button:not(:disabled)')];
  if (card) m.append(items); else m.append(...items.filter(Boolean).map((x) => x === '-' ? el('hr') : (() => { const b = el('button', { type: 'button', role: x.on === undefined ? 'menuitem' : 'menuitemradio', tabIndex: -1, className: x.bad ? 'bad' : '', disabled: !!x.off, 'aria-checked': x.on === undefined ? null : String(x.on), onclick: () => { close(true); x.run?.(at); } }, x.icon ? icon(x.icon, 20) : '', el('span', {}, x.label, x.hint ? el('small', {}, x.hint) : ''), x.on ? icon('check', 16) : ''); if (x.tint) b.style.setProperty('--mi', x.tint); return b; })()));
  (at.closest('.preview') || document.body).append(m); m.showPopover(); at.setAttribute('aria-expanded', 'true'); place(m, at); arrive(card ? [...m.firstChild.children] : [...m.children], 0, m.dataset.side === 'top' ? 8 : -8);
  let raf = 0, last = ''; const watch = () => { const r = at.getBoundingClientRect(), now = [r.left, r.top, innerWidth, innerHeight].join(); if (!at.isConnected || r.bottom < 0 || r.top > innerHeight) return close(); if (now !== last) { last = now; place(m, at); } raf = requestAnimationFrame(watch); }; watch();
  const out = (e) => { if (!m.contains(e.target) && !at.contains(e.target)) close(); };
  const keys = (e) => { if (card && e.key !== 'Escape') return; const l = list(), i = l.indexOf(document.activeElement), go = { ArrowDown: i + 1, ArrowUp: i < 0 ? l.length - 1 : i - 1, Home: 0, End: l.length - 1 }[e.key]; if (go !== undefined) { e.preventDefault(); l[(go + l.length) % l.length]?.focus(); } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(true); } else if (e.key === 'Tab') close(true); else if (e.key.length === 1 && /\S/.test(e.key)) l.find((b, n) => n > i && b.textContent.toLowerCase().startsWith(e.key.toLowerCase()))?.focus(); };
  function close(back) { cancelAnimationFrame(raf); removeEventListener('pointerdown', out, true); removeEventListener('keydown', keys, true); m.inert = true; m.classList.add('going'); const bye = tween(m, [{ opacity: 1, scale: 1 }, { opacity: 0, scale: .92 }], 'calm', { duration: 150, fill: 'forwards' }); if (bye) bye.finished.then(() => m.remove(), () => m.remove()); else m.remove(); at.setAttribute('aria-expanded', 'false'); shutMenu = null; if (back) at.focus({ preventScroll: true }); }
  addEventListener('pointerdown', out, true); addEventListener('keydown', keys, true); shutMenu = close; shutMenu.at = at; (card ? m : list()[0])?.focus({ preventScroll: true });
}
const menuButton = (label, items, props = {}) => { const b = iconButton('more', label, () => openMenu(b, typeof items === 'function' ? items() : items), { 'aria-haspopup': 'menu', 'aria-expanded': 'false', size: props.size || 20, ...props }); return b; };

// ---------- colour ----------
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => '#' + rgb(a).map((v, i) => Math.round(v + (rgb(b)[i] - v) * t).toString(16).padStart(2, '0')).join('');
const lum = (h) => { const [r, g, b] = rgb(h).map((v) => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
const inkOn = (bg) => contrast('#0F1C1D', bg) >= contrast('#FFFFFF', bg) ? '#0F1C1D' : '#FFFFFF';
function readable(c, bg, min = 4.5) { const to = inkOn(bg); let out = c; for (let t = .1; contrast(out, bg) < min && t <= 1; t += .1) out = mix(c, to, t); return out; }

const THEMES = {
  globe: { name: 'Marine', bg: '#0F4A7E', card: '#0C2C4C', hero: '#0C2F58', accent: '#86CBFF', brass: '#E9A63C', fit: '#F2BE66', company: '#8FCBFF', client: '#7EDBC5', enquiry: '#F7A8BA', openers: '#C9BBFA', buttons: ['#86CBFF', '#DDEBF7', '#7FD9A4', '#A9C1D6', '#F2BE66', '#F7A8BA'] },
  midnight: { name: 'Midnight', bg: '#0D111B', card: '#151B29', hero: '#22305C', accent: '#93A9FF', brass: '#F2B95A', fit: '#F2B95A', company: '#93A9FF', client: '#6FD0BC', enquiry: '#F093AE', openers: '#BFA7F5', buttons: ['#93A9FF', '#C5CEEA', '#6FCF97', '#9AA6C4', '#F2B95A', '#F093AE'] },
  marigold: { name: 'Ember', bg: '#130D0C', card: '#211814', hero: '#4A2216', accent: '#FFB27A', brass: '#FFB454', fit: '#F2B95A', company: '#FFB27A', client: '#93CDB2', enquiry: '#F3A093', openers: '#DDB9E6', buttons: ['#FFB27A', '#EAD8CC', '#8FD3A5', '#B8A79C', '#F2B95A', '#F3A093'] },
  orchid: { name: 'Plum', bg: '#E4ECC9', card: '#FFFFFF', hero: '#2F1B4D', accent: '#6A3BB8', brass: '#F2B45E', fit: '#AD5A0C', company: '#6A3BB8', client: '#1C6F80', enquiry: '#A62C6E', openers: '#4B51B5', buttons: ['#6A3BB8', '#2F1B4D', '#23804F', '#6E6485', '#AD5A0C', '#A62C6E'] },
  graphite: { name: 'Graphite', bg: '#131416', card: '#1C1E21', hero: '#2C3035', accent: '#A9D3C0', brass: '#E4C685', fit: '#E4C685', company: '#A6C8E4', client: '#A9D3C0', enquiry: '#E5A3A3', openers: '#C6B8E6', buttons: ['#A9D3C0', '#D5D8DC', '#8FD3A5', '#A3A9B0', '#E4C685', '#E5A3A3'] },
};
const FONTS = { Schibsted: '"Schibsted Grotesk","Segoe UI",system-ui,sans-serif', 'Segoe UI': '"Segoe UI Variable Text","Segoe UI",system-ui,sans-serif', Bahnschrift: 'Bahnschrift,"DIN Alternate",sans-serif', Calibri: 'Calibri,Carlito,sans-serif', Candara: 'Candara,Optima,sans-serif', Verdana: 'Verdana,"DejaVu Sans",sans-serif', 'Trebuchet MS': '"Trebuchet MS",sans-serif', Georgia: 'Georgia,"DejaVu Serif",serif', Cambria: 'Cambria,Caladea,serif' };
const COLOURS = { bg: 'Background', card: 'Cards', hero: 'Lead header', brass: 'Score', accent: 'Links and main button', fit: 'Customer Fit', company: 'Company Profile', client: 'Client Information', enquiry: 'Enquiry Details', openers: 'Good Openers' };

// ---------- layout ----------
const SECTIONS = {
  status: ['Conversation Intelligence', { type: 'Genuine or promotional', who: 'Name and company', email: 'Sender email', time: 'Date and time taken', pills: 'Industry, headquarters and size' }],
  fit: ['Customer Fit', { score: 'Score', label: 'Label', recommendation: 'Recommendation', breakdown: 'Fit and interest', icp: 'Match with your ideal customer' }],
  need: ['What They Need', { enquiryFor: 'Enquiry for', match: 'Matching products or services' }],
  company: ['Company Profile', { companyName: 'Full name', businessType: 'Type', industry: 'Industry', coreProducts: 'Products and services', description: 'Overview', headquarters: 'Headquarters', companySize: 'Employees', gstin: 'GSTIN or tax number', dateOfIncorporation: 'Established', telephone: 'Phone', address: 'Address', website: 'Website', social: 'Social profiles', confidence: 'Data confidence' }],
  client: ['Client Information', { clientName: 'Name', designation: 'Position', mobile: 'Phone', clientEmail: 'Email', linkedin: 'LinkedIn', location: 'Location' }],
  enquiry: ['Enquiry Details', { enquiryFor: 'Likely need', match: 'What we found, and what fits', recommendation: 'Next step', conclusion: 'In short' }],
  enriched: ['Enriched Details', {}],
  openers: ['Good Openers', {}],
  sources: ['All Sources', {}],
  actions: ['Action Buttons', {}],
};
const OUTBOUND = { client: 'Personas', enquiry: 'What You Could Offer', openers: 'Conversation Openers' };
const FOLDS = (id) => !/status|actions|fit/.test(id); // sections that can be opened and closed. Customer Fit opens from the score
const defaultLayout = (mode) => ['status', 'fit', ...(mode === 'inbound' ? ['need'] : []), 'company', 'client', 'enriched', 'enquiry', 'openers', 'sources', 'actions']
  .map((id) => ({ id, on: id !== 'sources', open: true, fields: Object.keys(SECTIONS[id][1]).filter((f) => !(id === 'client' && mode === 'outbound') && !(id === 'enquiry' && mode === 'inbound' && /enquiryFor|match/.test(f))).map((f) => ({ id: f, on: true })) }));
const BUILTIN = { save: 'Save lead', reply: 'Draft reply', whatsapp: 'WhatsApp', refresh: 'Refresh', enrich: 'Enrich contact', email: 'Email', summary: 'Copy summary' };
const defaultButtons = () => Object.keys(BUILTIN).map((id, i) => ({ id, kind: 'builtin', name: '', on: i < 5, slot: i }));
const defaults = () => ({ live: true, theme: matchMedia('(prefers-color-scheme: dark)').matches ? 'midnight' : 'globe', colours: {}, look: 5, font: 'Schibsted', size: 14, buttonStyle: 'soft', layout: { inbound: defaultLayout('inbound'), outbound: defaultLayout('outbound') }, buttons: defaultButtons() });
// Adds anything newer versions introduce to a layout or button list you saved earlier.
function upgrade(saved) {
  const ui = { ...defaults(), ...(saved || {}) };
  if (saved && !(saved.look >= 4)) Object.assign(ui, { colours: {}, font: 'Schibsted', buttonStyle: 'soft' }); // version 4 has a new design
  if (saved && saved.look !== 5) { for (const m of ['inbound', 'outbound']) for (const x of ui.layout[m]) if (x.id === 'sources') x.on = false; ui.look = 5; } // sources are now shown on each card
  for (const mode of ['inbound', 'outbound']) defaultLayout(mode).forEach((s, i) => { if (!ui.layout[mode].some((x) => x.id === s.id)) ui.layout[mode].splice(i, 0, s); });
  for (const mode of ['inbound', 'outbound']) for (const s of defaultLayout(mode)) { const mine = ui.layout[mode].find((x) => x.id === s.id); mine.open ??= true; const known = s.fields.map((f) => f.id); mine.fields = [...mine.fields.filter((f) => known.includes(f.id)), ...s.fields.filter((f) => !mine.fields.some((x) => x.id === f.id))]; }
  for (const b of defaultButtons()) if (!ui.buttons.some((x) => x.id === b.id)) ui.buttons.push(b);
  return ui;
}
async function loadUi() { return upgrade((await chrome.storage.local.get('ui')).ui); }
const saveUi = (ui) => chrome.storage.local.set({ ui });

const BRAND = { linkedin: '#0A66C2', instagram: '#E1306C', facebook: '#0866FF', x: '#000000', youtube: '#FF0000', whatsapp: '#25D366', github: '#000000', pinterest: '#E60023', threads: '#000000', tiktok: '#000000', gmail: '#EA4335' }; // the main colour of each site's own icon
function applyLook(node, ui) {
  const c = { ...(THEMES[ui.theme] || THEMES.globe), ...ui.colours }, dark = inkOn(c.card) === '#FFFFFF', s = node.style, set = (k, v) => s.setProperty('--' + k, v);
  for (const k of Object.keys(COLOURS)) set(k, c[k]);
  const text = dark ? '#E9ECF3' : mix(c.hero, '#0C1020', .55), page = inkOn(c.bg) === '#FFFFFF' ? '#E9ECF3' : text;
  const fill = mix(c.card, text, dark ? .16 : .1), pfill = mix(c.bg, page, dark ? .13 : .085), soft = (x, t) => mix(c.card, x, t), seen = SKY[ui.theme] === 'orchard' ? '#C6CEC0' : null, clear = (v, bg, t = 4.5) => { const q = readable(v, bg, t); return seen ? readable(q, seen, t) : q; }; // light glass lets the orchard through, so text is checked against that too
 
  set('ink', clear(text, c.card, 9)); set('fill', fill); set('mute', clear(mix(text, c.card, .34), fill, SKY[ui.theme] ? 5.2 : 4.6)); set('line', mix(c.card, text, dark ? .13 : .1)); set('soft', mix(c.card, text, dark ? .06 : .035)); set('edge', clear(mix(c.card, text, .4), c.card, SKY[ui.theme] ? 3.6 : 3.1));
  set('page-ink', page); set('page-fill', pfill); const sky = SKY[ui.theme], deep = { space: '#54567C', night: '#54567C', sea: '#3A7AA8', fire: '#4C4440', orchard: '#C4CF9E' }[sky] || mix(c.bg, c.accent, .34); set('page-mute', readable(readable(mix(page, c.bg, .3), pfill, 4.6), deep, 4.7)); set('page-line', mix(c.bg, page, .12)); set('shine', dark ? mix(c.card, '#FFFFFF', .2) : '#FFFFFF'); set('shade', dark ? '#000000' : mix(c.hero, '#0C1020', .4));
  set('hero-ink', inkOn(c.hero) === '#FFFFFF' ? '#FFFFFF' : '#0C1020'); set('link', clear(c.accent, fill)); set('page-link', readable(readable(c.accent, pfill), deep, 4.7)); set('accent-ink', inkOn(c.accent)); set('brass-hero', readable(c.brass, c.hero, 3)); for (const [k, v] of [['ring-lo', '#F0554A'], ['ring-mid', ui.colours.brass || '#E9A63C'], ['ring-hi', '#3FC380']]) set(k, readable(v, c.hero, 3.2)); set('brass-soft', soft(c.brass, .16));
  for (const k of ['fit', 'company', 'client', 'enquiry', 'openers']) set(k + '-text', clear(c[k], c.card));
  for (const [k, v] of [['good', dark ? '#6FCF97' : '#177245'], ['bad', dark ? '#F28B82' : '#B3261E'], ['fit', c.fit]]) { const bg = soft(v, .12); set(k + '-soft', bg); set(k === 'fit' ? 'fit-text' : k, clear(v, bg, 4.6)); }
  set('font', FONTS[ui.font] || FONTS.Schibsted); set('size', ui.size + 'px');
  s.colorScheme = dark ? 'dark' : 'light'; node.dataset.buttons = ui.buttonStyle;
  // the brands' own colours, lightened or darkened only as far as it takes to see them
  for (const [k, v] of Object.entries(BRAND)) set('b-' + k, v === '#000000' && dark ? '#FFFFFF' : readable(v, fill, 3.05));
  if (SKY[ui.theme]) node.dataset.sky = SKY[ui.theme]; else delete node.dataset.sky; if (node === document.documentElement) hangSky(ui);
}
const buttonColour = (ui, b) => b.colour || (ui.colours.buttons || THEMES[ui.theme].buttons)[(b.slot || 0) % 6];

// ---------- result ----------
const ghost = () => [el('div', { className: 'ghost' }), el('div', { className: 'ghost s' })];
const sr = (t) => el('span', { className: 'sr' }, t);
// Pressing a row copies it, or opens it when it is a link. Everything else you can do is in its menu.
function row(ic, label, value, { copy: text, href, act, one } = {}) {
  if (!value) return null; const kids = [ic ? icon(ic, 20) : '', el('span', {}, label ? el('small', {}, label) : '', value)];
  const b = href ? el('a', { className: 'row' + (act ? ' lead' : ''), href: webUrl(href), target: '_blank', rel: 'noreferrer', title: 'Open' }, kids, act ? '' : icon('open', 16)) : el('button', { type: 'button', className: 'row', title: one ? 'Copy ' + value : 'Copy', onclick: () => navigator.clipboard.writeText(text || value).then(() => { { b.classList.add('done'); b.lastChild.replaceWith(icon('check', 16)); pop(b.lastChild); setTimeout(() => { b.classList.remove('done'); b.lastChild.replaceWith(icon('copy', 16)); pop(b.lastChild); }, 1400); } toast((label || 'Text') + ' copied'); }, () => toast('Chrome blocked copying')) }, kids, icon('copy', 16));
  const does = act && el('button', { type: 'button', className: 'ib', title: act.label, 'aria-label': act.label, onclick: act.run, style: act.tone ? `color:var(--b-${act.tone})` : '' }, icon(act.icon, act.tone ? 20 : 16));
  return el('div', { className: 'rw' + (one ? ' one' : '') + (one && String(value).length > 26 ? ' long' : '') }, href && act ? [b, does, el('a', { className: 'ib btn', href: webUrl(href), target: '_blank', rel: 'noreferrer', title: 'Open', 'aria-label': `Open ${label}` }, icon('open', 16))] : [b, does || '']);
}
const fact = (label, value, wide) => value ? el('div', { className: 'fact' + (wide ? ' wide' : '') }, el('dt', {}, label), el('dd', {}, value)) : null;
const whatsappTo = (m) => /^\+\d{8,15}$|^[6-9]\d{9}$/.test(m || ''); // only when the country is certain
const phoneText = (p) => /^[6-9]\d{9}$/.test(p) ? p.slice(0, 5) + ' ' + p.slice(5) : p;
function avatar(logo, name) { return logo ? el('span', { className: 'av pic' }, el('img', { src: logo, alt: '' })) : el('span', { className: 'av', 'aria-hidden': 'true' }, (String(name || '').replace(/^(the|mr|ms|mrs|dr)\.?\s+/i, '').match(/[\p{L}\p{N}]/u) || ['?'])[0].toUpperCase()); }
// The score is drawn as the rim of the lens.
// Red below 4, orange from 4, green from 7. The same steps colour the scores in History and Saved.
const band = (n) => n >= 7 ? 'hi' : n >= 4 ? 'mid' : 'lo';
function lens(score, wait = score == null, step = 0) {
  const n = el('div', { className: 'lens', role: 'img', 'aria-label': score == null ? wait ? 'Working out the score' : 'Not enough known for a score' : `Score ${score} out of 10` }), ns = 'http://www.w3.org/2000/svg', g = document.createElementNS(ns, 'svg');
  g.setAttribute('viewBox', '0 0 64 64');
  for (const cls of ['rim', 'arc']) { const c = document.createElementNS(ns, 'circle'); for (const [k, v] of Object.entries({ cx: 32, cy: 32, r: 28, pathLength: 100, class: cls })) c.setAttribute(k, v); g.append(c); }
  if (score != null) { n.style.setProperty('--p', score * 10); n.classList.add(band(score)); } else { n.classList.add(wait ? 'wait' : 'nil'); if (wait && step) n.style.setProperty('--p', step); } // while working, the ring fills with the progress
  n.append(g, el('b', {}, score == null ? wait ? '' : '?' : String(score))); return n;
}
const MARK = { ideal: 'ideal', close: 'close2', outside: 'outside', unknown: 'unknown' };
const SOCIAL_NAME = { linkedin: 'LinkedIn', instagram: 'Instagram', facebook: 'Facebook', x: 'X', youtube: 'YouTube', whatsapp: 'WhatsApp', github: 'GitHub', pinterest: 'Pinterest', threads: 'Threads', tiktok: 'TikTok' };
const ago = (t) => { const d = Math.floor((Date.now() - t) / 864e5); return d < 1 ? 'today' : d === 1 ? 'yesterday' : d < 30 ? `${d} days ago` : new Date(t).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }); };
const siteName = (u) => { try { return new URL(u).hostname.replace(/^(www|in|m)\./, ''); } catch { return ''; } };
// Where a card's facts come from: the names of the sites, in one row.
function sourceRow(urls) { const seen = new Map(); for (const u of urls || []) { const n = webUrl(u || '') && siteName(webUrl(u)); if (n && !seen.has(n)) seen.set(n, webUrl(u)); } return seen.size ? el('div', { className: 'from2' }, el('span', {}, 'From'), [...seen].slice(0, 4).map(([n, u]) => el('a', { href: u, target: '_blank', rel: 'noreferrer', title: u }, n))) : ''; }
const socialRow = (s) => { const list = Object.keys(SOCIAL_NAME).map((k) => [k, s?.[k]]).filter(([, u]) => u && webUrl(u)); return list.length ? el('div', { className: 'soc' }, list.map(([k, u]) => el('a', { href: webUrl(u), target: '_blank', rel: 'noreferrer', title: SOCIAL_NAME[k] || k, 'aria-label': SOCIAL_NAME[k] || k, style: `color:var(--b-${k})` }, icon('s_' + k, 20)))) : null; };
const findPeople = (org, title) => 'https://www.linkedin.com/search/results/people/?keywords=' + encodeURIComponent(`${title} ${org}`);
const goTo = (u) => el('a', { href: u, target: '_blank', rel: 'noreferrer' }).click();
// One person: who they are first, then every way to reach them.
function persona(x, ctx) {
  const need = !x.email && !x.phone ? 'Find email and phone' : !x.phone ? 'Find phone' : !x.email ? 'Find email' : '';
  return el('li', { className: 'per' + (x.main ? ' main' : '') }, Object.assign(avatar('', x.name), { className: 'av round' }), el('div', {}, el('b', {}, x.name), el('p', {}, x.title || 'Position not found'), x.email || x.phone ? el('p', {}, [x.email, x.phone && phoneText(x.phone)].filter(Boolean).join(', ')) : '', need ? el('button', { className: 'quiet', onclick: (e) => ctx.onPersona?.(x, e.currentTarget) }, icon('enrich', 16), need) : ''),
    menuButton('More for ' + x.name, () => [x.linkedin && { icon: 'linkedin', label: 'Open LinkedIn', run: () => goTo(webUrl(x.linkedin)) }, x.email && { icon: 'copy', label: 'Copy email', run: () => copy(x.email) }, x.phone && { icon: 'copy', label: 'Copy phone', run: () => copy(x.phone) }, { icon: 'copy', label: 'Copy name', run: () => copy(x.name) }]));
}
const folds = new Map(); // opened or closed by hand, until the panel is closed
// Something that opens and closes smoothly. What is closed can't be reached by keyboard.
function foldable(n, b, body, open, onToggle) { const w = el('div', { className: 'secwrap' }, el('div', {}, body)), set = (o) => { n.classList.toggle('shut', !o); w.inert = !o; b.setAttribute('aria-expanded', String(o)); }; b.onclick = () => { const o = n.classList.contains('shut'); set(o); onToggle?.(o); }; set(open); n.append(w); return n; }
function drawResult(d, ui, ctx = {}) {
  const mode = d.mode || (d.kind === 'email' ? 'inbound' : 'outbound'), out = mode === 'outbound', cp = d.companyProfile, rs = d.recommendedSolution, fit = d.customerSuitability, loading = ctx.loading, chances = d.assess?.chances || [];
  const shown = ctx.show = (sec, f) => { const x = ui.layout[mode].find((y) => y.id === sec); return x?.on && x.fields.find((y) => y.id === f)?.on; };
  const titleOf = (id) => (out && OUTBOUND[id]) || SECTIONS[id][0], tone = (id) => /sources|enriched/.test(id) ? 'link' : (id === 'need' ? 'enquiry' : id) + '-text';
  const section = (id, aside, ...kids) => {
    const at = mode + id, start = ui.layout[mode].find((x) => x.id === id)?.open !== false, open = ctx.preview ? start : folds.get(at) ?? start, n = el('section', { className: 'sec', 'aria-label': titleOf(id) });
    const b = el('button', { className: 'sechead', type: 'button' }, icon({ need: 'enquiry', enquiry: out ? 'enquiry' : 'summary' }[id] || (id === 'client' && out ? 'personas' : id), 20), el('span', {}, titleOf(id)), aside ? el('small', {}, aside) : '', icon('caret', 16)); n.append(el('h2', {}, b)); n.style.setProperty('--ct', `var(--${tone(id)})`);
    return foldable(n, b, el('div', { className: 'secbody' }, ...kids), open, (o) => { if (!ctx.preview) folds.set(at, o); });
  };
  const org = cp?.companyName || d.companyName, person = d.clientName && d.clientName !== org ? d.clientName : '', spam = d.promotional === 'YES', place2 = cp?.headquarters?.split(',').slice(0, 2).join(','), size = cp?.companySize && cp.companySize.replace(/\s*employees?/i, '');
  const top = shown('status', 'pills') ? { industry: cp?.industry, headquarters: place2, companySize: size } : {};
  const label = (f) => SECTIONS.company[1][f], none = (name, wide, find) => loading ? null : el('div', { className: 'fact none' + (wide ? ' wide' : '') }, el('dt', {}, name), el('dd', {}, 'Not found', find ? el('a', { className: 'quiet btn', href: find, target: '_blank', rel: 'noreferrer', title: 'Look it up in the official register' }, 'Look it up') : ''));
  const companyFact = (f) => {
    if (f === 'social') return fact(label(f), socialRow(cp.social), true); if (f === 'description') return fact(label(f), cp[f], true);
    const name = f === 'gstin' ? cp.taxName || 'Tax number' : label(f), wide = /companyName|coreProducts|address|confidence/.test(f), v = f === 'website' ? cp.website && link(cp.website) : f === 'gstin' && cp.gstin && cp.gstSource ? link(cp.gstSource, cp.gstin) : cp[f];
    return v ? fact(name, v, wide) : /companyName|businessType|industry|coreProducts|headquarters|companySize|gstin/.test(f) ? none(name, wide, f === 'gstin' ? cp.taxLook : '') : null;
  };
  const factor = (m) => el('li', { className: 'k-' + (MARK[m.match] || 'unknown') }, icon(MARK[m.match] || 'unknown', 20), el('div', {}, el('b', {}, m.name), m.weight === 'must' ? el('em', { title: 'Your ideal customer says this must match' }, 'Must match') : '', el('small', {}, m.why || { ideal: 'Matches', close: 'Close', outside: 'Outside', unknown: 'Not found yet' }[m.match])));
  const ask = {
      enquiryFor: () => d.enquiryFor && el('p', { className: 'lede' }, d.enquiryFor),
      match: () => out && chances.length ? el('ul', { className: 'chances' }, chances.map((c) => el('li', {}, el('p', {}, c.finding), el('div', {}, el('p', {}, el('b', {}, c.offer), c.why ? ' ' + c.why : ''), icon('check', 20))))) : rs.products?.length ? el('div', {}, el('h3', {}, { 'EXACT MATCH': 'You offer exactly this', 'CLOSEST MATCH': 'Your closest match', ALTERNATIVE: 'An alternative you offer' }[rs.matchType] || 'Possible match'), el('ul', { className: 'offerlist', style: 'margin-top:8px' }, rs.products.map((p) => el('li', {}, el('div', {}, el('b', {}, p.name), p.details ? el('span', {}, p.details) : ''), icon('check', 20))))) : el('p', { className: 'gap' }, icon('info', 16), out ? 'Nothing public shows a need for what you sell.' : 'Nothing in your company profile matches this.'),
  };
  const parts = {
    fit: fit && {
      breakdown: () => (fit.fit ?? fit.interest) != null && el('div', { className: 'bars' }, [['Fit', fit.fit], ['Interest in buying', fit.interest]].filter(([, v]) => v != null).map(([n, v]) => { const i = el('i'); i.style.setProperty('--v', v * 10 + '%'); return el('div', {}, el('span', {}, n), el('b', {}, String(v)), i); })),
      icp: () => el('ul', { className: 'match' }, (fit.factors || []).map(factor)),
    },
    company: cp && Object.fromEntries(Object.keys(SECTIONS.company[1]).map((f) => [f, () => companyFact(f)])),
    client: {
      clientName: () => row('user', 'Name', person), designation: () => row('role', 'Position', d.designation),
      mobile: () => row('mobile', 'Phone', d.mobile && phoneText(d.mobile), { copy: d.mobile, act: whatsappTo(d.mobile) && { icon: 'whatsapp', tone: 'whatsapp', label: 'Message on WhatsApp', run: () => ctx.onAction?.({ id: 'whatsapp' }) } }), clientEmail: () => row('email', 'Email', d.clientEmail || d.senderEmail, { one: true, act: { icon: 'mail', tone: 'gmail', label: 'Write in Gmail', run: () => ctx.onAction?.({ id: 'email' }) } }),
      linkedin: () => d.clientLinkedin && row('linkedin', 'LinkedIn', 'Open profile', { href: d.clientLinkedin, act: { icon: 'copy', label: 'Copy link', run: () => copy(d.clientLinkedin) } }), location: () => row('pin', 'Location', d.location),
    },
    need: rs && ask,
    enquiry: rs && {
      ...ask,
      recommendation: () => rs.recommendation && el('div', {}, el('h3', {}, 'How to do it'), el('p', {}, rs.recommendation)),
      conclusion: () => [d.conclusion ? el('div', {}, el('h3', {}, 'In short'), el('p', {}, d.conclusion)) : '', rs.gapAnalysis ? el('p', { className: 'gap' }, icon('warn', 16), rs.gapAnalysis) : ''],
    },
  };
  const where = { need: () => [], fit: () => ['industry', 'headquarters', 'companySize'].map((f) => cp?.factSources?.[f]), company: () => [...Object.values(cp?.factSources || {}), cp?.gstSource, ...(d.sources || []).map((x) => x.url)], enquiry: () => chances.map((c) => c.source) };
  const pills = [['industry', 'Industry', top.industry], ['hq', 'Headquarters', top.headquarters], ['people', 'Employees', top.companySize]].filter(([, , v]) => v), stamp = (o) => d.at && new Date(d.at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', ...o }), took = d.ms ? `${(d.ms / 1000).toFixed(1)} s` : '';
  const fitOn = ui.layout[mode].find((x) => x.id === 'fit')?.on;
  // Customer Fit lives in the score: press the ring to open it.
  const fitCard = () => { const f = ui.layout[mode].find((x) => x.id === 'fit').fields.filter((x) => x.on && parts.fit[x.id]).map((x) => parts.fit[x.id]()).filter(Boolean);
    return el('div', { className: 'fitcard' }, el('header', {}, icon('fit', 20), el('h2', {}, titleOf('fit')), fit.label && shown('fit', 'label') ? el('span', { className: 'grade g-' + fit.priority }, fit.label) : ''), fit.recommendation && shown('fit', 'recommendation') ? el('p', {}, fit.recommendation) : '', f, fit.of ? el('p', { className: 'gap' }, icon('scale', 16), `${fit.known} of ${fit.of} checked. What isn’t known counts neither for nor against.`) : '', sourceRow(where.fit())); };
  const ring = () => { const l = lens(fit ? fit.score : null, !fit, ctx.step?.w); if (!fit) return el('div', { className: 'ring' }, l, el('span', {}, 'Scoring'));
    const b = el('button', { type: 'button', className: 'ring', title: 'See the customer fit', 'aria-label': `Customer fit: ${fit.score ?? 'not known'} out of 10, ${fit.label || ''}`, 'aria-haspopup': 'dialog', 'aria-expanded': 'false', onclick: () => openMenu(b, fitCard(), 'Customer Fit') }, l, el('span', {}, fit.label && shown('fit', 'label') ? fit.label : 'Details', icon('caret', 16))); return b; };
  const head = () => el('section', { className: 'head', 'aria-label': 'Lead' }, headSky(ui),
    el('div', { className: 'who' }, shown('status', 'who') ? [avatar(cp?.logo, org || person), el('div', {}, el('p', { className: 'kind' }, icon(d.kind === 'linkedin' ? 'linkedin' : d.kind === 'website' ? 'web' : 'email', 16), el('span', { className: 'step', role: 'status' }, ctx.step?.text || (loading ? 'Reading' : out ? 'Prospect' : { email: 'Email', linkedin: 'LinkedIn', website: 'Website' }[d.kind] || 'Lead')), out && !loading && shown('status', 'time') && d.at ? el('time', { title: took ? 'Ready in ' + took : '' }, stamp()) : ''), el('h1', {}, person || org || 'Reading this page'), [person && d.designation, person ? org : cp?.businessType].filter(Boolean).map((t) => el('p', {}, t)))] : '', fitOn && shown('fit', 'score') && !spam && (fit || loading) ? ring() : ''),
    pills.length ? el('ul', { className: 'pills' }, pills.map(([, l, v]) => el('li', {}, el('small', {}, l), el('span', {}, v)))) : loading ? el('ul', { className: 'pills' }, el('li', { className: 'soon' }), el('li', { className: 'soon' }), el('li', { className: 'soon' })) : '',
    fitOn && !spam && shown('fit', 'recommendation') ? fit?.recommendation ? el('p', { className: 'next' }, el('small', {}, 'Next step'), el('b', {}, fit.recommendation)) : loading ? el('p', { className: 'next' }, el('small', {}, 'Next step'), el('b', {}, 'Coming up')) : '' : '');
  const mail = d.senderEmail || d.clientEmail;
  const intel = () => { const list = out ? [] : [d.promotional && shown('status', 'type') && el('span', { className: 'verdict ' + (spam ? 'no' : 'yes') }, icon(spam ? 'pitch' : 'genuine', 16), spam ? 'Promotional' : 'Genuine'), mail && shown('status', 'email') && el('button', { type: 'button', className: 'mail3', title: 'Copy sender email', onclick: () => copy(mail) }, el('i', {}, icon('email', 16)), el('span', {}, mail), icon('copy', 16)), d.at && shown('status', 'time') && el('p', { className: 'stamp' }, icon('calendar', 16), stamp({ year: 'numeric' }), took ? [icon('timer', 16), took] : '')].filter(Boolean);
    return list.length ? el('section', { className: 'intel' }, el('h2', {}, icon('status', 20), titleOf('status')), list) : ''; };
  const card = (s) => {
    if (s.id === 'fit') return !shown('status', 'who') && !has('status') && fit && !loading ? el('section', { className: 'sec' }, fitCard()) : '';
    if (s.id === 'enriched') return d.enrichment ? section('enriched', '', enrichedRows(d.enrichment)) : '';
    if (s.id === 'openers') return d.talkingPoints?.length ? section('openers', '', el('div', { className: 'rows' }, d.talkingPoints.map((t) => row('', '', t)))) : loading ? section('openers', '', ghost()) : '';
    if (s.id === 'sources') return loading || !d.sources?.length ? '' : section('sources', '', el('ul', { className: 'srcs' }, d.sources.map((x) => el('li', {}, link(x.url, x.title), el('span', {}, siteName(webUrl(x.url) || 'https://-'))))));
    if (s.id === 'client' && out) {
      const list = d.personas || []; if (loading) return section('client', '', list.length ? el('ul', { className: 'pers' }, list.map((x) => persona(x, ctx))) : ghost());
      const roles = (ctx.positions || []).filter((t) => !list.some((x) => x.title.toLowerCase().includes(t.toLowerCase()))).slice(0, 4);
      return section('client', '', list.length ? el('ul', { className: 'pers' }, list.map((x) => persona(x, ctx))) : el('p', { className: 'dim' }, 'No names were found in public sources.'), roles.length && org ? el('div', {}, el('h3', {}, list.length ? 'Also worth finding, on LinkedIn' : 'Who to look for, on LinkedIn'), el('div', { className: 'roles' }, roles.map((t) => el('a', { href: findPeople(org, t), target: '_blank', rel: 'noreferrer' }, icon('search', 16), t)))) : '', el('button', { className: 'quiet', style: 'justify-self:start', onclick: (e) => ctx.onPeople?.(e.currentTarget) }, icon('personas', 16), 'Find more people'), cp?.email || cp?.telephone ? el('div', { className: 'rows' }, row('email', 'Company email', cp.email), row('phone', 'Company phone', cp.telephone)) : '', sourceRow(list.map((x) => x.source)));
    }
    const have = parts[s.id]; if (!have) return loading ? section(s.id, '', ghost()) : '';
    const kids = s.fields.filter((f) => f.on && have[f.id]).map((f) => have[f.id]()).flat().filter(Boolean); if (!kids.length) return loading ? section(s.id, '', ghost()) : '';
    return section(s.id, '', s.id === 'company' ? el('dl', { className: 'facts2' }, kids) : s.id === 'client' ? el('div', { className: 'rows' }, kids) : kids, loading ? '' : sourceRow(where[s.id]?.() || []));
  };
  const lay = ui.layout[mode].filter((s) => s.on), has = (id) => lay.some((s) => s.id === id);
  return [has('status') ? head() : '', el('div', { className: 'cards' }, has('status') ? intel() : '', lay.filter((s) => !/status|actions/.test(s.id)).map(card)), el('div', { id: ctx.preview ? '' : 'draft' }), has('actions') && !loading ? dock(ui, ctx.onAction, d, ctx.saved) : ''];
}
const RICH = { name: ['user', 'Name'], title: ['role', 'Designation'], email: ['email', 'Email'], phone: ['mobile', 'Phone'], location: ['pin', 'Location'], linkedin: ['linkedin', 'LinkedIn'], company: ['org', 'Company'], website: ['web', 'Website'], industry: ['industry', 'Industry'], size: ['people', 'Employees'], founded: ['calendar', 'Founded'], headquarters: ['hq', 'Headquarters'], revenue: ['money', 'Revenue'], companyPhone: ['phone', 'Company phone'] };
function enrichedRows(e) {
  const rows = Object.keys(RICH).filter((f) => e.data[f]).map((f) => row(RICH[f][0], `${RICH[f][1]}, from ${e.from[f]}`, e.data[f], /linkedin|website/.test(f) ? { href: e.data[f] } : {}));
  return [rows.length ? el('div', { className: 'rows' }, rows) : el('p', {}, 'No match in the services you use.'), el('p', { className: 'dim' }, e.tried.map((t) => t.name + ': ' + (t.fields ? `${t.fields} ${t.fields === 1 ? 'detail' : 'details'}${t.cached ? ' (saved)' : ''}` : t.note)).join('. ') + '.')];
}
const ACT_ICON = { save: 'save', reply: 'reply', whatsapp: 'whatsapp', refresh: 'refresh', enrich: 'enrich', email: 'mail', summary: 'summary', ai: 'ai', link: 'link', copy: 'copy' };
const SHORT = { reply: 'Reply', enrich: 'Enrich', summary: 'Copy' };
function dock(ui, onAction, d, saved) {
  const list = ui.buttons.filter((b) => b.on); if (!list.length) return ''; const out = d?.mode === 'outbound', tint = (c) => readable(c, ui.colours.card || THEMES[ui.theme].card, 3);
  return el('section', { className: 'dock', 'aria-label': 'Actions' }, list.map((b, i) => {
    const kept = saved && b.id === 'save', full = kept ? 'Saved' : b.name || (b.id === 'reply' && out ? 'Draft message' : BUILTIN[b.id]) || 'Button', c = buttonColour(ui, b);
    const n = el('button', { className: 'act' + (i ? '' : ' main') + (kept ? ' done' : ''), title: full, 'aria-label': full, onclick: (e) => onAction?.(b, e.currentTarget), disabled: (b.id === 'whatsapp' && d && !whatsappTo(d.mobile)) || (b.id === 'email' && d && !d.clientEmail) }, icon(kept ? 'check' : ACT_ICON[b.id] || ACT_ICON[b.kind] || 'lightning', 20), el('span', {}, i ? kept ? full : b.name || (b.id === 'reply' && out ? 'Message' : SHORT[b.id]) || full : full));
    for (const [k, v] of [['b', c], ['bi', inkOn(c)], ['bt', tint(c)]]) n.style.setProperty('--' + k, v); return n;
  }));
}

// ---------- first run: one key, one email ----------
// Must be the first thing a click does, because Chrome only shows its question right after a click.
const allowSites = () => chrome.permissions.request({ origins: ['https://*/*'] }).catch(() => false);
const pasteBox = (props) => el('textarea', { className: 'secret', rows: 1, spellcheck: false, autocomplete: 'off', ...props });
async function signInForm(box, onDone) {
  const [{ hasKey }, me] = await Promise.all([api('/workspace'), chrome.identity.getProfileUserInfo({ accountStatus: 'ANY' }).catch(() => ({}))]);
  const f = (id, label, i) => { i.id = 'si-' + id; return [i, el('label', { className: 'field' }, el('span', {}, label), i)]; };
  const [key, keyF] = f('key', 'Paste your key', pasteBox({}));
  const [mail, mailF] = f('mail', 'Work email', el('input', { type: 'email', value: me.email || '', autocomplete: 'email', required: true }));
  const [name, nameF] = f('name', 'Your name, to sign messages', el('input', { autocomplete: 'name' }));
  const [site, siteF] = f('site', 'Company website', el('input', { placeholder: 'yourcompany.com' }));
  // Any AI service will do. Known keys are recognised by how they look, whatever is chosen here.
  const pick = el('select', { onchange: () => choose() }), how = el('p', {}), get = el('a', { className: 'btn', target: '_blank', rel: 'noreferrer' }), [, pickF] = f('ai', 'AI service', pick);
  pick.append(...Core.AI.map((a, i) => el('option', { value: a.key }, a.name + (i ? '' : ' (recommended)'))));
  const choose = () => { const a = Core.AI.find((x) => x.key === pick.value); how.textContent = a.how; get.href = a.url; get.textContent = `Get a ${a.name} key`; key.placeholder = 'Paste one key, or several'; }; choose();
  const free = () => { siteF.hidden = !/@(gmail|googlemail|yahoo|ymail|outlook|hotmail|live|icloud|me|proton|protonmail|zoho|rediffmail|aol)\./i.test(mail.value); };
  mail.oninput = free; free();
  const msg = el('p', { className: 'notice', role: 'alert', hidden: true }), go = el('button', { className: 'primary', type: 'submit' }, 'Start');
  const step = (n, title, ...kids) => el('fieldset', {}, el('legend', {}, el('i', { 'aria-hidden': 'true' }, n), title), kids);
  async function run() {
    const allowed = allowSites(); msg.hidden = true; go.disabled = true; box.firstChild.ariaBusy = 'true'; go.textContent = 'Checking';
    try {
      await allowed;
      if (key.value.trim()) { await api('/keys/paste', { text: key.value, chosen: pick.value }); hasKeyNow = (await api('/workspace')).hasKey; if (!hasKeyNow) throw new Error('That key is saved. Now add a key for one of the AI services in the list.'); }
      if (!hasKeyNow) throw new Error('Paste your AI key first.');
      const { workspace } = await api('/workspace/signin', { email: mail.value, name: name.value, website: siteF.hidden ? '' : site.value });
      if (workspace.ready) return onDone(workspace);
      box.replaceChildren(await buildProgress('all', false, onDone));
    } catch (e) { msg.textContent = e.message; msg.hidden = false; go.disabled = false; go.textContent = 'Start'; box.firstChild.ariaBusy = 'false'; }
  }
  let hasKeyNow = hasKey;
  box.replaceChildren(el('form', { className: 'signin', onsubmit: (e) => { e.preventDefault(); run(); } },
    el('img', { src: 'logo.svg', alt: '', width: 52, height: 52 }), el('h1', {}, hasKey ? 'Sign in to SarvāLens' : 'Set up SarvāLens'), hasKey ? '' : el('p', { className: 'under' }, 'Two answers, and the rest happens by itself.'),
    hasKey ? '' : step('1', 'Add your AI key', pickF, how, get, keyF, el('p', { className: 'dim' }, 'One is enough. If you have a .env file, you can paste all of it.')),
    step(hasKey ? '1' : '2', 'Say who you are', el('p', {}, 'Your company profile and ideal customer are prepared for you from this address.'), mailF, siteF, nameF), msg, go,
    el('p', { className: 'dim' }, 'With the panel open, SarvāLens works by itself on emails, LinkedIn profiles and company websites you open, and sends their text to your AI service. You can switch this off with Auto at the top of the panel. Chrome will ask if it may read websites. If you choose Deny, it still works, with less company detail.')));
}
async function buildProgress(what, replace, onDone) {
  const list = el('ul', { className: 'progress' }), wrap = el('div', { className: 'signin' }, el('img', { src: 'logo.svg', alt: '', width: 52, height: 52 }), el('h1', {}, what === 'icp' ? 'Preparing your ICP' : 'Researching your company'), list);
  (async () => {
    let end = null;
    try {
      await stream('/workspace/build', { what, replace }, (e) => {
        list.lastChild?.classList.add('done');
        if (e.stage === 'done') end = e.workspace; else if (e.stage === 'error') throw new Error(e.text); else list.append(el('li', {}, e.text));
      });
      if (!end) throw new Error('The research stopped before it finished.');
      onDone(end);
    } catch (e) { wrap.append(el('p', { className: 'notice', role: 'alert' }, e.message), el('button', { className: 'primary', onclick: async () => onDone((await api('/workspace')).workspace) }, 'Continue')); }
  })();
  return wrap;
}
