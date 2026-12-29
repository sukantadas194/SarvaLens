const $ = (id) => document.getElementById(id);
const PAGES = { company: ['company', 'Company profile'], icp: ['icp', 'Ideal customer'], keys: ['key', 'AI and search'], enrich: ['enriched', 'Enrichment'], layout: ['layout', 'Arrangement'], buttons: ['lightning', 'Action buttons'], look: ['look', 'Appearance'], data: ['data', 'Your data'], update: ['update', 'Updates'] };
const GROUPS = [['What you sell', ['company', 'icp']], ['Connections', ['keys', 'enrich']], ['The panel', ['layout', 'buttons', 'look']], ['SarvāLens', ['data', 'update']]];
let ui = null, ws = null, here = 'company', approach = 'inbound';

const FACTORS = (o) => Object.entries({ industry: ['Industry', 'must'], position: ['Position', 'must'], need: ['Need for what you sell', 'important'], size: ['Company size', 'important'], location: ['Location', 'important'], type: ['Kind of company', 'nice'], signals: ['Buying signals', 'nice'] }).map(([id, [name, weight]]) => ({ id, name, weight, match: 'ideal', why: '', ...o[id] }));
const SAMPLE = {
  kind: 'email', promotional: 'NO', clientName: 'Asha Demo', designation: 'Operations Head', companyName: 'Demo Retail Pvt Ltd', clientEmail: 'asha@demo.example', senderEmail: 'asha@demo.example', mobile: '9876543210', clientLinkedin: 'https://www.linkedin.com/in/asha-demo', location: 'Mohali, Punjab', at: Date.now(), ms: 6200,
  enquiryFor: 'A new online store with stock and order tracking', conclusion: 'A clear request with a budget holder. Offer a call this week.', talkingPoints: ['You mentioned order tracking. Is that slowing your team down today?'],
  recommendedSolution: { matchType: 'EXACT MATCH', products: [{ name: 'E-commerce development', details: 'Store, stock and order tracking' }], gapAnalysis: '', recommendation: 'Send two similar projects and suggest a time to talk.' },
  customerSuitability: { priority: 'HIGH', score: 8.6, fit: 8.7, interest: 8.4, label: 'Strong fit', recommendation: 'Reply today and offer a call.', known: 6, of: 7, factors: FACTORS({ industry: { why: 'Retail, one of your industries' }, position: { weight: 'important', why: 'Operations Head is on your list' }, need: { why: 'Asks for an online store' }, size: { why: '51-200 people, you target 11-500' }, location: { match: 'close', why: 'Mohali is in your country, but not on your list' }, type: { why: 'Private company' }, signals: { match: 'unknown' } }) },
  personas: [{ name: 'Asha Demo', title: 'Operations Head', email: 'asha@demo.example', phone: '9876543210', linkedin: 'https://www.linkedin.com/in/asha-demo', main: true }, { name: 'Ravi Demo', title: 'Director', email: '', phone: '', linkedin: 'https://www.linkedin.com/in/ravi-demo', source: 'https://demo.example/team' }],
  assess: { chances: [{ finding: 'Orders are taken by phone and there is no cart on the site.', offer: 'E-commerce development', why: 'would let customers order and track by themselves.', source: 'https://demo.example' }] },
  enrichment: { data: { email: 'asha@demo.example', phone: '+91 98765 43210', size: '51-200' }, from: { email: 'Apollo.io', phone: 'Lusha', size: 'Apollo.io' }, tried: [{ name: 'Apollo.io', fields: 2 }, { name: 'Lusha', fields: 1 }] },
  companyProfile: { companyName: 'Demo Retail Private Limited', businessType: 'Private limited company', kindIcon: 'org', industry: 'Retail', coreProducts: 'Home goods, Cookware', headquarters: 'Mohali, Punjab', companySize: '51-200 employees', gstin: '', taxName: 'GSTIN', taxLook: 'https://services.gst.gov.in/services/searchtp', website: 'demo.example', social: { linkedin: 'https://www.linkedin.com/company/demo', instagram: 'https://instagram.com/demo' }, factSources: { industry: 'https://demo.example/about' }, confidence: 'Medium, 5 of 8 key facts found' }, sources: [{ title: 'About', url: 'https://demo.example/about' }],
};
const sample = (mode) => mode === 'inbound' ? { ...SAMPLE, mode } : { ...SAMPLE, mode, kind: 'linkedin', ms: 9400, senderEmail: '', customerSuitability: { ...SAMPLE.customerSuitability, interest: null, recommendation: 'Contact them now with a personal message.' } };

function preview(look = ui, mode = approach) { const n = el('div', { className: 'preview', tabIndex: 0, 'aria-label': 'Live preview' }); const paint = (l = look, m = mode) => { const y = n.scrollTop; applyLook(n, l); const old = n.querySelector(':scope > .sky'), keep = old?.classList.contains(SKY[l.theme]) && !!(liveOn = l.live !== false) === (l.live !== false) ? old : skyFor(l); rearrange(() => [...n.querySelectorAll('.cards > *')], () => n.replaceChildren(...[keep].filter(Boolean), ...drawResult(sample(m), l, { preview: true, positions: ['Purchase Manager', 'IT Head'] }).filter(Boolean)), (x) => x.getAttribute('aria-label') || x.className); n.scrollTop = y; }; paint(); return { node: el('div', { className: 'aside' }, el('span', {}, 'Live preview with sample data'), n), paint }; }
const saved = async () => { await saveUi(ui); applyLook(document.documentElement, ui); };

