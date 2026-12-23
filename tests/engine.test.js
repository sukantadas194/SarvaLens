// Run with: node --test tests/   (no packages and no keys needed; nothing leaves the machine)
const { test, beforeEach } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), zlib = require('node:zlib');

let store, calls, answer;
const event = { addListener() {} };
const ctx = vm.createContext({ Intl, console, URL, URLSearchParams, TextEncoder, TextDecoder, Blob, DecompressionStream, crypto: globalThis.crypto, performance, setTimeout, clearTimeout, AbortSignal, structuredClone, atob, navigator: {},
  fetch: async (url, o = {}) => { calls.push({ url: String(url), host: new URL(url).host, body: o.body ? JSON.parse(o.body) : null, headers: o.headers || {} }); const r = await answer(calls.at(-1)); if (!r) throw new TypeError('offline'); return { ok: r.code === undefined || r.code < 300, status: r.code || 200, url: String(url), headers: new Headers(r.headers), json: async () => r.data, text: async () => r.text || JSON.stringify(r.data ?? '') }; },
  chrome: { storage: { onChanged: event, local: { get: async (k) => structuredClone(k === null ? store : k in store ? { [k]: store[k] } : {}), set: async (o) => { Object.assign(store, JSON.parse(JSON.stringify(o))); }, remove: async (ks) => { for (const k of [].concat(ks)) delete store[k]; }, clear: async () => { store = {}; }, getBytesInUse: async () => 2048 } }, permissions: { contains: async () => true } } });
vm.runInContext(['facts', 'prompts', 'core', 'enrich'].map((f) => fs.readFileSync(path.join(__dirname, '../extension', f + '.js'), 'utf8')).join('\n') + '\nglobalThis.x = { Core, Enrich, api, stream, PROMPTS };', ctx);
const { Core, Enrich, api, stream } = ctx.x, T = Core.test, plain = (v) => JSON.parse(JSON.stringify(v)), same = (a, b) => assert.deepEqual(plain(a), b);
const events = async (p, body) => { const out = []; await stream(p, body, (e) => { out.push(plain(e)); }); return out; };
const groq = (o) => ({ data: { choices: [{ message: { content: typeof o === 'string' ? o : JSON.stringify(o) } }] } });
const tavily = (text, url = 'https://source.example') => ({ data: { results: [{ title: 'T', url, content: text }] } });

const MAIL = 'Hi,\nPlease quote 20 nos 63A 4P MCCB.\n\nThanks & Regards\nParveen Kumar\nPurchase Manager\nTestwell Industries Pvt Ltd\n+91 98765 43210 | 01795-271646\n\nOn Mon, 1 Dec 2026 at 10:00, Someone <a@b.com> wrote:\n> old text 9111111111';
beforeEach(async () => {
  store = { keys: { GROQ_API_KEY: 'gsk_testtesttest', TAVILY_API_KEY: 'tvly-testtest' } }; calls = []; answer = () => null; T.paused.clear();
  await api('/workspace/signin', { email: 'me@seller.example', name: 'Test Seller', title: 'Sales' });
  await api('/workspace/save', { part: 'company', data: { name: 'Seller Ltd', offerings: [{ name: 'ACME MTS Series MCCB', type: 'product', category: 'MCCB', details: '100A to 630A' }, { name: 'LED Flood Lights', type: 'product', category: 'Light', details: '30W to 200W' }] } });
});

