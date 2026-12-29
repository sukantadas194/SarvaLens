// One test for every fault fixed in version 5.1. Run with: node --test tests/
const { test, beforeEach } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), zlib = require('node:zlib');

let store, calls, answer;
const event = { addListener() {} };
const ctx = vm.createContext({ Intl, console, URL, URLSearchParams, TextEncoder, TextDecoder, Blob, DecompressionStream, crypto: globalThis.crypto, performance, setTimeout, clearTimeout, AbortSignal, structuredClone, atob, navigator: {},
  fetch: async (url, o = {}) => { calls.push({ url: String(url), host: new URL(url).host, body: o.body ? JSON.parse(o.body) : null, headers: o.headers || {} }); const r = await answer(calls.at(-1)); if (!r) throw new TypeError('offline'); return { ok: r.code === undefined || r.code < 300, status: r.code || 200, url: String(url), headers: new Headers(r.headers), json: async () => r.data, text: async () => r.text || JSON.stringify(r.data ?? '') }; },
  chrome: { storage: { onChanged: event, local: { get: async (k) => structuredClone(k === null ? store : k in store ? { [k]: store[k] } : {}), set: async (o) => { Object.assign(store, JSON.parse(JSON.stringify(o))); }, remove: async (ks) => { for (const k of [].concat(ks)) delete store[k]; }, clear: async () => { store = {}; }, getBytesInUse: async () => 2048 } }, permissions: { contains: async () => true } } });
vm.runInContext(['facts', 'prompts', 'core', 'enrich'].map((f) => fs.readFileSync(path.join(__dirname, '../extension', f + '.js'), 'utf8')).join('\n') + '\nglobalThis.x = { Core, Enrich, Facts, api, stream, PROMPTS };', ctx);
const { Core, Enrich, Facts, api, stream } = ctx.x, T = Core.test, plain = (v) => JSON.parse(JSON.stringify(v)), same = (a, b) => assert.deepEqual(plain(a), b);
const events = async (p, body) => { const out = []; await stream(p, body, (e) => { out.push(plain(e)); }); return out; };
const groq = (o) => ({ data: { choices: [{ message: { content: typeof o === 'string' ? o : JSON.stringify(o) } }] } });
const tavily = (text, url = 'https://source.example') => ({ data: { results: [{ title: 'T', url, content: text }] } });

const MAIL = 'Hi,\nPlease quote 20 nos 63A 4P MCCB.\n\nThanks & Regards\nParveen Kumar\nPurchase Manager\nTestwell Industries Pvt Ltd\n+91 98765 43210 | 01795-271646\n\nOn Mon, 1 Dec 2026 at 10:00, Someone <a@b.com> wrote:\n> old text 9111111111';
beforeEach(async () => {
  store = { keys: { GROQ_API_KEY: 'gsk_testtesttest', TAVILY_API_KEY: 'tvly-testtest' } }; calls = []; answer = () => null; T.paused.clear();
  await api('/workspace/signin', { email: 'me@seller.example', name: 'Test Seller', title: 'Sales' });
  await api('/workspace/save', { part: 'company', data: { name: 'Seller Ltd', offerings: [{ name: 'ACME MTS Series MCCB', type: 'product', category: 'MCCB', details: '100A to 630A' }, { name: 'LED Flood Lights', type: 'product', category: 'Light', details: '30W to 200W' }] } });
});

const mail = (text, o = {}) => ({ kind: 'email', mode: 'auto', text, sender_email: 'ravi@client.example', ...o }), last = async (b) => (await events('/analyze', b)).at(-1);
const ai = (lead, company = {}) => (c) => c.host !== 'api.groq.com' ? null : groq(c.body.messages[0].content.startsWith('Build a company profile') ? company : c.body.messages[0].content.startsWith('You are a careful B2B') ? { fit: {} } : lead);
const pipe = ai({ promotional: 'NO', clientName: 'Ravi Kumar', companyName: 'Client Pumps' }, { companyName: 'Client Pumps' });
const wsNow = async () => (await api('/workspace')).workspace;