// Drag with a mouse or finger, or focus the handle and use the arrow keys.
function sortable(list, done) {
  list.addEventListener('pointerdown', (e) => {
    const grip = e.target.closest('.grip'), item = grip?.closest('li');
    if (!item || item.parentNode !== list) return;
    e.preventDefault(); grip.setPointerCapture(e.pointerId); item.classList.add('dragging'); const top0 = item.getBoundingClientRect().top, y0 = e.clientY; let shift = 0; const put = (y) => { item.style.translate = ''; const r = item.getBoundingClientRect().top; shift = stilled() ? 0 : top0 + y - y0 - r; item.style.translate = `0 ${shift}px`; }, spot = (x) => { const r = x.getBoundingClientRect(); return r.top - (parseFloat(getComputedStyle(x).translate.split(' ')[1]) || 0) + r.height / 2; };
    const move = (m) => {
      const others = [...list.children].filter((x) => x !== item), next = others.find((x) => m.clientY < spot(x));
      if ((next || null) !== item.nextSibling) rearrange(() => others, () => { const i = next ? others.indexOf(next) : others.length, after = (x) => item.compareDocumentPosition(x) & 4; others.slice(0, i).filter(after).forEach((x) => list.insertBefore(x, item)); others.slice(i).filter((x) => !after(x)).reverse().forEach((x) => list.insertBefore(x, item.nextSibling)); }); /* the held item itself never leaves the page, or the browser would let go of it */ put(m.clientY);
    };
    const up = () => { grip.removeEventListener('pointermove', move); item.classList.remove('dragging'); item.style.translate = ''; if (Math.abs(shift) > 1) tween(item, [{ translate: `0px ${shift}px` }, { translate: '0px 0px' }]); done([...list.children].map((x) => x.dataset.id)); };
    grip.addEventListener('pointermove', move); grip.addEventListener('lostpointercapture', up, { once: true });
  });
  list.addEventListener('keydown', (e) => {
    const grip = e.target.closest('.grip'), item = grip?.closest('li');
    if (!item || item.parentNode !== list || !/^Arrow(Up|Down)$/.test(e.key)) return;
    e.preventDefault(); const to = e.key === 'ArrowUp' ? item.previousSibling : item.nextSibling?.nextSibling;
    if (e.key === 'ArrowUp' && !to || e.key === 'ArrowDown' && !item.nextSibling) return;
    rearrange(() => [...list.children], () => list.insertBefore(item, to || null)); grip.focus(); done([...list.children].map((x) => x.dataset.id));
  });
  return list;
}
const grip = (name) => el('button', { className: 'grip', title: 'Drag, or use the arrow keys', 'aria-label': `Move ${name}. Use the up and down arrow keys.` }, icon('grip', 20));
const toggle = (on, name, change) => el('input', { type: 'checkbox', className: 'switch', role: 'switch', checked: on, 'aria-label': 'Show ' + name, onchange: (e) => change(e.target.checked) });
const title = (h, lead, action) => el('header', { className: 'top' }, el('div', {}, el('h1', { className: 't' }, h), el('p', { className: 'lead' }, lead)), action || '');
const spec = (label, body, hint) => el('section', { className: 'spec' }, el('div', {}, el('h2', {}, label), hint ? el('p', { className: 'dim' }, hint) : ''), el('div', {}, body));
const reorder = (arr, ids) => ids.map((id) => arr.find((x) => x.id === id));

// ---------- company and ICP editing: click any text to change it ----------
const timers = {}, waiting = {}, base = {};
const PARTS = ['company', 'icp', 'user'], mark = () => { for (const p of PARTS) base[p] = structuredClone(ws?.[p] || {}); }; // how each part looked when it was shown
function keep(part) {
  clearTimeout(timers[part]); waiting[part] = true;
  timers[part] = setTimeout(() => flush(part), 300);
}
async function flush(part) {
  if (!waiting[part]) return;
  waiting[part] = false; clearTimeout(timers[part]);
  const data = Object.fromEntries(Object.entries(ws[part]).filter(([k, v]) => JSON.stringify(v) !== JSON.stringify(base[part]?.[k]))); // only what you changed is saved, so new research is never put back to the old values
  if (!Object.keys(data).length) return;
  try { const r = await api('/workspace/save', { part, data, id: ws.id }); Object.assign(base[part], structuredClone(data)); ws.rev = r.workspace.rev; ws.edited = r.workspace.edited; toast('Saved'); } catch (e) { toast(e.message); }
}
function edit(obj, key, part, props = {}) {
  const fit = () => { if (!CSS.supports('field-sizing', 'content')) { t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; } };
  const t = el('textarea', { rows: 1, className: 'edit ' + (props.cls || ''), value: obj[key] || '', placeholder: props.placeholder || 'Add', 'aria-label': props.label || key, oninput: () => { obj[key] = t.value; fit(); keep(part); } });
  requestAnimationFrame(fit); return t;
}
function chips(obj, key, part, label, tint) {
  const box = el('div', { className: 'chips' }); if (tint) box.style.setProperty('--o', `var(--${tint})`);
  const paint = (focus) => {
    const add = el('input', { placeholder: 'Add', 'aria-label': 'Add to ' + label, onkeydown: (e) => { if (e.key === 'Enter' && add.value.trim()) { e.preventDefault(); put(); } }, onblur: () => add.value.trim() && put(false) });
    const put = (again = true) => { const v = add.value.split(',').map((x) => x.trim()).filter((x) => x && !obj[key].includes(x)); add.value = ''; obj[key].push(...v); keep(part); glide(() => paint(again)); };
    box.replaceChildren(...obj[key].map((v, i) => el('span', {}, v, iconButton('close', 'Remove ' + v, () => { obj[key].splice(i, 1); keep(part); glide(() => paint()); }, { className: 'chipx', size: 16 }))), add);
    if (focus) add.focus();
  }, glide = (f) => rearrange(() => [...box.querySelectorAll(':scope > span')], f);
  paint(); return box;
}
function extras(obj, part) {
  const box = el('div', {}), paint = () => box.replaceChildren(el('div', { className: 'facts' }, obj.extra.map((x, i) => el('div', { className: 'x' }, el('div', { style: 'flex:1;min-width:0' }, edit(x, 'label', part, { cls: 'name', placeholder: 'Name', label: 'Detail name' }), edit(x, 'value', part, { placeholder: 'Value', label: 'Detail value' })), iconButton('close', 'Remove ' + x.label, () => { obj.extra.splice(i, 1); keep(part); paint(); }, { size: 16 })))),
    el('button', { className: 'quiet add', onclick: () => { obj.extra.push({ label: 'New detail', value: '' }); keep(part); paint(); } }, icon('plus', 16), 'Add a detail'));
  paint(); return box;
}
function research(what) {
  const edited = ws.edited[what]?.length, start = async (replace) => { await allowSites(); await flush(what); $('body').replaceChildren(await buildProgress(what, replace, (w) => { ws = w; show(here); })); };
  return el('div', { className: 'line' }, el('button', { onclick: () => start(false) }, icon('refresh', 16), 'Research again'), edited ? el('button', { title: 'Your own changes will be lost', onclick: (e) => { if (e.target.dataset.sure) start(true); else { e.target.dataset.sure = 1; e.target.textContent = 'Replace my edits? Click to confirm'; } } }, 'Start fresh') : '');
}

