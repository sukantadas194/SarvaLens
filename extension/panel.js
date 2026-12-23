const $ = (id) => document.getElementById(id);
const VIEWS = { lead: 'Lead', history: 'History', saved: 'Saved' };
let current = null, page = null, run = 0, ui = null, mode = 'auto', drawn = null, view = 'lead', here = '', auto = true, ws = null;

const notice = (text, soft) => { $('notice').hidden = !text; $('notice').replaceChildren(...(text ? [icon(soft ? 'info' : 'warn', 18), el('span', {}, text)] : [])); $('notice').classList.toggle('soft', !!soft); };
const doing = (text, w) => { $('doing').hidden = $('work').hidden = !text; $('doing').textContent = text || ''; $('work').firstElementChild.style.setProperty('--w', (w || 0) + '%'); };

// ---------- which screen is open ----------
function show(v) {
  view = v; for (const k of Object.keys(VIEWS)) $('view-' + k).hidden = k !== v;
  $('tabs').replaceChildren(...Object.entries(VIEWS).map(([k, t]) => el('button', { className: 't', role: 'tab', 'aria-selected': String(k === v), onclick: () => show(k) }, t)), iconButton('gear', 'Settings', () => chrome.runtime.openOptionsPage(), { size: 19 }));
  if (v === 'history') history2(); if (v === 'saved') savedLeads(); scrollTo(0, 0);
}
async function gate() {
  ws = (await api('/workspace')).workspace; $('tabs').hidden = !ws; $('view-sign').hidden = !!ws;
  if (!ws) { for (const k of Object.keys(VIEWS)) $('view-' + k).hidden = true; return signInForm($('view-sign'), () => gate()); }
  $('view-sign').replaceChildren(); show(view); prepareCompany(); follow(true);
}
// The company profile and ICP are kept ready by themselves, and renewed every two months. Your own edits stay.
async function prepareCompany() {
  if (ws.ready && ws.v === 5 && Date.now() - (ws.builtAt || ws.rev) < 60 * 864e5) return; // version 5 researches far deeper, so earlier profiles are renewed once
  await navigator.locks.request('build', { ifAvailable: true }, async (lock) => { if (!lock) return; try { await stream('/workspace/build', {}, (e) => { if (e.stage === 'done') ws = e.workspace; }); } catch { /* tried again next time */ } });
}