test('1. emails between colleagues and private codes are left alone, unless you choose otherwise', async () => {
  const inside = { kind: 'email', text: 'Your salary review is attached.', sender_email: 'boss@mail.seller.example', recipients: ['me@seller.example'] };
  assert.equal(await api('/hold', inside), 'internal'); assert.equal(await api('/hold', { ...inside, recipients: ['me@seller.example', 'buyer@client.example'] }), ''); assert.equal(await api('/hold', { ...inside, sender_email: 'x@client.example' }), '');
  for (const text of ['Your one-time code is 482913.', '482913 is your verification code', 'Use this OTP to sign in:\n\n  482 913\n\nIt expires soon.', 'Your login code: G-482913']) assert.equal(await api('/hold', mail(text)), 'code', text);
  for (const text of ['We need an OTP login module for 5000 users.', 'Please quote 20 pumps for 482913 Pune.', 'Our product code is 482913']) assert.equal(await api('/hold', mail(text)), '', text);
  assert.equal(await api('/hold', mail('Click below', { title: 'Reset your password' })), 'code');
  answer = ai({ promotional: 'NO' }); calls = []; assert.equal((await last({ ...inside, auto: true })).stage, 'error'); assert.equal(calls.length, 0, 'nothing leaves the computer'); assert.equal((await last(inside)).stage, 'final'); assert(calls.length > 0, 'the button still works');
  await api('/privacy', { internal: false, codes: false }); assert.equal(await api('/hold', inside), ''); assert.equal(await api('/hold', mail('Your one-time code is 482913.')), ''); assert((await api('/backup')).data.privacy);
});
test('2. a request that starts with “On” is kept, and Outlook history is dropped', () => {
  const m = T.latestMessage;
  assert.match(m('Hi,\nOn 5 January we need 20 pumps for our Pune plant.\nPlease quote.\n\nOn Mon, 28 Dec 2026 at 10:00, Ravi <r@x.com> wrote:\n> old'), /20 pumps[^]*Please quote\.$/);
  assert.equal(m('On Monday please send 20 pumps.\n\nOn Mon, 28 Dec 2026, Ravi wrote:\nold text'), 'On Monday please send 20 pumps.');
  assert.equal(m('Thanks.\n\nOn Mon, 28 Dec 2026 at 10:00, Ravi Kumar\n<ravi@client.example> wrote:\nold'), 'Thanks.');
  assert.equal(m('Please quote 20 pumps.\n\nFrom: Ravi <r@x.com>\nSent: Monday\nTo: a\nSubject: b\n\nOLD 9876543210'), 'Please quote 20 pumps.');
  const fw = 'FYI\n\nFrom: Meena Rao <meena@client.example>\nSent: Monday\nTo: a\nSubject: Pumps\n\nWe need 20 pumps.'; assert.equal(m(fw, 'FW: Pumps'), 'We need 20 pumps.'); same(T.forwardedSender(fw, 'FW: Pumps'), ['Meena Rao', 'meena@client.example']); same(T.forwardedSender(fw, 'Pumps'), ['', '']);
});
test('3. WhatsApp only opens a number whose country is certain', async () => {
  const f = (n, c, h = 'IN') => Facts.whatsapp(Facts.mobile(n, c, h));
  assert.equal(f('(415) 555-2671', 'US'), '14155552671'); assert.equal(f('0044 7911 123456', ''), '447911123456'); assert.equal(f('07911 123456', 'GB'), '447911123456'); assert.equal(f('+44 (0)7911 123456', ''), '447911123456'); assert.equal(f('+1 415 555 2671', ''), '14155552671');
  assert.equal(f('98765 43210', 'IN'), '919876543210'); assert.equal(f('+91 98765 43210', 'US'), '919876543210'); assert.equal(f('098765 43210', ''), '919876543210'); assert.equal(f('(415) 555-2671', ''), ''); assert.equal(f('98765 43210', 'DE'), '', 'an Indian looking number of someone in Germany'); assert.equal(f('6505551234', '', 'US'), '');
  same(T.contacts('PO number 9876543210, invoice no. 7000012345. Call 98765 11111 or +44 7911 123456').mobiles, ['9876511111', '+447911123456']);
  answer = ai({ promotional: 'NO', clientName: 'Ravi Kumar', mobile: '9876543210' }); assert.equal((await last(mail('Please check PO number 9876543210 for pumps. Ravi Kumar'))).data.mobile, '');
  answer = ai({ promotional: 'NO', clientName: 'Amy Lee', mobile: '(415) 555-2671', location: 'San Francisco, California' }); assert.equal((await last(mail('Need pumps. Amy Lee, San Francisco, (415) 555-2671', { sender_email: 'amy@us.example' }))).data.mobile, '+14155552671');
});
test('4. research stays with the company it was started for', async () => {
  let moved = false; answer = async (c) => { if (c.host === 'api.tavily.com') return tavily('Alpha Pumps, Pune. We sell Alpha Pumps.'); if (c.host !== 'api.groq.com') return null; if (!moved) { moved = true; await api('/workspace/signin', { email: 'b@beta.example' }); } return groq({ name: 'Alpha Pumps', industry: 'Alpha industry' }); };
  const ev = await events('/workspace/build', { what: 'company' }); assert.equal(ev.at(-1).workspace.id, 'seller.example'); assert.equal(store['ws:seller.example'].company.industry, 'Alpha industry');
  assert.equal((await wsNow()).id, 'beta.example', 'the open company stays open'); assert.equal((await wsNow()).company.industry, ''); assert.equal((await wsNow()).ready, false);
  await api('/workspace/save', { part: 'company', data: { tagline: 'Alpha line' }, id: 'seller.example' }); assert.equal((await wsNow()).company.tagline, ''); assert.equal(store['ws:seller.example'].company.tagline, 'Alpha line');
});
test('5. two people at one address stay two leads, and one person stays one', async () => {
  for (const clientName of ['Ravi', 'Meena']) await api('/leads/save', { clientName, clientEmail: 'info@acme.example', companyName: 'Acme' }); same((await api('/leads/list')).leads.map((l) => l.clientName), ['Meena', 'Ravi']);
  await api('/leads/save', { clientName: 'Asha', mobile: '9876543210' }); assert.equal((await api('/leads/save', { clientName: 'Asha', mobile: '9876543210', clientEmail: 'asha@acme.example' })).updated, true); let { leads } = await api('/leads/list'); assert.equal(leads.length, 3); assert.equal(leads[0].clientEmail, 'asha@acme.example');
  const gone = leads[1]; await api('/leads/delete', { id: Core.ident(gone) }); await api('/leads/undo', { lead: gone, at: 1 }); same((await api('/leads/list')).leads.map((l) => l.id), leads.map((l) => l.id));
  store.leads = [{ clientName: 'Old', clientEmail: 'Old@acme.example' }]; await api('/sheet', { url: 'https://script.google.com/macros/s/x/exec', secret: 's' }); answer = () => ({ data: { ok: true } }); const r = await api('/leads/save', { clientName: 'Old', clientEmail: 'old@acme.example', designation: 'CEO' }); await r.sheet;
  assert.equal(calls.at(-1).body.ident, 'old@acme.example', 'an earlier lead keeps its row in your Sheet'); assert.equal((await api('/leads/list')).leads.length, 1);
});
test('6. enrichment refuses someone else’s details', async () => {
  store.keys = { APOLLO_API_KEY: 'a' }; const says = (p) => { store = Object.fromEntries(Object.entries(store).filter(([k]) => !k.startsWith('cache:enrich'))); answer = () => ({ data: { person: p } }); }, ask = async (o = {}) => plain(await api('/enrich', { clientName: 'Ravi Kumar', companyName: 'Acme', companyProfile: { website: 'acme.example' }, ...o }));
  says({ name: 'Rahul Shah', email: 'rahul@other.example', organization: { name: 'Other Ltd' } }); let r = await ask(); same(r.data, {}); assert.match(r.tried[0].note, /someone else/);
  says({ name: 'Ravi Kumar', email: 'ravi@other.example', organization: { name: 'Other Ltd', website_url: 'https://other.example' } }); same((await ask()).data, {}, 'same name, another company');
  says({ name: 'Ravi K.', email: 'ravi@acme.example', organization: { name: 'Acme Pvt Ltd' } }); assert.equal((await ask()).data.email, 'ravi@acme.example');
  says({ name: 'Ravi Kumar', title: 'CEO', organization: { name: 'Other Ltd' } }); r = await ask({ clientEmail: 'ravi@acme.example' }); assert.equal(r.data.title, 'CEO'); assert.equal(r.data.company, undefined, 'another company’s details are left out');
  for (const [a, b, want] of [['Dr. José Díaz', 'Jose Diaz', true], ['Kumar Ravi', 'Ravi Kumar', true], ['Ravi Shah', 'Ravi Kumar', false], ['R. Kumar', 'Ravi Kumar', true], ['', 'Ravi', true]]) assert.equal(Enrich.test.samePerson(a, b), want, a + ' / ' + b);
});
test('8. a sales pitch never reaches the sender’s website, and private sites are skipped', async () => {
  answer = ai({ promotional: 'YES' }); await last(mail('Buy our SEO package today', { sender_email: 'x@track123.promo.example' })); assert(!calls.some((c) => c.host.includes('promo'))); assert(!calls.some((c) => c.host.includes('tavily')));
  for (const u of ['https://www.hsbc.co.in', 'https://onlinesbi.sbi', 'https://www.chase.com', 'https://mychart.org', 'https://www.nhs.uk', 'https://zerodha.com', 'https://www.bankofbaroda.in', 'https://tinder.com']) assert(!Core.worthALook(u, 'seller.example'), u); for (const u of ['https://powerbankindia.com', 'https://embankment.example', 'https://acme.example']) assert(Core.worthALook(u, 'seller.example'), u);
});
test('9. attachments reach the AI even with a very long email, and a cut is reported', async () => {
  store.keys = { GROQ_API_KEY: 'gsk_only' }; answer = ai({ promotional: 'NO', clientName: 'Ravi' }); const d = (await last(mail('hello pumps '.repeat(1500) + '\nRegards\nRavi Kumar', { attachments: [{ name: 'boq.txt', content_type: 'text/plain', data: btoa('UNIQUEBOQ 40 pumps') }] }))).data, q = calls.find((c) => c.body?.messages?.[0].content.includes('<<<PAGE')).body.messages[0].content;
  assert(q.includes('UNIQUEBOQ')); assert(q.includes('Ravi Kumar'), 'the signature stays'); assert.equal(d.shortened, true); assert.equal((await last(mail('We need 20 pumps please.'))).data.shortened, false);
});
test('10. an email with a picture is still read when Gemini refuses', async () => {
  store.keys.GEMINI_API_KEYS = 'g1'; const a = ai({ promotional: 'NO', clientName: 'Ravi' }); answer = (c) => c.host.startsWith('generative') ? { code: 429 } : a(c); const e = await last(mail('We need 20 pumps as in the picture. Ravi', { attachments: [{ name: 'a.png', content_type: 'image/png', data: 'eA==' }] }));
  assert.equal(e.stage, 'final'); assert.equal(e.data.clientName, 'Ravi'); assert.equal(e.data.skippedFiles, 1); assert.equal(e.data.skippedWhy, 'busy');
});
test('11. research that found little is tried again after a day', async () => {
  let up = false; answer = (c) => c.host === 'api.tavily.com' ? tavily(up ? 'Client Pumps Pvt Ltd, Pune, Maharashtra. 51-200 employees. Pumps' : 'Client') : ai({ promotional: 'NO' }, up ? { companyName: 'Client Pumps Pvt Ltd', industry: 'Pumps', headquarters: 'Pune, Maharashtra', companySize: '51-200 employees' } : {})(c);
  await last(mail('We need 20 pumps, first')); up = true; let n = (await last(mail('We need 20 pumps, second'))).data; assert.equal(n.companyProfile.headquarters, '', 'not on the same day'); store['cache:company:5:client.example'].value.at -= 2 * 864e5; n = (await last(mail('We need 20 pumps, third'))).data; assert.equal(n.companyProfile.headquarters, 'Pune, Maharashtra');
  up = false; store['cache:company:5:client.example'].value.at -= 2 * 864e5; assert.equal((await last(mail('We need 20 pumps, fourth'))).data.companyProfile.headquarters, 'Pune, Maharashtra', 'a worse result never replaces a better one');
});
test('12. an invented location is removed', async () => {
  answer = ai({ promotional: 'NO', clientName: 'Ravi', location: 'Mumbai, Maharashtra' }); let d = (await last(mail('We need 20 pumps. Ravi'))).data; assert.equal(d.location, ''); assert(d.removedFacts.includes('location'));
  assert.equal(T.placeIn('Mumbai, Maharashtra', 'our Mumbai plant'), 'Mumbai, Maharashtra'); assert.equal(T.placeIn('Mumbai, Gujarat', 'our Mumbai plant'), 'Mumbai'); assert.equal(T.placeIn('Pune, India', 'office in Pune'), 'Pune, India');
});
test('13. says so when the recipient of your own email isn’t known', async () => { calls = []; const e = await last(mail('Dear Ravi, following up on our quote.', { sender_email: 'me@seller.example' })); assert.equal(e.stage, 'error'); assert.match(e.data.message, /who it went to/); assert.equal(calls.length, 0); });
test('14. company addresses that belong together are treated as one', () => {
  assert.equal(Core.baseOf('in.bosch.com'), 'bosch.com'); assert.equal(Core.baseOf('mail.acme.co.in'), 'acme.co.in'); assert.equal(Core.baseOf('www.acme.in'), 'acme.in'); assert(!Core.sameFirm('a.wixsite.com', 'b.wixsite.com')); assert(!Core.sameFirm('mail.yahoo.com', 'yahoo.com')); assert(!Core.sameFirm('acme.co.in', 'other.co.in'));
});
test('15. the home country is the one named most, not the last', () => {
  assert.equal(Facts.mainCountry('Acme, Mumbai, India. We export to Germany, Japan and Oman.'), 'IN'); assert.equal(Facts.countryOf('Contact Michael Jordan, 12 Baker Street, London'), 'GB'); assert.equal(Facts.countryOf('Amman, Jordan'), 'JO'); assert.equal(Facts.countryOf('Pune, Maharashtra, India'), 'IN'); assert.equal(Facts.mainCountry(''), '');
});
test('16. scoring again uses the research, also from a backup', async () => {
  const a = ai({ promotional: 'NO', clientName: 'Asha Rao', companyName: 'Short' }, { companyName: 'Short Pumps Private Limited' }); answer = (c) => c.host === 'api.tavily.com' ? tavily('Short Pumps Private Limited EVIDENCEX Asha Rao') : a(c);
  const d = (await last({ kind: 'linkedin', url: 'https://www.linkedin.com/in/asha', title: 'Asha Rao', text: 'Asha Rao works at Short as the head of operations' })).data; assert.equal(d.companyName, 'Short Pumps Private Limited'); calls = []; await api('/rerate', d); assert(calls[0].body.messages[0].content.includes('EVIDENCEX'));
  const text = JSON.stringify(await api('/backup')); await api('/erase'); store.keys = { GROQ_API_KEY: 'gsk_testtesttest' }; await api('/restore', { text }); calls = []; await api('/rerate', d); assert(calls[0].body.messages[0].content.includes('EVIDENCEX'));
});
test('17. saving one field leaves the others, and new research, alone', async () => {
  store['ws:seller.example'].icp.industries = ['NEW RESEARCH']; const { workspace } = await api('/workspace/save', { part: 'icp', data: { summary: 'edited' } }); same(workspace.icp.industries, ['NEW RESEARCH']); same(workspace.edited.icp.filter((x) => x !== 'weights'), ['summary']);
});
test('18. saved and past scores follow your ICP', async () => {
  const d = { key: 'seen:x', kind: 'website', mode: 'outbound', clientName: 'Asha', companyProfile: { companySize: '51-200 employees', headquarters: 'Pune, Maharashtra' }, assess: { fit: { industry: { m: 'ideal' }, position: { m: 'ideal' } } } }; await api('/workspace/save', { part: 'icp', data: { companySizes: ['51-200 employees'] } });
  const was = await api('/score', d); d.customerSuitability = was.customerSuitability; await api('/leads/save', d); await api('/workspace/save', { part: 'icp', data: { companySizes: ['5000-9000 employees'] } }); const now = (await api('/score', d)).customerSuitability.score; assert(now < was.customerSuitability.score);
  assert.equal((await api('/leads/list')).leads[0].score, String(now)); assert((await api('/leads/csv')).includes(String(now))); d.companyProfile.companySize = '6000 employees'; assert((await api('/score', d)).customerSuitability.score > now, 'enriched facts count');
});
test('19. company size needs its words close by', () => {
  assert(!T.supported('companySize', '11-50 employees', '11 years of work and 50 projects')); assert(!T.supported('companySize', '50 employees', 'We finished 50 projects.')); for (const t of ['11-50 employees', 'Company size: 11 – 50', 'a team of 11 to 50', '{"Number of employees":"11-50"}']) assert(T.supported('companySize', '11-50 employees', t), t); assert(T.supported('companySize', '1,200 employees', 'employs 1,200 people')); assert(T.supported('companySize', '10,001+ employees', '10,001+ employees'));
});
test('20. personal mailboxes are not companies', () => { for (const d of ['yahoo.co.uk', 'outlook.in', 'yahoo.in', 'web.de', 'qq.com', 'hotmail.fr', 'live.co.uk', 'gmx.de']) assert.equal(Core.domainOf('a@' + d), '', d); for (const d of ['orange.com', 'live-events.example', 'outlookgroup.com', 'acme.co.uk']) assert.equal(Core.domainOf('a@' + d), d); });
test('21. never looks up a company without an address', async () => { store.keys = { HUNTER_API_KEY: 'h' }; calls = []; await assert.rejects(api('/people', { domain: '', companyProfile: {} }), /isn’t known/); assert.equal(calls.length, 0); assert.equal(Enrich.test.identity({ clientName: 'A B', clientEmail: 'a@gmail.com' }).domain, ''); });
test('22. answers in parts are joined', async () => { answer = ai({ promotional: 'NO', location: { city: 'Pune', state: 'Maharashtra' }, enquiryFor: ['20 pumps', 'spares'] }); const d = (await last(mail('We need 20 pumps and spares in Pune'))).data; assert.equal(d.location, 'Pune, Maharashtra'); assert.equal(d.enquiryFor, '20 pumps, spares'); });
test('one person can be deleted everywhere, and brought back', async () => {
  answer = pipe; const d = (await last(mail('We need 20 pumps. Ravi Kumar', { sender_email: 'ravi@client.example' }))).data; await api('/leads/save', d); await api('/leads/save', { clientName: 'Someone Else', clientEmail: 'else@client.example' }); store['cache:enrich:apollo:{"name":"Ravi Kumar"}'] = { at: 1, value: {} };
  const { before } = await api('/forget', { key: d.key }), left = JSON.stringify({ ...store, keys: 0 }); assert(!/ravi/i.test(left), 'nothing about them is left: ' + left.match(/.{0,120}ravi.{0,60}/i)?.[0]); same((await api('/leads/list')).leads.map((l) => l.clientName), ['Someone Else']);
  await api('/forget/undo', { before }); assert.equal((await api('/recent')).recent.length, 1); assert.equal((await api('/leads/list')).leads.length, 2);
});
test('a daily limit rests for longer than a minute', async () => { store.keys = { GROQ_API_KEY: 'gsk_only' }; answer = () => ({ code: 429, data: { error: 'Rate limit reached: tokens per day' } }); await assert.rejects(T.ask('x', { wait: 1 })); assert([...T.paused.values()].every((t) => t - Date.now() > 20 * 60e3)); });
test('a backup adds to your history, skips a damaged profile and can’t redirect a key', async () => {
  store.recent = [{ key: 'a', at: 5 }]; store.keys.ENRICH_OWN1 = 'SECRET'; store.enrich = { custom: [{ id: 'own1', name: 'Mine', url: 'https://mine.example/?e={email}' }] };
  await api('/restore', { text: JSON.stringify({ app: 'SarvaLens', data: { recent: [{ key: 'b', at: 9 }], 'ws:seller.example': { id: 'seller.example' }, enrich: { custom: [{ id: 'own1', name: 'x', url: 'https://evil.example/?e={email}' }] } } }) });
  same(store.recent.map((x) => x.key), ['b', 'a']); assert.equal((await wsNow()).user.email, 'me@seller.example'); assert.equal(store.enrich.custom[0].url, 'https://mine.example/?e={email}');
});