// Keys are kept in this browser only. After saving, only the last four characters are shown.
function keyChips(list, remove) { return list.map((k, i) => el('span', { className: 'keychip s-' + (k.state || 'unchecked'), title: k.why || { working: 'Working', unchecked: 'Not checked yet' }[k.state] || 'Saved' }, '•••• ' + k.tail, k.why ? el('em', {}, k.why) : '', iconButton('close', `Remove the key ending in ${k.tail}`, () => remove(i), { className: 'chipx', size: 16 }))); }
function keyForm(name, save) {
  const k = pasteBox({ placeholder: 'Paste one or more keys', 'aria-label': name + ' keys' }), b = el('button', { className: 'primary', type: 'submit' }, 'Add');
  return el('form', { className: 'keyform', onsubmit: async (e) => { e.preventDefault(); if (!k.value.trim()) return; b.disabled = true; try { await allowSites(); await save(k.value.trim()); toast(name + ' key added'); } catch (x) { toast(x.message); b.disabled = false; } } }, k, b);
}
const count = (n) => n ? `${n.toLocaleString('en-IN')} ${n === 1 ? 'call' : 'calls'} this month` : '';
// One row per service: who it is, how it's doing, its keys, and a place to add another.
function serviceRow(s, { drag, chips, form, extra, toggleOn, del }) {
  const slot = el('div', { className: 'slot' }), add = el('button', { className: 'quiet add', onclick: () => { if (slot.querySelector('.keyform')) return; const f = form(); slot.append(f); arrive([f], 0, -10); f.querySelector('textarea').focus(); } }, icon('plus', 16), s.keys.length ? 'Add another key' : 'Add key');
  const li = el('li', {}, el('div', { className: 'svc' }, drag ? grip(s.name) : '', el('div', { className: 'svcname' }, el('b', {}, s.name), el('span', { className: 'dim' }, [s.what, count(s.month)].filter(Boolean).join('. '))), extra || '', s.url || s.getKey ? el('a', { className: 'getkey', href: s.url || s.getKey, target: '_blank', rel: 'noreferrer' }, 'Get a key', icon('open', 16)) : '', del || '', toggleOn || ''),
    el('div', { className: 'keys' }, chips, add), slot);
  li.dataset.id = s.id; return li;
}

