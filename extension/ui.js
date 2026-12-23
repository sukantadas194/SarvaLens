// Shared by the panel and the settings page, so previews always show the real thing.

// Everything from pages and AI is added as text, never as HTML.
function el(tag, props = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) if (v !== undefined && v !== null) k in n ? (n[k] = v) : n.setAttribute(k, v);
  n.append(...kids.flat(3).filter((x) => x !== null && x !== undefined && x !== '' && x !== false));
  return n;
}
const ICONS = {
  status: 'M4 5h16v11H9l-5 4z', fit: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z', company: 'M5 21V4h9v17M14 9h5v12M3 21h18M8 8h3M8 12h3M8 16h3',
  client: 'M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM4 21c0-4 3.500-6 8-6s8 2 8 6', enquiry: 'M6 3h12v18H6zM9 8h6M9 12h6M9 16h4', openers: 'M4 5h16v11H9l-5 4zM8 9h8M8 12h5',
  sources: 'M10 14l4-4M8 11l-3 3a3.500 3.500 0 0 0 5 5l3-3M16 13l3-3a3.500 3.500 0 0 0-5-5l-3 3', actions: 'M13 3L5 13h6l-1 8 8-11h-6z',
  pin: 'M12 21s7-6.500 7-11.500A7 7 0 0 0 5 9.500C5 14.500 12 21 12 21zM12 7.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5z', gear: 'M12 5.500a6.500 6.500 0 1 0 0 13 6.500 6.500 0 0 0 0-13zM12 9.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5zM12 2.500v3M12 18.500v3M2.500 12h3M18.500 12h3M5.300 5.300l2.100 2.100M16.600 16.600l2.100 2.100M5.300 18.700l2.100-2.100M16.600 7.400l2.100-2.100', usage: 'M4 20V10M10 20V4M16 20v-7M21 20H3', icp: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 1v5M12 18v5M1 12h5M18 12h5',
  layout: 'M4 5h16M4 12h16M4 19h16', data: 'M4 6c0-4 16-4 16 0v12c0 4-16 4-16 0zM4 6c0 4 16 4 16 0M4 12c0 4 16 4 16 0', enriched: 'M12 3l2.500 6.500L21 12l-6.500 2.500L12 21l-2.500-6.500L3 12l6.500-2.500z', look: 'M12 3a9 9 0 1 0 0 18c2 0 2-1.500 1.500-2.500S14 16 16 16h2a3 3 0 0 0 3-3c0-5.500-4-10-9-10zM8 10h.01M12 7h.01M16 10h.01', grip: 'M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01',
};
function icon(name, size = 16) {
  const ns = 'http://www.w3.org/2000/svg', s = document.createElementNS(ns, 'svg'), p = document.createElementNS(ns, 'path');
  for (const [k, v] of Object.entries({ viewBox: '0 0 24 24', width: size, height: size, fill: 'none', stroke: 'currentColor', 'stroke-width': name === 'grip' ? 3 : 1.9, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' })) s.setAttribute(k, v);
  p.setAttribute('d', ICONS[name]); s.append(p); return s;
}
const webUrl = (u) => { try { const x = new URL(/^https?:/i.test(u) ? u : 'https://' + u); return /^https?:$/.test(x.protocol) ? x.href : ''; } catch { return ''; } };
const link = (u, label) => webUrl(u) ? el('a', { href: webUrl(u), target: '_blank', rel: 'noreferrer' }, label || u.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')) : u;
function toast(t) { let n = document.getElementById('toast'); if (!n) document.body.append(n = el('div', { id: 'toast', role: 'status' })); n.textContent = t; n.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => n.classList.remove('show'), 2400); }
function download(name, text, type) { const a = el('a', { href: URL.createObjectURL(new Blob([text], { type })), download: name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); }
const copy = (t) => navigator.clipboard.writeText(t).then(() => toast('Copied'), () => toast('Chrome blocked copying'));

// ---------- colour ----------
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => '#' + rgb(a).map((v, i) => Math.round(v + (rgb(b)[i] - v) * t).toString(16).padStart(2, '0')).join('');
const lum = (h) => { const [r, g, b] = rgb(h).map((v) => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
const inkOn = (bg) => contrast('#0F1C1D', bg) >= contrast('#FFFFFF', bg) ? '#0F1C1D' : '#FFFFFF';
function readable(c, bg, min = 4.5) { const to = inkOn(bg); let out = c; for (let t = .1; contrast(out, bg) < min && t <= 1; t += .1) out = mix(c, to, t); return out; }

const THEMES = {
  globe: { name: 'Globe', bg: '#EAF3F0', bg2: '#CFE6E4', card: '#FFFFFF', hero: '#0E2A2B', hero2: '#17504C', accent: '#0B7A62', fit: '#E39A1F', company: '#2F6FB5', client: '#0E9F83', enquiry: '#CC5A3A', openers: '#7A5BB5', buttons: ['#0E9F83', '#2F6FB5', '#2E9E4F', '#D98B1C', '#7A5BB5', '#CC5A3A'] },
  midnight: { name: 'Midnight', bg: '#0C1328', bg2: '#1B2A5C', card: '#17203F', hero: '#25357A', hero2: '#5A3E9C', accent: '#7FB4FF', fit: '#FFB454', company: '#7FB4FF', client: '#4FD8B4', enquiry: '#FF8B7E', openers: '#C39BFF', buttons: ['#4FD8B4', '#7FB4FF', '#5BD67A', '#FFB454', '#C39BFF', '#FF8B7E'] },
  marigold: { name: 'Marigold', bg: '#FFF3D1', bg2: '#FFD79A', card: '#FFFDF7', hero: '#5B1D3C', hero2: '#A23B3B', accent: '#A8361F', fit: '#D97A06', company: '#8A2F5B', client: '#1E7F74', enquiry: '#C2412D', openers: '#5C6B1F', buttons: ['#C2412D', '#8A2F5B', '#1E7F74', '#D97A06', '#5C6B1F', '#B0306A'] },
  orchid: { name: 'Orchid', bg: '#F6EEFC', bg2: '#FAD3E6', card: '#FFFFFF', hero: '#4A1D6B', hero2: '#B0367F', accent: '#8A2BA8', fit: '#D9649A', company: '#6A4BD0', client: '#1D8FA3', enquiry: '#C23B73', openers: '#A0632A', buttons: ['#8A2BA8', '#6A4BD0', '#1D8FA3', '#D9649A', '#C23B73', '#A0632A'] },
  graphite: { name: 'Graphite', bg: '#17191B', bg2: '#2F383B', card: '#212528', hero: '#31393D', hero2: '#4E5B3A', accent: '#C2E35B', fit: '#C2E35B', company: '#8FC7E8', client: '#F0B36A', enquiry: '#F08F8F', openers: '#B9A6F2', buttons: ['#C2E35B', '#8FC7E8', '#6FD39A', '#F0B36A', '#B9A6F2', '#F08F8F'] },
};
const FONTS = { 'Segoe UI': '"Segoe UI Variable Text","Segoe UI",system-ui,sans-serif', Bahnschrift: 'Bahnschrift,"DIN Alternate",sans-serif', Calibri: 'Calibri,Carlito,sans-serif', Candara: 'Candara,Optima,sans-serif', Verdana: 'Verdana,"DejaVu Sans",sans-serif', 'Trebuchet MS': '"Trebuchet MS",sans-serif', Georgia: 'Georgia,"DejaVu Serif",serif', Cambria: 'Cambria,Caladea,serif' };
const COLOURS = { bg: 'Background, top', bg2: 'Background, bottom', card: 'Cards', hero: 'Main card, start', hero2: 'Main card, end', accent: 'Links and highlights', fit: 'Customer fit', company: 'Company profile', client: 'Client information', enquiry: 'Enquiry details', openers: 'Good openers' };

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
const defaults = () => ({ theme: matchMedia('(prefers-color-scheme: dark)').matches ? 'midnight' : 'globe', colours: {}, font: 'Segoe UI', size: 14, buttonStyle: 'glass', layout: { inbound: defaultLayout('inbound'), outbound: defaultLayout('outbound') }, buttons: defaultButtons() });
// Adds anything newer versions introduce to a layout or button list you saved earlier.
function upgrade(saved) {
  const ui = { ...defaults(), ...(saved || {}) };
  for (const mode of ['inbound', 'outbound']) defaultLayout(mode).forEach((s, i) => { if (!ui.layout[mode].some((x) => x.id === s.id)) ui.layout[mode].splice(i, 0, s); });
  for (const b of defaultButtons()) if (!ui.buttons.some((x) => x.id === b.id)) ui.buttons.push(b);
  return ui;
}
async function loadUi() { return upgrade((await chrome.storage.local.get('ui')).ui); }
const saveUi = (ui) => chrome.storage.local.set({ ui });

function applyLook(node, ui) {
  const c = { ...(THEMES[ui.theme] || THEMES.globe), ...ui.colours }, ink = inkOn(c.card), s = node.style, dark = ink === '#FFFFFF';
  const set = (k, v) => s.setProperty('--' + k, v);
  for (const k of Object.keys(COLOURS)) set(k, c[k]);
  const text = dark ? '#EEF2F6' : mix(c.hero, '#0F1C1D', .6);
  set('ink', readable(text, c.card, 9)); set('mute', readable(mix(text, c.card, .36), c.card, 5.4)); set('line', mix(c.card, text, dark ? .16 : .11));
  const page = inkOn(c.bg) === '#FFFFFF' ? '#EEF2F6' : '#13201F';
  set('page-ink', page); set('page-mute', readable(readable(mix(page, c.bg, .34), c.bg), c.bg2));
  const lighter = lum(c.hero) > lum(c.hero2) ? c.hero : c.hero2, darker = lighter === c.hero ? c.hero2 : c.hero, hi = inkOn(lighter) === '#FFFFFF' ? '#FFFFFF' : inkOn(darker);
  set('hero-ink', hi); set('link', readable(c.accent, c.card)); set('page-link', readable(readable(c.accent, c.bg), c.bg2)); set('accent-ink', inkOn(c.accent));
  for (const k of ['fit', 'company', 'client', 'enquiry', 'openers']) set(k + '-text', readable(c[k], mix(c.card, c[k], .14)));
  set('font', FONTS[ui.font] || FONTS['Segoe UI']); set('size', ui.size + 'px');
  s.colorScheme = dark ? 'dark' : 'light'; node.dataset.buttons = ui.buttonStyle;
}
const buttonColour = (ui, b) => b.colour || (ui.colours.buttons || THEMES[ui.theme].buttons)[(b.slot || 0) % 6];

// ---------- result ----------
const ghost = () => [el('div', { className: 'ghost' }), el('div', { className: 'ghost s' })];
function row(label, value, extra) { return value ? el('div', { className: 'row' }, el('dt', {}, label), el('dd', {}, value), extra || '') : null; }
const copyBtn = (label, v) => el('button', { className: 'mini', onclick: () => copy(v), 'aria-label': 'Copy ' + label.toLowerCase() }, 'Copy');
function stars(score) { const n = el('span', { className: 'stars', role: 'img', 'aria-label': `${score} out of 10` }, '★★★★★★★★★★'); n.style.setProperty('--s', score * 10 + '%'); return n; }
const WORD = { ideal: 'Ideal', close: 'Close', outside: 'Outside', unknown: 'Not known', high: 'High', medium: 'Medium', low: 'Low', none: 'None' };

function drawResult(d, ui, ctx = {}) {
  const mode = d.mode || (d.kind === 'email' ? 'inbound' : 'outbound'), out = mode === 'outbound', cp = d.companyProfile, rs = d.recommendedSolution, fit = d.customerSuitability, loading = ctx.loading;
  const label = (sec, f) => (out && OUT_FIELDS[f] && (sec === 'enquiry' || sec === 'status') ? OUT_FIELDS[f] : SECTIONS[sec][1][f]);
  const card = (id, ...kids) => { const n = el('section', { className: 'card' }, el('h2', {}, el('span', { className: 'chip' }, icon(id)), (out && OUTBOUND[id]) || SECTIONS[id][0]), ...kids); const own = !/sources|enriched/.test(id); n.style.setProperty('--c', `var(--${own ? id : 'accent'})`); n.style.setProperty('--ct', `var(--${own ? id + '-text' : 'link'})`); return n; };
  const org = d.companyName || cp?.companyName;
  const parts = {
    status: {
      type: () => el('span', { className: 'tag' }, d.promotional === 'YES' ? 'Promotional' : !d.promotional ? 'Reading' : out ? 'Prospect' : 'Genuine enquiry'),
      who: () => el('div', {}, el('h1', {}, d.clientName || org || 'Reading this page'), el('p', { className: 'role' }, [d.designation, d.clientName ? org : ''].filter(Boolean).join(', '))),
      email: () => (d.senderEmail || d.clientEmail) && el('p', {}, d.senderEmail || d.clientEmail),
      time: () => d.at && el('p', { className: 'dim' }, new Date(d.at).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }) + (d.ms ? `, ready in ${(d.ms / 1000).toFixed(1)} s` : '') + (d.cached ? ' (saved result)' : '')),
    },
    fit: fit && {
      score: () => el('div', { className: 'score' }, el('b', {}, String(fit.score)), el('div', {}, stars(fit.score), el('span', { className: 'dim' }, 'out of 10'))),
      label: () => el('p', {}, el('span', { className: 'pill' }, fit.label)),
      breakdown: () => el('div', {}, fit.breakdown.map((b) => { const i = el('i'); i.style.setProperty('--v', 100 * b.value / b.max + '%'); return el('div', { className: 'meter' }, { fit: 'ICP fit', person: 'Position', revenue: 'Revenue', engagement: 'Engagement' }[b.name] || b.name, i, el('em', {}, `${b.value} / ${b.max}`)); })),
      icp: () => el('ul', { className: 'match' }, (fit.icp || []).map((m) => el('li', { className: 'm-' + m.match }, m.name, el('b', {}, WORD[m.match] || m.match)))),
      recommendation: () => el('p', {}, fit.recommendation),
    },
    company: cp && Object.fromEntries(Object.keys(SECTIONS.company[1]).map((f) => [f, () => {
      const src = f === 'gstin' ? cp.gstSource : cp.factSources?.[f];
      return row(label('company', f), f === 'website' ? cp.website && link(cp.website) : cp[f], src ? el('span', { className: 'mini' }, link(src, 'Source')) : '');
    }])),
    client: Object.fromEntries(Object.keys(SECTIONS.client[1]).map((f) => [f, () => row(label('client', f), d[f], /mobile|Email/.test(f) && d[f] ? copyBtn(label('client', f), d[f]) : '')])),
    enquiry: rs && {
      enquiryFor: () => d.enquiryFor && el('div', { className: 'para' }, el('h3', {}, label('enquiry', 'enquiryFor')), el('p', {}, d.enquiryFor)),
      match: () => el('div', { className: 'para' }, el('h3', {}, rs.products?.length ? ({ 'EXACT MATCH': 'Exact match', 'CLOSEST MATCH': 'Closest match', ALTERNATIVE: 'Alternative' }[rs.matchType] || 'Possible match') : 'No match in what you sell'),
        (rs.products || []).map((p) => el('div', { className: 'product' }, el('b', {}, p.name), p.details ? el('span', {}, p.details) : '')), rs.gapAnalysis ? el('p', {}, 'Gap: ' + rs.gapAnalysis) : ''),
      recommendation: () => rs.recommendation && el('div', { className: 'para' }, el('h3', {}, 'Recommended action'), el('p', {}, rs.recommendation)),
      conclusion: () => d.conclusion && el('div', { className: 'para' }, el('h3', {}, 'Executive summary'), el('p', {}, d.conclusion)),
    },
  };
  return ui.layout[mode].filter((s) => s.on).map((s) => {
    if (s.id === 'actions') return loading ? null : el('section', { className: 'bed' }, el('div', { className: 'actions' }, ui.buttons.filter((b) => b.on).map((b) => actionButton(ui, b, ctx.onAction, d))), el('div', { id: ctx.preview ? '' : 'draft' }));
    if (s.id === 'enriched') return d.enrichment ? card('enriched', enrichedRows(d.enrichment)) : null;
    if (s.id === 'openers') return d.talkingPoints?.length ? card('openers', el('ul', { className: 'plain' }, d.talkingPoints.map((t) => el('li', {}, t)))) : null;
    if (s.id === 'sources') return loading || !d.sources?.length ? null : card('sources', el('ul', { className: 'plain' }, d.sources.map((x) => el('li', {}, link(x.url, x.title)))), d.removedFacts?.length ? el('p', { className: 'dim' }, d.removedFacts.length === 1 ? 'One detail from the AI was left out because no source backed it up.' : `${d.removedFacts.length} details from the AI were left out because no source backed them up.`) : '');
    const have = parts[s.id];
    if (!have) return loading ? card(s.id, ghost()) : null;
    const kids = s.fields.filter((f) => f.on && have[f.id]).map((f) => have[f.id]()).filter(Boolean);
    if (!kids.length) return null;
    if (s.id === 'status') return el('section', { className: 'hero' }, kids);
    return card(s.id, s.id === 'company' || s.id === 'client' ? el('dl', {}, kids) : kids);
  }).filter(Boolean);
}
const RICH = { name: 'Name', title: 'Designation', email: 'Email', phone: 'Phone', location: 'Location', linkedin: 'LinkedIn', company: 'Company', website: 'Website', industry: 'Industry', size: 'Employees', founded: 'Founded', headquarters: 'Headquarters', revenue: 'Revenue', companyPhone: 'Company phone' };
function enrichedRows(e) {
  const rows = Object.keys(RICH).filter((f) => e.data[f]).map((f) => el('div', { className: 'row' }, el('dt', {}, RICH[f]), el('dd', {}, /linkedin|website/.test(f) ? link(e.data[f]) : e.data[f], el('span', { className: 'from' }, e.from[f])), /email|phone/i.test(f) ? copyBtn(RICH[f], e.data[f]) : ''));
  return [rows.length ? el('dl', {}, rows) : el('p', {}, 'No match in the services you use.'), el('p', { className: 'dim' }, e.tried.map((t) => t.name + ': ' + (t.fields ? `${t.fields} ${t.fields === 1 ? "detail" : "details"}${t.cached ? ' (saved)' : ''}` : t.note)).join('. ') + '.')];
}
function actionButton(ui, b, onAction, d) {
  const name = b.name || (b.id === 'reply' && d?.mode === 'outbound' ? 'Draft message' : BUILTIN[b.id]) || 'Button', c = buttonColour(ui, b);
  const n = el('button', { className: 'act', title: name, onclick: (e) => onAction?.(b, e.currentTarget), disabled: (b.id === 'whatsapp' && d && !d.mobile) || (b.id === 'email' && d && !d.clientEmail) }, name);
  n.style.setProperty('--b', c); n.style.setProperty('--bi', inkOn(c)); return n;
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
    el('img', { src: 'logo.svg', alt: '', width: 64, height: 64 }), el('h1', {}, hasKey ? 'Sign in to SarvāLens' : 'Set up SarvāLens'),
    hasKey ? '' : step('1', 'Add your AI key', pickF, how, get, keyF, el('p', { className: 'dim' }, 'One is enough. If you have a .env file, you can paste all of it.')),
    step(hasKey ? '1' : '2', 'Say who you are', el('p', {}, 'SarvāLens finds your company from your email address, then learns what you sell and who buys it.'), mailF, siteF, nameF), msg, go,
    el('p', { className: 'dim' }, 'Chrome will ask if SarvāLens may read websites. That lets it look up company sites. The page you’re on is read only when you press Analyse. If you choose Deny, it still works, with less company detail.')));
}
async function buildProgress(what, replace, onDone) {
  const list = el('ul', { className: 'progress' }), wrap = el('div', { className: 'signin' }, el('img', { src: 'logo.svg', alt: '', width: 64, height: 64 }), el('h1', {}, what === 'icp' ? 'Preparing your ICP' : 'Researching your company'), list);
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