// ---------- the open page ----------
const KIND = (u) => /^https:\/\/(mail\.google\.com|outlook\.(live|office)\.com|outlook\.cloud\.microsoft)\//.test(u) ? 'email' : /^https:\/\/([\w-]+\.)?linkedin\.com\/in\//.test(u) ? 'linkedin' : /^https?:/.test(u) ? 'website' : '';
const activeTab = async () => (await chrome.tabs.query({ active: true, currentWindow: true }))[0];
async function readPage(tab, quiet) {
  const target = { tabId: tab.id }, inject = async () => { await chrome.scripting.executeScript({ target, func: (q) => { globalThis.sarvaQuiet = q; }, args: [!!quiet] }); return chrome.scripting.executeScript({ target, files: ['read-page.js'] }); };
  let out;
  try { out = await inject(); } catch {
    if (quiet) return null;
    if (!/^https?:/.test(tab.url || 'https:')) throw new Error('Chrome doesn’t allow extensions to read this page.');
    if (!await chrome.permissions.request({ origins: tab.url ? [new URL(tab.url).origin + '/*'] : ['https://*/*', 'http://*/*'] })) throw new Error('SarvāLens needs your permission to read this website.');
    try { out = await inject(); } catch { throw new Error('Chrome doesn’t allow extensions to read this page.'); }
  }
  const p = out?.[0]?.result; if (quiet) return p && !p.error ? p : null;
  if (!p) throw new Error('This page couldn’t be read. Reload it and try again.');
  if (p.error) throw new Error(p.error); return p;
}
const ROBOT = /^(no-?reply|do-?not-?reply|notifications?|mailer-daemon|newsletters?|news|alerts?|updates?|billing|receipts?|calendar-notification)[@+._-]/i;
// Follows you from page to page. Saved results appear at once; new pages are worked on when Auto is on.
let timer = 0;
const follow = (now) => { clearTimeout(timer); timer = setTimeout(look, now ? 0 : 700); };
async function look(tries = 0) {
  if (!ws || document.hidden) return;
  const tab = await activeTab(), url = tab?.url || '', kind = KIND(url); if (!tab) return;
  let p = null, spot = '';
  if (kind === 'website') { spot = 'site:' + Core.hostOf(url); if (Core.worthALook(url, ws.id)) p = { kind, url, title: tab.title, text: '', files: [], app: 'Website' }; }
  else if (kind) { p = await readPage(tab, true); spot = p ? (kind === 'email' ? 'mail:' + p.sender_email + p.text : 'in:' + p.url) : ''; if (!p && tries < 5) { clearTimeout(timer); timer = setTimeout(() => look(tries + 1), 900); } }
  if (!p) { if (here && kind !== 'website') return; if (here === spot && here) return; here = spot; idle(kind); return; } // an inbox or a settings page keeps the last lead in view
  if (spot === here) return; here = spot; page = p; mode = 'auto';
  const hit = await api('/known', { ...p, mode }); if (hit) return open(hit, p);
  if (!auto) return idle(kind, true);
  if (kind === 'email' && ROBOT.test(p.sender_email)) return idle('robot', true);
  analyse({ quiet: true });
}
function idle(kind, can) {
  run++; current = null; drawn = null; doing(''); notice(''); $('result').hidden = true; $('welcome').hidden = false; $('title').textContent = page && can ? page.title || page.url : 'Nothing open yet'; showMode();
  const text = { robot: ['This looks automated', 'SarvāLens skips notifications and newsletters to save your AI limit.'], email: can ? ['Ready for this email', 'Auto is off, so press the button when you want it looked at.'] : ['Open an email', 'Pick a message and its details appear here.'], linkedin: ['Ready for this profile', 'Auto is off, so press the button when you want it looked at.'], website: can ? ['Ready for this website', 'Auto is off, so press the button when you want it looked at.'] : ['Not a lead by itself', 'Search pages, banks, apps and social sites are left alone. You can still look at this page.'] }[kind] || ['See the whole lead', 'Open an email, a LinkedIn profile or a company website.'];
  $('welcome').replaceChildren(lens(null), el('h1', {}, text[0]), el('p', {}, text[1]), kind && (can || kind === 'website') ? el('button', { className: 'primary', onclick: () => analyse({ again: false }) }, icon('search', 17), 'Look at this page') : ''); $('welcome').querySelector('.lens').classList.remove('wait');
}
function open(d, p) { run++; current = { ...d, cached: true }; page = p || { kind: d.kind, url: d.url, title: d.title }; $('title').textContent = d.title || d.url || d.companyName; $('welcome').hidden = true; $('result').hidden = false; doing(''); notice(''); kept = false; showMode(d.mode); draw(current, false); if (d.stale && Core) refit(current); }
// Your ICP has changed since this lead was looked at, so it is judged again. Nothing is researched twice.
async function refit(d) { doing('Your ICP has changed. Scoring again', 60); try { const n = await api('/rerate', d); if (current === d) { current = { ...n, cached: true }; draw(current, false); } } catch { /* the earlier result stays */ } if (drawn?.[0] === current) doing(''); }