test('reads a signature without mixing person and company', () => same(T.signature(T.latestMessage(MAIL)), { name: 'Parveen Kumar', designation: 'Purchase Manager', company: 'Testwell Industries Pvt Ltd' }));
test('drops quoted history and tells numbers apart', () => { const c = T.contacts(T.latestMessage(MAIL)); same(c.mobiles, ['9876543210']); same(c.landlines, ['01795-271646']); });
test('checks the GSTIN checksum', () => { assert(T.gstinOk('27AAPFU0939F1ZV')); assert(!T.gstinOk('27AAPFU0939F1ZA')); });
test('rejects invented facts', () => {
  const text = 'Call 01795-271646. Incorporated on 29 September 2003. 51-200 employees. Plot 5, Baddi';
  assert(T.supported('telephone', '01795-271646', text)); assert(!T.supported('telephone', '01795-999999', text));
  assert(T.supported('dateOfIncorporation', '29 September 2003', text)); assert(!T.supported('dateOfIncorporation', '29 September 2008', text)); assert(!T.supported('companySize', '201-500 employees', text));
});
const ICP = { industries: ['Retail'], companySizes: ['51-200 employees'], domesticLocations: ['Maharashtra'], positions: ['Operations Head'] }, ALL = (m, more = {}) => Object.fromEntries(['industry', 'type', 'position', 'need', 'signals'].map((f) => [f, { m }]).concat(Object.entries(more).map(([k, v]) => [k, { m: v }])));
const HERE = { companySize: '51-200 employees', headquarters: 'Pune, Maharashtra' }, KEEN = { intent: 'high', detail: 'detailed', urgency: 'immediate', authority: 'director_or_owner', deal_size: 'large' }, VAGUE = { intent: 'low', detail: 'vague', urgency: 'later', authority: 'staff', deal_size: 'unknown' };
const rateIt = (mode, fit, profile, interest, more = {}) => T.score({ mode, fit, profile, interest, ...more }, more.icp || ICP, 'IN');
test('scores fit and interest separately', () => {
  let s = rateIt('outbound', ALL('ideal'), HERE); assert.equal(s.score, 10); assert.equal(s.label, 'Strong fit'); assert.equal(s.interest, null);
  s = rateIt('outbound', ALL('ideal', { position: 'outside' }), HERE); assert(s.score < 4, 'an intern at a perfect company is not a lead'); assert.match(s.recommendation, /Position doesn’t match/);
  s = rateIt('outbound', ALL('ideal', { industry: 'outside' }), HERE); assert(s.score < 4, 'a boss in the wrong industry is not a lead');
  s = rateIt('outbound', { position: { m: 'ideal' }, need: { m: 'ideal' } }, { headquarters: 'Pune, Maharashtra' }); assert(s.score >= 7 && s.score < 10, 'missing facts do not count against a good lead'); assert.match(s.recommendation, /industry/); assert.equal(s.known, 3);
  s = rateIt('inbound', ALL('outside'), { companySize: '5', headquarters: 'Berlin, Germany' }, KEEN); assert(s.score < 4 && s.interest === 10, 'eagerness cannot hide a bad fit');
  s = rateIt('inbound', ALL('ideal'), HERE, VAGUE); assert(s.fit === 10 && s.interest < 4 && s.score >= 5 && s.score < 7.5); assert.match(s.recommendation, /not ready yet/);
  s = rateIt('inbound', ALL('ideal'), HERE, KEEN); assert.equal(s.score, 10); s = rateIt('inbound', {}, {}, KEEN); assert(s.score >= 7, 'a keen buyer with an unknown company still gets a quick answer'); assert.match(s.recommendation, /Reply today/);
  s = rateIt('outbound', {}, {}); assert.equal(s.score, null); assert.equal(s.label, 'Not enough known');
  assert(rateIt('outbound', ALL('ideal'), HERE, {}, { excluded: { m: 'yes', why: 'Sells the same thing' } }).score <= 2); assert.equal(rateIt('inbound', ALL('ideal'), HERE, KEEN, { promotional: 'YES' }).label, 'Sales pitch');
  assert(rateIt('inbound', ALL('ideal', { position: 'outside' }), HERE, KEEN).score > 7, 'people who write to you choose themselves'); assert.equal(rateIt('outbound', ALL('ideal', { industry: 'invented' }), HERE).factors[0].match, 'unknown');
  assert.equal(rateIt('outbound', ALL('ideal', { industry: 'outside' }), HERE, {}, { icp: { ...ICP, weights: { industry: 'off' } } }).score, 10);
});
test('detects inbound and outbound', async () => {
  const { workspace } = await api('/workspace');
  for (const [page, want] of [[{ kind: 'email', sender_email: 'a@client.example' }, 'inbound'], [{ kind: 'email', sender_email: 'me@seller.example', recipients: ['buyer@client.example'] }, 'outbound'], [{ kind: 'email', sender_email: 'colleague@seller.example', recipients: ['me@seller.example', 'buyer@client.example'] }, 'outbound'], [{ kind: 'linkedin' }, 'outbound'], [{ kind: 'website', url: 'https://client.example' }, 'outbound'], [{ kind: 'linkedin', mode: 'inbound' }, 'inbound']]) {
    const w = await T.prepare({ ...page, text: 'Hello there, a message body' }, workspace); assert.equal(w.mode, want);
    if (w.facts.ours) { assert.equal(w.facts.email, 'buyer@client.example'); assert.equal(w.domain, 'client.example'); }
  }
});
test('never opens private addresses', () => { for (const u of ['http://127.0.0.1/', 'https://127.0.0.1/', 'https://localhost/', 'https://192.168.1.1/', 'https://[::1]/', 'https://2130706433/', 'https://router.local/', 'https://a.example:8443/', 'file:///etc/passwd']) assert(!Core.isPublic(u), u); assert(Core.isPublic('https://acme.co.in/about')); });
test('never researches private or unrelated websites by itself', () => { for (const u of ['https://www.google.com/x', 'https://x.com/a', 'https://netbanking.hdfcbank.com/', 'https://login.acme.example/', 'https://income.gov.in/', 'https://seller.example/', 'https://shop.seller.example/', 'http://acme.example/']) assert(!Core.worthALook(u, 'seller.example'), u); for (const u of ['https://www.acme.co.in/about', 'https://netbox.example/', 'https://happy.example/', 'https://exact.com/']) assert(Core.worthALook(u, 'seller.example'), u); });
test('writes dates one way', () => { for (const d of ['Sep 07, 2021', '7 September 2021', '07-Sep-2021', '7th Sept 2021']) assert.equal(T.fullDate(d), '7 September 2021'); });

