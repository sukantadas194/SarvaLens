const $ = (id) => document.getElementById(id);
const NAMES = { email: 'Email', linkedin: 'LinkedIn profile', website: 'Website' };
let current = null, page = null, run = 0, ui = null, mode = 'auto', drawn = null;

function setEngine(on) { $('engine').textContent = on ? 'Ready' : 'Engine off'; $('engine').className = 'engine ' + (on ? 'on' : 'off'); }
async function ping() {
  let on = false;
  try { on = (await fetch(ENGINE + '/health')).ok; } catch { /* shown as Engine off */ }
  setEngine(on);
  if (on && $('view-lens').hidden && !$('view-sign').firstChild && $('view-leads').hidden) gate();
}
function notice(text, soft) { $('notice').hidden = !text; $('notice').textContent = text || ''; $('notice').classList.toggle('soft', !!soft); }

// No workspace means nobody is signed in yet.
async function gate() {
  try {
    const { workspace } = await api('/workspace');
    $('view-lens').hidden = !workspace; $('view-sign').hidden = !!workspace; $('nav').hidden = !workspace;
    if (workspace) $('view-sign').replaceChildren(); else await signInForm($('view-sign'), () => gate());
  } catch (e) { $('view-sign').hidden = false; $('view-sign').replaceChildren(); $('view-lens').hidden = true; $('nav').hidden = true; $('view-sign').append(el('p', { className: 'notice' }, e.message), el('button', { className: 'primary', onclick: () => gate() }, 'Try again')); }
}

async function readPage() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const inject = () => chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['read-page.js'] });
  let out;
  try { out = await inject(); }
  catch {
    if (!/^https?:/.test(tab.url || 'https:')) throw new Error('Chrome doesn’t allow extensions to read this page.');
    const origins = tab.url ? [new URL(tab.url).origin + '/*'] : ['https://*/*', 'http://*/*'];
    if (!await chrome.permissions.request({ origins })) throw new Error('SarvāLens needs your permission to read this website.');
    try { out = await inject(); } catch { throw new Error('Chrome doesn’t allow extensions to read this page.'); }
  }
  const p = out?.[0]?.result;
  if (!p) throw new Error('This page couldn’t be read. Reload it and try again.');
  if (p.error) throw new Error(p.error);
  return p;
}

async function fetchFiles(files) {
  const got = await Promise.all((files || []).map(async (f) => {
    try {
      if (!/^https:\/\/(mail\.google\.com|[\w-]+\.googleusercontent\.com)\//.test(f.url)) return null;
      const b = await (await fetch(f.url, { credentials: 'include', signal: AbortSignal.timeout(6000) })).blob();
      if (b.size > 5e6) return null;
      const data = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.onerror = no; r.readAsDataURL(b); });
      return { name: f.name, content_type: f.content_type, data };
    } catch { return null; }
  }));
  return got.filter(Boolean);
}

function step(name, ms) {
  const items = [...$('steps').children], i = items.findIndex((x) => x.dataset.s === name);
  items.forEach((x, n) => { x.className = n <= i ? 'done' : n === i + 1 ? 'now' : ''; });
  if (i >= 0 && ms !== undefined) items[i].replaceChildren(items[i].firstChild, el('time', {}, ms < 100 ? '0.1s' : (ms / 1000).toFixed(1) + 's'));
}