async function fetchFiles(files) {
  const got = await Promise.all((files || []).map(async (f) => {
    try {
      if (!/^https:\/\/(mail\.google\.com|[\w-]+\.googleusercontent\.com)\//.test(f.url)) return null;
      const b = await (await fetch(f.url, { credentials: 'include', signal: AbortSignal.timeout(6000) })).blob(); if (b.size > 5e6) return null;
      const data = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.onerror = no; r.readAsDataURL(b); });
      return { name: f.name, content_type: f.content_type, data };
    } catch { return null; }
  }));
  return got.filter(Boolean);
}
async function analyse({ quiet, fresh } = {}) {
  const id = ++run; notice('');
  try {
    if (!quiet) { const tab = await activeTab(); page = await readPage(tab); here = page.kind === 'email' ? 'mail:' + page.sender_email + page.text : page.kind === 'linkedin' ? 'in:' + page.url : 'site:' + Core.hostOf(page.url); }
    const p = page; $('title').textContent = p.title || p.url; $('welcome').hidden = true; $('result').hidden = false; doing('Reading', 8);
    current = null; kept = false; const at = Date.now(); let d = { kind: p.kind, clientName: p.sender_name, companyName: p.kind === 'website' ? Core.hostOf(p.url) : '', at }; draw(d, true);
    const attachments = await fetchFiles(p.files); if (id !== run) return;
    if (p.files?.length > attachments.length) notice('Some attachments couldn’t be read, so the result uses the rest of the email.', true);
    const { files, ...send } = p;
    await stream('/analyze', { ...send, attachments, mode, fresh: fresh === true }, (e) => {
      if (id !== run) return; // you moved on; the result is still finished and kept
      if (e.stage === 'error') throw new Error(e.data.message);
      if (e.stage === 'local') { const f = e.data.facts, c = f.contacts; Object.assign(d, { mode: e.data.mode, clientName: f.name, designation: f.designation, companyName: f.company || d.companyName, clientEmail: f.email, senderEmail: f.email, mobile: c.mobiles[0], telephone: c.landlines[0] }); showMode(e.data.mode); doing(p.kind === 'email' ? 'Finding what they need' : p.kind === 'website' ? 'Reading their website and looking them up' : 'Working out who they are', 34); }
      if (e.stage === 'lead') { Object.assign(d, e.data); doing('Researching ' + (d.companyName || 'the company'), 58); }
      if (e.stage === 'company') { d.companyProfile = e.data; doing(d.mode === 'outbound' ? 'Finding what you could offer' : 'Scoring the fit', 84); }
      if (e.stage === 'final') { current = d = { ...e.data, at: e.data.cached ? e.data.at : at, ms: e.ms }; if (d.skippedFiles) notice('Images and PDFs were skipped. To read them, add a Gemini key in Settings.', true); }
      draw(d, e.stage !== 'final');
    });
    if (id !== run) return;
    doing(''); if (!current) throw new Error('The analysis stopped before it finished. Try again.');
    if (current.promotional !== 'YES' && !current.enrichment && (await api('/enrich/settings')).auto) await enrich(true);
  } catch (e) { if (id === run) { doing(''); if (!current) { idle(page?.kind, true); if (quiet && page?.kind === 'website') { $('welcome').querySelector('p').textContent = e.message; return; } } notice(e.message); } }
}
let kept = false; // is this lead in your saved leads?
function draw(d, loading) { drawn = [d, loading]; $('result').replaceChildren(...drawResult(d, ui, { loading, onAction: act, onPersona: reach, onPeople: morePeople, positions: ws?.icp?.positions, saved: kept }).filter(Boolean)); if (!loading) api('/leads/has', d).then((x) => { if (x !== kept && drawn[0] === d) { kept = x; draw(d, false); } }); }
function showMode(found) {
  $('mode').hidden = !page; $('mode').replaceChildren(...[['auto', found && mode === 'auto' ? `Detected: ${found}` : 'Detect'], ['inbound', 'Inbound'], ['outbound', 'Outbound']].map(([id, name]) => el('button', { role: 'radio', 'aria-checked': String(mode === id), onclick: async () => { if (mode === id || !page) return; mode = id; showMode(); const hit = await api('/known', { ...page, mode }); if (hit) { open(hit, page); mode = id; showMode(hit.mode); } else analyse({ quiet: true }); } }, name)));
}