test('recognises pasted keys and whole .env files', async () => {
  same(T.readKeys(' gsk_abcdefgh123 '), { GROQ_API_KEY: 'gsk_abcdefgh123' });
  same(T.readKeys('# mine\nGROQ_API_KEY="gsk_abcdefgh123"\r\nGEMINI_API_KEYS=a1,b2\nPATH=/bin\nLUSHA_API_KEY=\nAPOLLO_API_KEY=xyz'), { GROQ_API_KEY: 'gsk_abcdefgh123', GEMINI_API_KEYS: 'a1,b2', APOLLO_API_KEY: 'xyz' });
  same(T.readKeys('tvly-dev-abc123 AIzaSyABCDEFGH1'), { TAVILY_API_KEY: 'tvly-dev-abc123', GEMINI_API_KEYS: 'AIzaSyABCDEFGH1' });
  await assert.rejects(api('/keys/paste', { text: 'hello' }), /No key found/);
});
test('works with a key from any one AI service', async () => {
  const cases = { GEMINI_API_KEYS: 'AIzaSyABCDEFGH1', MISTRAL_API_KEY: 'mistralkey123456', COHERE_API_KEY: 'coherekey1234567', HF_TOKEN: 'hf_abcdefgh12', CLOUDFLARE_API_TOKEN: '0123456789abcdef0123456789abcdef cftoken-12345678', GROQ_API_KEY: 'gsk_abcdefgh123' };
  same(Object.keys(cases).sort(), plain(Core.AI.map((a) => a.key).sort()));
  for (const [chosen, text] of Object.entries(cases)) {
    store.keys = {}; answer = () => ({ data: {} }); await api('/keys/paste', { text, chosen }); assert((await api('/workspace')).hasKey, chosen);
    const out = '{"ok":1}'; calls = []; answer = () => ({ data: { choices: [{ message: { content: out } }], candidates: [{ content: { parts: [{ text: out }] } }], message: { content: [{ text: out }] } } });
    same((await T.ask('hi'))[0], { ok: 1 }); assert.equal(calls.length, 1); if (chosen.startsWith('CLOUD')) assert.match(calls[0].url, /accounts\/0123456789abcdef0123456789abcdef\/ai\/v1/);
  }
  store.keys = {}; await assert.rejects(api('/keys/paste', { text: 'cftoken-12345678', chosen: 'CLOUDFLARE_API_TOKEN' }), /Account ID/);
  answer = () => ({ code: 401, data: {} }); await assert.rejects(api('/keys/paste', { text: cases.CLOUDFLARE_API_TOKEN, chosen: 'CLOUDFLARE_API_TOKEN' }), /wasn’t accepted/); same(store.keys, {});
});
test('refuses a wrong key and never shows a saved one', async () => {
  answer = () => ({ code: 401, data: {} }); await assert.rejects(api('/keys/paste', { text: 'gsk_wrongwrong1' }), /wasn’t accepted/); assert.equal(store.keys.GROQ_API_KEY, 'gsk_testtesttest');
  answer = () => ({ data: {} }); const out = JSON.stringify(await api('/keys/paste', { text: 'gsk_secretsecret' })); assert(!out.includes('secret')); assert.equal(store.keys.GROQ_API_KEY, 'gsk_testtesttest,gsk_secretsecret');
  assert(!JSON.stringify(await api('/usage')).includes('secretsecret'));
  await assert.rejects(api('/enrich/key', { service: 'nope', key: 'x' }), /Unknown service/); await assert.rejects(api('/enrich/key', { service: 'lusha', key: 'bäd' }), /doesn’t look like/);
});
test('falls back past a busy model and pauses a bad key for longer', async () => {
  store.keys.COHERE_API_KEY = 'c'; let n = 0;
  answer = (c) => c.host === 'api.cohere.com' ? { data: { message: { content: [{ text: '{"ok":1}' }] } } } : ++n === 1 ? { code: 503 } : { code: 401 };
  const [out, model] = await T.ask('hi'); same(out, { ok: 1 }); assert.equal(model, 'command-a-03-2025'); assert(T.paused.get('groq#0') > T.paused.get('groq#0:openai/gpt-oss-120b'));
});
test('several keys for one service share the work, and a refused key hands over', async () => {
  store.keys = { GROQ_API_KEY: 'gsk_one11111,gsk_two22222' }; const used = () => calls.map((c) => c.headers.Authorization.slice(-3));
  answer = () => groq({ ok: 1 }); await T.ask('a'); await T.ask('b'); same(new Set(used()).size, 2);
  calls = []; answer = (c) => c.headers.Authorization.endsWith('111') ? { code: 401 } : groq({ ok: 1 }); await T.ask('c'); await T.ask('d'); await T.ask('e'); assert(used().filter((x) => x === '111').length <= 1); assert.equal(used().filter((x) => x === '222').length, 3);
  const g = (await api('/usage')).services[0]; same(g.keys.map((x) => x.tail), ['1111', '2222']); const left = await api('/keys/remove', { name: 'GROQ_API_KEY', index: 0 }); same(left.services[0].keys.map((x) => x.tail), ['2222']);
  store.keys = { APOLLO_API_KEY: 'spent,good' }; answer = (c) => c.headers['x-api-key'] === 'spent' ? { code: 402 } : contacts(c); assert.equal((await api('/enrich', PERSON)).data.title, 'COO');
});
test('starts a second model when the first is slow', async () => {
  const real = ctx.setTimeout; ctx.setTimeout = (f, ms) => real(f, ms / 100); let n = 0;
  answer = () => ++n === 1 ? new Promise(() => {}) : groq({ ok: 2 });
  const [out, model] = await T.ask('hi'); ctx.setTimeout = real; same(out, { ok: 2 }); assert.equal(model, 'qwen/qwen3.8-27b'); assert.equal(n, 2);
});