const views = {
  async enrich() {
    let d = await api('/enrich/settings'); const box = el('div', {}), checks = {};
    const push = async () => { try { d = await api('/enrich/settings', { auto: d.auto, all: d.all, order: d.services.map((s) => s.id), off: d.services.filter((s) => !s.on).map((s) => s.id), custom: d.services.filter((s) => s.own).map((s) => s.own) }); toast('Saved'); } catch (e) { toast(e.message); } };
    const opt = (k, title, hint) => el('label', { className: 'optrow' }, el('span', {}, el('b', {}, title), el('span', { className: 'dim' }, hint)), toggle(d[k], title, async (on) => { d[k] = on; await push(); }));
    const paint = () => {
      const ul = sortable(el('ul', { className: 'sort services' }, d.services.map((s) => {
        const own = (k, label, ph) => el('label', { className: 'field' }, el('span', {}, label), el('input', { value: s.own[k] || '', placeholder: ph, onchange: async (e) => { s.own[k] = e.target.value; await push(); if (k === 'name') paint(); } }));
        const li = serviceRow(s, { drag: true, chips: keyChips(s.keys.map((k, i) => i === s.keys.length - 1 && checks[s.id] === false ? { ...k, state: 'problem', why: 'Key not accepted' } : { ...k, state: checks[s.id] || s.month ? 'working' : 'unchecked' }), async (index) => { d = await api('/keys/remove', { service: s.id, index }); paint(); }), form: () => keyForm(s.name, async (key) => { const r = await api('/enrich/key', { service: s.id, key }); d = r.status; checks[s.id] = r.check.ok; paint(); }),
          del: s.own ? iconButton('trash', 'Delete ' + s.name, async () => { while (s.keys.length) { d = await api('/keys/remove', { service: s.id, index: 0 }); s.keys.pop(); } d.services = d.services.filter((x) => x.id !== s.id); await push(); paint(); }, { className: 'ib bad' }) : '', toggleOn: toggle(s.on, s.name, async (on) => { s.on = on; await push(); }) });
        if (s.own) li.append(el('div', { className: 'ownform' }, own('name', 'Name', 'My service'), own('header', 'Key header', 'Authorization'), own('url', 'Address', 'https://api.example.com/person?email={email}&linkedin={linkedin}'))); return li;
      })), async (ids) => { d.services = reorder(d.services, ids); await push(); });
      box.replaceChildren(
        el('section', { className: 'panel' }, el('h2', {}, 'When to enrich'), opt('auto', 'Enrich every lead by itself', 'Uses credits on every new lead. When off, press Enrich on the ones you want. Sales pitches are always skipped.'), opt('all', 'Ask every service', 'Uses more credits. When off, SarvāLens stops once it has an email and a phone number.')),
        el('section', { className: 'panel' }, el('h2', {}, 'Services'), el('p', { className: 'dim' }, 'Asked from top to bottom. Drag to change the order. With several keys for one service, the next key takes over when one runs out.'), ul,
          el('button', { className: 'quiet add', onclick: async () => { const id = 'own' + Date.now(); d.services.push({ id, name: 'My service', on: true, own: { id, name: 'My service', url: '', header: 'Authorization' } }); await push(); paint(); } }, icon('plus', 16), 'Add a service that isn’t listed')));
    };
    paint(); d.services.filter((s) => s.canCheck && s.hasKey).forEach((s) => api('/enrich/check', { service: s.id }).then((r) => { checks[s.id] = r.ok; if (!box.querySelector('.keyform')) paint(); }, () => {}));
    return [title('Enrichment', 'Connect the contact databases you already use. SarvāLens asks them for missing emails, phone numbers and company details, and bills your own account there.'), box];
  },

  async keys() {
    const box = el('div', {}); let busy = false;
    const paste = pasteBox({ placeholder: 'Paste keys, or everything in your .env file', 'aria-label': 'Keys to add' }), which = el('select', { 'aria-label': 'Service', hidden: true }, [['MISTRAL_API_KEY', 'Mistral'], ['COHERE_API_KEY', 'Cohere'], ['CLOUDFLARE_API_TOKEN', 'Cloudflare'], ['SERPER_API_KEY', 'Serper']].map(([v, t]) => el('option', { value: v }, t))), add = el('button', { className: 'primary', type: 'submit' }, 'Add keys');
    // Groq, Gemini, Hugging Face and Tavily keys are recognised by how they look. For the others you choose the service.
    paste.oninput = async () => { which.hidden = !paste.value.trim() || await api('/keys/read', { text: paste.value }).then(() => true, () => false); };
    const addKeys = async (text, chosen) => { const r = await api('/keys/paste', { text, chosen }); paint(r); toast(r.rejected ? `${r.saved} added, ${r.rejected} not accepted` : r.saved === 1 ? 'Key added' : r.saved ? r.saved + ' keys added' : 'You already have that key'); };
    const paint = (d) => {
      const left = (s) => { const q = s.keys.map((k) => k.quota).filter(Boolean); if (!q.length) return ''; if (q[0].left !== undefined) return el('span', { className: 'quota' }, `${q.reduce((a, x) => a + Number(x.left), 0).toLocaleString('en-IN')} ${q[0].unit}`); const used = q.reduce((a, x) => a + x.used, 0), limit = q.reduce((a, x) => a + x.limit, 0), i = el('i'); i.style.setProperty('--v', Math.min(100, 100 * used / limit) + '%'); return el('span', { className: 'quota' }, `${used.toLocaleString('en-IN')} of ${limit.toLocaleString('en-IN')} ${q[0].unit}`, i); };
      const group = (kind, h, hint) => el('section', { className: 'panel' }, el('h2', {}, h), el('p', { className: 'dim' }, hint), el('ul', { className: 'services' }, d.services.filter((s) => s.kind === kind).map((s) => serviceRow(s, { extra: left(s), chips: keyChips(s.keys, async (index) => paint(await api('/keys/remove', { name: s.keyName, index }))), form: () => keyForm(s.name, (key) => addKeys(key, s.keyName)) }))));
      box.replaceChildren(d.sites ? '' : el('section', { className: 'panel callout' }, el('div', {}, el('b', {}, 'Company websites are off'), el('p', { className: 'dim' }, 'Research is better when SarvāLens may read them.')), el('button', { onclick: async () => { await allowSites(); paint(await api('/usage')); } }, 'Allow websites')),
        el('form', { className: 'panel', onsubmit: async (e) => { e.preventDefault(); if (!paste.value.trim()) return; add.disabled = true; try { await allowSites(); await addKeys(paste.value, which.hidden ? '' : which.value); paste.value = ''; which.hidden = true; } catch (x) { toast(x.message); } add.disabled = false; } }, el('h2', {}, 'Add several at once'), el('div', { className: 'keyform wide2' }, paste, which, add)),
        group('AI', 'AI services', 'One is enough. With more services or more keys, they share the work and the next one steps in when one is busy.'), group('Search', 'Web research', 'Optional. Groq and Gemini can search by themselves, and these do it better.'));
    };
    const check = el('button', { onclick: async () => { if (busy) return; busy = true; check.lastChild.textContent = 'Checking'; try { paint(await api('/usage', { check: true })); } catch (e) { toast(e.message); } busy = false; check.lastChild.textContent = 'Check all keys'; } }, icon('refresh', 16), 'Check all keys');
    paint(await api('/usage')); check.click();
    return [title('AI and search', 'Your keys stay in this browser and go only to the service they belong to.', check), box];
  },

  company() {
    const c = ws.company, P = 'company', fact = (ic, k, l) => el('div', {}, el('label', {}, icon(ic, 16), l), edit(c, k, P, { label: l }));
    const offers = el('div', { className: 'offers' });
    const paint = () => offers.replaceChildren(...c.offerings.map((o, i) => el('div', { className: 'offer' }, edit(o, 'name', P, { cls: 'name', placeholder: 'Name', label: 'Offering name' }), edit(o, 'details', P, { placeholder: 'What is included', label: 'Details' }), el('select', { 'aria-label': 'Type', onchange: (e) => { o.type = e.target.value; keep(P); } }, el('option', { value: 'service', selected: o.type !== 'product' }, 'Service'), el('option', { value: 'product', selected: o.type === 'product' }, 'Product')), iconButton('close', 'Remove ' + o.name, () => { c.offerings.splice(i, 1); keep(P); glide(); }, { size: 16 }))),
      el('button', { className: 'quiet add', onclick: () => { c.offerings.push({ name: 'New offering', type: 'service', category: '', details: '' }); keep(P); glide(); } }, icon('plus', 16), 'Add a product or service')), glide = () => rearrange(() => [...offers.querySelectorAll('.offer')], paint, (n) => [...n.querySelectorAll('textarea')].map((t) => t.value).join());
    paint();
    const u = ws.user, you = (ic, k, l) => el('div', {}, el('label', {}, icon(ic, 16), l), edit(u, k, 'user', { label: l }));
    return [title('Company profile', 'Prepared for you and used to match every lead. Click any text to change it. Your changes are never overwritten.', research('company')),
      banner(c, P),
      spec('About', edit(c, 'description', P, { placeholder: 'What the company does', label: 'Description' })), spec('Who you help and how', edit(c, 'valueProposition', P, { label: 'Who you help and how' })), spec('What you offer', offers),
      spec('Company facts', el('div', { className: 'facts' }, fact('industry', 'industry', 'Industry'), fact('product', 'sells', 'You sell'), fact('segments', 'role', 'Your role'), fact('org', 'businessType', 'Type'), fact('people', 'companySize', 'Company size'), fact('calendar', 'founded', 'Date established'), fact('hq', 'headquarters', 'Headquarters'), fact('address', 'address', 'Address'), fact('phone', 'telephone', 'Phone'), fact('email', 'email', 'Email'), fact('web', 'website', 'Website'), fact('tax', 'gstin', Facts.taxName(Facts.countryOf(c.headquarters) || c.country || 'IN')))),
      spec('Why customers choose you', chips(c, 'differentiators', P, 'Why customers choose you')), spec('Markets you serve', chips(c, 'marketsServed', P, 'Markets you serve')), spec('Known customers', chips(c, 'clients', P, 'Known customers')), spec('Certificates and brands', chips(c, 'certifications', P, 'Certificates and brands')), socialRow(ws.social) ? spec('Social profiles', socialRow(ws.social)) : '', spec('More details', extras(c, P)),
      spec('You', el('div', { className: 'facts' }, you('user', 'name', 'Name'), you('role', 'title', 'Job title'), you('mobile', 'phone', 'Phone')), 'Used to sign your messages.'),
      ws.sources?.length ? spec('Researched from', el('ul', { className: 'srcs' }, ws.sources.map((s) => el('li', {}, link(s.url, s.title))))) : ''];
  },

  icp() {
    const i = ws.icp, P = 'icp', home = Facts.countryName(ws.company.country || Facts.countryOf(ws.company.headquarters)), row = (ic, k, l) => el('div', { className: 'icprow' }, el('h3', {}, icon(ic, 16), l), chips(i, k, P, l));
    return [title('Ideal customer', 'Prepared for you from your company profile and web research. Every lead is scored against this, so correct anything that looks wrong.', research('icp')),
      el('div', { className: 'head banner' }, headSky(ui), el('div', {}, edit(i, 'summary', P, { placeholder: 'Describe your best customer', label: 'Summary', cls: 'say' }))),
      spec('What counts most', el('div', { className: 'weights' }, Object.entries({ industry: 'Industry', position: 'Position', need: 'Need for what you sell', size: 'Company size', location: 'Location', type: 'Kind of company', signals: 'Buying signals' }).map(([k, l]) => el('label', {}, l, el('select', { onchange: (e) => { i.weights[k] = e.target.value; keep(P); } }, [['must', 'Must match'], ['important', 'Important'], ['nice', 'Nice to have'], ['off', 'Ignore']].map(([v, t]) => el('option', { value: v, selected: i.weights[k] === v }, t)))))), 'A lead that misses a must never scores above 3.9. Scores in Saved and History follow every change you make here. Industry, position and need are judged again when you next look at the lead.'),
      spec('Who buys', [row('segments', 'segments', 'Kinds of buyer')]),
      spec('People', [row('role', 'positions', 'Positions'), row('level', 'seniority', 'Seniority'), row('dept', 'departments', 'Departments')]),
      spec('Places', [row('home', 'domesticLocations', `In your country${home ? ', ' + home : ''}`), row('web', 'internationalLocations', 'International')]),
      spec('Companies', [row('industry', 'industries', 'Industries'), row('people', 'companySizes', 'Sizes'), row('bank', 'companyTypes', 'Types')]),
      spec('Why they buy', [row('problem', 'painPoints', 'Problems you solve'), row('signal', 'buyingSignals', 'Signs they may buy now'), row('eye', 'auditFocus', 'What to look for on their website and in news')]),
      spec('Finding them', [row('search', 'keywords', 'Search words')]), spec('Not a fit', [row('block', 'exclusions', 'Score these low')]),
      spec('Typical deal', edit(i, 'dealSize', P, { label: 'Typical deal' })), spec('More details', extras(i, P))];
  },

  layout() {
    const pv = preview(ui, approach), list = el('div', {});
    const change = async () => { pv.paint(ui, approach); await saved(); };
    const paint = () => {
      const lay = ui.layout[approach], name = (s) => (approach === 'outbound' && OUTBOUND[s]) || SECTIONS[s][0];
      const ul = sortable(el('ul', { className: 'sort' }, lay.map((s) => {
        const sub = s.fields.length ? sortable(el('ul', { className: 'sort sub', hidden: true }, s.fields.map((f) => { const l = SECTIONS[s.id][1][f.id], li = el('li', {}, el('div', { className: 'item' }, grip(l), el('b', {}, l), toggle(f.on, l, (on) => { f.on = on; change(); }))); li.dataset.id = f.id; return li; })), (ids) => { s.fields = reorder(s.fields, ids); change(); }) : '';
        const open = sub && el('button', { className: 'quiet', 'aria-expanded': 'false', onclick: () => { const o = open.getAttribute('aria-expanded') !== 'true'; unfold(sub, o); open.textContent = o ? 'Close' : 'Details'; open.setAttribute('aria-expanded', String(o)); } }, 'Details');
        const li = el('li', {}, el('div', { className: 'item' }, grip(name(s.id)), el('b', {}, name(s.id)), FOLDS(s.id) ? el('button', { className: 'fold', 'aria-pressed': String(s.open !== false), title: s.open !== false ? 'Starts open. Press to start closed.' : 'Starts closed. Press to start open.', onclick: () => { s.open = s.open === false; paint(); change(); } }, icon(s.open !== false ? 'up' : 'caret', 16), s.open !== false ? 'Starts open' : 'Starts closed') : '', open, toggle(s.on, name(s.id), (on) => { s.on = on; change(); })), sub); li.dataset.id = s.id; return li;
      })), (ids) => { ui.layout[approach] = reorder(ui.layout[approach], ids); change(); });
      list.replaceChildren(el('div', { className: 'seg tabs', role: 'radiogroup', 'aria-label': 'Approach', style: '--n:2' }, ['inbound', 'outbound'].map((m) => el('button', { role: 'radio', 'aria-checked': String(m === approach), onclick: () => { approach = m; paint(); pv.paint(ui, m); } }, m === 'inbound' ? 'Inbound' : 'Outbound'))),
        el('div', { className: 'panel' }, el('p', { className: 'dim' }, approach === 'inbound' ? 'Used when someone writes to you.' : 'Used for LinkedIn profiles, websites and emails you sent.'), ul, el('button', { className: 'quiet', onclick: () => { ui.layout[approach] = defaultLayout(approach); paint(); change(); } }, 'Reset to default'))); slide();
    }, slide = () => requestAnimationFrame(() => { const g = list.querySelector('.seg'); if (g) flow(g, g.querySelector('[aria-checked=true]'), 'approach', 'thumb'); });
    paint();
    return [title('Arrangement', 'Drag sections up or down, and choose which ones start open. Details lets you reorder or hide what is inside. SarvāLens picks inbound or outbound for each page by itself.'), el('div', { className: 'two' }, list, pv.node)];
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
          toggle(b.on, label, (on) => { b.on = on; change(); }), custom ? iconButton('trash', 'Delete ' + label, () => { ui.buttons = ui.buttons.filter((x) => x !== b); paint(); change(); }, { className: 'ib bad' }) : '',
          custom ? el('input', { className: 'below', value: b.value || '', placeholder: HINT[b.kind], 'aria-label': 'Instructions, link or text', oninput: (e) => { b.value = e.target.value; change(); } }) : ''));
        li.dataset.id = b.id; if (b.id === focusId) requestAnimationFrame(() => name.focus()); return li;
      })), (ids) => { ui.buttons = reorder(ui.buttons, ids); change(); });
      box.replaceChildren(ul, el('div', { className: 'line' }, el('button', { onclick: () => { const b = { id: 'c' + Date.now(), kind: 'ai', name: '', value: '', on: true, slot: ui.buttons.length }; ui.buttons.push(b); paint(b.id); change(); } }, 'Add a button'), el('button', { className: 'quiet', onclick: () => { ui.buttons = [...defaultButtons(), ...ui.buttons.filter((b) => b.kind !== 'builtin')]; paint(); change(); } }, 'Reset the built-in buttons')),
        el('p', { className: 'dim', style: 'margin:14px 0 0' }, 'In links and text you can use {name}, {first}, {company}, {email}, {phone}, {title}, {website}, {need} and {location}.'));
    };
    paint();
    return [title('Action buttons', 'The first button is the main one. The others appear as icons below it.'), el('div', { className: 'two' }, box, pv.node)];
  },

  look() {
    let draft = structuredClone(ui); const pv = preview(draft), box = el('div', {}), bar = el('div', { className: 'apply', hidden: true });
    const dirty = () => { pv.paint(draft, approach); bar.hidden = JSON.stringify(draft) === JSON.stringify(ui); };
    const paint = () => {
      const now = { ...THEMES[draft.theme], ...draft.colours };
      const card = ([id, t]) => { const m = el('div', { className: 'mock' }, tinySky(id), el('div', { className: 'h' }, el('i'), el('b')), el('div', { className: 'b' }, el('i'), el('i'), el('i'), el('u')));
        for (const [k, v] of Object.entries({ h: t.hero, g: t.bg, c: t.card, br: t.brass, a: t.accent, l: mix(t.card, inkOn(t.card), .16) })) m.style.setProperty('--' + k, v);
        return el('button', { className: 'theme', 'aria-pressed': String(draft.theme === id), onclick: () => { draft.theme = id; draft.colours = {}; paint(); dirty(); } }, m, el('span', {}, t.name, ui.theme === id ? el('em', {}, 'In use') : '')); };
      requestAnimationFrame(() => { const g = box.querySelector('.themes'), t = g?.querySelector('[aria-pressed=true] .mock'); if (t) flow(g, t, 'theme', 'halo', 4); });
      box.replaceChildren(
        el('div', { className: 'panel' }, el('h2', {}, 'Themes'), el('div', { className: 'themes' }, Object.entries(THEMES).map(card))),
        el('div', { className: 'panel' }, el('h2', {}, 'Font and buttons'), el('div', { className: 'opts' },
          el('label', { className: 'field' }, el('span', {}, 'Font'), el('select', { onchange: (e) => { draft.font = e.target.value; dirty(); } }, Object.keys(FONTS).map((f) => el('option', { value: f, selected: draft.font === f, style: `font-family:${FONTS[f]}` }, f)))),
          el('label', { className: 'field' }, el('span', { id: 'sz' }, `Text size: ${draft.size}`), el('input', { type: 'range', min: 12, max: 18, value: draft.size, oninput: (e) => { draft.size = +e.target.value; $('sz').textContent = 'Text size: ' + draft.size; dirty(); } })),
          el('label', { className: 'field' }, el('span', {}, 'Button style'), el('select', { onchange: (e) => { draft.buttonStyle = e.target.value; dirty(); } }, [['soft', 'Plain'], ['outline', 'Outline'], ['glass', 'Glass'], ['solid', 'Solid']].map(([v, t]) => el('option', { value: v, selected: draft.buttonStyle === v }, t)))), SKY[draft.theme] ? el('label', { className: 'optrow' }, el('span', {}, el('b', {}, 'Live background'), el('span', { className: 'dim' }, 'Moves behind the cards and answers your pointer. Turn it off for a still picture.')), toggle(draft.live !== false, 'Live sky', (on) => { draft.live = on; dirty(); })) : '')),
        el('div', { className: 'panel' }, el('h2', {}, 'Colours'), el('p', { className: 'dim' }, 'Text colours adjust by themselves so everything stays readable.'), el('div', { className: 'swatches' }, Object.entries(COLOURS).map(([k, l]) => el('label', {}, el('input', { type: 'color', value: now[k], oninput: (e) => { draft.colours[k] = e.target.value; dirty(); } }), l)),
          Array.from({ length: 6 }, (_, n) => el('label', {}, el('input', { type: 'color', value: (draft.colours.buttons || THEMES[draft.theme].buttons)[n], oninput: (e) => { draft.colours.buttons = [...(draft.colours.buttons || THEMES[draft.theme].buttons)]; draft.colours.buttons[n] = e.target.value; dirty(); } }), 'Button colour ' + (n + 1)))),
          el('button', { className: 'quiet', onclick: () => { draft.colours = {}; paint(); dirty(); } }, 'Reset colours to this theme')));
    };
    bar.append(el('span', {}, 'You’re looking at a preview.'), el('button', { className: 'quiet', onclick: () => { draft = structuredClone(ui); paint(); dirty(); } }, 'Discard'), el('button', { className: 'primary', onclick: async () => { ui = structuredClone(draft); await saved(); paint(); dirty(); toast('Applied'); } }, 'Apply'));
    paint();
    return [title('Appearance', 'Pick a theme or change a colour, check the preview, then apply it.'), el('div', { className: 'two' }, el('div', {}, box, bar), pv.node)];
  },

  async data() {
    const sheet = await api('/sheet'), priv = await api('/privacy'), day = new Date().toISOString().slice(0, 10);
    const file = el('input', { type: 'file', accept: '.json,.csv', hidden: true, onchange: async () => { const x = file.files[0]; file.value = ''; if (!x) return; try { const r = await api('/restore', { text: await x.text() }); ui = await loadUi(); await saved(); ws = (await api('/workspace')).workspace; await show('data'); toast(`Restored, with ${r.leads} ${r.leads === 1 ? 'lead' : 'leads'}`); } catch (e) { toast(e.message); } } });
    const url = el('input', { type: 'url', value: sheet.url, placeholder: 'https://script.google.com/macros/s/…/exec' }), secret = el('input', { type: 'password', autocomplete: 'off', placeholder: sheet.hasSecret ? 'Saved. Type to change it.' : 'The SECRET you chose' });
    const erase = el('button', { className: 'quiet bad', onclick: async () => { if (!erase.dataset.sure) { erase.dataset.sure = 1; erase.textContent = 'Erase keys, leads and settings? Click to confirm'; return; } await api('/erase'); location.reload(); } }, 'Erase everything');
    return [title('Your data', 'Everything is stored in this browser on this computer. Removing SarvāLens from Chrome also removes it, so download a backup now and then.'),
      el('section', { className: 'panel' }, el('h2', {}, 'Private emails'), el('p', { className: 'dim' }, 'With Auto on, these are not sent to any AI by themselves. The button in the panel still works on them.'),
        ...[['internal', 'Skip emails between colleagues', 'The sender and everyone it was sent to are at your company, including addresses such as mail.' + (ws?.id || 'yourcompany.com') + '.'], ['codes', 'Skip codes and password emails', 'One-time codes, sign-in alerts and password resets.']].map(([k, t, hint]) => el('label', { className: 'optrow' }, el('span', {}, el('b', {}, t), el('span', { className: 'dim' }, hint)), toggle(priv[k], t, async (on) => { priv[k] = on; await api('/privacy', priv); toast('Saved'); })))),
      el('div', { className: 'panel' }, el('h2', {}, 'Backup'), el('p', { className: 'dim' }, 'Holds your leads, history, research, company profile, ideal customer and design. Restoring adds to the leads and history you have. API keys are never included.'), el('div', { className: 'line' }, el('button', { className: 'primary', onclick: async () => download(`sarvalens-backup-${day}.json`, JSON.stringify(await api('/backup')), 'application/json') }, 'Download backup'), el('button', { onclick: () => file.click() }, 'Restore a backup'), file)),
      el('div', { className: 'panel' }, el('h2', {}, 'Leads'), el('p', { className: 'dim' }, 'Open the list in Excel or Google Sheets, or bring in the CSV from SarvāLens 2.'), el('div', { className: 'line' }, el('button', { onclick: async () => download('sarvalens-leads.csv', await api('/leads/csv'), 'text/csv') }, 'Download CSV'), el('button', { onclick: () => file.click() }, 'Import CSV'))),
      el('form', { className: 'panel', onsubmit: async (e) => { e.preventDefault(); try { await allowSites(); await api('/sheet', { url: url.value.trim(), secret: secret.value.trim() }); secret.value = ''; toast(url.value.trim() ? 'Saved leads will also go to your Sheet' : 'Google Sheet copy is off'); } catch (x) { toast(x.message); } } }, el('h2', {}, 'Copy to Google Sheets'), el('p', { className: 'dim' }, 'Optional. ', link('https://github.com/sukantadas194/SarvaLens/tree/main/apps-script', 'See the setup steps')), el('label', { className: 'field' }, el('span', {}, 'Web app address'), url), el('label', { className: 'field' }, el('span', {}, 'Secret'), secret), el('button', { type: 'submit' }, 'Save')),
      el('div', { className: 'panel' }, el('h2', {}, 'Start over'), el('p', { className: 'dim' }, 'Clearing the history means companies and people are researched again when you next see them.'), el('div', { className: 'line' }, el('button', { onclick: async () => { await api('/recent/clear'); toast('History cleared'); } }, 'Clear history'), erase))];
  },

  async update() {
    const box = el('div', {}), paint = (s, note) => {
      const step = (t, b) => el('section', { className: 'panel callout' }, el('div', {}, el('b', {}, t[0]), el('p', { className: 'dim' }, t[1])), b || ''), go = (label, fn, main) => el('button', { className: main ? 'primary' : '', onclick: async (e) => { const b = e.currentTarget; b.disabled = true; try { await allowSites(); paint(await fn()); } catch (x) { b.disabled = false; if (x.name !== 'AbortError') toast(x.message); } } }, label);
      const folder = el('ol', { className: 'howto' }, el('li', {}, 'Press the button and choose a place you’ll keep, such as Documents. If you installed from an unzipped folder, choose that folder.'), el('li', {}, 'When Chrome asks, allow SarvāLens to edit files there.'));
      const load = el('ol', { className: 'howto' }, el('li', {}, 'Open ', el('button', { className: 'quiet', style: 'padding:0 4px', onclick: () => chrome.tabs.create({ url: 'chrome://extensions' }) }, 'the Extensions page'), ' and press Load unpacked.'), el('li', {}, `Choose the folder “${s.place || 'SarvaLens'}” you picked here. Your keys and leads stay.`));
      box.replaceChildren(...{
        store: [step(['Updated by your browser’s store', `You have version ${s.version}. New versions arrive by themselves.`])],
        off: [step(['Turn on automatic updates', 'Do this once. After that, new versions install by themselves.'], go('Choose a folder', Updates.choose, true)), el('section', { className: 'panel' }, folder)],
        wrong: [step(['One step left', 'Chrome still runs SarvāLens from another place.'], go('Choose another folder', Updates.choose)), el('section', { className: 'panel' }, load)],
        ask: [step(['Chrome needs your OK again', 'Choose “Allow on every visit”, and it won’t ask any more.'], go('Allow', Updates.allow, true))],
        on: [step(['Automatic updates are on', 'New versions are checked for when you open the panel, and start when you close it.'], go('Choose another folder', Updates.choose))],
      }[s.state], el('section', { className: 'panel' }, el('h2', {}, `Version ${s.version}`), el('p', { className: 'dim' }, note || (s.latest && s.latest !== s.version ? `Version ${s.latest} is available.` : 'This is what you have now.')), el('div', { className: 'line' }, s.state === 'store' ? '' : el('button', { onclick: async (e) => { const b = e.currentTarget; b.disabled = true; try { const x = await Updates.update(true); if (x === 'ready') { toast('Installed. Restarting'); setTimeout(Updates.restart, 900); return; } paint(await Updates.status(), x === 'current' ? 'You have the newest version.' : 'A new version is out. Turn on automatic updates above, or download it and drop it on the Extensions page.'); } catch (x) { toast(x.message); b.disabled = false; } } }, icon('refresh', 16), 'Check now'), el('a', { className: 'getkey', href: 'https://github.com/sukantadas194/SarvaLens/releases', target: '_blank', rel: 'noreferrer' }, 'What’s new', icon('open', 16)))));
    };
    paint(await Updates.status()); return [title('Updates', 'Chrome updates extensions by itself only when they come from a store. This gives you the same thing for free.'), box];
  },
};