// ---------- actions ----------
const fill = (t, web) => t.replace(/\{(\w+)\}/g, (_, k) => { const cp = current.companyProfile || {}; const v = String({ name: current.clientName, first: (current.clientName || '').split(' ')[0], company: current.companyName, email: current.clientEmail, phone: current.mobile, title: current.designation, website: cp.website, need: current.enquiryFor, location: current.location }[k] ?? ''); return web ? encodeURIComponent(v) : v; });
const word = (node, ic, t) => { node.replaceChildren(icon(ic, node.classList.contains('main') ? 18 : 21), el('span', {}, t)); };
async function act(b, node) {
  if (b.id === 'refresh') { const tab = await activeTab(), same = page && tab?.url && (page.kind === 'website' ? Core.hostOf(tab.url) === Core.hostOf(page.url) : tab.url.startsWith(page.url)); if (!same) return toast('Open that page again to refresh it'); return analyse({ fresh: true, quiet: page.kind === 'website' && !page.text }); }
  if (b.id === 'enrich') return enrich(false, node);
  if (b.id === 'summary') return copy([current.clientName, current.designation, current.companyName, current.mobile, current.clientEmail, current.enquiryFor, current.conclusion].filter(Boolean).join('\n'));
  if (b.id === 'email') return chrome.tabs.create({ url: 'https://mail.google.com/mail/?view=cm&fs=1&' + new URLSearchParams({ to: current.clientEmail }) });
  if (b.id === 'whatsapp') {
    const text = (current.clientName ? `Hello ${current.clientName}, ` : 'Hello, ') + (current.mode === 'inbound' && current.enquiryFor ? 'thank you for your enquiry. I am writing about: ' + current.enquiryFor : 'I would like to connect with you.');
    return chrome.tabs.create({ url: `https://wa.me/${/^\+/.test(current.mobile) ? current.mobile.replace(/\D/g, '') : '91' + current.mobile}?text=${encodeURIComponent(text)}` });
  }
  if (b.id === 'save') {
    const lead = current; node.disabled = true;
    try {
      const r = await api('/leads/save', lead); kept = true; draw(lead, false); toast(r.updated ? 'Lead updated in Saved' : 'Lead saved. See it under Saved');
      if (r.sheet) r.sheet.then((x) => toast(x === 'saved' ? 'Also sent to your Sheet' : 'Saved here, but the Sheet didn’t accept it'));
    } catch (x) { node.disabled = false; toast(x.message); }
    return;
  }
  if (b.kind === 'copy') return copy(fill(b.value || ''));
  if (b.kind === 'link') { const url = fill(b.value || '', true); return /^(https:|mailto:|tel:)/i.test(url) ? chrome.tabs.create({ url }) : toast('This button needs a link that starts with https, mailto or tel'); }
  write(b.kind === 'ai' ? b.value : '');
}
// Fills only what is blank. Details already on the page always win.
async function enrich(quiet, node) {
  const lead = current; if (node) { await allowSites(); node.disabled = true; word(node, 'spin', 'Working'); }
  try {
    const e = await api('/enrich', lead), g = e.data, cp = (lead.companyProfile ||= {});
    lead.enrichment = e;
    const phone = (g.phone || '').replace(/[^\d+]/g, ''), local = phone.match(/^(?:\+?91)?([6-9]\d{9})$/);
    for (const [k, v] of [['clientName', g.name], ['designation', g.title], ['clientEmail', g.email], ['mobile', local ? local[1] : phone], ['location', g.location], ['companyName', g.company]]) if (!lead[k] && v) lead[k] = v;
    for (const [k, v] of [['companyName', g.company], ['industry', g.industry], ['companySize', g.size], ['dateOfIncorporation', g.founded], ['headquarters', g.headquarters], ['website', g.website], ['telephone', g.companyPhone]]) if (!cp[k] && v) cp[k] = v;
    const { cached, ms, ...keep } = lead; api('/remember', keep);
    if (lead !== current) return;
    draw(lead, false); const found = Object.keys(g).length; toast(found ? `${found} details added` : 'No match found');
  } catch (x) { if (!quiet) notice(x.message, true); if (node) { node.disabled = false; word(node, 'enrich', 'Enrich'); } }
}
// Looks up one person's email and phone in your contact services.
async function reach(x, node) {
  const lead = current; await allowSites(); node.disabled = true; node.lastChild.textContent = 'Looking';
  try {
    const e = await api('/enrich', { clientName: x.name, clientEmail: x.email, mobile: x.phone, linkedin: x.linkedin, companyName: lead.companyName, companyProfile: { website: lead.companyProfile?.website } }), g = e.data;
    x.email ||= g.email || ''; x.phone ||= g.phone || ''; x.title ||= g.title || ''; if (!x.linkedin && /linkedin\.com\/in\//.test(g.linkedin || '')) x.linkedin = g.linkedin;
    if (x.main) { lead.clientEmail ||= x.email; lead.mobile ||= x.phone.replace(/[^\d+]/g, '').replace(/^\+?91(?=[6-9]\d{9}$)/, ''); }
    const { cached, ms, ...keep } = lead; api('/remember', keep); if (lead === current) draw(lead, false); toast(g.email || g.phone ? 'Contact details added' : 'No contact details found');
  } catch (err) { toast(err.message); node.disabled = false; node.lastChild.textContent = 'Find email and phone'; }
}
async function morePeople(node) {
  const lead = current; await allowSites(); node.disabled = true; node.lastChild.textContent = 'Looking';
  try { const more = await api('/people', lead); (lead.personas ||= []).push(...more); const { cached, ms, ...keep } = lead; api('/remember', keep); if (lead === current) draw(lead, false); toast(more.length ? `${more.length} more ${more.length === 1 ? 'person' : 'people'} found` : 'Nobody new found'); }
  catch (err) { toast(err.message); node.disabled = false; node.lastChild.textContent = 'Find more people'; }
}
async function write(instruction) {
  const box = $('draft') || $('result').appendChild(el('div', { id: 'draft' }));
  box.replaceChildren(el('div', { className: 'draft' }, ghost())); box.scrollIntoView({ block: 'end' });
  try {
    const r = await api('/reply', { ...current, instruction }), t = el('textarea', { value: r.reply, 'aria-label': 'Draft text' });
    const gmail = () => chrome.tabs.create({ url: 'https://mail.google.com/mail/?view=cm&fs=1&' + new URLSearchParams({ to: current.clientEmail || '', su: page?.title && current.kind === 'email' ? 'Re: ' + page.title.replace(/^re:\s*/i, '') : '', body: t.value }) });
    box.replaceChildren(el('div', { className: 'draft' }, t, el('div', { className: 'line' }, el('button', { onclick: () => copy(t.value) }, icon('copy', 16), 'Copy'), current.clientEmail ? el('button', { onclick: gmail }, icon('mail', 16), 'Open in Gmail') : '', el('button', { className: 'quiet', onclick: () => write(instruction) }, icon('refresh', 16), 'Write another'))));
    box.scrollIntoView({ block: 'end' });
  } catch (x) { box.replaceChildren(); notice(x.message); }
}

// ---------- history and saved leads ----------
const grade = (n) => n == null || n === '' ? '' : el('span', { className: 'num ' + (n >= 7.5 ? 'hi' : n >= 5 ? 'mid' : 'lo') }, String(n));
const blank = (ic, title, text) => el('div', { className: 'blank' }, icon(ic, 30), el('b', {}, title), text);
const finder = (label, onType, ...ends) => el('div', { className: 'find' }, icon('search', 17), el('input', { type: 'search', placeholder: label, 'aria-label': label, oninput: (e) => onType(e.target.value.toLowerCase()) }), ...ends);
async function history2() {
  const { recent } = await api('/recent'), body = el('div', {}); let day = '';
  const paint = (q) => { day = ''; const rows = recent.filter((r) => !q || [r.name, r.company, r.domain, r.title].join(' ').toLowerCase().includes(q)).slice(0, 200);
    body.replaceChildren(...rows.flatMap((r) => { const t = ago(r.at), head = t !== day ? el('div', { className: 'day' }, (day = t)[0].toUpperCase() + t.slice(1)) : '';
      const b = el('button', { className: 'rowbtn', onclick: async () => { const d = await api('/recent/open', { key: r.key }); if (!d) return toast('This result was cleared'); show('lead'); open(d); } }, avatar('', r.company || r.name), el('div', {}, el('b', {}, r.name || r.company || r.domain), el('small', {}, [r.role, r.name && r.company].filter(Boolean).join(', ') || r.domain || r.title)), r.promotional ? el('span', { className: 'dim' }, 'Pitch') : grade(r.score)); return [head, b].filter(Boolean); }));
    if (!rows.length) body.replaceChildren(recent.length ? blank('search', 'No match', 'Try a name, company or website.') : blank('history', 'Nothing here yet', 'Everyone SarvāLens looks at is kept here, so the same company is never researched twice.')); };
  paint(''); $('view-history').replaceChildren(finder('Search history', paint), body);
}
async function savedLeads() {
  const { leads } = await api('/leads/list'), body = el('div', {});
  const paint = (q) => { const rows = leads.filter((l) => !q || Object.values(l).join(' ').toLowerCase().includes(q));
    body.replaceChildren(...rows.slice(0, 200).map((l) => { const n = el('article', { className: 'savedlead' }, el('header', {}, el('div', {}, el('h2', {}, l.clientName || l.companyName || l.clientEmail), el('p', { className: 'dim' }, [l.designation, l.clientName && l.companyName].filter(Boolean).join(', '))), grade(l.score ? +l.score : ''),
        iconButton('trash', 'Delete this lead', async (e) => { const b = e.currentTarget; if (!b.dataset.sure) { b.dataset.sure = 1; b.replaceChildren('Delete?'); b.style.width = 'auto'; b.style.padding = '0 8px'; return; } await api('/leads/delete', { id: Core.ident(l) }); leads.splice(leads.indexOf(l), 1); n.remove(); if (!leads.length) paint(q); }, { className: 'ib bad' })),
      l.enquiryFor ? el('p', {}, l.enquiryFor) : '', el('dl', { className: 'lns' }, line('mobile', 'Phone', l.mobile && phoneText(l.mobile), copyBtn('Phone', l.mobile)), line('email', 'Email', l.clientEmail, copyBtn('Email', l.clientEmail)))); return n; }));
    if (!rows.length) body.replaceChildren(leads.length ? blank('search', 'No match', 'Try a name, company or email.') : blank('save', 'No saved leads', 'Press Save lead on anyone worth keeping.')); };
  paint(''); $('view-saved').replaceChildren(finder('Search saved leads', paint, leads.length ? iconButton('download', 'Download as CSV', async () => download('sarvalens-leads.csv', await api('/leads/csv'), 'text/csv')) : ''), body);
}

chrome.tabs.onActivated.addListener(() => follow()); chrome.tabs.onUpdated.addListener((id, c, tab) => { if (tab.active && (c.url || c.status === 'complete')) follow(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) follow(); });
$('auto').onchange = async (e) => { auto = e.target.checked; await Core.set('auto', auto); toast(auto ? 'Works by itself on pages you open' : 'Waits for you to press the button'); if (auto && !current) { here = ''; follow(true); } };
chrome.storage.onChanged.addListener((c) => {
  if (c.ui) { ui = upgrade(c.ui.newValue); applyLook(document.documentElement, ui); if (drawn) draw(...drawn); }
  if (c.activeWs && !$('view-sign').querySelector('.progress, [aria-busy=true]')) { $('view-sign').replaceChildren(); gate(); }
});
Promise.all([loadUi(), Core.get('auto', true)]).then(([u, a]) => { ui = u; auto = a; $('auto').checked = a; applyLook(document.documentElement, ui); gate(); Updates.panel(); });
