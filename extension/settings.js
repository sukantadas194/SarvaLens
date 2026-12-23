const $ = (id) => document.getElementById(id);
const PAGES = { usage: ['usage', 'Usage and health'], company: ['company', 'Company profile'], icp: ['icp', 'Ideal customer (ICP)'], enrich: ['enriched', 'Enrichment'], layout: ['layout', 'Arrangement'], buttons: ['actions', 'Action buttons'], look: ['look', 'Appearance'], data: ['data', 'Your data'] };
const TINTS = ['client', 'company', 'fit', 'openers', 'enquiry'];
let ui = null, ws = null, here = 'company', approach = 'inbound';

const SAMPLE = {
  kind: 'email', promotional: 'NO', clientName: 'Asha Demo', designation: 'Operations Head', companyName: 'Demo Retail Ltd', clientEmail: 'asha@demo.example', senderEmail: 'asha@demo.example', mobile: '9876543210', location: 'Mohali, Punjab', at: Date.now(), ms: 3100,
  enquiryFor: 'A new online store with stock and order tracking', conclusion: 'A clear request with a budget holder. Offer a call this week.', talkingPoints: ['You mentioned order tracking. Is that slowing your team down today?'],
  recommendedSolution: { matchType: 'EXACT MATCH', products: [{ name: 'E-commerce development', details: 'Store, stock and order tracking' }], gapAnalysis: '', recommendation: 'Send two similar projects and suggest a time to talk.' },
  customerSuitability: { score: 8.2, label: 'Strong fit', recommendation: 'Reply today and offer a call.', breakdown: [{ name: 'fit', value: 3.4, max: 4 }, { name: 'revenue', value: 2.3, max: 3 }, { name: 'engagement', value: 1.7, max: 2 }], icp: [{ name: 'Industry', match: 'ideal' }, { name: 'Location', match: 'ideal' }, { name: 'Company size and type', match: 'close' }] },
  enrichment: { data: { email: 'asha@demo.example', phone: '+91 98765 43210', size: '51-200' }, from: { email: 'Apollo.io', phone: 'Lusha', size: 'Apollo.io' }, tried: [{ name: 'Apollo.io', fields: 2 }, { name: 'Lusha', fields: 1 }] },
  companyProfile: { companyName: 'Demo Retail Ltd', businessType: 'Private company', industry: 'Retail', coreProducts: 'Home goods', headquarters: 'Mohali, Punjab', companySize: '51-200 employees', website: 'demo.example', confidence: 'Medium, 5 of 8 key facts found' }, sources: [],
};
const sample = (mode) => mode === 'inbound' ? { ...SAMPLE, mode } : { ...SAMPLE, mode, kind: 'linkedin', ms: 4600, senderEmail: '', customerSuitability: { ...SAMPLE.customerSuitability, recommendation: 'Contact them now with a personal message.', breakdown: [{ name: 'fit', value: 3.4, max: 4 }, { name: 'person', value: 1, max: 1 }], icp: [...SAMPLE.customerSuitability.icp, { name: 'Position', match: 'ideal' }] } };

function preview(look = ui, mode = approach) { const n = el('div', { className: 'preview', tabIndex: 0, 'aria-label': 'Live preview' }); const paint = (l = look, m = mode) => { const y = n.scrollTop; applyLook(n, l); n.replaceChildren(...drawResult(sample(m), l, { preview: true })); n.scrollTop = y; }; paint(); return { node: el('div', { className: 'aside' }, el('span', {}, 'Live preview with sample data'), n), paint }; }
const saved = async () => { await saveUi(ui); applyLook(document.documentElement, ui); };

// Drag with a mouse or finger, or focus the handle and use the arrow keys.
function sortable(list, done) {
  list.addEventListener('pointerdown', (e) => {
    const grip = e.target.closest('.grip'), item = grip?.closest('li');
    if (!item || item.parentNode !== list) return;
    e.preventDefault(); grip.setPointerCapture(e.pointerId); item.classList.add('dragging');
    const move = (m) => {
      const others = [...list.children].filter((x) => x !== item), next = others.find((x) => { const r = x.getBoundingClientRect(); return m.clientY < r.top + r.height / 2; });
      if (next !== item.nextSibling) list.insertBefore(item, next || null);
    };
    const up = () => { grip.removeEventListener('pointermove', move); item.classList.remove('dragging'); done([...list.children].map((x) => x.dataset.id)); };
    grip.addEventListener('pointermove', move); grip.addEventListener('lostpointercapture', up, { once: true });
  });
  list.addEventListener('keydown', (e) => {
    const grip = e.target.closest('.grip'), item = grip?.closest('li');
    if (!item || item.parentNode !== list || !/^Arrow(Up|Down)$/.test(e.key)) return;
    e.preventDefault(); const to = e.key === 'ArrowUp' ? item.previousSibling : item.nextSibling?.nextSibling;
    if (e.key === 'ArrowUp' && !to || e.key === 'ArrowDown' && !item.nextSibling) return;
    list.insertBefore(item, to || null); grip.focus(); done([...list.children].map((x) => x.dataset.id));
  });
  return list;
}
const grip = (name) => el('button', { className: 'grip', 'aria-label': `Move ${name}. Use the up and down arrow keys.` }, icon('grip', 18));
const toggle = (on, name, change) => el('input', { type: 'checkbox', className: 'switch', role: 'switch', checked: on, 'aria-label': 'Show ' + name, onchange: (e) => change(e.target.checked) });
const reorder = (arr, ids) => ids.map((id) => arr.find((x) => x.id === id));

