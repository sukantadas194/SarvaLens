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
  status: ['Conversation Intelligence', { type: 'Genuine or promotional', who: 'Name and company', email: 'Sender email', time: 'Date and time taken' }],
  fit: ['Customer Fit', { score: 'Stars and score out of 10', label: 'Label', breakdown: 'Breakdown', icp: 'Match with your ICP', recommendation: 'Recommendation' }],
  company: ['Company Profile', { companyName: 'Organization', businessType: 'Organization type', industry: 'Industry', coreProducts: 'Products & services', description: 'Organization overview', headquarters: 'Headquarters', address: 'Company address', companySize: 'Company size', dateOfIncorporation: 'Date established', telephone: 'Landline phone', gstin: 'Tax registration ID (GSTIN)', website: 'Official website', confidence: 'Data confidence' }],
  client: ['Client Information', { clientName: 'Contact name', designation: 'Designation', mobile: 'Phone', clientEmail: 'Email address', location: 'Location' }],
  enquiry: ['Enquiry Details', { enquiryFor: 'Enquiry for', match: 'Matching products or services', recommendation: 'Recommended action', conclusion: 'Executive summary' }],
  actions: ['Action buttons', {}],
  enriched: ['Enriched Details', {}],
  openers: ['Good Openers', {}],
  sources: ['Sources', {}],
};
const OUTBOUND = { enquiry: 'What You Could Offer', openers: 'Conversation Openers' };
const OUT_FIELDS = { enquiryFor: 'Possible need', email: 'Email', recommendation: 'Recommended action' };
const defaultLayout = (mode) => ['status', 'fit', 'company', 'client', 'enriched', 'enquiry', ...(mode === 'outbound' ? ['openers', 'actions'] : ['actions', 'openers']), 'sources']
  .map((id) => ({ id, on: true, fields: Object.keys(SECTIONS[id][1]).map((f) => ({ id: f, on: true })) }));
const BUILTIN = { save: 'Save lead', reply: 'Draft reply', whatsapp: 'WhatsApp', refresh: 'Refresh', enrich: 'Enrich contact', email: 'Email', summary: 'Copy summary' };
const defaultButtons = () => Object.keys(BUILTIN).map((id, i) => ({ id, kind: 'builtin', name: '', on: i < 5, slot: i }));
const defaults = () => ({ theme: matchMedia('(prefers-color-scheme: dark)').matches ? 'midnight' : 'globe', colours: {}, look: 4, font: 'Schibsted', size: 14, buttonStyle: 'soft', layout: { inbound: defaultLayout('inbound'), outbound: defaultLayout('outbound') }, buttons: defaultButtons() });
// Adds anything newer versions introduce to a layout or button list you saved earlier.
function upgrade(saved) {
  const ui = { ...defaults(), ...(saved || {}) };
  if (saved && saved.look !== 4) Object.assign(ui, { look: 4, colours: {}, font: 'Schibsted', buttonStyle: 'soft' }); // version 4 has a new design
  for (const mode of ['inbound', 'outbound']) defaultLayout(mode).forEach((s, i) => { if (!ui.layout[mode].some((x) => x.id === s.id)) ui.layout[mode].splice(i, 0, s); });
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
function lens(score) {
  const n = el('div', { className: 'lens', role: 'img', 'aria-label': score == null ? 'Working out the score' : `Score ${score} out of 10` }), ns = 'http://www.w3.org/2000/svg', g = document.createElementNS(ns, 'svg');
  g.setAttribute('viewBox', '0 0 64 64');
  for (const cls of ['rim', 'arc']) { const c = document.createElementNS(ns, 'circle'); for (const [k, v] of Object.entries({ cx: 32, cy: 32, r: 28, pathLength: 100, class: cls })) c.setAttribute(k, v); g.append(c); }
  if (score != null) n.style.setProperty('--p', score * 10); else n.classList.add('wait');
  n.append(g, el('b', {}, score == null ? '' : String(score))); return n;
}
const WORD = { ideal: 'Ideal', close: 'Close', outside: 'Outside', unknown: 'Not known', high: 'High', medium: 'Medium', low: 'Low', none: 'None' };
const MARK = { ideal: 'ideal', high: 'ideal', close: 'close2', medium: 'close2', outside: 'outside', none: 'outside', low: 'outside', unknown: 'unknown' };
const PART = { fit: 'ICP fit', person: 'Position', revenue: 'Revenue', engagement: 'Engagement' };
const FACT_ICON = { companyName: 'org', businessType: 'bank', industry: 'industry', coreProducts: 'product', description: 'about', headquarters: 'hq', address: 'address', companySize: 'people', dateOfIncorporation: 'calendar', telephone: 'phone', gstin: 'tax', website: 'web', confidence: 'gauge' };
const CLIENT_ICON = { clientName: 'user', designation: 'role', mobile: 'mobile', clientEmail: 'email', location: 'pin' };
const ago = (t) => { const d = Math.floor((Date.now() - t) / 864e5); return d < 1 ? 'today' : d === 1 ? 'yesterday' : d < 30 ? `${d} days ago` : new Date(t).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }); };