// The company's own card. It is built like a lead's card, and its ring shows how much of the profile is filled in.
const meter = (k, t) => { const m = lens(Math.round(k * 100) / 10); m.setAttribute('aria-label', t); m.querySelector('b').textContent = t; return m; };
function banner(c, P) {
  const need = ['name', 'tagline', 'description', 'valueProposition', 'industry', 'sells', 'role', 'businessType', 'companySize', 'founded', 'headquarters', 'address', 'telephone', 'email', 'website', 'gstin'], full = () => need.filter((k) => String(c[k] || '').trim()).length;
  const ring = el('button', { type: 'button', className: 'ring', onclick: () => { const t = [...$('body').querySelectorAll('.edit')].find((x) => !x.value.trim()); if (t) { t.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); t.focus({ preventScroll: true }); } } });
  const pills = el('ul', { className: 'pills' }), paint = () => { const n = full(), left = need.length - n; ring.setAttribute('aria-label', `${n} of ${need.length} details filled in.${left ? ' Go to the first empty one.' : ''}`); ring.title = left ? 'Go to the first empty detail' : 'Everything is filled in'; ring.replaceChildren(meter(n / need.length, `${Math.round(n / need.length * 100)}%`), el('span', {}, left ? left + ' to add' : 'Complete')); pills.replaceChildren(...[['industry', c.industry], ['hq', c.headquarters], ['people', c.companySize], ['web', String(c.website || '').replace(/^https?:\/\/(www\.)?|\/$/g, '')]].filter((x) => x[1]).map(([ic, t]) => el('li', {}, el('small', {}, { industry: 'Industry', hq: 'Headquarters', people: 'Company size', web: 'Website' }[ic]), el('span', {}, t)))); };
  paint(); const box = el('section', { className: 'head banner', 'aria-label': 'Your company' }, headSky(ui), el('div', { className: 'who' }, avatar(ws.logo, c.name || ws.id), el('div', {}, edit(c, 'name', P, { cls: 'big', placeholder: 'Company name', label: 'Company name' }), edit(c, 'tagline', P, { placeholder: 'Add a tagline', label: 'Tagline' })), ring), pills);
  setTimeout(() => $('body').addEventListener('input', () => { if (!box.isConnected) return; const was = parseFloat(ring.querySelector('.lens').style.getPropertyValue('--p')); paint(); const l = ring.querySelector('.lens'); if (parseFloat(l.style.getPropertyValue('--p')) !== was) fillRing(l, was); })); return box;
}