// ---------- company and ICP editing: click any text to change it ----------
const timers = {}, waiting = {};
function keep(part) {
  clearTimeout(timers[part]); waiting[part] = true;
  timers[part] = setTimeout(() => flush(part), 300);
}
async function flush(part) {
  if (!waiting[part]) return;
  waiting[part] = false; clearTimeout(timers[part]);
  try { const r = await api('/workspace/save', { part, data: ws[part] }); ws.rev = r.workspace.rev; ws.edited = r.workspace.edited; toast('Saved'); } catch (e) { toast(e.message); }
}
function edit(obj, key, part, props = {}) {
  const fit = () => { if (!CSS.supports('field-sizing', 'content')) { t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; } };
  const t = el('textarea', { rows: 1, className: 'edit ' + (props.cls || ''), value: obj[key] || '', placeholder: props.placeholder || 'Add', 'aria-label': props.label || key, oninput: () => { obj[key] = t.value; fit(); keep(part); } });
  requestAnimationFrame(fit); return t;
}
function chips(obj, key, part, label, tint) {
  const box = el('div', { className: 'chips' }); if (tint) box.style.setProperty('--o', `var(--${tint})`);
  const paint = (focus) => {
    const add = el('input', { placeholder: 'Add and press Enter', 'aria-label': 'Add to ' + label, onkeydown: (e) => { if (e.key === 'Enter' && add.value.trim()) { e.preventDefault(); put(); } }, onblur: () => add.value.trim() && put(false) });
    const put = (again = true) => { const v = add.value.split(',').map((x) => x.trim()).filter((x) => x && !obj[key].includes(x)); add.value = ''; obj[key].push(...v); keep(part); paint(again); };
    box.replaceChildren(...obj[key].map((v, i) => el('span', {}, v, el('button', { className: 'chipx', 'aria-label': 'Remove ' + v, onclick: () => { obj[key].splice(i, 1); keep(part); paint(); } }, '×'))), add);
    if (focus) add.focus();
  };
  paint(); return box;
}
function extras(obj, part) {
  const box = el('div', {}), paint = () => box.replaceChildren(el('div', { className: 'facts' }, obj.extra.map((x, i) => el('div', { className: 'x' }, el('div', { style: 'flex:1;min-width:0' }, edit(x, 'label', part, { cls: 'name', placeholder: 'Name', label: 'Detail name' }), edit(x, 'value', part, { placeholder: 'Value', label: 'Detail value' })), el('button', { className: 'chipx', 'aria-label': 'Remove ' + x.label, onclick: () => { obj.extra.splice(i, 1); keep(part); paint(); } }, '×')))),
    el('button', { className: 'quiet', onclick: () => { obj.extra.push({ label: 'New detail', value: '' }); keep(part); paint(); } }, 'Add a detail'));
  paint(); return box;
}
function research(what) {
  const edited = ws.edited[what]?.length, start = async (replace) => { await allowSites(); await flush(what); $('body').replaceChildren(await buildProgress(what, replace, (w) => { ws = w; show(here); })); };
  return el('div', { className: 'line' }, el('button', { className: 'primary', onclick: () => start(false) }, 'Research again'), edited ? el('button', { title: 'Your own changes will be lost', onclick: (e) => { if (e.target.dataset.sure) start(true); else { e.target.dataset.sure = 1; e.target.textContent = 'Replace my edits? Click to confirm'; } } }, 'Start fresh') : '');
}

// Keys are kept in this browser only and never shown again.
function keyForm(name, save) {
  const k = el('input', { type: 'password', autocomplete: 'off', placeholder: 'Paste your key', 'aria-label': name + ' API key' }), b = el('button', { className: 'primary', type: 'submit' }, 'Save');
  return el('form', { className: 'keyform', onsubmit: async (e) => { e.preventDefault(); if (!k.value.trim()) return; b.disabled = true; try { await allowSites(); await save(k.value.trim()); toast(name + ' key saved'); } catch (x) { toast(x.message); b.disabled = false; } } }, k, b);
}