async function analyse(fresh) {
  const id = ++run;
  $('go').disabled = true; $('go').textContent = 'Working'; notice('');
  try {
    page = await readPage();
    $('where-kind').textContent = page.app || NAMES[page.kind]; $('where-title').textContent = page.title || page.url;
    $('welcome').hidden = true; $('result').hidden = false; $('steps').hidden = false;
    [...$('steps').children].forEach((x) => x.replaceChildren(x.firstChild)); step('none');
    current = null; const at = Date.now(); let d = { kind: page.kind, clientName: page.sender_name, at }; draw(d, true);
    const attachments = await fetchFiles(page.files);
    if (page.files?.length > attachments.length) notice('Some attachments couldn’t be read, so the result uses the rest of the email.', true);
    const { files, ...send } = page;
    await stream('/analyze', { ...send, attachments, mode, fresh: fresh === true }, (e) => {
      if (id !== run) return false;
      if (e.stage === 'error') throw new Error(e.data.message);
      if (e.stage === 'local') { const f = e.data.facts, c = f.contacts; Object.assign(d, { mode: e.data.mode, clientName: f.name, designation: f.designation, companyName: f.company, clientEmail: f.email, senderEmail: f.email, mobile: c.mobiles[0], telephone: c.landlines[0] }); showMode(e.data.mode); }
      if (e.stage === 'lead') Object.assign(d, e.data);
      if (e.stage === 'company') d.companyProfile = e.data;
      if (e.stage === 'final') current = d = { ...e.data, at, ms: e.ms };
      step(e.stage, e.ms); draw(d, e.stage !== 'final');
    });
    setEngine(true);
    if (!current && id === run) throw new Error('The analysis stopped before it finished. Try again.');
    if (current && id === run && current.promotional !== 'YES' && (await api('/enrich/settings')).auto) await enrich(true);
  } catch (e) { if (id === run) { notice(e.message); if (!current) { $('steps').hidden = true; $('result').hidden = true; } } }
  finally { if (id === run) { $('go').disabled = false; $('go').textContent = 'Analyse'; } }
}
function draw(d, loading) { drawn = [d, loading]; $('result').replaceChildren(...drawResult(d, ui, { loading, onAction: act })); }

function showMode(found) {
  $('mode').replaceChildren(...[['auto', 'Auto' + (mode === 'auto' && found ? ': ' + found : '')], ['inbound', 'Inbound'], ['outbound', 'Outbound']].map(([id, name]) =>
    el('button', { role: 'radio', 'aria-checked': String(mode === id), onclick: () => { if (mode === id) return; mode = id; showMode(); if (page) analyse(false); } }, name)));
}

const fill = (t, web) => t.replace(/\{(\w+)\}/g, (_, k) => { const cp = current.companyProfile || {}; const v = String({ name: current.clientName, first: (current.clientName || '').split(' ')[0], company: current.companyName, email: current.clientEmail, phone: current.mobile, title: current.designation, website: cp.website, need: current.enquiryFor, location: current.location }[k] ?? ''); return web ? encodeURIComponent(v) : v; });
async function act(b, node) {
  if (b.id === 'refresh') return analyse(true);
  if (b.id === 'enrich') return enrich(false, node);
  if (b.id === 'summary') return copy([current.clientName, current.designation, current.companyName, current.mobile, current.clientEmail, current.enquiryFor, current.conclusion].filter(Boolean).join('\n'));
  if (b.id === 'email') return chrome.tabs.create({ url: 'https://mail.google.com/mail/?view=cm&fs=1&' + new URLSearchParams({ to: current.clientEmail }) });
  if (b.id === 'whatsapp') {
    const text = (current.clientName ? `Hello ${current.clientName}, ` : 'Hello, ') + (current.mode === 'inbound' && current.enquiryFor ? 'thank you for your enquiry. I am writing about: ' + current.enquiryFor : 'I would like to connect with you.');
    return chrome.tabs.create({ url: `https://wa.me/${/^\+/.test(current.mobile) ? current.mobile.replace(/\D/g, '') : '91' + current.mobile}?text=${encodeURIComponent(text)}` });
  }
  if (b.id === 'save') {
    node.disabled = true;
    try { const r = await api('/leads/save', current); node.textContent = 'Saved'; toast((r.updated ? 'Lead updated' : 'Lead saved') + { off: '', saved: ' and sent to your Sheet', failed: ' here, but the Sheet didn’t accept it' }[r.sheet]); }
    catch (x) { notice(x.message); node.disabled = false; }
    return;
  }
  if (b.kind === 'copy') return copy(fill(b.value || ''));
  if (b.kind === 'link') {
    const url = fill(b.value || '', true);
    return /^(https:|mailto:|tel:)/i.test(url) ? chrome.tabs.create({ url }) : toast('This button needs a link that starts with https, mailto or tel');
  }
  write(b.kind === 'ai' ? b.value : '');
}
// Fills only what is blank. Details already on the page always win.
async function enrich(auto, node) {
  const lead = current; if (node) { node.disabled = true; node.textContent = 'Enriching'; }
  try {
    const e = await api('/enrich', lead), g = e.data, cp = (lead.companyProfile ||= {});
    if (lead !== current) return;
    lead.enrichment = e;
    const phone = (g.phone || '').replace(/[^\d+]/g, ''), local = phone.match(/^(?:\+?91)?([6-9]\d{9})$/);
    for (const [k, v] of [['clientName', g.name], ['designation', g.title], ['clientEmail', g.email], ['mobile', local ? local[1] : phone], ['location', g.location], ['companyName', g.company]]) if (!lead[k] && v) lead[k] = v;
    for (const [k, v] of [['companyName', g.company], ['industry', g.industry], ['companySize', g.size], ['dateOfIncorporation', g.founded], ['headquarters', g.headquarters], ['website', g.website], ['telephone', g.companyPhone]]) if (!cp[k] && v) cp[k] = v;
    draw(lead, false); const found = Object.keys(g).length; toast(found ? `${found} details added` : 'No match found');
  } catch (x) { if (!auto) notice(x.message, true); if (node) { node.disabled = false; node.textContent = 'Enrich contact'; } }
}
async function write(instruction) {
  const box = $('draft') || $('result').appendChild(el('div', { id: 'draft' }));
  box.replaceChildren(el('div', { className: 'draft' }, ghost()));
  try {
    const r = await api('/reply', { ...current, instruction });
    const t = el('textarea', { value: r.reply, 'aria-label': 'Draft text' });
    const gmail = () => chrome.tabs.create({ url: 'https://mail.google.com/mail/?view=cm&fs=1&' + new URLSearchParams({ to: current.clientEmail || '', su: page?.title && current.kind === 'email' ? 'Re: ' + page.title.replace(/^re:\s*/i, '') : '', body: t.value }) });
    box.replaceChildren(el('div', { className: 'draft' }, t, el('div', { className: 'line' }, el('button', { onclick: () => copy(t.value) }, 'Copy'), current.clientEmail ? el('button', { onclick: gmail }, 'Open in Gmail') : '', el('button', { className: 'quiet', onclick: () => write(instruction) }, 'Write another'))));
  } catch (x) { box.replaceChildren(); notice(x.message); }
}