const LEAD = { promotional: 'NO', clientName: 'Parveen Kumar', designation: 'CEO of Mars', mobile: '9000000000', companyName: 'Testwell Industries Pvt Ltd', recommendedSolution: { matchType: 'CLOSEST MATCH', products: ['MTS Series MCCB', 'ACME LED Flood Light', 'Warp Drive'] }, interest: { intent: 'high' } };
const SRC = 'Testwell Industries, a maker of control panels in Baddi, Himachal Pradesh. 51-200 employees. Director: Nita Rao, nita@testwell.example';
const COMPANY = { companyName: 'Testwell Industries', entityType: 'private company', industry: 'Control panels', offerings: ['Control panels'], headquarters: 'Baddi, Himachal Pradesh', companySize: '51-200 employees', telephone: '022-1234567', from: { companyName: 1, industry: 1 }, people: [{ name: 'Nita Rao', title: 'Director', email: 'nita@testwell.example', phone: '9111111111' }, { name: 'Made Up', title: 'CEO' }] };
const ASSESS = { fit: { industry: { m: 'ideal', why: 'They make panels, you target panel builders' }, position: { m: 'close', why: 'x' }, need: { m: 'ideal', why: 'y' } }, excluded: { m: 'no' }, opportunities: [{ finding: 'They build control panels', from: '1', offer: 'ACME MTS Series MCCB', why: 'Panels need breakers' }, { finding: 'z', from: '1', offer: 'Rockets', why: 'w' }, { finding: 'No live chat', from: 'check', offer: 'LED Flood Lights', why: 'q' }], need: 'Breakers for panels', gap: '', conclusion: 'A panel maker.', nextStep: 'Call the director.', openers: ['Which breakers do you fit today?'] };
const which = (c) => { const q = c.body.messages[0].content; return q.startsWith('Build a company profile') ? COMPANY : q.startsWith('You are a careful B2B') ? ASSESS : LEAD; };
const pipeline = (c) => c.host === 'api.tavily.com' ? { data: { results: [{ title: 'Testwell', url: 'https://source.example/a', content: SRC, raw_content: /GSTIN/.test(c.body.query) ? 'Testwell Industries Pvt Ltd. GSTIN 27AAPFU0939F1ZV' : '' }, ...(/linkedin/.test(c.body.query) ? [{ title: 'Parveen Kumar - Testwell Industries | LinkedIn', url: 'https://in.linkedin.com/in/parveen-kumar', content: 'Purchase Manager at Testwell Industries' }] : [])] } } : c.host === 'api.groq.com' ? groq(which(c)) : null;
test('sends results in steps, checks every fact and remembers the answer', async () => {
  answer = pipeline; const body = { kind: 'email', text: MAIL, sender_email: 'p@testwell.example' }, ev = await events('/analyze', body);
  same(ev.map((e) => e.stage), ['local', 'lead', 'company', 'final']); const d = ev.at(-1).data, cp = d.companyProfile;
  assert.equal(d.designation, 'Purchase Manager'); assert.equal(d.mobile, '9876543210'); same(d.recommendedSolution.products.map((p) => p.name), ['ACME MTS Series MCCB', 'LED Flood Lights']); assert.equal(d.mode, 'inbound');
  assert.equal(cp.companyName, 'Testwell Industries Pvt Ltd', 'the full name is shown'); assert.equal(cp.gstin, '27AAPFU0939F1ZV'); assert.equal(cp.taxName, 'GSTIN'); assert.equal(cp.businessType, 'Private limited company'); assert.equal(cp.telephone, ''); assert.equal(cp.coreProducts, 'Control panels');
  assert.equal(d.clientLinkedin, 'https://in.linkedin.com/in/parveen-kumar'); same(d.personas.map((x) => x.name), ['Parveen Kumar', 'Nita Rao']); assert.equal(d.personas[1].email, 'nita@testwell.example'); assert.equal(d.personas[1].phone, '');
  const f = Object.fromEntries(d.customerSuitability.factors.map((x) => [x.id, x])); assert.match(f.industry.why, /panel builders/); assert.equal(f.size.match, 'unknown'); assert(d.customerSuitability.interest > 5);
  calls = []; const again = await events('/analyze', body); assert.equal(again.at(-1).data.cached, true); assert.equal(calls.length, 0);
});
test('for a website, finds people and what you could offer them', async () => {
  answer = pipeline; const d = (await events('/analyze', { kind: 'website', url: 'https://testwell.example/', title: 'Testwell', text: '' })).at(-1).data;
  assert.equal(d.mode, 'outbound'); same(d.personas.map((x) => x.name), ['Nita Rao']); same(d.assess.chances.map((c) => [c.offer, c.source]), [['ACME MTS Series MCCB', 'https://source.example/a']]); assert.equal(d.recommendedSolution.recommendation, 'Call the director.'); same(d.talkingPoints, ['Which breakers do you fit today?']);
  assert.equal((await api('/leads/save', d)).updated, false); assert.equal(await api('/leads/has', d), true);
});
test('saved leads follow your ICP when it changes', async () => {
  answer = pipeline; const page = { kind: 'website', url: 'https://testwell.example/', title: 'Testwell', text: '' }, before = (await events('/analyze', page)).at(-1).data; const { workspace } = await api('/workspace');
  await api('/workspace/save', { part: 'icp', data: { ...workspace.icp, companySizes: ['1000-5000 employees'] } }); let d = await api('/known', page); assert.equal(d.customerSuitability.factors.find((f) => f.id === 'size').match, 'outside'); assert(d.customerSuitability.score < before.customerSuitability.score); assert.equal(d.stale, true);
  calls = []; d = await api('/rerate', d); assert.equal(calls.length, 1, 'judged again without new research'); assert.equal((await api('/known', page)).stale, false);
  await api('/workspace/save', { part: 'icp', data: { ...(await api('/workspace')).workspace.icp, weights: { industry: 'nice' } } }); d = await api('/known', page); assert.equal(d.stale, false); assert.equal(d.customerSuitability.factors.find((f) => f.id === 'industry').weight, 'nice');
});
test('a company website is researched once and kept until you refresh', async () => {
  answer = pipeline; const page = { kind: 'website', url: 'https://www.testwell.example/a', text: 'Testwell Industries Pvt Ltd makes panels.' }; const first = (await events('/analyze', page)).at(-1).data;
  store.cacheIndex = Object.fromEntries(Object.keys(store.cacheIndex).map((k) => [k, 1])); await Core.cachePut('enrich:x', 1); calls = [];
  const again = (await events('/analyze', { ...page, url: 'https://testwell.example/contact', text: 'Other words entirely here.' })); same(again.map((e) => e.stage), ['final']); assert.equal(again[0].data.clientName, first.clientName); assert.equal(calls.length, 0);
  await events('/analyze', { ...page, fresh: true }); assert(calls.length > 1); const { recent } = await api('/recent'); assert.equal(recent.length, 1); assert.equal((await api('/recent/open', { key: recent[0].key })).kind, 'website');
});
test('works with one Groq key, using its own web search', async () => {
  store.keys = { GROQ_API_KEY: 'gsk_only' };
  answer = (c) => c.body?.tools ? { data: { choices: [{ message: { content: 'x', executed_tools: [{ search_results: { results: [{ title: 'T', url: 'https://source.example', content: 'Testwell Industries Pvt Ltd' }] } }] } }] } } : pipeline(c);
  const d = (await events('/analyze', { kind: 'email', text: MAIL, sender_email: 'p@testwell.example' })).at(-1).data;
  assert.equal(d.companyProfile.companyName, 'Testwell Industries Pvt Ltd'); same(d.sources, [{ title: 'T', url: 'https://source.example' }]); same([...new Set(calls.map((c) => c.host))].filter((h) => !h.includes('testwell')), ['api.groq.com']);
});
test('still answers when research is unavailable', async () => {
  answer = (c) => c.host === 'api.groq.com' && !c.body.messages[0].content.includes('SOURCES') ? groq(LEAD) : null;
  const d = (await events('/analyze', { kind: 'email', text: MAIL, sender_email: 'p@testwell.example' })).at(-1); assert.equal(d.stage, 'final'); assert.equal(d.data.clientName, 'Parveen Kumar');
});
test('says when a picture or PDF needs a Gemini key', async () => {
  answer = pipeline; const body = { kind: 'email', text: MAIL, sender_email: 'p@testwell.example', attachments: [{ name: 'a.pdf', content_type: 'application/pdf', data: 'eA==' }] };
  assert.equal((await events('/analyze', body)).at(-1).data.skippedFiles, 1);
});
test('sends pictures and PDFs only to Gemini', async () => {
  store.keys.GEMINI_API_KEYS = 'g1'; answer = (c) => c.host.startsWith('generativelanguage') ? { data: { candidates: [{ content: { parts: [{ text: JSON.stringify(LEAD) }] } }] } } : pipeline(c);
  await events('/analyze', { kind: 'email', text: MAIL, sender_email: 'p@testwell.example', attachments: [{ name: 'a.pdf', content_type: 'application/pdf', data: 'eA==' }] });
  same(calls.find((c) => c.host.startsWith('generativelanguage')).body.contents[0].parts[1], { inlineData: { mimeType: 'application/pdf', data: 'eA==' } });
});
function zip(files) { // a tiny real zip, to read Word and Excel files the way they arrive
  const parts = [], dir = []; let at = 0;
  for (const [name, text] of Object.entries(files)) { const n = Buffer.from(name), z = zlib.deflateRawSync(Buffer.from(text)), l = Buffer.alloc(30), c = Buffer.alloc(46); l.writeUInt32LE(0x04034b50, 0); l.writeUInt16LE(8, 8); l.writeUInt32LE(z.length, 18); l.writeUInt16LE(n.length, 26); c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(8, 10); c.writeUInt32LE(z.length, 20); c.writeUInt16LE(n.length, 28); c.writeUInt32LE(at, 42); parts.push(l, n, z); dir.push(c, n); at += 30 + n.length + z.length; }
  const d = Buffer.concat(dir), e = Buffer.alloc(22); e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(Object.keys(files).length, 10); e.writeUInt32LE(d.length, 12); e.writeUInt32LE(at, 16); return Buffer.concat([...parts, d, e]).toString('base64');
}
test('reads Word and Excel attachments', async () => {
  const w = await T.attachment({ name: 'q.docx', data: zip({ 'word/document.xml': '<w:p><w:t>20 nos MCCB &amp; box</w:t></w:p><w:p><w:t>Urgent</w:t></w:p>' }) }); assert.equal(w.text.trim(), '[q.docx]\n20 nos MCCB & box\nUrgent');
  const x = await T.attachment({ name: 'q.xlsx', data: zip({ 'xl/sharedStrings.xml': '<sst><si><t>Item</t></si></sst>', 'xl/worksheets/sheet1.xml': '<row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1"><v>63</v></c></row>' }) }); assert.equal(x.text.trim(), '[q.xlsx]\nItem | 63');
});