const views = {
  async enrich() {
    let d = await api('/enrich/settings'); const box = el('div', {}), checks = {};
    const push = async () => { try { d = await api('/enrich/settings', { auto: d.auto, all: d.all, order: d.services.map((s) => s.id), off: d.services.filter((s) => !s.on).map((s) => s.id), custom: d.services.filter((s) => s.own).map((s) => s.own) }); toast('Saved'); } catch (e) { toast(e.message); } };
    const setKey = (s, key) => api('/keys/save', { service: s.id, key }).then((r) => { d = r.status; checks[s.id] = r.check.ok; paint(); });
    const opt = (k, title, hint) => el('label', { className: 'optrow' }, toggle(d[k], title, async (on) => { d[k] = on; await push(); }), el('span', {}, el('b', {}, title), el('span', { className: 'dim' }, hint)));
    const paint = () => {
      const ready = d.services.filter((s) => s.hasKey && s.on).length;
      const ul = sortable(el('ul', { className: 'sort services' }, d.services.map((s) => {
        const c = checks[s.id], state = !s.hasKey ? ['missing', 'No key yet'] : c === false ? ['problem', 'Key not accepted'] : c || s.month ? ['working', 'Working'] : ['unchecked', 'Key saved'];
        const slot = el('div', { className: 'slot' });
        const ask = () => slot.querySelector('.keyform') || slot.append(keyForm(s.name, (key) => setKey(s, key)), s.getKey ? el('a', { href: s.getKey, target: '_blank', rel: 'noreferrer' }, 'Get a key') : '');
        const own = (k, label, ph) => el('label', { className: 'field' }, el('span', {}, label), el('input', { value: s.own[k] || '', placeholder: ph, onchange: async (e) => { s.own[k] = e.target.value; await push(); if (k === 'name') paint(); } }));
        if (s.own) slot.append(el('div', { className: 'ownform' }, own('name', 'Name', 'My service'), own('header', 'Key header', 'Authorization'), own('url', 'Address', 'https://api.example.com/person?email={email}&linkedin={linkedin}')));
        const li = el('li', {}, el('div', { className: 'item' }, grip(s.name), el('span', { className: 'badge', 'aria-hidden': 'true' }, s.name[0]), el('b', {}, s.name, el('span', { className: 'state s-' + state[0] }, state[1] + (s.month ? `, ${s.month} this month` : ''))),
          s.hasKey ? el('button', { className: 'quiet', onclick: () => setKey(s, '') }, 'Remove key') : el('button', { onclick: ask }, 'Add key'),
          s.own ? el('button', { className: 'chipx', 'aria-label': 'Delete ' + s.name, onclick: async () => { if (s.hasKey) await setKey(s, ''); d.services = d.services.filter((x) => x.id !== s.id); await push(); paint(); } }, '×') : '', toggle(s.on, s.name, async (on) => { s.on = on; await push(); paint(); })), slot);
        li.dataset.id = s.id; return li;
      })), async (ids) => { d.services = reorder(d.services, ids); await push(); });
      box.replaceChildren(
        el('div', { className: 'panel' }, el('h2', {}, ready ? `${ready} ${ready === 1 ? 'service' : 'services'} ready` : 'Add your first key'), el('p', { className: 'dim' }, 'Services are asked from top to bottom. Drag to change the order.'), ul,
          el('button', { className: 'quiet', onclick: async () => { const id = 'own' + Date.now(); d.services.push({ id, name: 'My service', on: true, own: { id, name: 'My service', url: '', header: 'Authorization' } }); await push(); paint(); } }, 'Add another service')),
        el('div', { className: 'panel' }, el('h2', {}, 'When to enrich'), opt('auto', 'Enrich every lead by itself', 'Uses credits on each analysis. When off, press Enrich contact on the leads you want. Sales pitches are always skipped.'), opt('all', 'Ask every service', 'Uses more credits. When off, SarvāLens stops as soon as it has an email and a phone number.')),
        el('p', { className: 'pagedim' }, 'Keys are kept in this browser only and never shown again. Each service bills your own account, and results are kept for 7 days so the same lead isn’t paid for twice.'));
    };
    paint(); d.services.filter((s) => s.canCheck && s.hasKey).forEach((s) => api('/enrich/check', { service: s.id }).then((r) => { checks[s.id] = r.ok; paint(); }, () => {}));
    return [el('h1', { className: 't' }, 'Enrichment'), el('p', { className: 'lead' }, 'Connect the contact databases you already pay for. SarvāLens uses them to find missing emails, phone numbers and company details.'), box];
  },

  async usage() {
    const box = el('div', {}); let busy = false;
    const GET = { GROQ_API_KEY: 'https://console.groq.com/keys', GEMINI_API_KEYS: 'https://aistudio.google.com/apikey', TAVILY_API_KEY: 'https://app.tavily.com', SERPER_API_KEY: 'https://serper.dev/api-keys', COHERE_API_KEY: 'https://dashboard.cohere.com/api-keys' };
    const WHAT = { GROQ_API_KEY: 'AI answers', GEMINI_API_KEYS: 'Backup AI, reads images and PDFs', TAVILY_API_KEY: 'Better web research', SERPER_API_KEY: 'Backup web research', COHERE_API_KEY: 'Backup AI' };
    const paste = pasteBox({ placeholder: 'Paste a key, or everything in your .env file', 'aria-label': 'Keys to add' }), which = el('select', { 'aria-label': 'Service', hidden: true }, Object.entries({ SERPER_API_KEY: 'Serper', COHERE_API_KEY: 'Cohere' }).map(([v, t]) => el('option', { value: v }, t))), add = el('button', { className: 'primary', type: 'submit' }, 'Add');
    // Groq, Gemini and Tavily keys are recognised by how they look. For the others you choose the service.
    paste.oninput = async () => { which.hidden = !paste.value.trim() || await api('/keys/read', { text: paste.value }).then(() => true, () => false); };
    const addKeys = el('form', { className: 'panel', onsubmit: async (e) => { e.preventDefault(); if (!paste.value.trim()) return; add.disabled = true; try { await allowSites(); const r = await (which.hidden ? api('/keys/paste', { text: paste.value }) : api('/keys/save', { name: which.value, key: paste.value })); paste.value = ''; which.hidden = true; toast(r.saved > 1 ? r.saved + ' keys added' : 'Key added'); paint(r); } catch (x) { toast(x.message); } add.disabled = false; } }, el('h2', {}, 'Add keys'), el('div', { className: 'keyform' }, paste, which, add));
    const paint = (d) => {
      const bad = d.services.filter((s) => s.state === 'problem').length, ai = d.services.some((s) => s.kind === 'AI' && s.state !== 'missing');
      const left = (q) => { if (!q) return el('span', { className: 'dim' }, 'Not reported'); if (q.left !== undefined) return `${Number(q.left).toLocaleString('en-IN')} ${q.unit}`; const i = el('i'); i.style.setProperty('--v', Math.min(100, 100 * q.used / q.limit) + '%'); return el('div', { className: 'left' }, `${q.used.toLocaleString('en-IN')} of ${q.limit.toLocaleString('en-IN')}`, i, el('span', { className: 'dim' }, q.unit)); };
      box.replaceChildren(
        el('div', { className: 'panel' }, el('div', { className: 'stats' }, [[!ai ? 'Add an AI key' : bad ? `${bad} to look at` : 'All good', 'Services'], [d.sites ? 'Allowed' : 'Off', 'Reading company websites'], [d.leads, 'Saved leads'], [d.cached, 'Saved results'], [d.kb < 1024 ? d.kb + ' KB' : (d.kb / 1024).toFixed(1) + ' MB', 'Storage used'], [d.sheet ? 'On' : 'Off', 'Google Sheet copy']].map(([v, l]) => el('div', {}, el('b', {}, String(v)), el('span', {}, l))))),
        d.sites ? '' : el('div', { className: 'panel' }, el('p', {}, 'Research is better when SarvāLens may read company websites.'), el('button', { onclick: async () => { await allowSites(); paint(await api('/usage')); } }, 'Allow websites')),
        addKeys, el('div', { className: 'panel scroll' }, el('table', {}, el('thead', {}, el('tr', {}, ['Service', 'Status', 'Today', 'This month', 'Failed', 'Average time', 'Used or left'].map((h) => el('th', { scope: 'col' }, h)))),
          el('tbody', {}, d.services.map((s) => el('tr', {}, el('td', {}, el('b', {}, s.name), el('span', { className: 'dim' }, WHAT[s.keyName])), el('td', {}, el('span', { className: 'state s-' + s.state }, { working: 'Working', problem: s.why || 'Problem', missing: el('a', { href: GET[s.keyName], target: '_blank', rel: 'noreferrer' }, 'Get a key'), unchecked: 'Not checked' }[s.state]), s.state === 'missing' ? '' : el('button', { className: 'quiet', onclick: async () => { paint(await api('/keys/save', { name: s.keyName, key: '' })); toast(s.name + ' key removed'); } }, 'Remove')), el('td', {}, String(s.today)), el('td', {}, String(s.month)), el('td', {}, String(s.failed)), el('td', {}, s.ms ? (s.ms / 1000).toFixed(1) + ' s' : '–'), el('td', {}, left(s.quota)))))),
        el('p', { className: 'dim', style: 'margin:12px 0 0' }, 'Today, month and failed are calls made by SarvāLens on this computer. “Used or left” comes from the provider, when it shares it.')));
    };
    const check = el('button', { className: 'primary', onclick: async () => { if (busy) return; busy = true; check.textContent = 'Checking'; try { paint(await api('/usage', { check: true })); } catch (e) { toast(e.message); } busy = false; check.textContent = 'Check all keys'; } }, 'Check all keys');
    paint(await api('/usage')); check.click();
    return [el('div', { className: 'top' }, el('div', {}, el('h1', { className: 't' }, 'Usage and health'), el('p', { className: 'lead' }, 'Groq is enough to start. Add the others for better research and as backups. Keys are kept in this browser only and never shown again.')), check), box];
  },

  company() {
    const c = ws.company, P = 'company', fact = (k, l) => el('div', {}, el('label', {}, l), edit(c, k, P, { label: l }));
    const offers = el('div', { className: 'offers' }), kinds = () => [...new Set(c.offerings.map((o) => o.category))];
    const paint = () => offers.replaceChildren(...c.offerings.map((o, i) => { const n = el('div', { className: 'offer' }, el('button', { className: 'del', 'aria-label': 'Remove ' + o.name, onclick: () => { c.offerings.splice(i, 1); keep(P); paint(); } }, '×'), edit(o, 'name', P, { cls: 'name', placeholder: 'Name', label: 'Offering name' }), edit(o, 'details', P, { placeholder: 'What is included', label: 'Details' }), el('select', { 'aria-label': 'Type', onchange: (e) => { o.type = e.target.value; keep(P); } }, el('option', { value: 'service', selected: o.type !== 'product' }, 'Service'), el('option', { value: 'product', selected: o.type === 'product' }, 'Product'))); n.style.setProperty('--o', `var(--${TINTS[kinds().indexOf(o.category) % 5]})`); n.children[1].style.paddingRight = '26px'; return n; }),
      el('button', { className: 'quiet', onclick: () => { c.offerings.push({ name: 'New offering', type: 'service', category: '', details: '' }); keep(P); paint(); } }, 'Add a product or service'));
    paint();
    const u = ws.user, you = (k, l) => el('div', {}, el('label', {}, l), edit(u, k, 'user', { label: l }));
    return [el('div', { className: 'top' }, el('div', {}, el('h1', { className: 't' }, 'Company profile'), el('p', { className: 'lead' }, 'Everything SarvāLens uses to match leads and write messages. Click any text to change it. Clear it to remove it.')), research('company')),
      el('div', { className: 'banner' }, el('div', { className: 'mono', 'aria-hidden': 'true' }, (c.name.replace(/^the\s+/i, '') || ws.id)[0].toUpperCase()), el('div', {}, edit(c, 'name', P, { cls: 'big', placeholder: 'Company name', label: 'Company name' }), edit(c, 'tagline', P, { placeholder: 'Add a tagline', label: 'Tagline' }))),
      el('div', { className: 'panel stack' }, el('h2', {}, 'About'), edit(c, 'description', P, { placeholder: 'What the company does', label: 'Description' }), el('div', { style: 'margin-top:12px' }, el('label', {}, 'Who you help and how'), edit(c, 'valueProposition', P, { label: 'Who you help and how' }))),
      el('div', { className: 'panel' }, el('h2', {}, `What you offer`), offers),
      el('div', { className: 'panel' }, el('h2', {}, 'Company facts'), el('div', { className: 'facts' }, fact('industry', 'Industry'), fact('businessType', 'Organization type'), fact('companySize', 'Company size'), fact('founded', 'Date established'), fact('headquarters', 'Headquarters'), fact('address', 'Address'), fact('telephone', 'Phone'), fact('email', 'Email'), fact('website', 'Website'), fact('gstin', 'GSTIN'))),
      el('div', { className: 'icpgrid' }, [['differentiators', 'Why customers choose you'], ['marketsServed', 'Markets you serve'], ['clients', 'Known customers']].map(([k, l], i) => el('div', { className: 'panel' }, el('h2', {}, l), chips(c, k, P, l, TINTS[i])))),
      el('div', { className: 'panel' }, el('h2', {}, 'More details'), extras(c, P)),
      el('div', { className: 'panel' }, el('h2', {}, 'You'), el('p', { className: 'dim' }, 'Used to sign your messages.'), el('div', { className: 'facts' }, you('name', 'Name'), you('title', 'Job title'), you('phone', 'Phone'))),
      ws.sources?.length ? el('div', { className: 'panel' }, el('h2', {}, 'Researched from'), el('ul', { className: 'plain' }, ws.sources.map((s) => el('li', {}, link(s.url, s.title))))) : ''];
  },

  icp() {
    const i = ws.icp, P = 'icp', group = (title, ic, tint, ...lists) => { const n = el('div', { className: 'panel' }, el('h2', {}, el('span', { className: 'chip' }, icon(ic)), title), lists.map(([k, l], x) => el('div', { style: x ? 'margin-top:14px' : '' }, el('h3', { style: 'margin-bottom:6px' }, l), chips(i, k, P, l, tint)))); n.style.setProperty('--o', `var(--${tint})`); return n; };
    return [el('div', { className: 'top' }, el('div', {}, el('h1', { className: 't' }, 'Ideal customer profile'), el('p', { className: 'lead' }, 'Prepared by AI from your company profile and web research. Every lead is scored against this, so correct anything that looks wrong.')), research('icp')),
      el('div', { className: 'banner' }, el('div', { style: 'flex:1;min-width:0' }, edit(i, 'summary', P, { placeholder: 'Describe your best customer', label: 'Summary' }))),
      el('div', { className: 'icpgrid' },
        group('People', 'client', 'client', ['positions', 'Ideal positions'], ['seniority', 'Seniority'], ['departments', 'Departments']),
        group('Locations', 'pin', 'company', ['domesticLocations', 'Domestic'], ['internationalLocations', 'International']),
        group('Companies', 'company', 'openers', ['industries', 'Industries'], ['companySizes', 'Company sizes'], ['companyTypes', 'Company types']),
        group('Why they buy', 'openers', 'fit', ['painPoints', 'Problems you solve'], ['buyingSignals', 'Signs they may buy now']),
        group('Finding them', 'sources', 'client', ['keywords', 'Search keywords']),
        group('Not a fit', 'enquiry', 'enquiry', ['exclusions', 'Score these low'])),
      el('div', { className: 'panel' }, el('h2', {}, 'More details'), el('div', { className: 'facts', style: 'margin-bottom:12px' }, el('div', {}, el('label', {}, 'Typical deal'), edit(i, 'dealSize', P, { label: 'Typical deal' }))), extras(i, P))];
  },

  layout() {
    const pv = preview(ui, approach), list = el('div', {});
    const change = async () => { pv.paint(ui, approach); await saved(); };
    const paint = () => {
      const lay = ui.layout[approach], name = (s) => (approach === 'outbound' && OUTBOUND[s]) || SECTIONS[s][0];
      const ul = sortable(el('ul', { className: 'sort' }, lay.map((s) => {
        const sub = s.fields.length ? sortable(el('ul', { className: 'sort sub', hidden: true }, s.fields.map((f) => { const l = SECTIONS[s.id][1][f.id], li = el('li', {}, el('div', { className: 'item' }, grip(l), el('b', {}, l), toggle(f.on, l, (on) => { f.on = on; change(); }))); li.dataset.id = f.id; return li; })), (ids) => { s.fields = reorder(s.fields, ids); change(); }) : '';
        const open = sub && el('button', { className: 'quiet', 'aria-expanded': 'false', onclick: () => { sub.hidden = !sub.hidden; open.textContent = sub.hidden ? 'Details' : 'Close'; open.setAttribute('aria-expanded', String(!sub.hidden)); } }, 'Details');
        const li = el('li', {}, el('div', { className: 'item' }, grip(name(s.id)), el('b', {}, name(s.id)), open, toggle(s.on, name(s.id), (on) => { s.on = on; change(); })), sub); li.dataset.id = s.id; return li;
      })), (ids) => { ui.layout[approach] = reorder(ui.layout[approach], ids); change(); });
      list.replaceChildren(el('div', { className: 'seg tabs', role: 'radiogroup', 'aria-label': 'Approach' }, ['inbound', 'outbound'].map((m) => el('button', { role: 'radio', 'aria-checked': String(m === approach), onclick: () => { approach = m; paint(); pv.paint(ui, m); } }, m === 'inbound' ? 'Inbound' : 'Outbound'))),
        el('div', { className: 'panel' }, el('p', { className: 'dim' }, approach === 'inbound' ? 'Used when someone writes to you.' : 'Used for LinkedIn profiles, websites and emails you sent.'), ul, el('button', { className: 'quiet', onclick: () => { ui.layout[approach] = defaultLayout(approach); paint(); change(); } }, 'Reset to default')));
    };
    paint();
    return [el('h1', { className: 't' }, 'Arrangement'), el('p', { className: 'lead' }, 'Drag sections up or down. Open Details to reorder or hide what is inside. SarvāLens picks inbound or outbound for each page by itself.'), el('div', { className: 'two' }, list, pv.node)];
  },

  buttons() {
    const pv = preview(ui, approach), box = el('div', { className: 'panel' });
    const change = async () => { pv.paint(ui, approach); await saved(); };
    const HINT = { ai: 'Tell the AI what to write, for example: Write a 40-word follow-up', link: 'https://www.linkedin.com/search/results/all/?keywords={company}', copy: 'Hello {first}, thank you for your time.' };
    const paint = (focusId) => {
      const ul = sortable(el('ul', { className: 'sort' }, ui.buttons.map((b) => {
        const custom = b.kind !== 'builtin', label = b.name || BUILTIN[b.id] || 'Button';
        const name = el('input', { value: b.name, placeholder: BUILTIN[b.id] || 'Button name', maxLength: 40, 'aria-label': 'Button name', oninput: () => { b.name = name.value; change(); } });
        const li = el('li', {}, el('div', { className: 'item btnrow' }, grip(label), el('input', { type: 'color', value: buttonColour(ui, b), 'aria-label': 'Colour of ' + label, oninput: (e) => { b.colour = e.target.value; change(); } }), name,
          custom ? el('select', { 'aria-label': 'What it does', onchange: (e) => { b.kind = e.target.value; paint(); change(); } }, [['ai', 'Write with AI'], ['link', 'Open a link'], ['copy', 'Copy text']].map(([v, t]) => el('option', { value: v, selected: b.kind === v }, t))) : '',
          toggle(b.on, label, (on) => { b.on = on; change(); }), custom ? el('button', { className: 'chipx', 'aria-label': 'Delete ' + label, onclick: () => { ui.buttons = ui.buttons.filter((x) => x !== b); paint(); change(); } }, '×') : '',
          custom ? el('input', { className: 'wide', value: b.value || '', placeholder: HINT[b.kind], 'aria-label': 'Instructions, link or text', oninput: (e) => { b.value = e.target.value; change(); } }) : ''));
        li.dataset.id = b.id; if (b.id === focusId) requestAnimationFrame(() => name.focus()); return li;
      })), (ids) => { ui.buttons = reorder(ui.buttons, ids); change(); });
      box.replaceChildren(ul, el('div', { className: 'line' }, el('button', { className: 'primary', onclick: () => { const b = { id: 'c' + Date.now(), kind: 'ai', name: '', value: '', on: true, slot: ui.buttons.length }; ui.buttons.push(b); paint(b.id); change(); } }, 'Add a button'), el('button', { className: 'quiet', onclick: () => { ui.buttons = [...defaultButtons(), ...ui.buttons.filter((b) => b.kind !== 'builtin')]; paint(); change(); } }, 'Reset the built-in buttons')),
        el('p', { className: 'dim', style: 'margin:14px 0 0' }, 'In links and text you can use {name}, {first}, {company}, {email}, {phone}, {title}, {website}, {need} and {location}.'));
    };
    paint();
    return [el('h1', { className: 't' }, 'Action buttons'), el('p', { className: 'lead' }, 'Rename, recolour, hide or reorder the buttons, and add your own.'), el('div', { className: 'two' }, box, pv.node)];
  },

  look() {
    let draft = structuredClone(ui); const pv = preview(draft), box = el('div', {}), bar = el('div', { className: 'apply', hidden: true });
    const dirty = () => { pv.paint(draft, approach); bar.hidden = JSON.stringify(draft) === JSON.stringify(ui); };
    const paint = () => {
      const now = { ...THEMES[draft.theme], ...draft.colours };
      const card = ([id, t]) => { const m = el('div', { className: 'mock' }, el('i', { className: 'h', style: `background:linear-gradient(135deg,${t.hero},${t.hero2})` }), ['fit', 'company', 'client'].map((k) => el('i', { className: 'c', style: `background:${mix(t.card, t[k], .2)}` })), el('div', {}, t.buttons.slice(0, 4).map((b) => el('i', { style: 'background:' + b })))); m.style.background = `linear-gradient(160deg,${t.bg},${t.bg2})`;
        return el('button', { className: 'theme', 'aria-pressed': String(draft.theme === id), onclick: () => { draft.theme = id; draft.colours = {}; paint(); dirty(); } }, m, el('span', {}, t.name, ui.theme === id ? el('em', {}, 'In use') : '')); };
      box.replaceChildren(
        el('div', { className: 'panel' }, el('h2', {}, 'Themes'), el('div', { className: 'themes' }, Object.entries(THEMES).map(card))),
        el('div', { className: 'panel' }, el('h2', {}, 'Font and buttons'), el('div', { className: 'opts' },
          el('label', { className: 'field' }, el('span', {}, 'Font'), el('select', { onchange: (e) => { draft.font = e.target.value; dirty(); } }, Object.keys(FONTS).map((f) => el('option', { value: f, selected: draft.font === f, style: `font-family:${FONTS[f]}` }, f)))),
          el('label', { className: 'field' }, el('span', { id: 'sz' }, `Text size: ${draft.size}`), el('input', { type: 'range', min: 12, max: 18, value: draft.size, oninput: (e) => { draft.size = +e.target.value; $('sz').textContent = 'Text size: ' + draft.size; dirty(); } })),
          el('label', { className: 'field' }, el('span', {}, 'Button style'), el('select', { onchange: (e) => { draft.buttonStyle = e.target.value; dirty(); } }, [['glass', 'Glass'], ['solid', 'Solid'], ['soft', 'Soft'], ['outline', 'Outline']].map(([v, t]) => el('option', { value: v, selected: draft.buttonStyle === v }, t)))))),
        el('div', { className: 'panel' }, el('h2', {}, 'Colours'), el('p', { className: 'dim' }, 'Text colours adjust by themselves so everything stays readable.'), el('div', { className: 'swatches' }, Object.entries(COLOURS).map(([k, l]) => el('label', {}, el('input', { type: 'color', value: now[k], oninput: (e) => { draft.colours[k] = e.target.value; dirty(); } }), l)),
          Array.from({ length: 6 }, (_, n) => el('label', {}, el('input', { type: 'color', value: (draft.colours.buttons || THEMES[draft.theme].buttons)[n], oninput: (e) => { draft.colours.buttons = [...(draft.colours.buttons || THEMES[draft.theme].buttons)]; draft.colours.buttons[n] = e.target.value; dirty(); } }), 'Button colour ' + (n + 1)))),
          el('button', { className: 'quiet', onclick: () => { draft.colours = {}; paint(); dirty(); } }, 'Reset colours to this theme')));
    };
    bar.append(el('span', {}, 'You’re looking at a preview.'), el('button', { className: 'quiet', onclick: () => { draft = structuredClone(ui); paint(); dirty(); } }, 'Discard'), el('button', { className: 'primary', onclick: async () => { ui = structuredClone(draft); await saved(); paint(); dirty(); toast('Applied'); } }, 'Apply'));
    paint();
    return [el('h1', { className: 't' }, 'Appearance'), el('p', { className: 'lead' }, 'Pick a theme or change a colour, check the preview, then apply it.'), el('div', { className: 'two' }, el('div', {}, box, bar), pv.node)];
  },

  async data() {
    const sheet = await api('/sheet'), day = new Date().toISOString().slice(0, 10);
    const file = el('input', { type: 'file', accept: '.json,.csv', hidden: true, onchange: async () => { const x = file.files[0]; file.value = ''; if (!x) return; try { const r = await api('/restore', { text: await x.text() }); ui = await loadUi(); await saved(); ws = (await api('/workspace')).workspace; await show('data'); toast(`Restored, with ${r.leads} ${r.leads === 1 ? 'lead' : 'leads'}`); } catch (e) { toast(e.message); } } });
    const url = el('input', { type: 'url', value: sheet.url, placeholder: 'https://script.google.com/macros/s/…/exec' }), secret = el('input', { type: 'password', autocomplete: 'off', placeholder: sheet.hasSecret ? 'Saved. Type to change it.' : 'The SECRET you chose' });
    const erase = el('button', { className: 'quiet', onclick: async () => { if (!erase.dataset.sure) { erase.dataset.sure = 1; erase.textContent = 'Erase keys, leads and settings? Click to confirm'; return; } await api('/erase'); location.reload(); } }, 'Erase everything');
    return [el('h1', { className: 't' }, 'Your data'), el('p', { className: 'lead' }, 'Everything is stored in this browser on this computer. Removing SarvāLens from Chrome also removes it, so download a backup now and then.'),
      el('div', { className: 'panel' }, el('h2', {}, 'Backup'), el('p', { className: 'dim' }, 'Holds your leads, company profile, ICP and design. API keys are never included.'), el('div', { className: 'line' }, el('button', { className: 'primary', onclick: async () => download(`sarvalens-backup-${day}.json`, JSON.stringify(await api('/backup')), 'application/json') }, 'Download backup'), el('button', { onclick: () => file.click() }, 'Restore a backup'), file)),
      el('div', { className: 'panel' }, el('h2', {}, 'Leads'), el('p', { className: 'dim' }, 'Open the list in Excel or Google Sheets, or bring in the CSV from SarvāLens 2.'), el('div', { className: 'line' }, el('button', { onclick: async () => download('sarvalens-leads.csv', await api('/leads/csv'), 'text/csv') }, 'Download CSV'), el('button', { onclick: () => file.click() }, 'Import CSV'))),
      el('form', { className: 'panel', onsubmit: async (e) => { e.preventDefault(); try { await allowSites(); await api('/sheet', { url: url.value.trim(), secret: secret.value.trim() }); secret.value = ''; toast(url.value.trim() ? 'Saved leads will also go to your Sheet' : 'Google Sheet copy is off'); } catch (x) { toast(x.message); } } }, el('h2', {}, 'Copy to Google Sheets'), el('p', { className: 'dim' }, 'Optional. ', link('https://github.com/sukantadas194/SarvaLens/tree/main/apps-script', 'See the setup steps')), el('label', { className: 'field' }, el('span', {}, 'Web app address'), url), el('label', { className: 'field' }, el('span', {}, 'Secret'), secret), el('button', { type: 'submit' }, 'Save')),
      el('div', { className: 'panel' }, el('h2', {}, 'Start over'), erase)];
  },
};

