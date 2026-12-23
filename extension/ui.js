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
  for (const [k, v] of Object.entries({ viewBox: '0 0 256 256', width: size, height: size, fill: 'currentColor', 'aria-hidden': 'true', class: 'i' })) n.setAttribute(k, v);
  p.setAttribute('d', ICONS[name] || ICONS.info); n.append(p); return n;
}
const iconButton = (name, label, onclick, props = {}) => el('button', { type: 'button', className: 'ib', title: label, 'aria-label': label, onclick, ...props }, icon(name, props.size || 17));
const webUrl = (u) => { try { const x = new URL(/^https?:/i.test(u) ? u : 'https://' + u); return /^https?:$/.test(x.protocol) ? x.href : ''; } catch { return ''; } };
const link = (u, label) => webUrl(u) ? el('a', { href: webUrl(u), target: '_blank', rel: 'noreferrer' }, label || u.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')) : u;
function toast(t) { let n = document.getElementById('toast'); if (!n) document.body.append(n = el('div', { id: 'toast', role: 'status' })); n.textContent = t; n.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => n.classList.remove('show'), 2400); }
function download(name, text, type) { const a = el('a', { href: URL.createObjectURL(new Blob([text], { type })), download: name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); }
const copy = (t) => navigator.clipboard.writeText(t).then(() => toast('Copied'), () => toast('Chrome blocked copying'));
// The icon turns into a tick, so you see what was copied.
const copyBtn = (label, text) => { const b = iconButton('copy', 'Copy ' + label.toLowerCase(), () => copy(text).then(() => { b.replaceChildren(icon('check', 16)); b.classList.add('ok'); setTimeout(() => { b.replaceChildren(icon('copy', 16)); b.classList.remove('ok'); }, 1400); })); return b; };

// ---------- colour ----------
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => '#' + rgb(a).map((v, i) => Math.round(v + (rgb(b)[i] - v) * t).toString(16).padStart(2, '0')).join('');
const lum = (h) => { const [r, g, b] = rgb(h).map((v) => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
const inkOn = (bg) => contrast('#0F1C1D', bg) >= contrast('#FFFFFF', bg) ? '#0F1C1D' : '#FFFFFF';
function readable(c, bg, min = 4.5) { const to = inkOn(bg); let out = c; for (let t = .1; contrast(out, bg) < min && t <= 1; t += .1) out = mix(c, to, t); return out; }

const THEMES = {
  globe: { name: 'Marine', bg: '#EDF0F6', card: '#FFFFFF', hero: '#14224A', accent: '#2546C7', brass: '#E9A63C', fit: '#A8650A', company: '#2546C7', client: '#0F7568', enquiry: '#A03355', openers: '#6547AD', buttons: ['#2546C7', '#14224A', '#1B8A4B', '#5B6785', '#A8650A', '#A03355'] },
  midnight: { name: 'Midnight', bg: '#0D111B', card: '#151B29', hero: '#22305C', accent: '#93A9FF', brass: '#F2B95A', fit: '#F2B95A', company: '#93A9FF', client: '#6FD0BC', enquiry: '#F093AE', openers: '#BFA7F5', buttons: ['#93A9FF', '#C5CEEA', '#6FCF97', '#9AA6C4', '#F2B95A', '#F093AE'] },
  marigold: { name: 'Ember', bg: '#F1EDEE', card: '#FFFFFF', hero: '#43141F', accent: '#A92C2C', brass: '#E8A34C', fit: '#A05A0C', company: '#A92C2C', client: '#2B6F62', enquiry: '#8A2F63', openers: '#6A5320', buttons: ['#A92C2C', '#43141F', '#2B7A4B', '#75606A', '#A05A0C', '#8A2F63'] },
  orchid: { name: 'Plum', bg: '#F0EEF5', card: '#FFFFFF', hero: '#2F1B4D', accent: '#6A3BB8', brass: '#EFA7A0', fit: '#A94A4A', company: '#6A3BB8', client: '#1C6F80', enquiry: '#A62C6E', openers: '#4B51B5', buttons: ['#6A3BB8', '#2F1B4D', '#23804F', '#6E6485', '#A94A4A', '#A62C6E'] },
  graphite: { name: 'Graphite', bg: '#131416', card: '#1C1E21', hero: '#2C3035', accent: '#A9D3C0', brass: '#E4C685', fit: '#E4C685', company: '#A6C8E4', client: '#A9D3C0', enquiry: '#E5A3A3', openers: '#C6B8E6', buttons: ['#A9D3C0', '#D5D8DC', '#8FD3A5', '#A3A9B0', '#E4C685', '#E5A3A3'] },
};
const FONTS = { Schibsted: '"Schibsted Grotesk","Segoe UI",system-ui,sans-serif', 'Segoe UI': '"Segoe UI Variable Text","Segoe UI",system-ui,sans-serif', Bahnschrift: 'Bahnschrift,"DIN Alternate",sans-serif', Calibri: 'Calibri,Carlito,sans-serif', Candara: 'Candara,Optima,sans-serif', Verdana: 'Verdana,"DejaVu Sans",sans-serif', 'Trebuchet MS': '"Trebuchet MS",sans-serif', Georgia: 'Georgia,"DejaVu Serif",serif', Cambria: 'Cambria,Caladea,serif' };
const COLOURS = { bg: 'Background', card: 'Sheet', hero: 'Lead header', brass: 'Score', accent: 'Links and main button', fit: 'Customer fit', company: 'Company profile', client: 'Client information', enquiry: 'Enquiry details', openers: 'Good openers' };

// ---------- layout ----------
const SECTIONS = {
  status: ['Conversation Intelligence', { type: 'Genuine or promotional', who: 'Name and company', email: 'Sender email', time: 'Date and time taken', pills: 'Industry, headquarters and size' }],
  fit: ['Customer Fit', { score: 'Score', label: 'Label', recommendation: 'Recommendation', breakdown: 'Fit and interest', icp: 'Match with your ICP' }],
  company: ['Company Profile', { companyName: 'Full name', businessType: 'Type', industry: 'Industry', coreProducts: 'Products and services', description: 'Overview', headquarters: 'Headquarters', companySize: 'Employees', gstin: 'GSTIN or tax number', dateOfIncorporation: 'Established', telephone: 'Phone', address: 'Address', website: 'Website', social: 'Social profiles', confidence: 'Data confidence' }],
  client: ['Client Information', { clientName: 'Contact name', designation: 'Designation', mobile: 'Phone', clientEmail: 'Email address', linkedin: 'LinkedIn', location: 'Location' }],
  enquiry: ['Enquiry Details', { enquiryFor: 'Enquiry for', match: 'Matching products or services', recommendation: 'Recommended action', conclusion: 'Executive summary' }],
  actions: ['Action buttons', {}],
  enriched: ['Enriched Details', {}],
  openers: ['Good Openers', {}],
  sources: ['All sources', {}],
};
const OUTBOUND = { client: 'Personas', enquiry: 'What You Could Offer', openers: 'Conversation Openers' };
const OUT_FIELDS = { enquiryFor: 'Likely need', match: 'What we found, and what fits', recommendation: 'Next step' };
const FOLDS = (id) => !/status|actions/.test(id); // sections that can be opened and closed
const defaultLayout = (mode) => ['status', 'fit', 'company', 'client', 'enriched', 'enquiry', ...(mode === 'outbound' ? ['openers', 'actions'] : ['actions', 'openers']), 'sources']
  .map((id) => ({ id, on: id !== 'sources', open: true, fields: Object.keys(SECTIONS[id][1]).filter((f) => !(id === 'client' && mode === 'outbound')).map((f) => ({ id: f, on: true })) }));
const BUILTIN = { save: 'Save lead', reply: 'Draft reply', whatsapp: 'WhatsApp', refresh: 'Refresh', enrich: 'Enrich contact', email: 'Email', summary: 'Copy summary' };
const defaultButtons = () => Object.keys(BUILTIN).map((id, i) => ({ id, kind: 'builtin', name: '', on: i < 5, slot: i }));
const defaults = () => ({ theme: matchMedia('(prefers-color-scheme: dark)').matches ? 'midnight' : 'globe', colours: {}, look: 5, font: 'Schibsted', size: 14, buttonStyle: 'soft', layout: { inbound: defaultLayout('inbound'), outbound: defaultLayout('outbound') }, buttons: defaultButtons() });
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

function applyLook(node, ui) {
  const c = { ...(THEMES[ui.theme] || THEMES.globe), ...ui.colours }, dark = inkOn(c.card) === '#FFFFFF', s = node.style, set = (k, v) => s.setProperty('--' + k, v);
  for (const k of Object.keys(COLOURS)) set(k, c[k]);
  const text = dark ? '#E9ECF3' : mix(c.hero, '#0C1020', .55), page = inkOn(c.bg) === '#FFFFFF' ? '#E9ECF3' : text;
  set('ink', readable(text, c.card, 9)); set('mute', readable(mix(text, c.card, .38), c.card, 4.8)); set('line', mix(c.card, text, dark ? .13 : .1)); set('soft', mix(c.card, text, dark ? .07 : .04));
  set('page-ink', page); set('page-mute', readable(mix(page, c.bg, .36), c.bg, 4.8)); set('page-line', mix(c.bg, page, .12));
  set('hero-ink', inkOn(c.hero) === '#FFFFFF' ? '#FFFFFF' : '#0C1020'); set('link', readable(c.accent, c.card)); set('page-link', readable(c.accent, c.bg)); set('accent-ink', inkOn(c.accent)); set('brass-hero', readable(c.brass, c.hero, 3));
  for (const k of ['fit', 'company', 'client', 'enquiry', 'openers']) set(k + '-text', readable(c[k], c.card));
  set('good', readable(dark ? '#6FCF97' : '#177245', c.card)); set('bad', readable(dark ? '#F28B82' : '#B3261E', c.card));
  set('font', FONTS[ui.font] || FONTS.Schibsted); set('size', ui.size + 'px');
  s.colorScheme = dark ? 'dark' : 'light'; node.dataset.buttons = ui.buttonStyle;
}
const buttonColour = (ui, b) => b.colour || (ui.colours.buttons || THEMES[ui.theme].buttons)[(b.slot || 0) % 6];

// ---------- result ----------
const ghost = () => [el('div', { className: 'ghost' }), el('div', { className: 'ghost s' })];
const sr = (t) => el('span', { className: 'sr' }, t);
// A line with an icon in place of its name. The name is still there for screen readers and on hover.
const line = (ic, label, value, ...ends) => value ? el('div', { className: 'ln', title: label }, el('dt', {}, icon(ic, 18), sr(label)), el('dd', {}, value), ...ends) : null;
const fact = (ic, label, value, src, wide) => value ? el('div', { className: 'fact' + (wide ? ' wide' : '') }, el('dt', {}, icon(ic, 15), label), el('dd', {}, value, src ? el('a', { className: 'src', href: webUrl(src), target: '_blank', rel: 'noreferrer', title: 'Open the source', 'aria-label': 'Source for ' + label.toLowerCase() }, icon('open', 13)) : '')) : null;
const phoneText = (p) => /^[6-9]\d{9}$/.test(p) ? p.slice(0, 5) + ' ' + p.slice(5) : p;
function avatar(logo, name) { return logo ? el('span', { className: 'av pic' }, el('img', { src: logo, alt: '' })) : el('span', { className: 'av', 'aria-hidden': 'true' }, (String(name || '').replace(/^(the|mr|ms|mrs|dr)\.?\s+/i, '').match(/[\p{L}\p{N}]/u) || ['?'])[0].toUpperCase()); }
// The score is drawn as the rim of the lens.
function lens(score, wait = score == null) {
  const n = el('div', { className: 'lens', role: 'img', 'aria-label': score == null ? wait ? 'Working out the score' : 'Not enough known for a score' : `Score ${score} out of 10` }), ns = 'http://www.w3.org/2000/svg', g = document.createElementNS(ns, 'svg');
  g.setAttribute('viewBox', '0 0 64 64');
  for (const cls of ['rim', 'arc']) { const c = document.createElementNS(ns, 'circle'); for (const [k, v] of Object.entries({ cx: 32, cy: 32, r: 28, pathLength: 100, class: cls })) c.setAttribute(k, v); g.append(c); }
  if (score != null) n.style.setProperty('--p', score * 10); else n.classList.add(wait ? 'wait' : 'nil');
  n.append(g, el('b', {}, score == null ? wait ? '' : '?' : String(score))); return n;
}
const MARK = { ideal: 'ideal', close: 'close2', outside: 'outside', unknown: 'unknown' };
const FACT_ICON = { companyName: 'org', industry: 'industry', coreProducts: 'product', description: 'about', headquarters: 'hq', address: 'address', companySize: 'people', dateOfIncorporation: 'calendar', telephone: 'phone', gstin: 'tax', website: 'web', confidence: 'gauge' };
const CLIENT_ICON = { clientName: 'user', designation: 'role', mobile: 'mobile', clientEmail: 'email', location: 'pin', linkedin: 'linkedin' };
const SOCIAL_NAME = { linkedin: 'LinkedIn', instagram: 'Instagram', facebook: 'Facebook', x: 'X', youtube: 'YouTube', whatsapp: 'WhatsApp', github: 'GitHub', pinterest: 'Pinterest', threads: 'Threads', tiktok: 'TikTok' };
const ago = (t) => { const d = Math.floor((Date.now() - t) / 864e5); return d < 1 ? 'today' : d === 1 ? 'yesterday' : d < 30 ? `${d} days ago` : new Date(t).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }); };
const siteName = (u) => { try { return new URL(u).hostname.replace(/^(www|in|m)\./, ''); } catch { return ''; } };
// Where a card's facts come from: the names of the sites, in one row.
function sourceRow(urls) { const seen = new Map(); for (const u of urls || []) { const n = webUrl(u || '') && siteName(webUrl(u)); if (n && !seen.has(n)) seen.set(n, webUrl(u)); } return seen.size ? el('div', { className: 'from2' }, icon('sources', 15), sr('Sources'), [...seen].slice(0, 6).map(([n, u]) => el('a', { href: u, target: '_blank', rel: 'noreferrer', title: u }, n))) : ''; }
const socialRow = (s) => { const list = Object.keys(SOCIAL_NAME).map((k) => [k, s?.[k]]).filter(([, u]) => u && webUrl(u)); return list.length ? el('div', { className: 'soc' }, list.map(([k, u]) => el('a', { href: webUrl(u), target: '_blank', rel: 'noreferrer', title: SOCIAL_NAME[k] || k, 'aria-label': SOCIAL_NAME[k] || k }, icon('s_' + k, 19)))) : null; };
const findPeople = (org, title) => 'https://www.linkedin.com/search/results/people/?keywords=' + encodeURIComponent(`${title} ${org}`);
// One person: who they are first, then every way to reach them.
function persona(x, ctx) {
  const ways = [x.email && [['email', 'Email'], x.email], x.phone && [['mobile', 'Phone'], phoneText(x.phone)]].filter(Boolean);
  return el('li', { className: 'per' + (x.main ? ' main' : '') }, el('div', { className: 'pername' }, avatar('', x.name), el('div', {}, el('b', {}, x.name), el('span', {}, x.title || 'Position not found')), x.linkedin ? el('a', { className: 'ib', href: webUrl(x.linkedin), target: '_blank', rel: 'noreferrer', title: 'LinkedIn profile', 'aria-label': `LinkedIn profile of ${x.name}` }, icon('linkedin', 19)) : ''),
    ways.length ? el('dl', {}, ways.map(([[ic, l], v]) => line(ic, l, v, copyBtn(l, v)))) : '', !x.email || !x.phone ? el('button', { className: 'quiet add', onclick: (e) => ctx.onPersona?.(x, e.currentTarget) }, icon('enrich', 16), !x.email && !x.phone ? 'Find email and phone' : x.email ? 'Find phone' : 'Find email') : '');
}

const folds = new Map(); // opened or closed by hand, until the panel is closed
function drawResult(d, ui, ctx = {}) {
  const mode = d.mode || (d.kind === 'email' ? 'inbound' : 'outbound'), out = mode === 'outbound', cp = d.companyProfile, rs = d.recommendedSolution, fit = d.customerSuitability, loading = ctx.loading, chances = d.assess?.chances || [];
  const shown = (sec, f) => { const x = ui.layout[mode].find((y) => y.id === sec); return x?.on && x.fields.find((y) => y.id === f)?.on; };
  const label = (sec, f) => (out && OUT_FIELDS[f] && sec === 'enquiry' ? OUT_FIELDS[f] : SECTIONS[sec][1][f]), titleOf = (id) => (out && OUTBOUND[id]) || SECTIONS[id][0];
  const section = (id, aside, ...kids) => {
    const at = mode + id, start = ui.layout[mode].find((x) => x.id === id)?.open !== false, isOpen = () => ctx.preview ? start : folds.get(at) ?? start, body = el('div', { className: 'secbody', id: 'sec-' + (ctx.preview ? 'p-' : '') + id }, ...kids), n = el('section', { className: 'sec', 'aria-label': titleOf(id) });
    const b = el('button', { className: 'sechead', type: 'button', onclick: () => { const now = n.classList.toggle('shut'); body.hidden = now; b.setAttribute('aria-expanded', String(!now)); if (!ctx.preview) folds.set(at, !now); } }, icon(id === 'client' && out ? 'personas' : id, 18), el('span', {}, titleOf(id)), aside || '', icon('caret', 15));
    body.hidden = !isOpen(); n.classList.toggle('shut', !isOpen()); b.setAttribute('aria-expanded', String(isOpen())); n.append(el('h2', {}, b), body);
    n.style.setProperty('--c', `var(--${/sources|enriched/.test(id) ? 'accent' : id})`); n.style.setProperty('--ct', `var(--${/sources|enriched/.test(id) ? 'link' : id + '-text'})`); return n;
  };
  const org = cp?.companyName || d.companyName, person = d.clientName && d.clientName !== org ? d.clientName : '', spam = d.promotional === 'YES';
  // These are always listed, so you can see what couldn't be found.
  const fact2 = (f, ic, name, value, src, wide, find) => value ? fact(ic, name, value, src, wide) : loading ? null : el('div', { className: 'fact none' + (wide ? ' wide' : '') }, el('dt', {}, icon(ic, 15), name), el('dd', {}, 'Not found', find ? el('a', { className: 'src', href: find, target: '_blank', rel: 'noreferrer', title: 'Look it up in the official register', 'aria-label': 'Look up the ' + name }, icon('search', 13)) : ''));
  const CORE = /companyName|businessType|industry|coreProducts|headquarters|companySize|gstin/;
  const companyFact = (f) => { const ic = f === 'businessType' ? cp.kindIcon || 'org' : f === 'companyName' ? cp.kindIcon || 'org' : FACT_ICON[f], name = f === 'gstin' ? cp.taxName || 'Tax number' : label('company', f), v = f === 'website' ? cp.website && link(cp.website) : cp[f], src = f === 'gstin' ? cp.gstSource : '', wide = /coreProducts|description|address|companyName|confidence|gstin/.test(f);
    if (f === 'social') { const row = socialRow(cp.social); return row && el('div', { className: 'fact wide' }, el('dt', {}, icon('share', 15), label('company', f)), el('dd', {}, row)); }
    return CORE.test(f) ? fact2(f, ic, name, v, src, wide, f === 'gstin' ? cp.taxLook : '') : fact(ic, name, v, src, wide); };
  const parts = {
    status: {
      type: () => el('p', { className: 'kind' }, icon(d.kind === 'linkedin' ? 'linkedin' : d.kind === 'website' ? 'web' : 'email', 15), !d.promotional ? 'Reading' : out ? 'Prospect' : d.cached ? 'Email, looked at ' + ago(d.at) : 'Email'),
      who: () => el('div', { className: 'who' }, avatar(cp?.logo, org || person), el('div', {}, el('h1', {}, person || org || 'Reading this page'), [person && d.designation, person ? org : cp?.businessType].filter(Boolean).map((t) => el('p', {}, t)))),
      email: () => null, pills: () => null,
      time: () => out && d.at && el('p', { className: 'when' }, d.cached ? `Saved ${ago(d.at)}` : new Date(d.at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) + (d.ms ? `, ready in ${(d.ms / 1000).toFixed(1)} s` : '')),
    },
    fit: fit && {
      recommendation: () => el('p', { className: 'say' }, fit.recommendation),
      breakdown: () => (fit.fit ?? fit.interest) != null && el('div', { className: 'bars' }, [['Fit with your ICP', fit.fit], ['Interest in buying', fit.interest]].filter(([, v]) => v != null).map(([n, v]) => { const i = el('i'); i.style.setProperty('--v', v * 10 + '%'); return el('div', {}, el('span', {}, n), el('b', {}, String(v), el('small', {}, ' of 10')), i); })),
      icp: () => el('div', {}, el('ul', { className: 'match' }, (fit.factors || []).map((m) => el('li', { className: 'k-' + (MARK[m.match] || 'unknown') }, icon(MARK[m.match] || 'unknown', 17), el('div', {}, el('span', {}, m.name, m.weight === 'must' ? el('i', { title: 'Your ICP says this must match' }, 'Must') : ''), el('small', {}, m.why || { ideal: 'Matches', close: 'Close', outside: 'Outside', unknown: 'Not found yet' }[m.match]))))), fit.of ? el('p', { className: 'gap' }, icon('scale', 16), `${fit.known} of ${fit.of} checked. What isn’t known counts neither for nor against.`) : ''),
    },
    company: cp && Object.fromEntries(Object.keys(SECTIONS.company[1]).map((f) => [f, () => companyFact(f)])),
    client: Object.fromEntries(Object.keys(SECTIONS.client[1]).map((f) => [f, () => f === 'linkedin' ? d.clientLinkedin && line('linkedin', 'LinkedIn', link(d.clientLinkedin, 'LinkedIn profile'), copyBtn('LinkedIn link', d.clientLinkedin)) : line(CLIENT_ICON[f], label('client', f), f === 'mobile' ? d[f] && phoneText(d[f]) : d[f], d[f] ? copyBtn(label('client', f), d[f]) : '')])),
    enquiry: rs && {
      enquiryFor: () => d.enquiryFor && el('p', { className: 'say' }, d.enquiryFor),
      match: () => out && chances.length ? el('ul', { className: 'chances' }, chances.map((c) => el('li', {}, el('p', {}, c.finding), el('div', {}, icon('check', 16), el('p', {}, el('b', {}, c.offer), c.why ? ' ' + c.why : ''))))) : rs.products?.length ? el('div', { className: 'para' }, el('h3', {}, { 'EXACT MATCH': 'You offer exactly this', 'CLOSEST MATCH': 'Your closest match', ALTERNATIVE: 'An alternative you offer' }[rs.matchType] || 'Possible match'), el('ul', { className: 'offerlist' }, rs.products.map((p) => el('li', {}, icon('check', 16), el('div', {}, el('b', {}, p.name), p.details ? el('span', {}, p.details) : ''))))) : el('p', { className: 'gap' }, icon('info', 16), out ? 'Nothing public shows a need for what you sell.' : 'Nothing in your company profile matches this.'),
      recommendation: () => rs.recommendation && el('div', { className: 'para' }, el('h3', {}, 'Next step'), el('p', {}, rs.recommendation)),
      conclusion: () => el('div', { className: 'para' }, d.conclusion ? [el('h3', {}, 'In short'), el('p', {}, d.conclusion)] : '', rs.gapAnalysis ? el('p', { className: 'gap' }, icon('warn', 16), rs.gapAnalysis) : ''),
    },
  };
  const cpSources = [...Object.values(cp?.factSources || {}), cp?.gstSource, ...(d.sources || []).map((x) => x.url)];
  const where = { fit: () => ['industry', 'headquarters', 'companySize'].map((f) => cp?.factSources?.[f]).concat(chances[0]?.source, d.sources?.[0]?.url), company: () => cpSources, client: () => out ? [] : [d.clientLinkedin], enquiry: () => chances.map((c) => c.source), openers: () => out ? chances.map((c) => c.source) : [] };
  return ui.layout[mode].filter((s) => s.on).flatMap((s) => {
    if (s.id === 'actions') return loading ? [] : [dock(ui, ctx.onAction, d, ctx.saved), el('div', { id: ctx.preview ? '' : 'draft' })];
    if (s.id === 'enriched') return d.enrichment ? section('enriched', '', enrichedRows(d.enrichment)) : [];
    if (s.id === 'openers') return d.talkingPoints?.length ? section('openers', '', el('ul', { className: 'openers' }, d.talkingPoints.map((t) => el('li', {}, el('p', {}, t), copyBtn('opener', t)))), sourceRow(where.openers())) : [];
    if (s.id === 'sources') return loading || !d.sources?.length ? [] : section('sources', '', el('ul', { className: 'srcs' }, d.sources.map((x) => el('li', {}, link(x.url, x.title), el('span', {}, siteName(webUrl(x.url) || 'https://-'))))));
    if (s.id === 'client' && out) {
      const list = d.personas || []; if (!list.length && loading) return section('client', '', ghost()); if (loading) return section('client', '', el('ul', { className: 'pers' }, list.map((x) => persona(x, ctx))));
      const roles = (ctx.positions || []).filter((t) => !list.some((x) => x.title.toLowerCase().includes(t.toLowerCase()))).slice(0, 4);
      return section('client', '', list.length ? el('ul', { className: 'pers' }, list.map((x) => persona(x, ctx))) : el('p', { className: 'dim' }, 'No names were found in public sources.'), roles.length && org ? el('div', { className: 'para look' }, el('h3', {}, list.length ? 'Also worth finding, on LinkedIn' : 'Who to look for, on LinkedIn'), el('div', { className: 'roles' }, roles.map((t) => el('a', { href: findPeople(org, t), target: '_blank', rel: 'noreferrer' }, icon('search', 13), t)))) : '', el('button', { className: 'quiet add', onclick: (e) => ctx.onPeople?.(e.currentTarget) }, icon('personas', 16), 'Find more people'), cp?.email || cp?.telephone ? el('dl', { className: 'lns general' }, line('email', 'Company email', cp.email, copyBtn('Company email', cp.email)), line('phone', 'Company phone', cp.telephone, copyBtn('Company phone', cp.telephone))) : '', sourceRow(list.map((x) => x.source)));
    }
    const have = parts[s.id];
    if (!have) return loading ? section(s.id, '', ghost()) : [];
    const kids = s.fields.filter((f) => f.on && have[f.id]).map((f) => have[f.id]()).filter(Boolean);
    if (s.id === 'status') {
      const size = cp?.companySize && cp.companySize.replace(/\s*employees?/i, ''), pills = shown('status', 'pills') ? [['industry', 'Industry', cp?.industry], ['hq', 'Headquarters', cp?.headquarters?.split(',').slice(0, 2).join(',')], ['people', 'Employees', size && size + ' people']].filter(([, , v]) => v) : [];
      const head = el('section', { className: 'head', 'aria-label': 'Lead' }, el('div', { className: 'headtop' }, el('div', {}, kids), shown('fit', 'score') && !spam && (fit || loading) ? lens(fit ? fit.score : null, !fit) : ''), pills.length ? el('ul', { className: 'pills' }, pills.map(([ic, l, v]) => el('li', { title: `${l}: ${v}` }, icon(ic, 14), sr(l), el('span', {}, v)))) : loading ? el('ul', { className: 'pills' }, el('li', { className: 'soon' }), el('li', { className: 'soon' })) : '');
      const mail = d.senderEmail || d.clientEmail, facts3 = out || !d.at ? [] : [shown('status', 'type') && d.promotional && el('span', { className: 'verdict ' + (spam ? 'no' : 'yes') }, icon(spam ? 'pitch' : 'genuine', 17), spam ? 'Promotional' : 'Genuine'), shown('status', 'email') && mail && el('span', { className: 'mail3' }, icon('email', 16), el('span', {}, mail), copyBtn('Sender email', mail)), shown('status', 'time') && el('span', { className: 'dim' }, icon('calendar', 15), new Date(d.at).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }), d.ms ? [icon('timer', 15), `${(d.ms / 1000).toFixed(1)} s`] : '')].filter(Boolean);
      return [head, facts3.length ? el('section', { className: 'intel', 'aria-label': 'Conversation Intelligence' }, el('h2', {}, icon('status', 17), 'Conversation Intelligence'), facts3) : ''];
    }
    if (!kids.length) return [];
    const grade = s.id === 'fit' && shown('fit', 'label') ? el('span', { className: 'grade g-' + fit.priority }, fit.label) : '';
    return section(s.id, grade, s.id === 'company' ? el('dl', { className: 'facts2' }, kids) : s.id === 'client' ? el('dl', { className: 'lns' }, kids) : kids, loading ? '' : sourceRow(where[s.id]?.() || []));
  });
}
const RICH = { name: ['user', 'Name'], title: ['role', 'Designation'], email: ['email', 'Email'], phone: ['mobile', 'Phone'], location: ['pin', 'Location'], linkedin: ['linkedin', 'LinkedIn'], company: ['org', 'Company'], website: ['web', 'Website'], industry: ['industry', 'Industry'], size: ['people', 'Employees'], founded: ['calendar', 'Founded'], headquarters: ['hq', 'Headquarters'], revenue: ['money', 'Revenue'], companyPhone: ['phone', 'Company phone'] };
function enrichedRows(e) {
  const rows = Object.keys(RICH).filter((f) => e.data[f]).map((f) => line(RICH[f][0], RICH[f][1], [/linkedin|website/.test(f) ? link(e.data[f]) : e.data[f], el('span', { className: 'from' }, e.from[f])], copyBtn(RICH[f][1], e.data[f])));
  return [rows.length ? el('dl', { className: 'lns' }, rows) : el('p', {}, 'No match in the services you use.'), el('p', { className: 'dim' }, e.tried.map((t) => t.name + ': ' + (t.fields ? `${t.fields} ${t.fields === 1 ? 'detail' : 'details'}${t.cached ? ' (saved)' : ''}` : t.note)).join('. ') + '.')];
}
const ACT_ICON = { save: 'save', reply: 'reply', whatsapp: 'whatsapp', refresh: 'refresh', enrich: 'enrich', email: 'mail', summary: 'summary', ai: 'ai', link: 'link', copy: 'copy' };
const SHORT = { save: 'Save lead', reply: 'Reply', whatsapp: 'WhatsApp', refresh: 'Refresh', enrich: 'Enrich', email: 'Email', summary: 'Copy all' };
// Stays at the bottom of the panel while you read. The first button is the main one.
function dock(ui, onAction, d, saved) {
  const list = ui.buttons.filter((b) => b.on); if (!list.length) return '';
  return el('section', { className: 'dock', 'aria-label': 'Actions' }, list.map((b, i) => {
    const kept = saved && b.id === 'save', full = kept ? 'Saved' : b.name || (b.id === 'reply' && d?.mode === 'outbound' ? 'Draft message' : BUILTIN[b.id]) || 'Button', c = buttonColour(ui, b);
    const n = el('button', { className: 'act' + (i ? '' : ' main') + (kept ? ' done' : ''), title: full, 'aria-label': full, onclick: (e) => onAction?.(b, e.currentTarget), disabled: (b.id === 'whatsapp' && d && !d.mobile) || (b.id === 'email' && d && !d.clientEmail) }, icon(kept ? 'check' : ACT_ICON[b.id] || ACT_ICON[b.kind] || 'lightning', i ? 21 : 18), el('span', {}, i ? (kept && 'Saved') || b.name || (b.id === 'reply' && d?.mode === 'outbound' ? 'Message' : SHORT[b.id]) || full : full));
    n.style.setProperty('--b', c); n.style.setProperty('--bi', inkOn(c)); n.style.setProperty('--bt', readable(c, ui.colours.card || THEMES[ui.theme].card, 3)); return n;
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
  const pick = el('select', { onchange: () => choose() }), how = el('p', {}), get = el('a', { className: 'primary', target: '_blank', rel: 'noreferrer' }), [, pickF] = f('ai', 'AI service', pick);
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
