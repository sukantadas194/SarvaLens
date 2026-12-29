const $ = (id) => document.getElementById(id);
const VIEWS = { lead: 'Lead', history: 'History', saved: 'Saved' };
let current = null, page = null, run = 0, ui = null, mode = 'auto', drawn = null, view = 'lead', here = '', auto = true, ws = null;

const notice = (text, soft, again) => { $('notice').hidden = !text; $('notice').replaceChildren(...(text ? [icon(soft ? 'info' : 'warn', 20), el('span', {}, text), again ? el('button', { onclick: again }, 'Try again') : ''].filter(Boolean) : [])); $('notice').classList.toggle('soft', !!soft); };
let step = null; // what is happening now: words in the header, and the ring fills up
const doing = (text, w) => { step = text ? { text, w } : null; const line = $('result').querySelector('.step'), ring = $('result').querySelector('.lens.wait'); if (text && line) line.textContent = text; if (w && ring) ring.style.setProperty('--p', w); };

// ---------- which screen is open ----------
const places = {}; // how far down each screen you were
function show(v) {
  const order = Object.keys(VIEWS), way = Math.sign(order.indexOf(v) - order.indexOf(view)); let arrived = false; const come = () => { if (arrived || !way) return; arrived = true; const r = $('view-' + v), list = v === 'lead' ? [...r.querySelectorAll('.head, .cards > *, .dock, .welcome > *')] : [...r.querySelectorAll('.find, .group, .savedlead, .blank')]; arrive(list, 22 * way, 0); };
  if (v !== view) places[view] = scrollY; view = v; for (const k of Object.keys(VIEWS)) $('view-' + k).hidden = k !== v;
  if (!$('tabs').firstChild) $('tabs').replaceChildren(...Object.entries(VIEWS).map(([k, t]) => el('button', { className: 't', role: 'tab', id: 'tab-' + k, onclick: () => show(k) }, t)), iconButton('gear', 'Settings', () => chrome.runtime.openOptionsPage(), { size: 20 }));
  for (const k of Object.keys(VIEWS)) $('tab-' + k).setAttribute('aria-selected', String(k === v));
  if (!$('tabs').hidden) flow($('tabs'), $('tab-' + v), 'tabs', 'under'); const back = () => { scrollTo(0, places[v] || 0); come(); }; if (v === 'history') history2().then(back); else if (v === 'saved') savedLeads().then(back); else back();
}
async function gate() {
  ws = (await api('/workspace')).workspace; $('tabs').hidden = !ws; $('view-sign').hidden = !!ws;
  if (!ws) { for (const k of Object.keys(VIEWS)) $('view-' + k).hidden = true; return signInForm($('view-sign'), () => gate()); }
  $('view-sign').replaceChildren(); show(view); prepareCompany(); follow(true);
}
// The company profile and ICP are kept ready by themselves, and renewed every two months. Your own edits stay.
async function prepareCompany() {
  if (ws.ready && ws.v === 5 && Date.now() - (ws.builtAt || ws.rev) < 60 * 864e5) return; // version 5 researches far deeper, so earlier profiles are renewed once
  await navigator.locks.request('build:' + ws.id, { ifAvailable: true }, async (lock) => { if (!lock) return; try { await stream('/workspace/build', {}, (e) => { if (e.stage === 'done' && ws?.id === e.workspace.id) ws = e.workspace; }); } catch { /* tried again next time */ } });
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
  if (kind === 'email') { const why = await api('/hold', p); if (spot !== here) return; if (why) return idle(why, true); }
  analyse({ quiet: true });
}
function idle(kind, can) {
  run++; current = null; drawn = null; doing(''); notice(''); $('result').hidden = true; $('welcome').hidden = false; $('title').textContent = page && can ? page.title || page.url : 'Nothing open yet'; showMode();
  const text = { internal: ['Between colleagues', 'SarvāLens leaves emails inside your company alone. You can change this in Settings, Your data.'], code: ['A private code or password email', 'SarvāLens leaves these alone. You can change this in Settings, Your data.'], robot: ['This looks automated', 'SarvāLens skips notifications and newsletters to save your AI limit.'], email: can ? ['Ready for this email', 'Auto is off, so press the button when you want it looked at.'] : ['Open an email', 'Pick a message and its details appear here.'], linkedin: ['Ready for this profile', 'Auto is off, so press the button when you want it looked at.'], website: can ? ['Ready for this website', 'Auto is off, so press the button when you want it looked at.'] : ['Not a lead by itself', 'Search pages, banks, apps and social sites are left alone. You can still look at this page.'] }[kind] || ['See the whole lead', 'Open an email, a LinkedIn profile or a company website.'];
  $('welcome').replaceChildren((() => { const l = lens(null); l.removeAttribute('role'); l.removeAttribute('aria-label'); l.lastChild.replaceWith(icon('search', 32)); return l; })(), el('h1', {}, text[0]), el('p', {}, text[1]), kind && (can || kind === 'website') ? el('button', { className: 'primary', onclick: () => analyse({ again: false }) }, icon('search', 20), 'Look at this page') : '');
  api('/recent').then(({ recent }) => { if (!$('welcome').hidden && recent.length && !$('welcome').querySelector('.group')) $('welcome').append(el('section', { className: 'group' }, el('h2', {}, 'Pick up where you left off'), el('div', { className: 'card' }, recent.filter((r) => !r.promotional).slice(0, 3).map(recentRow)))); }); $('welcome').querySelector('.lens').classList.remove('wait');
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
    await stream('/analyze', { ...send, attachments, mode, auto: !!quiet && !fresh && mode === 'auto', fresh: fresh === true }, (e) => {
      if (id !== run) return; // you moved on; the result is still finished and kept
      if (e.stage === 'error') throw new Error(e.data.message);
      if (e.stage === 'local') { const f = e.data.facts, c = f.contacts; Object.assign(d, { mode: e.data.mode, clientName: f.name, designation: f.designation, companyName: f.company || d.companyName, clientEmail: f.email, senderEmail: f.email, mobile: c.mobiles[0], telephone: c.landlines[0] }); showMode(e.data.mode); doing(p.kind === 'email' ? 'Finding what they need' : p.kind === 'website' ? 'Reading their website and looking them up' : 'Working out who they are', 34); }
      if (e.stage === 'lead') { Object.assign(d, e.data); doing('Researching the company', 58); }
      if (e.stage === 'company') { d.companyProfile = e.data; doing(d.mode === 'outbound' ? 'Finding what you could offer' : 'Scoring the fit', 84); }
      if (e.stage === 'final') { current = d = { ...e.data, at: e.data.cached ? e.data.at : at, ms: e.ms }; const said = [d.skippedFiles && (d.skippedWhy === 'busy' ? 'Gemini couldn’t read the images or PDFs just now, so the result uses the text.' : 'Images and PDFs were skipped. To read them, add a Gemini key in Settings.'), d.shortened && 'This email is very long, so parts of it were left out.', p.unread && 'Outlook attachments can’t be read here.'].filter(Boolean); if (said.length) notice(said.join(' '), true); }
      draw(d, e.stage !== 'final');
    });
    if (id !== run) return;
    doing(''); if (!current) throw new Error('The analysis stopped before it finished. Try again.');
    if (current.promotional !== 'YES' && !current.enrichment && (await api('/enrich/settings')).auto) await enrich(true);
  } catch (e) { if (id === run) { doing(''); if (!current) { idle(page?.kind, true); if (quiet && page?.kind === 'website') { $('welcome').querySelector('p').textContent = e.message; return; } } notice(e.message, false, () => analyse()); } }
}
let lastRun = -1;
let kept = false; // is this lead in your saved leads?
function draw(d, loading) { const waited = drawn?.[1] && !drawn[0].customerSuitability && d.customerSuitability; drawn = [d, loading]; if (waited) requestAnimationFrame(() => skyCue('score', $('result').querySelector('.lens'))); const fresh = lastRun !== run, from = parseFloat($('result').querySelector('.lens.wait')?.style.getPropertyValue('--p')) || 0; lastRun = run; $('title').hidden = true; if (!loading && step && !/ICP/.test(step.text)) step = null; $('result').replaceChildren(...drawResult(d, ui, { loading, onAction: act, onPersona: reach, onPeople: morePeople, positions: ws?.icp?.positions, saved: kept, step }).filter(Boolean)); if (fresh) arrive([...$('result').querySelectorAll('.head, .cards > *, .dock')]); if (d.customerSuitability && (fresh || waited)) fillRing($('result').querySelector('.lens'), fresh ? 0 : from); if (!loading) api('/leads/has', d).then((x) => { if (x !== kept && drawn[0] === d) { kept = x; draw(d, false); } }); }
const setMode = async (id) => { if (mode === id || !page) return; mode = id; showMode(); const hit = await api('/known', { ...page, mode }); if (hit) { open(hit, page); mode = id; showMode(hit.mode); } else analyse({ quiet: true }); };
function showMode(found) {
  $('mode').hidden = !page; $('title').hidden = !$('result').hidden; const opts = [['auto', found && mode === 'auto' ? `Detected: ${found}` : 'Detect'], ['inbound', 'Inbound'], ['outbound', 'Outbound']];
  if (!$('mode').firstChild) $('mode').append(...opts.map(([id]) => el('button', { role: 'radio', onclick: () => setMode(id) }))); opts.forEach(([id, name], i) => { const b = $('mode').children[i]; b.setAttribute('aria-checked', String(mode === id)); if (b.textContent !== name) b.textContent = name; }); if (!$('mode').hidden) flow($('mode'), $('mode').querySelector('[aria-checked=true]'), 'mode', 'under');
}