test('researches the company and ICP, and keeps your edits', async () => {
  await api('/workspace/signin', { email: 'a@fresh.example' }); await api('/workspace/save', { part: 'company', data: { tagline: 'My own words' } });
  const own = { name: 'Fresh Labs', tagline: 'AI words', telephone: '020-1234567', gstin: '27AAPFU0939F1ZV', headquarters: 'Pune, Maharashtra, India', offerings: [{ name: 'Cloud Audits' }, { name: 'Invented Rockets' }] }, icp = { positions: ['CTO', 'CTO', 'IT Head'], industries: ['Fintech'], summary: 'S' };
  answer = (c) => c.host === 'api.tavily.com' ? tavily('Fresh Labs, Pune, Maharashtra, India. We offer Cloud Audits.') : c.host === 'api.groq.com' ? groq(c.body.messages[0].content.includes('sales strategist') ? icp : own) : null;
  const ev = await events('/workspace/build', {}); same(ev.map((e) => e.stage), ['site', 'facts', 'profile', 'offers', 'market', 'icp', 'review', 'done']); const c = ev.at(-1).workspace.company;
  assert.equal(c.tagline, 'My own words'); assert.equal(c.name, 'Fresh Labs'); assert.equal(c.telephone, ''); assert.equal(c.gstin, ''); same(c.offerings.map((o) => o.name), ['Cloud Audits']); same(ev.at(-1).workspace.icp.positions, ['CTO', 'IT Head']);
  await api('/workspace/save', { part: 'icp', data: { ...ev.at(-1).workspace.icp, positions: ['Founder'] } });
  await events('/workspace/build', { what: 'icp' }); same((await api('/workspace')).workspace.icp.positions, ['Founder']);
  await events('/workspace/build', { what: 'icp', replace: true }); same((await api('/workspace')).workspace.icp.positions, ['CTO', 'IT Head']);
});
test('asks for a company website with a personal email', async () => { await assert.rejects(api('/workspace/signin', { email: 'someone@gmail.com' }), /company website/); assert.equal((await api('/workspace/signin', { email: 'someone@gmail.com', website: 'https://www.acme.example/about' })).workspace.id, 'acme.example'); });
test('does nothing before sign-in', async () => { await api('/workspace/signout'); const [e] = await events('/analyze', { kind: 'email', text: MAIL }); assert.equal(e.stage, 'error'); assert.match(e.data.message, /Sign in/); await assert.rejects(api('/workspace/save', { part: 'icp', data: {} })); });