async function show(id, first) {
  await Promise.all(['company', 'icp', 'user'].map(flush));
  here = id; history.replaceState(null, '', '#' + id);
  $('menu').replaceChildren(el('div', { className: 'brand' }, el('img', { src: 'logo.svg', alt: '', width: 30, height: 30 }), 'SarvāLens'), ...Object.entries(PAGES).map(([k, [ic, l]]) => el('button', { 'aria-current': k === id ? 'page' : null, onclick: () => show(k) }, icon(ic, 18), l)),
    ws ? el('div', { className: 'who' }, 'Signed in as ', el('div', {}, ws.user.email), el('button', { onclick: async () => { await api('/workspace/signout'); ws = null; show('company'); } }, 'Sign out')) : '');
  const needs = (id === 'company' || id === 'icp') && !ws;
  try {
    if (needs) { await signInForm($('body'), (w) => { ws = w; show('company', true); }); return; }
    const out = await views[id](); if (here === id) $('body').replaceChildren(...(first ? [el('div', { className: 'notice soft', style: 'margin:0 0 18px' }, 'You’re ready. Open an email, a LinkedIn profile or a company website, press Alt+S, then press Analyse. You can also open SarvāLens from the puzzle icon at the top of Chrome.')] : []), ...out.flat().filter(Boolean));
  } catch (e) { $('body').replaceChildren(el('div', { className: 'notice' }, e.message), el('button', { className: 'primary', style: 'margin-top:12px', onclick: start }, 'Try again')); }
}
async function start() {
  ui = await loadUi(); applyLook(document.documentElement, ui);
  try { ws = (await api('/workspace')).workspace; } catch { ws = null; }
  const want = location.hash.slice(1); show(PAGES[want] ? want : 'company');
}
addEventListener('pagehide', () => Object.keys(waiting).forEach(flush));
start();