// The menu stays in place between pages. A pill flows from the old choice to the new one, and the page follows in the same direction.
const ORDER = GROUPS.flatMap((g) => g[1]);
function menu(id) {
  const m = $('menu'), who = ws?.user.email || ''; if (m.dataset.who !== who || !m.firstChild) { m.dataset.who = who;
    m.replaceChildren(el('div', { className: 'brand' }, el('img', { src: 'logo.svg', alt: '', width: 28, height: 28 }), 'SarvāLens'), ...GROUPS.flatMap(([g, ids]) => [el('h2', {}, g), ...ids.map((k) => { const b = el('button', { onclick: () => show(k) }, icon(PAGES[k][0], 20), PAGES[k][1]); b.dataset.page = k; return b; })]),
      ws ? el('div', { className: 'whoami' }, el('span', { title: ws.user.email }, ws.user.email), iconButton('signout', 'Sign out', async () => { await api('/workspace/signout'); ws = null; show('company'); })) : ''); }
  let to; for (const b of m.querySelectorAll('[data-page]')) if (b.dataset.page === id) { b.setAttribute('aria-current', 'page'); to = b; } else b.removeAttribute('aria-current');
  flow(m, to, 'menu', 'now');
}
let turn = 0;
async function swap(nodes, dir) {
  const b = $('body'), my = ++turn, go = !stilled() && b.firstChild && dir; if (go) { await b.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateY(${-10 * dir}px)` }], { duration: 110, easing: 'ease-in', fill: 'forwards' }).finished.catch(() => {}); if (my !== turn) return; }
  b.replaceChildren(...nodes); b.getAnimations().forEach((a) => a.cancel()); if (!dir) return; scrollTo(0, 0); if (!go) return;
  arrive(nodes.flatMap((n) => n.classList?.contains('two') || (n.nodeType === 1 && !n.matches('.head, .card, .panel, .spec, .top') && n.children.length > 1 && n.children.length < 12) ? [...n.children] : [n]), 0, 26 * dir);
}
async function show(id, first) {
  await Promise.all(['company', 'icp', 'user'].map(flush));
  const dir = Math.sign(ORDER.indexOf(id) - ORDER.indexOf(here)); here = id; history.replaceState(null, '', '#' + id); menu(id);
  mark(); const needs = (id === 'company' || id === 'icp') && !ws;
  try {
    if (needs) { await signInForm($('body'), (w) => { ws = w; show('company', true); }); return; }
    const out = await views[id](); if (here === id) await swap([...(first ? [el('div', { className: 'notice soft', style: 'margin:0 0 24px;border:0;border-radius:8px' }, icon('check', 20), 'You’re ready. Open an email, a LinkedIn profile or a company website, and press Alt+S. You can also open SarvāLens from the puzzle icon at the top of Chrome.')] : []), ...out.flat().filter(Boolean)], dir);
  } catch (e) { $('body').replaceChildren(el('div', { className: 'notice' }, e.message), el('button', { className: 'primary', style: 'margin-top:12px', onclick: start }, 'Try again')); }
}
async function start() {
  ui = await loadUi(); applyLook(document.documentElement, ui);
  try { ws = (await api('/workspace')).workspace; } catch { ws = null; }
  const want = location.hash.slice(1); show(PAGES[want] ? want : want === 'usage' ? 'keys' : 'company');
}
// Research that finishes in the panel shows here too, unless you are typing.
chrome.storage.onChanged.addListener(async (c) => { const n = ws && c['ws:' + ws.id]?.newValue; if (!n || !['company', 'icp'].includes(here) || n.builtAt === ws.builtAt && JSON.stringify(n.icp) === JSON.stringify(ws.icp) || Object.values(waiting).some(Boolean) || $('body').contains(document.activeElement) || $('body').querySelector('.progress, [aria-busy=true]')) return; ws = n; show(here); });
addEventListener('pagehide', () => Object.keys(waiting).forEach(flush));
start();