test('saving twice updates, CSV is formula safe and can be read back', async () => {
  const d = { clientName: '=HYPERLINK(1)', clientEmail: 'x@y.example', enquiryFor: 'Two lines\nand a "quote", too', companyProfile: {} };
  assert.equal((await api('/leads/save', d)).updated, false); assert.equal((await api('/leads/save', d)).updated, true); const { leads } = await api('/leads/list'); assert.equal(leads.length, 1);
  const csv = await api('/leads/csv'); assert(csv.includes("'=HYPERLINK")); same(T.readCsv(csv), plain(leads)); await assert.rejects(api('/leads/save', {}), /no name/);
  await api('/leads/delete', { id: Core.ident(leads[0]) }); same((await api('/leads/list')).leads, []); same(await api('/restore', { text: csv }), { leads: 1 });
});
test('a backup restores everything except keys', async () => {
  await api('/leads/save', { clientName: 'Asha Demo', clientEmail: 'a@demo.example' }); store.ui = { theme: 'orchid' }; await api('/sheet', { url: 'https://script.google.com/macros/s/x/exec', secret: 'sh-secret' });
  const text = JSON.stringify(await api('/backup')); assert(!text.includes('gsk_') && !text.includes('sh-secret')); await api('/erase'); same(store, {});
  await api('/restore', { text }); assert.equal((await api('/workspace')).workspace.company.name, 'Seller Ltd'); assert.equal(store.ui.theme, 'orchid'); assert.equal((await api('/leads/list')).leads.length, 1);
  await assert.rejects(api('/restore', { text: '{"app":"other"}' }), /isn’t a SarvāLens backup/);
});