function drawResult(d, ui, ctx = {}) {
  const mode = d.mode || (d.kind === 'email' ? 'inbound' : 'outbound'), out = mode === 'outbound', cp = d.companyProfile, rs = d.recommendedSolution, fit = d.customerSuitability, loading = ctx.loading;
  const shown = (sec, f) => { const x = ui.layout[mode].find((y) => y.id === sec); return x?.on && x.fields.find((y) => y.id === f)?.on; };
  const label = (sec, f) => (out && OUT_FIELDS[f] && sec === 'enquiry' ? OUT_FIELDS[f] : SECTIONS[sec][1][f]);
  const section = (id, aside, ...kids) => { const n = el('section', { className: 'sec', 'aria-label': (out && OUTBOUND[id]) || SECTIONS[id][0] }, el('h2', {}, icon(id, 18), el('span', {}, (out && OUTBOUND[id]) || SECTIONS[id][0]), aside || ''), ...kids); n.style.setProperty('--c', `var(--${/sources|enriched/.test(id) ? 'accent' : id})`); n.style.setProperty('--ct', `var(--${/sources|enriched/.test(id) ? 'link' : id + '-text'})`); return n; };
  const org = d.companyName || cp?.companyName, person = d.clientName && d.clientName !== org ? d.clientName : '';
  const parts = {
    status: {
      type: () => el('p', { className: 'kind' }, icon(d.kind === 'linkedin' ? 'linkedin' : d.kind === 'website' ? 'web' : 'email', 15), d.promotional === 'YES' ? 'Sales pitch' : !d.promotional ? 'Reading' : out ? 'Prospect' : 'Genuine enquiry'),
      who: () => el('div', { className: 'who' }, avatar(cp?.logo, org || person), el('div', {}, el('h1', {}, person || org || 'Reading this page'), [person && d.designation, person ? org : cp?.industry].filter(Boolean).map((t) => el('p', {}, t)))),
      email: () => null, // shown with a copy button under Client Information
      time: () => d.at && el('p', { className: 'when' }, d.cached ? `Saved ${ago(d.at)}` : new Date(d.at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) + (d.ms ? `, ready in ${(d.ms / 1000).toFixed(1)} s` : '')),
    },
    fit: fit && {
      recommendation: () => el('p', { className: 'say' }, fit.recommendation),
      breakdown: () => el('div', { className: 'bars' }, fit.breakdown.map((b) => { const i = el('i'); i.style.setProperty('--v', 100 * b.value / b.max + '%'); return el('div', {}, el('span', {}, PART[b.name] || b.name), el('b', {}, String(b.value), el('small', {}, ' of ' + b.max)), i); })),
      icp: () => el('ul', { className: 'match' }, (fit.icp || []).map((m) => el('li', { className: 'k-' + (MARK[m.match] || 'unknown'), title: WORD[m.match] || m.match }, icon(MARK[m.match] || 'unknown', 17), el('span', {}, m.name), el('em', {}, WORD[m.match] || m.match)))),
    },
    company: cp && Object.fromEntries(Object.keys(SECTIONS.company[1]).map((f) => [f, () => fact(FACT_ICON[f], label('company', f), f === 'website' ? cp.website && link(cp.website) : cp[f], f === 'gstin' ? cp.gstSource : cp.factSources?.[f], /coreProducts|description|address|companyName|confidence/.test(f))])),
    client: Object.fromEntries(Object.keys(SECTIONS.client[1]).map((f) => [f, () => line(CLIENT_ICON[f], label('client', f), f === 'mobile' ? d[f] && phoneText(d[f]) : d[f], d[f] ? copyBtn(label('client', f), d[f]) : '')])),
    enquiry: rs && {
      enquiryFor: () => d.enquiryFor && el('p', { className: 'say' }, d.enquiryFor),
      match: () => rs.products?.length ? el('div', { className: 'para' }, el('h3', {}, { 'EXACT MATCH': 'You offer exactly this', 'CLOSEST MATCH': 'Your closest match', ALTERNATIVE: 'An alternative you offer' }[rs.matchType] || 'Possible match'), el('ul', { className: 'offerlist' }, rs.products.map((p) => el('li', {}, icon('check', 16), el('div', {}, el('b', {}, p.name), p.details ? el('span', {}, p.details) : '')))), rs.gapAnalysis ? el('p', { className: 'gap' }, icon('warn', 16), rs.gapAnalysis) : '') : el('p', { className: 'gap' }, icon('info', 16), 'Nothing in your company profile matches this.'),
      recommendation: () => rs.recommendation && el('div', { className: 'para' }, el('h3', {}, 'Next step'), el('p', {}, rs.recommendation)),
      conclusion: () => d.conclusion && el('div', { className: 'para' }, el('h3', {}, 'In short'), el('p', {}, d.conclusion)),
    },
  };
  return ui.layout[mode].filter((s) => s.on).flatMap((s) => {
    if (s.id === 'actions') return loading ? [] : [dock(ui, ctx.onAction, d), el('div', { id: ctx.preview ? '' : 'draft' })];
    if (s.id === 'enriched') return d.enrichment ? section('enriched', '', enrichedRows(d.enrichment)) : [];
    if (s.id === 'openers') return d.talkingPoints?.length ? section('openers', '', el('ul', { className: 'openers' }, d.talkingPoints.map((t) => el('li', {}, el('p', {}, t), copyBtn('opener', t))))) : [];
    if (s.id === 'sources') return loading || !d.sources?.length ? [] : section('sources', '', el('ul', { className: 'srcs' }, d.sources.map((x) => el('li', {}, link(x.url, x.title), el('span', {}, new URL(webUrl(x.url) || 'https://-').hostname.replace(/^www\./, ''))))), d.removedFacts?.length ? el('p', { className: 'gap' }, icon('shield', 16), d.removedFacts.length === 1 ? 'One detail was left out because no source backed it up.' : `${d.removedFacts.length} details were left out because no source backed them up.`) : '');
    const have = parts[s.id];
    if (!have) return loading ? section(s.id, '', ghost()) : [];
    const kids = s.fields.filter((f) => f.on && have[f.id]).map((f) => have[f.id]()).filter(Boolean);
    if (s.id === 'status') return el('section', { className: 'head', 'aria-label': 'Lead' }, el('div', {}, kids), shown('fit', 'score') && (fit || loading) ? lens(fit?.score) : '');
    if (!kids.length) return [];
    const grade = s.id === 'fit' && shown('fit', 'label') ? el('span', { className: 'grade g-' + fit.priority }, fit.label) : '';
    return section(s.id, grade, s.id === 'company' ? el('dl', { className: 'facts2' }, kids) : s.id === 'client' ? el('dl', { className: 'lns' }, kids) : kids);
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
function dock(ui, onAction, d) {
  const list = ui.buttons.filter((b) => b.on); if (!list.length) return '';
  return el('section', { className: 'dock', 'aria-label': 'Actions' }, list.map((b, i) => {
    const full = b.name || (b.id === 'reply' && d?.mode === 'outbound' ? 'Draft message' : BUILTIN[b.id]) || 'Button', c = buttonColour(ui, b);
    const n = el('button', { className: 'act' + (i ? '' : ' main'), title: full, 'aria-label': full, onclick: (e) => onAction?.(b, e.currentTarget), disabled: (b.id === 'whatsapp' && d && !d.mobile) || (b.id === 'email' && d && !d.clientEmail) }, icon(ACT_ICON[b.id] || ACT_ICON[b.kind] || 'lightning', i ? 21 : 18), el('span', {}, i ? b.name || (b.id === 'reply' && d?.mode === 'outbound' ? 'Message' : SHORT[b.id]) || full : full));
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
