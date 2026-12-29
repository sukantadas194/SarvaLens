// Contact enrichment with your own accounts (Apollo, Lusha and others). Runs only for services you add a key for.
const Enrich = (() => {
  const PERSON = ['name', 'title', 'email', 'phone', 'location', 'linkedin'], COMPANY = ['company', 'website', 'industry', 'size', 'founded', 'headquarters', 'revenue', 'companyPhone'];
  const place = (d, ...ks) => Core.uniq(ks.map((k) => d?.[k]).filter((v) => typeof v === 'string' || typeof v === 'number')).join(', ');
  const drop = (d) => Object.fromEntries(Object.entries(d).filter(([, v]) => v));
  const names = (w) => drop({ first_name: w.first, last_name: w.last }), full = (...x) => x.filter(Boolean).join(' '), one = (v) => Array.isArray(v) ? v[0] : typeof v === 'string' ? v : '';
  const caps = (v) => String(v || '').replace(/\b\p{L}/gu, (c) => c.toUpperCase());
  const ask = (url, headers, params) => fetch(url + (params ? '?' + new URLSearchParams(params) : ''), { headers: { Accept: 'application/json', ...headers }, credentials: 'omit', redirect: 'error', signal: AbortSignal.timeout(20000) });

  // Each service: build the request, then map its answer to our field names.
  const apollo = async (k, w) => [await Core.post('https://api.apollo.io/api/v1/people/match?' + new URLSearchParams(drop({ email: w.email, linkedin_url: w.linkedin, ...names(w), organization_name: w.company, domain: w.domain })), {}, { 'x-api-key': k }, 15000), (d) => {
    const p = d.person || {}, o = p.organization || {};
    return { name: p.name, title: p.title, email: /not_unlocked/.test(p.email) ? '' : p.email, phone: d.contact?.phone_numbers?.[0]?.sanitized_number, location: place(p, 'city', 'state', 'country'), linkedin: p.linkedin_url, company: o.name, website: o.website_url, industry: o.industry, size: o.estimated_num_employees, founded: o.founded_year, companyPhone: o.phone };
  }];
  const lusha = async (k, w) => [await ask('https://api.lusha.com/v2/person', { api_key: k }, w.email ? { email: w.email } : w.linkedin ? { linkedinUrl: w.linkedin } : drop({ firstName: w.first, lastName: w.last, companyDomain: w.domain, companyName: w.company })), (d) => {
    const c = d.contact?.data || d.data || {}, o = c.company && typeof c.company === 'object' ? c.company : {};
    return { ...anyShape(d), ...drop({ name: c.fullName || full(c.firstName, c.lastName), title: c.jobTitle?.title, email: c.emailAddresses?.[0]?.email, phone: c.phoneNumbers?.[0]?.number, location: place(c.location, 'city', 'state', 'country'), linkedin: c.socialLinks?.linkedin, company: o.name, website: o.domains?.homepage, industry: o.mainIndustry, size: Array.isArray(o.companySize) ? o.companySize.join('-') : o.companySize, founded: o.yearFounded || o.founded }) };
  }];
  const selling = async (k, w) => [await Core.post('https://api.selling.com/contact', drop({ business_email: w.email, linkedin_url: w.linkedin, ...names(w), company_domain: w.domain, company_name: w.company }), { Authorization: 'Bearer ' + k }, 20000), (d) => {
    const c = d.contact || {}, o = c.company || {};
    return { name: full(c.first_name, c.last_name), title: c.title, email: c.email, phone: c.mobile_phone || c.office_phone, location: place(c.location, 'state', 'country'), linkedin: c.linkedin, company: o.name, website: o.website, size: o.employees_category, revenue: o.revenue_category, headquarters: place(o.location, 'state', 'country'), left: d.remaining_credits };
  }];
  const hunter = async (k, w) => w.email
    ? [await ask('https://api.hunter.io/v2/people/find', { 'X-API-KEY': k }, { email: w.email }), ({ data: p = {} }) => ({ name: p.name?.fullName, title: p.employment?.title, email: p.email, phone: p.phone, location: p.location, company: p.employment?.name, website: p.employment?.domain })]
    : [await ask('https://api.hunter.io/v2/email-finder', { 'X-API-KEY': k }, drop({ ...names(w), domain: w.domain, company: w.domain ? '' : w.company })), ({ data: p = {} }) => ({ title: p.position, email: p.email, phone: p.phone_number, linkedin: p.linkedin_url, company: p.company, website: p.domain })];
  const pdl = async (k, w) => [await ask('https://api.peopledatalabs.com/v5/person/enrich', { 'X-Api-Key': k }, drop({ email: w.email, profile: w.linkedin, name: w.name, company: w.domain || w.company, min_likelihood: 6 })), (d) => {
    const t = (f) => typeof d.data?.[f] === 'string' || typeof d.data?.[f] === 'number' ? d.data[f] : ''; // free plans return true instead of the value
    return { name: caps(t('full_name')), title: caps(t('job_title')), email: t('work_email'), phone: t('mobile_phone'), location: caps(t('location_name')), linkedin: t('linkedin_url'), company: caps(t('job_company_name')), website: t('job_company_website'), industry: caps(t('job_company_industry')), size: t('job_company_size'), founded: t('job_company_founded') };
  }];
  const prospeo = async (k, w) => [await Core.post('https://api.prospeo.io/enrich-person', { data: drop({ email: w.email, linkedin_url: w.linkedin, ...names(w), company_website: w.domain, company_name: w.company }) }, { 'X-KEY': k }, 20000), (d) => {
    const p = d.person || {}, o = d.company || {};
    return { name: p.full_name, title: p.current_job_title, email: p.email?.revealed ? p.email.email : '', phone: p.mobile?.revealed ? p.mobile.mobile_international : '', location: place(p.location, 'city', 'state', 'country'), linkedin: p.linkedin_url, company: o.name, website: o.website, industry: o.industry, size: o.employee_range || o.employee_count, founded: o.founded, headquarters: place(o.location, 'city', 'state', 'country'), revenue: o.revenue_range_printed };
  }];
  const rocketreach = async (k, w) => [await ask('https://api.rocketreach.co/api/v2/person/lookup', { 'Api-Key': k }, w.linkedin ? { linkedin_url: w.linkedin } : w.email ? { email: w.email } : drop({ name: w.name, current_employer: w.company || w.domain })), (d) => {
    const mails = (d.emails || []).filter((m) => m?.email), best = mails.find((m) => m.type === 'professional') || mails[0];
    return { name: d.name, title: d.current_title, email: d.current_work_email || best?.email, phone: d.phones?.[0]?.number, location: d.location || place(d, 'city', 'region'), linkedin: d.linkedin_url, company: d.current_employer, website: d.current_employer_domain };
  }];
  const contactout = async (k, w) => [await Core.post('https://api.contactout.com/v1/people/enrich', drop({ linkedin_url: w.linkedin, email: w.email, full_name: w.name, company: w.company && [w.company], company_domain: w.domain && [w.domain], include: ['work_email', 'phone'] }), { token: k, Accept: 'application/json' }, 20000), (d) => {
    const p = d.profile && !Array.isArray(d.profile) ? d.profile : {}, o = p.company && typeof p.company === 'object' ? p.company : {};
    return { name: p.full_name || p.fullName, title: p.headline, email: one(p.work_email || p.workEmail || p.email), phone: one(p.phone), location: p.location, linkedin: p.url, company: o.name, website: o.domain || o.website, industry: o.industry, size: o.size, founded: o.founded_at };
  }];

  const SERVICES = {
    apollo: ['Apollo.io', apollo, 'https://app.apollo.io/#/settings/integrations/api', ['https://api.apollo.io/api/v1/auth/health', 'x-api-key']],
    lusha: ['Lusha', lusha, 'https://dashboard.lusha.com/enrich/api'],
    selling: ['Selling.com', selling, 'https://selling.com/documentation/web-api/authentication'],
    hunter: ['Hunter', hunter, 'https://hunter.io/api-keys', ['https://api.hunter.io/v2/account', 'X-API-KEY']],
    pdl: ['People Data Labs', pdl, 'https://dashboard.peopledatalabs.com/api-keys'],
    prospeo: ['Prospeo', prospeo, 'https://app.prospeo.io/api'],
    rocketreach: ['RocketReach', rocketreach, 'https://rocketreach.co/api', ['https://api.rocketreach.co/api/v2/account/', 'Api-Key']],
    contactout: ['ContactOut', contactout, 'https://contactout.com/dashboard/api'],
  };
  const ALIAS = { name: ['full_name', 'fullname', 'name'], title: ['job_title', 'jobtitle', 'title', 'position', 'headline'], email: ['work_email', 'workemail', 'business_email', 'email'], phone: ['mobile_phone', 'mobile', 'phone_number', 'phonenumber', 'phone'], location: ['location', 'city', 'country'], linkedin: ['linkedin_url', 'linkedinurl', 'linkedin'], company: ['company_name', 'companyname', 'organization_name', 'company', 'employer'], website: ['company_domain', 'website', 'domain'], industry: ['industry'], size: ['employee_count', 'employees', 'company_size'] };
  // For services you add yourself: finds the usual field names wherever they are.
  function anyShape(d) {
    const flat = {};
    const walk = (x, depth) => {
      if (depth > 6 || !x || typeof x !== 'object') return;
      if (Array.isArray(x)) return x.slice(0, 3).forEach((v) => walk(v, depth + 1));
      for (const [k, v] of Object.entries(x)) { const n = k.toLowerCase().replace(/-/g, '_'); if ((typeof v === 'string' && v.trim()) || typeof v === 'number') flat[n] ??= String(v); walk(v, depth + 1); }
    };
    walk(d, 0);
    return Object.fromEntries(Object.entries(ALIAS).map(([f, list]) => [f, flat[list.find((a) => a in flat)] || '']));
  }
  const custom = (c) => async (k, w) => {
    const url = c.url.replace(/\{(\w+)\}/g, (_, f) => encodeURIComponent(w[f] || '')), header = c.header || 'Authorization';
    if (!Core.isPublic(url)) throw new RangeError('The address must be a public https link');
    return [await ask(url, { [header]: header.toLowerCase() === 'authorization' ? 'Bearer ' + k : k }), anyShape];
  };

  const keyName = (id) => id in SERVICES ? id.toUpperCase() + '_API_KEY' : 'ENRICH_' + id.toUpperCase();
  async function settings() {
    const s = await Core.get('enrich', {}), own = s.custom || [], known = [...Object.keys(SERVICES), ...own.map((c) => c.id)], order = (s.order || []).filter((i) => known.includes(i));
    return { auto: !!s.auto, all: !!s.all, off: (s.off || []).filter((i) => known.includes(i)), custom: own, order: [...order, ...known.filter((i) => !order.includes(i))] };
  }
  async function save(d) {
    const own = (d.custom || []).slice(0, 10).filter((c) => /^own\d{1,14}$/.test(c.id)).map((c) => ({ id: c.id, name: String(c.name || 'My service').slice(0, 40), url: String(c.url || '').slice(0, 500), header: String(c.header || '').replace(/[^\w-]/g, '').slice(0, 40) }));
    await Core.set('enrich', { auto: !!d.auto, all: !!d.all, off: d.off || [], order: d.order || [], custom: own });
    return status();
  }
  async function status() {
    const s = await settings(), used = await Core.usage(), k = await Core.keys();
    return { auto: s.auto, all: s.all, services: s.order.map((id) => { const own = s.custom.find((c) => c.id === id); return { id, name: own ? own.name : SERVICES[id][0], getKey: SERVICES[id]?.[2] || '', canCheck: !!SERVICES[id]?.[3], hasKey: !!k[keyName(id)], keys: Core.listOf(k[keyName(id)]).map((x) => ({ tail: Core.tail(x) })), on: !s.off.includes(id), ...Core.none, ...used[id], own: own || null }; }) };
  }
  // Free addresses only. Services without one are checked the first time you enrich a lead.
  async function check(id) {
    const probe = SERVICES[id]?.[3], k = Core.listOf((await Core.keys())[keyName(id)]).at(-1);
    if (!probe || !k) return { ok: null };
    try { const r = await ask(probe[0], { [probe[1]]: k }); return { ok: r.ok && !(id === 'apollo' && (await r.json()).is_logged_in === false) }; } catch { return { ok: null }; }
  }

  function identity(d) {
    const bits = String(d.clientName || '').trim().replace(/^(mr|ms|mrs|dr|er)\.?\s+/i, '').split(/\s+/).filter(Boolean), email = String(d.clientEmail || '').toLowerCase(), page = String(d.url || '');
    return { name: bits.join(' '), first: bits[0] || '', last: bits.length > 1 ? bits.at(-1) : '', email, domain: Core.hostOf(d.companyProfile?.website || Core.domainOf(email) || '.'), company: String(d.companyName || ''), linkedin: [d.linkedin, d.clientLinkedin, page].find((u) => /^https:\/\/([\w-]+\.)?linkedin\.com\/in\//.test(u || '')) || '' };
  }
  // Did the service answer about the person we asked for? A shared surname and first letter, or every part of the shorter name, is enough.
  const plain = (s) => (String(s || '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().match(/[\p{L}\p{N}]+/gu) || []).filter((x) => !/^(mr|ms|mrs|dr|er|prof|sri|smt|jr|sr)$/.test(x));
  function samePerson(a, b, exact) {
    const x = plain(a), y = plain(b); if (!x.length || !y.length) return true; const [s, l] = x.length <= y.length ? [x, y] : [y, x], hit = (p, q) => p === q || ((p.length === 1 || q.length === 1) && p[0] === q[0]);
    if (s.every((p) => l.some((q) => hit(p, q))) && s.some((p) => p.length > 1 && l.includes(p))) return true; return x.length > 1 && y.length > 1 && x.at(-1) === y.at(-1) && (exact || x[0][0] === y[0][0]);
  }
  function sameCompany(f, w) {
    const h = Core.hostOf(f.website || '.'), known = [], brand = (n) => Facts.brandWords(n); if (h && w.domain) known.push(Core.sameFirm(h, w.domain)); if (brand(f.company || '').length && brand(w.company).length) { const a = brand(f.company), b = brand(w.company); known.push(a[0] === b[0] || a.join('') === b.join('')); }
    return !known.length || known.some(Boolean);
  }
  // Keeps only what belongs to this lead. The wrong person is refused outright, and a former employer's details are left out.
  function vet(r, w) {
    const f = r.found; if (!Object.keys(f).length) return r; const exact = !!(w.email || w.linkedin), right = samePerson(f.name, w.name, exact), firm = sameCompany(f, w);
    if (!right || (!exact && !firm)) return { ...r, found: {}, note: 'Found someone else, so nothing was used' };
    return firm ? r : { ...r, found: Object.fromEntries(Object.entries(f).filter(([k]) => !COMPANY.includes(k))) };
  }
  const WHY = { 400: 'Not enough details to search', 401: 'Key not accepted', 402: 'Out of credits', 403: 'Not included in your plan, or key not accepted', 404: 'No match', 422: 'Not enough details to search', 429: 'Limit reached, try later' };
  async function one1(id, fn, keys, w) {
    const at = `enrich:${id}:${JSON.stringify(w)}`, hit = await Core.cacheGet(at, 7 * 86400e3); if (hit) return { ...hit, cached: true };
    const t = performance.now(); let raw;
    try {
      let r, read;
      for (const key of keys) { [r, read] = await fn(key, w); Core.count(id, r.ok || r.status === 404, performance.now() - t); if (![401, 402, 403, 429].includes(r.status)) break; } // a used-up key hands over to the next one
      if (!r.ok) return { id, found: {}, note: WHY[r.status] || 'Error ' + r.status };
      raw = read(await r.json()) || {};
    } catch (e) { if (e instanceof RangeError) return { id, found: {}, note: e.message }; Core.count(id, false, 0); return { id, found: {}, note: await chrome.permissions.contains({ origins: ['https://*/*'] }) ? 'No usable answer' : 'Chrome needs your permission first. Press Enrich contact and choose Allow' }; }
    const { left, ...rest } = raw, found = Object.fromEntries(Object.entries(rest).filter(([, v]) => (typeof v === 'string' && v.trim()) || (typeof v === 'number' && v)).map(([k, v]) => [k, String(v).replace(/\s+/g, ' ').trim().slice(0, 300)]));
    if (found.email && !Core.isEmail(found.email)) delete found.email;
    const some = Object.keys(found).length > 0, out = { id, found, note: some ? '' : 'No match', left };
    if (some) await Core.cachePut(at, out);
    return out;
  }
  // Asks services in your order. Stops once an email and a phone are known, unless you chose to ask all.
  async function run(d) {
    const s = await settings(), w = identity(d), k = await Core.keys(), own = Object.fromEntries(s.custom.map((c) => [c.id, c])), label = (id) => own[id]?.name || SERVICES[id][0];
    const use = s.order.filter((id) => !s.off.includes(id) && k[keyName(id)]), go = (id) => one1(id, own[id] ? custom(own[id]) : SERVICES[id][1], Core.listOf(k[keyName(id)]), w).then((r) => vet(r, w));
    if (!use.length) throw new Error('Add a key under Settings, Enrichment first.');
    if (!(w.email || w.linkedin || (w.last && (w.domain || w.company)))) throw new Error('Enrichment needs an email, a LinkedIn profile, or a full name with a company.');
    let results = [];
    if (s.all) results = await Promise.all(use.map(go));
    else { let email = !!w.email, phone = !!d.mobile; for (const id of use) { const r = await go(id); results.push(r); email ||= !!r.found.email; phone ||= !!r.found.phone; if (email && phone) break; } }
    const data = {}, from = {};
    for (const r of results) for (const f of [...PERSON, ...COMPANY]) if (r.found[f] && !data[f]) { data[f] = r.found[f]; from[f] = label(r.id); }
    return { data, from, tried: results.map((r) => ({ name: label(r.id), fields: Object.keys(r.found).length, note: r.note, left: r.left ?? null, cached: !!r.cached })) };
  }
  // Hunter lists the people it knows at a company. Decision makers from your ICP come first.
  async function people(website, positions) {
    const k = Core.listOf((await Core.keys())[keyName('hunter')]), domain = Core.hostOf(website || '.'); if (!k.length) throw new Error('Finding more people needs a Hunter key. Add one under Settings, Enrichment.'); if (!domain) throw new Error('The company website isn’t known, so people can’t be looked up.');
    let r; for (const key of k) { r = await ask('https://api.hunter.io/v2/domain-search', { 'X-API-KEY': key }, { domain, type: 'personal', limit: 10 }); Core.count('hunter', r.ok, 0); if (![401, 402, 403, 429].includes(r.status)) break; } if (!r.ok) throw new Error('Hunter: ' + (WHY[r.status] || 'Error ' + r.status));
    const want = positions.join(' ').toLowerCase(), rank = (x) => (/exec/.test(x.seniority) ? 2 : /senior/.test(x.seniority) ? 1 : 0) + (x.position && x.position.toLowerCase().split(/\W+/).some((w) => w.length > 3 && want.includes(w)) ? 2 : 0);
    return ((await r.json()).data?.emails || []).filter((x) => x.first_name && x.last_name).sort((a, b) => rank(b) - rank(a)).map((x) => ({ name: `${x.first_name} ${x.last_name}`, title: x.position_raw || x.position || '', email: x.value || '', phone: x.phone_number || '', linkedin: /^https:\/\/([\w-]+\.)?linkedin\.com\/in\//.test(x.linkedin) ? x.linkedin : '', source: 'https://hunter.io', by: 'Hunter' }));
  }
  return { people, settings, save, status, check, run, keyName, test: { vet, samePerson, identity, anyShape, SERVICES } };
})();