async function showLeads() {
  const open = $('view-leads').hidden;
  $('view-leads').hidden = !open; $('view-lens').hidden = open; $('nav').textContent = open ? 'Back' : 'Leads';
  if (!open) return;
  const v = $('view-leads'); v.replaceChildren(el('div', { className: 'ghost' }));
  try {
    const { leads } = await api('/leads/list');
    const csv = async () => { const b = await (await call('/leads/csv')).blob(); const a = el('a', { href: URL.createObjectURL(b), download: 'sarvalens-leads.csv' }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); };
    v.replaceChildren(el('div', { className: 'bar' }, el('div', { className: 'where' }, el('span', {}, 'On this computer'), el('b', {}, leads.length === 1 ? '1 saved lead' : leads.length + ' saved leads')), leads.length ? el('button', { onclick: csv }, 'Download CSV') : ''),
      ...(leads.length ? leads.map((l) => el('section', { className: 'card' }, el('h2', {}, l.clientName || l.companyName || l.clientEmail, el('span', { className: 'pill end' }, (l.score || '–') + ' / 10')),
        el('p', { className: 'dim' }, [l.designation, l.companyName].filter(Boolean).join(', ')), l.enquiryFor ? el('p', {}, l.enquiryFor) : '', el('p', { className: 'dim' }, [l.mobile, l.clientEmail, l.savedAt].filter(Boolean).join('  ·  '))))
        : [el('p', { className: 'pagedim' }, 'No leads yet. Analyse a page, then press Save lead.')]));
  } catch (x) { v.replaceChildren(el('div', { className: 'notice' }, x.message)); }
}

$('gear').append(icon('gear', 19));
$('gear').onclick = () => chrome.runtime.openOptionsPage();
$('go').onclick = () => analyse(false);
$('nav').onclick = showLeads;
chrome.storage.onChanged.addListener((c) => {
  if (c.ui) { ui = upgrade(c.ui.newValue); applyLook(document.documentElement, ui); if (drawn) draw(...drawn); }
  if (c.account && $('view-leads').hidden) { $('view-sign').replaceChildren(); gate(); }
});
loadUi().then((u) => { ui = u; applyLook(document.documentElement, ui); showMode(); gate(); ping(); setInterval(ping, 15000); });