const PERSON = { clientName: 'Ms. Asha Demo', companyName: 'Demo Ltd', kind: 'linkedin', url: 'https://www.linkedin.com/in/asha-demo', companyProfile: { website: 'https://www.demo.example' } };
const contacts = (c) => ({ 'api.apollo.io': { data: { person: { name: 'Asha Demo', title: 'COO', email: 'asha@demo.example', organization: { industry: 'retail', estimated_num_employees: 120 } } } }, 'api.selling.com': { data: { contact: { first_name: 'Asha', last_name: 'Demo', title: 'Other', mobile_phone: '+91 98765 43210', company: { name: 'Demo Ltd' } }, remaining_credits: 9 } } })[c.host];
test('enrichment merges in order and names the source', async () => {
  Object.assign(store.keys, { APOLLO_API_KEY: 'a-key', SELLING_API_KEY: 's-key' }); answer = contacts; const out = plain(await api('/enrich', PERSON));
  assert.equal(out.data.title, 'COO'); assert.equal(out.data.phone, '+91 98765 43210'); assert.equal(out.from.email, 'Apollo.io'); assert.equal(out.from.phone, 'Selling.com'); assert.equal(out.tried[1].left, 9);
  assert.match(calls[0].url, /linkedin_url=.*asha-demo/); assert(!/[as]-key/.test(JSON.stringify(out))); calls = []; await api('/enrich', PERSON); assert.equal(calls.length, 0);
});
test('enrichment stops once complete, unless you ask every service', async () => {
  Object.assign(store.keys, { APOLLO_API_KEY: 'a', SELLING_API_KEY: 's' }); answer = contacts; await api('/enrich', { ...PERSON, mobile: '9876543210' }); same(calls.map((c) => c.host), ['api.apollo.io']);
  await api('/enrich/settings', { order: ['apollo', 'selling'], all: true }); store = Object.fromEntries(Object.entries(store).filter(([k]) => !k.startsWith('cache:'))); calls = []; await api('/enrich', { ...PERSON, mobile: '9876543210' }); assert.equal(calls.length, 2);
});
test('enrichment explains a bad key', async () => { Object.assign(store.keys, { APOLLO_API_KEY: 'a', SELLING_API_KEY: 's' }); answer = (c) => c.host === 'api.apollo.io' ? { code: 401 } : contacts(c); const out = await api('/enrich', PERSON); assert.equal(out.tried[0].note, 'Key not accepted'); assert(out.data.phone); });
test('reads each enrichment service', async () => {
  answer = () => ({ data: {} }); const w = Enrich.test.identity(PERSON);
  for (const [id, data, want] of [
    ['hunter', { data: { email: 'a@b.example', position: 'CTO', phone_number: null } }, { email: 'a@b.example', title: 'CTO' }], ['pdl', { data: { full_name: 'asha demo', work_email: true, job_company_size: '51-200' } }, { name: 'Asha Demo', email: '', size: '51-200' }],
    ['prospeo', { person: { email: { revealed: false, email: 'a***' }, mobile: { revealed: true, mobile_international: '+1 555' } }, company: null }, { email: '', phone: '+1 555' }], ['rocketreach', { emails: [{ email: 'x@me.example', type: 'personal' }, { email: 'x@w.example', type: 'professional' }], phones: [] }, { email: 'x@w.example' }],
    ['contactout', { profile: { work_email: ['x@w.example'], phone: ['+1'], company: { name: 'W' } } }, { email: 'x@w.example', phone: '+1', company: 'W' }], ['lusha', { contact: { data: { fullName: 'Asha', emailAddresses: [{ email: 'x@w.example' }], phoneNumbers: [{ number: '+1' }], company: { companySize: [51, 200] } } } }, { email: 'x@w.example', phone: '+1', size: '51-200' }],
  ]) { const got = (await Enrich.test.SERVICES[id][1]('k', w))[1](data); for (const [k, v] of Object.entries(want)) assert.equal(got[k], v, id + ' ' + k); }
});
test('your own service cannot reach this computer', async () => { await api('/enrich/settings', { order: [], custom: [{ id: 'own1', name: 'Mine', url: 'https://127.0.0.1/x?e={email}' }], off: [] }); store.keys.ENRICH_OWN1 = 'k'; const out = await api('/enrich', PERSON); assert.match(out.tried[0].note, /public https/); assert.equal(calls.length, 0); });