// ---------- actions ----------
const fill = (t, web) => t.replace(/\{(\w+)\}/g, (_, k) => { const cp = current.companyProfile || {}; const v = String({ name: current.clientName, first: (current.clientName || '').split(' ')[0], company: current.companyName, email: current.clientEmail, phone: current.mobile, title: current.designation, website: cp.website, need: current.enquiryFor, location: current.location }[k] ?? ''); return web ? encodeURIComponent(v) : v; });
const word = (node, ic, t) => { node.replaceChildren(icon(ic, 20), el('span', {}, t)); };
async function act(b, node) {
  if (b.id === 'refresh') { const tab = await activeTab(), same = page && tab?.url && (page.kind === 'website' ? Core.hostOf(tab.url) === Core.hostOf(page.url) : tab.url.startsWith(page.url)); if (!same) return toast('Open that page again to refresh it'); return analyse({ fresh: true, quiet: page.kind === 'website' && !page.text }); }
  if (b.id === 'enrich') return enrich(false, node);
  if (b.id === 'summary') return copy([current.clientName, current.designation, current.companyName, current.mobile, current.clientEmail, current.enquiryFor, current.conclusion].filter(Boolean).join('\n'));
  if (b.id === 'email') return chrome.tabs.create({ url: 'https://mail.google.com/mail/?view=cm&fs=1&' + new URLSearchParams({ to: current.clientEmail }) });
  if (b.id === 'whatsapp') {
    const text = (current.clientName ? `Hello ${current.clientName}, ` : 'Hello, ') + (current.mode === 'inbound' && current.enquiryFor ? 'thank you for your enquiry. I am writing about: ' + current.enquiryFor : 'I would like to connect with you.');
    const to = Facts.whatsapp(current.mobile); if (!to) return toast('The country of this number isn’t clear. Add the country code to message them.');
    return chrome.tabs.create({ url: `https://wa.me/${to}?text=${encodeURIComponent(text)}` });
  }
  if (b.id === 'save') {
    const lead = current; node.disabled = true;
    try {
      const r = await api('/leads/save', lead); kept = true; draw(lead, false); pop(document.querySelector('.act.main .i')); skyCue('saved', document.querySelector('.act.main')); toast(r.updated ? 'Lead updated in Saved' : 'Lead saved. See it under Saved');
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
  const lead = current; if (node) { await allowSites(); doing('Asking your contact services', 60); }
  try {
    const e = await api('/enrich', lead), g = e.data, cp = (lead.companyProfile ||= {});
    lead.enrichment = e;
    const before = [cp.companySize, cp.headquarters, lead.location, cp.address].join(), told = [lead.designation, cp.industry].join(), phone = await Core.mobile(g.phone || '', Facts.countryOf(g.location) || Facts.countryOf(lead.location) || cp.country);
    for (const [k, v] of [['clientName', g.name], ['designation', g.title], ['clientEmail', g.email], ['mobile', phone], ['location', g.location], ['companyName', g.company]]) if (!lead[k] && v) lead[k] = v;
    for (const [k, v] of [['companyName', g.company], ['industry', g.industry], ['companySize', g.size], ['dateOfIncorporation', g.founded], ['headquarters', g.headquarters], ['website', g.website], ['telephone', g.companyPhone]]) if (!cp[k] && v) cp[k] = v;
    if (lead.assess && lead.promotional !== 'YES') { // new facts change the score. A new job title or industry needs judging, the rest is only counted again
      if ([lead.designation, cp.industry].join() !== told) try { doing('Scoring again', 84); Object.assign(lead, await api('/rerate', lead)); } catch { /* counted below */ }
      if ([cp.companySize, cp.headquarters, lead.location, cp.address].join() !== before) Object.assign(lead, await api('/score', lead));
    }
    const { cached, ms, ...keep } = lead; api('/remember', keep);
    if (lead !== current) return;
    step = null; draw(lead, false); const found = Object.keys(g).length; toast(found ? `${found} details added` : 'No match found');
  } catch (x) { step = null; if (lead === current) draw(lead, false); if (!quiet) notice(x.message, true); }
}
// Looks up one person's email and phone in your contact services.
async function reach(x, node) {
  const lead = current; await allowSites(); node.disabled = true; node.lastChild.textContent = 'Looking';
  try {
    const e = await api('/enrich', { clientName: x.name, clientEmail: x.email, mobile: x.phone, linkedin: x.linkedin, companyName: lead.companyName, companyProfile: { website: lead.companyProfile?.website } }), g = e.data;
    x.email ||= g.email || ''; x.phone ||= g.phone || ''; x.title ||= g.title || ''; if (!x.linkedin && /linkedin\.com\/in\//.test(g.linkedin || '')) x.linkedin = g.linkedin;
    if (x.main) { lead.clientEmail ||= x.email; lead.mobile ||= await Core.mobile(x.phone, Facts.countryOf(g.location) || Facts.countryOf(lead.location) || lead.companyProfile?.country); }
    const { cached, ms, ...keep } = lead; api('/remember', keep); if (lead === current) draw(lead, false); toast(g.email || g.phone ? 'Contact details added' : 'No contact details found');
  } catch (err) { toast(err.message); node.disabled = false; node.lastChild.textContent = 'Find email and phone'; }
}
async function morePeople(node) {
  const lead = current; await allowSites(); node.disabled = true; node.lastChild.textContent = 'Looking';
  try { const more = await api('/people', lead); (lead.personas ||= []).push(...more); const { cached, ms, ...keep } = lead; api('/remember', keep); if (lead === current) draw(lead, false); toast(more.length ? `${more.length} more ${more.length === 1 ? 'person' : 'people'} found` : 'Nobody new found'); }
  catch (err) { toast(err.message); node.disabled = false; node.lastChild.textContent = 'Find more people'; }
}
async function write(instruction) {
  const box = $('draft') || $('result').appendChild(el('div', { id: 'draft' })); box.style.marginTop = '12px';
  box.replaceChildren(el('div', { className: 'draft card' }, ghost())); box.scrollIntoView({ block: 'end' });
  try {
    const r = await api('/reply', { ...current, instruction }), t = el('textarea', { value: r.reply, 'aria-label': 'Draft text' });
    const gmail = () => chrome.tabs.create({ url: 'https://mail.google.com/mail/?view=cm&fs=1&' + new URLSearchParams({ to: current.clientEmail || '', su: page?.title && current.kind === 'email' ? 'Re: ' + page.title.replace(/^re:\s*/i, '') : '', body: t.value }) });
    box.replaceChildren(el('div', { className: 'draft card' }, t, el('div', { className: 'line three' }, el('button', { onclick: () => copy(t.value) }, icon('copy', 16), 'Copy'), current.clientEmail ? el('button', { onclick: gmail }, icon('mail', 16), 'Open in Gmail') : '', el('button', { className: 'quiet', onclick: () => write(instruction) }, icon('refresh', 16), 'Write another'))));
    box.scrollIntoView({ block: 'end' });
  } catch (x) { box.replaceChildren(); notice(x.message); }
}

// ---------- history and saved leads ----------
const grade = (n) => n == null || n === '' ? '' : el('span', { className: 'num ' + band(+n) }, String(n));
const blank = (ic, title, text, ...ends) => el('div', { className: 'blank' }, icon(ic, 32), el('b', {}, title), text, ...ends);
const finder = (label, onType, ...ends) => el('div', { className: 'find' }, icon('search', 20), el('input', { type: 'search', placeholder: label, 'aria-label': label, oninput: (e) => onType(e.target.value.toLowerCase()) }), ...ends);
const recentRow = (r) => el('button', { className: 'rowbtn', onclick: async () => { const d = await api('/recent/open', { key: r.key }); if (!d) return toast('This result was cleared'); places.lead = 0; show('lead'); open(d); } }, avatar('', r.company || r.name), el('div', {}, el('b', {}, r.name || r.company || r.domain), el('small', {}, [r.role, r.name && r.company].filter(Boolean).join(', ') || r.domain || r.title)), r.promotional ? el('span', { className: 'num' }, 'Pitch') : grade(r.score));
// Everything about one person, removed in one go, with a way back.
async function forget(what, name, after) { const { before } = await api('/forget', what); if (current && what.key && current.key === what.key) idle(''); after(); toast(`Everything about ${name} is deleted`, 'Undo', async () => { await api('/forget/undo', { before }); after(); }); }
async function history2() {
  const { recent } = await api('/recent'), body = el('div', {});
  const paint = (q) => { const rows = recent.filter((r) => !q || [r.name, r.company, r.domain, r.title].join(' ').toLowerCase().includes(q)).slice(0, 200), days = new Map(); for (const r of rows) { const t = ago(r.at); days.set(t, [...(days.get(t) || []), r]); }
    body.replaceChildren(...[...days].map(([t, l]) => el('section', { className: 'group' }, el('h2', {}, t[0].toUpperCase() + t.slice(1)), el('div', { className: 'card' }, l.map((r) => el('div', { className: 'past' }, recentRow(r), menuButton('More for ' + (r.name || r.company || r.domain || 'this result'), () => [r.url && { icon: 'open', label: 'Open the page', run: () => chrome.tabs.create({ url: r.url }) }, r.url && '-', { icon: 'trash', label: 'Delete all their data', bad: true, run: () => forget({ key: r.key }, r.name || r.company || r.domain || 'this result', history2) }])))))));
    if (!rows.length) body.replaceChildren(recent.length ? blank('search', 'No match', 'Try a name, company or website.') : blank('history', 'Nothing here yet', 'Everyone SarvāLens looks at is kept here, so the same company is never researched twice.', el('div', {}, el('button', { onclick: () => show('lead') }, 'Look at the open page')))); };
  paint(''); $('view-history').replaceChildren(finder('Search history', (q) => rearrange(() => [...body.querySelectorAll('.past')], () => paint(q))), body);
}
async function savedLeads() {
  const { leads } = await api('/leads/list'), body = el('div', { className: 'cards' }), glide = (f) => rearrange(() => [...body.querySelectorAll('.savedlead')], f);
  const paint = (q) => { const rows = leads.filter((l) => !q || Object.values(l).join(' ').toLowerCase().includes(q));
    body.className = rows.length ? 'cards' : ''; body.replaceChildren(...rows.slice(0, 200).map((l) => { const who = l.clientName || l.companyName || l.clientEmail;
      return el('article', { className: 'savedlead' }, el('header', {}, el('div', {}, el('h2', {}, who), el('p', { className: 'dim' }, [l.designation, l.clientName && l.companyName].filter(Boolean).join(', '))), grade(l.score ? +l.score : ''),
        menuButton('More for ' + who, () => [l.url && { icon: 'open', label: 'Open the page', run: () => chrome.tabs.create({ url: l.url }) }, l.clientEmail && { icon: 'mail', label: 'Write in Gmail', run: () => chrome.tabs.create({ url: 'https://mail.google.com/mail/?view=cm&fs=1&' + new URLSearchParams({ to: l.clientEmail }) }) }, { icon: 'copy', label: 'Copy details', run: () => copy([l.clientName, l.designation, l.companyName, l.mobile, l.clientEmail, l.enquiryFor].filter(Boolean).join('\n')) }, '-', { icon: 'trash', label: 'Delete all their data', bad: true, run: () => forget({ lead: l }, who, savedLeads) }, { icon: 'trash', label: 'Delete lead', bad: true, run: async () => { const at = leads.indexOf(l); await api('/leads/delete', { id: Core.ident(l) }); leads.splice(at, 1); glide(() => paint(q)); toast('Lead deleted', 'Undo', async () => { await api('/leads/undo', { lead: l, at }); leads.splice(at, 0, l); glide(() => paint(q)); }); } }])),
      l.enquiryFor ? el('p', {}, l.enquiryFor) : '', l.mobile || l.clientEmail ? el('div', { className: 'rows' }, row('mobile', 'Phone', l.mobile && phoneText(l.mobile), { copy: l.mobile }), row('email', 'Email', l.clientEmail)) : ''); }));
    if (!rows.length) body.replaceChildren(leads.length ? blank('search', 'No match', 'Try a name, company or email.') : blank('save', 'No saved leads', 'Press Save lead on anyone worth keeping.', el('div', {}, el('button', { onclick: () => show('history') }, 'See history')))); };
  paint(''); $('view-saved').replaceChildren(finder('Search saved leads', (q) => glide(() => paint(q)), leads.length ? iconButton('download', 'Download as CSV', async () => download('sarvalens-leads.csv', await api('/leads/csv'), 'text/csv'), { size: 20 }) : ''), body);
}

chrome.tabs.onActivated.addListener(() => follow()); chrome.tabs.onUpdated.addListener((id, c, tab) => { if (tab.active && (c.url || c.status === 'complete')) follow(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) follow(); });
$('auto').onchange = async (e) => { auto = e.target.checked; await Core.set('auto', auto); toast(auto ? 'Works by itself on pages you open' : 'Waits for you to press the button'); if (auto && !current) { here = ''; follow(true); } };
chrome.storage.onChanged.addListener((c) => {
  if (c.ui) { ui = upgrade(c.ui.newValue); applyLook(document.documentElement, ui); if (drawn) draw(...drawn); }
  if (c.activeWs && !$('view-sign').querySelector('.progress, [aria-busy=true]')) { $('view-sign').replaceChildren(); gate(); }
});
Promise.all([loadUi(), Core.get('auto', true)]).then(([u, a]) => { ui = u; auto = a; $('auto').checked = a; applyLook(document.documentElement, ui); gate(); Updates.panel(); });
