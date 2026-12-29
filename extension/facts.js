// What can be known for certain, without AI: countries, tax numbers, kinds of organisation, social profiles, sizes and website checks.
const Facts = (() => {
  const words = (s) => String(s).split('|'), esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  // ---------- places ----------
  const names = new Intl.DisplayNames(['en'], { type: 'region' }), ISO = words('AE|AF|AL|AM|AO|AR|AT|AU|AZ|BA|BD|BE|BG|BH|BO|BR|BT|BW|BY|CA|CH|CI|CL|CM|CN|CO|CR|CY|CZ|DE|DK|DO|DZ|EC|EE|EG|ES|ET|FI|FJ|FR|GB|GE|GH|GR|GT|HK|HN|HR|HU|ID|IE|IL|IN|IQ|IR|IS|IT|JM|JO|JP|KE|KH|KR|KW|KZ|LA|LB|LK|LT|LU|LV|LY|MA|MD|ME|MG|MK|MM|MN|MT|MU|MV|MX|MY|MZ|NA|NG|NL|NO|NP|NZ|OM|PA|PE|PH|PK|PL|PT|PY|QA|RO|RS|RU|RW|SA|SE|SG|SI|SK|SN|SY|TH|TN|TR|TW|TZ|UA|UG|US|UY|UZ|VE|VN|YE|ZA|ZM|ZW');
  const countryName = (c) => c ? { AE: 'United Arab Emirates', HK: 'Hong Kong', TR: 'Turkey' }[c] || names.of(c) : '';
  const STATES = { 'Jammu and Kashmir': '01', 'Himachal Pradesh': '02', Punjab: '03', Chandigarh: '04', Uttarakhand: '05', Haryana: '06', Delhi: '07', Rajasthan: '08', 'Uttar Pradesh': '09', Bihar: '10', Sikkim: '11', 'Arunachal Pradesh': '12', Nagaland: '13', Manipur: '14', Mizoram: '15', Tripura: '16', Meghalaya: '17', Assam: '18', 'West Bengal': '19', Jharkhand: '20', Odisha: '21', Chhattisgarh: '22', 'Madhya Pradesh': '23', Gujarat: '24', Maharashtra: '27', Karnataka: '29', Goa: '30', Kerala: '32', 'Tamil Nadu': '33', Puducherry: '34', Telangana: '36', 'Andhra Pradesh': '37', Ladakh: '38' };
  const CITY = { Mumbai: '27', Pune: '27', Nagpur: '27', Nashik: '27', Thane: '27', Bengaluru: '29', Bangalore: '29', Mysuru: '29', Hyderabad: '36', Chennai: '33', Coimbatore: '33', Kolkata: '19', Howrah: '19', Siliguri: '19', Ahmedabad: '24', Surat: '24', Vadodara: '24', Rajkot: '24', 'New Delhi': '07', Gurugram: '06', Gurgaon: '06', Faridabad: '06', Panchkula: '06', Ambala: '06', Noida: '09', Ghaziabad: '09', Lucknow: '09', Kanpur: '09', Agra: '09', Jaipur: '08', Udaipur: '08', Jodhpur: '08', Mohali: '03', Ludhiana: '03', Amritsar: '03', Jalandhar: '03', Zirakpur: '03', Baddi: '02', Shimla: '02', Solan: '02', Dehradun: '05', Haridwar: '05', Indore: '23', Bhopal: '23', Raipur: '22', Ranchi: '20', Jamshedpur: '20', Patna: '10', Bhubaneswar: '21', Guwahati: '18', Kochi: '32', Thiruvananthapuram: '32', Visakhapatnam: '37', Vijayawada: '37' };
  const MORE = { US: 'USA|U.S.A.|U.S.|Alabama|Alaska|Arizona|Arkansas|California|Colorado|Connecticut|Delaware|Florida|Hawaii|Idaho|Illinois|Indiana|Iowa|Kansas|Kentucky|Louisiana|Maryland|Massachusetts|Michigan|Minnesota|Mississippi|Missouri|Montana|Nebraska|Nevada|New Hampshire|New Jersey|New Mexico|New York|North Carolina|North Dakota|Ohio|Oklahoma|Oregon|Pennsylvania|Rhode Island|South Carolina|South Dakota|Tennessee|Texas|Utah|Vermont|Virginia|Washington|Wisconsin|Wyoming|San Francisco|Los Angeles|Chicago|Boston|Seattle|Austin|Houston|Dallas', GB: 'UK|U.K.|England|Scotland|Wales|Northern Ireland|London|Manchester|Birmingham|Leeds|Bristol|Edinburgh|Glasgow', AE: 'UAE|U.A.E.|Dubai|Abu Dhabi|Sharjah|Ajman|Ras Al Khaimah', CA: 'Ontario|Quebec|British Columbia|Alberta|Manitoba|Saskatchewan|Nova Scotia|Toronto|Vancouver|Montreal|Calgary|Ottawa', AU: 'New South Wales|Queensland|Victoria, Australia|Sydney|Melbourne|Brisbane|Perth|Adelaide', SA: 'KSA|Riyadh|Jeddah|Dammam', DE: 'Berlin|Munich|Hamburg|Frankfurt|Stuttgart|Cologne', FR: 'Paris|Lyon|Marseille', NL: 'Holland|Amsterdam|Rotterdam|Eindhoven', SG: 'Singapore', CZ: 'Czech Republic', TR: 'Turkiye', KR: 'Korea|Seoul', VN: 'Viet Nam|Hanoi|Ho Chi Minh City', RU: 'Russia', JP: 'Tokyo|Osaka', CN: 'Shanghai|Beijing|Shenzhen|Guangzhou', IE: 'Republic of Ireland|Dublin', IT: 'Milan|Rome|Turin', ES: 'Madrid|Barcelona', CH: 'Zurich|Geneva|Basel', NZ: 'Auckland|Wellington', ZA: 'Johannesburg|Cape Town|Durban', KE: 'Nairobi', NG: 'Lagos', NP: 'Kathmandu', BD: 'Dhaka|Chattogram', LK: 'Colombo', QA: 'Doha', KW: 'Kuwait City', OM: 'Muscat', BH: 'Manama', MY: 'Kuala Lumpur|Penang', TH: 'Bangkok', ID: 'Jakarta', PH: 'Manila', BR: 'Sao Paulo|São Paulo', MX: 'Mexico City|Monterrey', EG: 'Cairo', IL: 'Tel Aviv' };
  const PLACES = []; // longest names first, so "New South Wales" wins over "Wales"
  for (const c of ISO) { PLACES.push([countryName(c), c, 2]); if (names.of(c) !== countryName(c)) PLACES.push([names.of(c), c, 2]); }
  for (const [c, list] of Object.entries(MORE)) for (const n of words(list)) PLACES.push([n, c, /^(USA|U|UK|KSA|Eng|Scot|Wales|Northern)/.test(n) ? 2 : 1]);
  for (const n of [...Object.keys(STATES), ...Object.keys(CITY), 'NCR', 'Bharat']) PLACES.push([n, 'IN', 1]);
  PLACES.sort((a, b) => b[0].length - a[0].length);
  const placeRe = new RegExp(`(?<![\\p{L}\\p{N}])(${PLACES.map((p) => esc(p[0])).join('|')})(?![\\p{L}\\p{N}])`, 'giu'), placeOf = new Map(PLACES.map((p) => [p[0].toLowerCase(), p]).reverse());
  // The country a place is in. The country's own name counts more than a city, and the end of an address more than its start.
  function countryOf(text) {
    let best = null, name = null; text = String(text || '');
    for (const m of text.matchAll(placeRe)) { const p = placeOf.get(m[0].toLowerCase()); if (!p) continue; if (SURNAME.test(m[0]) && /\p{Lu}\p{Ll}+ $/u.test(text.slice(Math.max(0, m.index - 25), m.index))) name = p; else if (!best || p[2] >= best[2]) best = p; } // “Michael Jordan” is a person when another place is named too
    best ||= name; return best?.[1] || (/\b[1-9]\d{2}\s?\d{3}\b/.test(text || '') && /\b(PIN|Pincode|Dist|Tehsil)\b/i.test(text) ? 'IN' : '');
  }
  // Across a whole website, the country named most often is home. One export market mentioned last is not.
  const SURNAME = /^(jordan|georgia|chad|israel|cyprus|kenya|dallas|austin|houston|florence|victoria|sydney|chelsea)$/i;
  function mainCountry(text) {
    const n = new Map(), maybe = new Map(); text = String(text || '');
    for (const m of text.matchAll(placeRe)) { const p = placeOf.get(m[0].toLowerCase()); if (!p) continue; const into = SURNAME.test(m[0]) && /\p{Lu}\p{Ll}+ $/u.test(text.slice(Math.max(0, m.index - 25), m.index)) ? maybe : n; into.set(p[1], (into.get(p[1]) || 0) + p[2]); }
    return [...(n.size ? n : maybe)].sort((a, b) => b[1] - a[1])[0]?.[0] || countryOf(n.size ? '' : text);
  }
  const tldCountry = (host) => { const t = String(host || '').split('.').pop().toUpperCase(); return t === 'UK' ? 'GB' : ISO.includes(t) && !/^(CO|ME|TV|LA)$/.test(t) ? t : ''; };
  const DIAL = [['91', 'IN'], ['971', 'AE'], ['44', 'GB'], ['61', 'AU'], ['64', 'NZ'], ['65', 'SG'], ['966', 'SA'], ['974', 'QA'], ['968', 'OM'], ['965', 'KW'], ['973', 'BH'], ['49', 'DE'], ['33', 'FR'], ['31', 'NL'], ['39', 'IT'], ['34', 'ES'], ['41', 'CH'], ['353', 'IE'], ['977', 'NP'], ['880', 'BD'], ['94', 'LK'], ['27', 'ZA'], ['254', 'KE'], ['234', 'NG'], ['60', 'MY'], ['66', 'TH'], ['62', 'ID'], ['63', 'PH'], ['84', 'VN'], ['81', 'JP'], ['82', 'KR'], ['86', 'CN'], ['55', 'BR'], ['52', 'MX'], ['90', 'TR'], ['972', 'IL'], ['48', 'PL'], ['46', 'SE'], ['47', 'NO'], ['45', 'DK']];
  function dialCountry(text) { const n = {}; for (const m of String(text || '').matchAll(/(?:\+|\b00)(\d[\d\s().-]{8,16})/g)) { const d = m[1].replace(/\D/g, ''), hit = DIAL.find(([p]) => d.startsWith(p)); if (hit) n[hit[1]] = (n[hit[1]] || 0) + 1; } return Object.entries(n).sort((a, b) => b[1] - a[1])[0]?.[0] || ''; }
  // One way to write a mobile number: ten digits for India, and + with the country code for everywhere else.
  // Without a country code, the person's own country decides. When that isn't clear, the number is kept as written and can't be used for WhatsApp.
  const CODE = { US: '1', CA: '1', ...Object.fromEntries(DIAL.map(([d, c]) => [c, d]).reverse()) };
  function mobile(raw, country, home) {
    raw = String(raw || '').trim(); let d = raw.replace(/\D/g, ''); if (d.length < 6) return ''; let plus = /^\(?\+/.test(raw); if (!plus && d.startsWith('00')) { plus = true; d = d.slice(2); }
    const indian = d.match(/^(?:91|0)?([6-9]\d{9})$/)?.[1]; if (plus) return d.startsWith('91') && indian ? indian : '+' + d.replace(/^(44|49|33|31|61|64|971|966)0/, '$1');
    if (/^91[6-9]\d{9}$/.test(d) && (!country || country === 'IN')) return indian;
    if (country === 'IN' || (!country && home === 'IN')) { if (indian) return indian; } else if (country && CODE[country]) {
      const c = CODE[country], ten = c === '1'; if (ten ? /^1?[2-9]\d{9}$/.test(d) : !(indian && home === 'IN' && !d.startsWith('0'))) return '+' + (d.startsWith(c) && d.length > (ten ? 10 : 10) ? d : c + (country === 'IT' ? d : d.replace(/^0/, '')));
    }
    return /^[6-9]\d{9}$/.test(raw) ? `${raw.slice(0, 3)}-${raw.slice(3, 6)}-${raw.slice(6)}` : raw.slice(0, 30);
  }
  const whatsapp = (m) => /^\+\d{8,15}$/.test(m || '') ? m.slice(1) : /^[6-9]\d{9}$/.test(m || '') ? '91' + m : '';
  // A purchase order or invoice number can look just like a mobile number.
  const LABEL = /(?:\bp\.?\s?o\.?|\border|\binv(?:oice)?|\bbill|\bref(?:erence)?|\bticket|\btracking|\bawb|\bdocket|\bconsignment|\baccount|\ba\/c|\bacc?t?|\bquot(?:e|ation)|\brfq|\bserial|\bpart|\bbatch|\butr|\btransaction|\bcustomer|\bcase|\bapplication|\btender)\s*(?:no|nos|number|num|id|code|#)?\s*\.?\s*[:#=-]?\s*(?:is\s*)?$/i;
  const labelled = (text, at) => LABEL.test(text.slice(Math.max(0, at - 40), at).split('\n').pop());

  const stateCode = (text) => { const m = [...String(text || '').matchAll(placeRe)].map((x) => placeOf.get(x[0].toLowerCase())[0]).map((n) => STATES[n] || CITY[n]).filter(Boolean); return m.at(-1) || ''; };

  // ---------- tax and registration numbers ----------
  function gstinOk(code) { // the 15th character is a checksum, so mistyped or invented numbers fail here
    if (!/^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(code || '')) return false;
    const B = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ'; let t = 0; for (let i = 0; i < 14; i++) { const n = B.indexOf(code[i]) * (1 + i % 2); t += Math.floor(n / 36) + n % 36; } return B[(36 - t % 36) % 36] === code[14];
  }
  const abnOk = (c) => { const d = [...c.replace(/\D/g, '')].map(Number); d[0]--; return d.length === 11 && d.reduce((s, x, i) => s + x * [10, 1, 3, 5, 7, 9, 11, 13, 15, 17, 19][i], 0) % 89 === 0; };
  const ukOk = (c) => { const d = [...c.replace(/\D/g, '')].map(Number); if (d.length !== 9) return false; const t = d.slice(0, 7).reduce((s, x, i) => s + x * (8 - i), 0) + d[7] * 10 + d[8]; return t % 97 === 0 || (t + 55) % 97 === 0; };
  const cnpjOk = (c) => { const d = [...c.replace(/\D/g, '')].map(Number), f = (n) => { let w = n - 7, s = 0; for (let i = 0; i < n; i++) { s += d[i] * w--; if (w < 2) w = 9; } const r = s % 11; return r < 2 ? 0 : 11 - r; }; return d.length === 14 && f(12) === d[12] && f(13) === d[13]; };
  const near = (label, value) => new RegExp(`(?:${label})[^A-Za-z0-9]{0,6}(?:(?:no|number|id|reg|registration|is)\\b[^A-Za-z0-9]{0,6}){0,3}(${value})(?![0-9A-Za-z])`, 'gi'), VIES = 'https://ec.europa.eu/taxation_customs/vies/', eu = (re) => ({ name: 'VAT number', re: new RegExp(`(?<![A-Z0-9])(${re})(?![A-Z0-9])`, 'g'), look: VIES });
  const TAX = {
    IN: { name: 'GSTIN', re: /(?<![0-9A-Z])(\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z])(?![0-9A-Z])/g, ok: gstinOk, look: 'https://services.gst.gov.in/services/searchtp' },
    GB: { name: 'VAT number', re: /(?:GB|VAT[^0-9]{0,24})\s?(\d{3}\s?\d{4}\s?\d{2})(?!\d)/gi, ok: ukOk, look: 'https://www.gov.uk/check-uk-vat-number' }, US: { name: 'EIN', re: near('EIN|employer identification|federal tax id|tax id', '\\d{2}-\\d{7}'), look: 'https://www.sec.gov/edgar/search/' },
    AU: { name: 'ABN', re: near('ABN|australian business number', '\\d{2}\\s?\\d{3}\\s?\\d{3}\\s?\\d{3}'), ok: abnOk, look: 'https://abr.business.gov.au/' }, NZ: { name: 'NZBN', re: near('NZBN', '94\\d{11}'), look: 'https://www.nzbn.govt.nz/' }, CA: { name: 'GST/HST number', re: /(?<!\d)(\d{9}\s?RT\s?\d{4})(?!\d)/g }, 
    AE: { name: 'TRN', re: near('TRN|tax registration|VAT', '100\\d{12}'), look: 'https://tax.gov.ae/' }, SA: { name: 'VAT number', re: near('VAT|tax', '3\\d{13}3') }, BH: { name: 'VAT number', re: near('VAT|TRN', '\\d{15}') }, OM: { name: 'VATIN', re: /(?<![A-Z0-9])(OM\d{10})(?!\d)/g }, QA: { name: 'Tax number', re: near('TIN|tax card', '\\d{10}') },
    SG: { name: 'UEN', re: near('UEN|GST reg|co\\.? reg|company reg', '(?:\\d{8,9}|[TSR]\\d{2}[A-Z]{2}\\d{4})[A-Z]'), look: 'https://www.uen.gov.sg/' }, MY: { name: 'Company number', re: near('SSM|co\\.? reg|company reg|registration|ROC', '\\d{12}') }, JP: { name: 'Invoice number', re: /(?<![A-Z0-9])(T\d{13})(?!\d)/g, look: 'https://www.invoice-kohyo.nta.go.jp/' }, KR: { name: 'Business number', re: near('business reg\\w*|business number|사업자등록번호', '\\d{3}-\\d{2}-\\d{5}') }, CN: { name: 'Credit code', re: near('USCC|credit code|统一社会信用代码', '[0-9A-Z]{18}') },
    CH: { name: 'UID', re: /(CHE-?\d{3}\.?\d{3}\.?\d{3})/g, look: 'https://www.uid.admin.ch/' }, NO: { name: 'Org. number', re: near('org\\.?\\s?(?:nr|no|number)?|MVA|VAT|NO', '\\d{3}\\s?\\d{3}\\s?\\d{3}') }, ZA: { name: 'VAT number', re: near('VAT', '4\\d{9}') }, BR: { name: 'CNPJ', re: /(?<!\d)(\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2})(?!\d)/g, ok: cnpjOk }, MX: { name: 'RFC', re: near('RFC', '[A-ZÑ&]{3,4}\\d{6}[0-9A-Z]{3}') }, TR: { name: 'Tax number', re: near('VKN|vergi|tax', '\\d{10}') },
    BD: { name: 'BIN', re: near('BIN|VAT', '\\d{9}-\\d{4}') }, NP: { name: 'PAN/VAT number', re: near('PAN|VAT', '\\d{9}') }, LK: { name: 'VAT number', re: near('VAT|TIN', '\\d{9}(?:-?7000)?') }, PK: { name: 'NTN', re: near('NTN', '\\d{7}-?\\d') }, ID: { name: 'NPWP', re: near('NPWP', '[\\d.-]{15,20}') }, PH: { name: 'TIN', re: near('TIN', '\\d{3}-\\d{3}-\\d{3}(?:-\\d{3,5})?') }, TH: { name: 'Tax ID', re: near('tax id\\w*|tax', '\\d{13}') }, VN: { name: 'Tax code', re: near('MST|tax code|mã số thuế', '\\d{10}(?:-\\d{3})?') }, KE: { name: 'PIN', re: near('PIN|KRA', '[AP]\\d{9}[A-Z]') }, NG: { name: 'TIN', re: near('TIN|RC', '\\d{8}-?\\d{4}') }, IL: { name: 'Company number', re: near('company (?:no|number)|ח\\.?פ', '5\\d{8}') },
    AT: eu('ATU\\d{8}'), BE: eu('BE\\s?[01]\\d{3}\\.?\\d{3}\\.?\\d{3}'), BG: eu('BG\\d{9,10}'), HR: eu('HR\\d{11}'), CY: eu('CY\\d{8}[A-Z]'), CZ: eu('CZ\\d{8,10}'), DK: eu('DK\\s?\\d{8}'), EE: eu('EE\\d{9}'), FI: eu('FI\\d{8}'), FR: eu('FR\\s?[0-9A-Z]{2}\\s?\\d{3}\\s?\\d{3}\\s?\\d{3}'), DE: { ...eu('DE\\s?\\d{3}\\s?\\d{3}\\s?\\d{3}'), name: 'USt-IdNr. (VAT)' }, GR: eu('EL\\d{9}'), HU: eu('HU\\d{8}'), IE: eu('IE\\d[0-9A-Z]\\d{5}[A-Z]{1,2}'), IT: { name: 'Partita IVA (VAT)', re: near('P\\.?\\s?IVA|partita iva|VAT|IT', '\\d{11}'), look: VIES }, LV: eu('LV\\d{11}'), LT: eu('LT(?:\\d{9}|\\d{12})'), LU: eu('LU\\d{8}'), MT: eu('MT\\d{8}'), NL: eu('NL\\d{9}B\\d{2}'), PL: { name: 'NIP (VAT)', re: near('NIP|VAT|PL', '\\d{3}-?\\d{3}-?\\d{2}-?\\d{2}'), look: VIES }, PT: eu('PT\\d{9}'), RO: eu('RO\\d{6,10}'), SK: eu('SK\\d{10}'), SI: eu('SI\\d{8}'), ES: { name: 'NIF/CIF (VAT)', re: near('CIF|NIF|VAT|ES', '[A-Z]-?\\d{7}[0-9A-Z]'), look: VIES }, SE: eu('SE\\d{12}'),
  };
  const taxName = (c) => TAX[c]?.name || 'Tax number', taxLook = (c) => TAX[c]?.look || '';
  const brandWords = (n) => (String(n).toLowerCase().match(/[\p{L}\p{N}]{2,}/gu) || []).filter((w) => !/^(pvt|private|ltd|limited|llp|llc|inc|corp|corporation|company|co|gmbh|the|and|of|india|group|plc|bv|sa|ag|fze|fzco)$/.test(w));
  // A number counts only when it passes its own check and stands in a text that is really about this company.
  function findTax(country, sources, company, ownHost, hq) {
    const t = TAX[country]; if (!t) return null; const brand = brandWords(company), hits = [], home = country === 'IN' ? stateCode(hq) : '';
    for (const s of sources) {
      if (s.summary && !t.ok) continue; const own = ownHost && s.url.includes(ownHost), text = s.raw || s.text;
      for (const m of text.matchAll(t.re)) {
        const v = m[1].trim(); if (t.ok && !t.ok(v)) continue; const around = (own ? '' : text.slice(Math.max(0, m.index - 700), m.index + 400) + ' ' + s.title).toLowerCase(), named = own || (brand.length > 0 && brand.slice(0, 3).every((w) => around.includes(w)));
        if (named) hits.push({ value: v, url: s.url, points: (own ? 3 : 0) + (home && v.startsWith(home) ? 2 : 0) + (s.summary ? -1 : 0) });
      }
    }
    for (const h of hits) h.points += hits.filter((x) => x.value === h.value).length * .5;
    return hits.sort((a, b) => b.points - a.points)[0] || null;
  }

  // ---------- names and kinds of organisation ----------
  const SUFFIX = "(?:Private Limited|Pvt\\.? ?Ltd\\.?|\\(P\\) ?Ltd\\.?|Public Limited Company|Limited Liability Partnership|Limited|Ltd\\.?|LLP|L\\.L\\.C\\.?|LLC|Incorporated|Inc\\.?|Corporation|Corp\\.?|PLC|GmbH(?: & Co\\.? KG)?|AG|S\\.?p\\.?A\\.?|S\\.?r\\.?l\\.?|S\\.?A\\.?S?|B\\.?V\\.?|N\\.?V\\.?|A/S|AB|Oy|Pte\\.? ?Ltd\\.?|Pty\\.? ?Ltd\\.?|Sdn\\.? ?Bhd\\.?|FZE|FZCO|FZ-LLC|W\\.?L\\.?L\\.?|Foundation|Trust|Society|Sansthan|Association|University|Institute)";
  // The registered name is often written in full somewhere even when the page says only the brand.
  function fullName(brand, text) {
    brand = String(brand || '').trim(); if (!brand) return ''; if (new RegExp(`${SUFFIX}$`, 'i').test(brand)) return brand; const w = brandWords(brand).slice(0, 3); if (!w.length) return brand;
    const re = new RegExp(`(?<![\\p{L}\\p{N}])(?:The )?${w.map(esc).join("[\\s&.,'’-]+")}(?:[ ]+(?:[A-Z][\\p{L}\\p{N}.&'’-]*|&|and|of|\\([A-Za-z]+\\))){0,5}?[ ,]+${SUFFIX}(?![\\p{L}])`, 'giu'), n = {};
    for (const m of String(text).matchAll(re)) { const v = m[0].replace(/\s+/g, ' ').replace(/ ,/g, ',').trim(), id = v.toLowerCase().replace(/\W/g, '').replace(/privatelimited/, 'pvtltd'); if (v.length < 90) (n[id] ||= { v, c: 0 }).c++; }
    return Object.values(n).sort((a, b) => b.c - a.c)[0]?.v || brand;
  }
  const KINDS = { government: ['Government body', 'gov'], nonprofit: ['Non-profit organisation', 'nonprofit'], education: ['Educational institution', 'edu'], health: ['Hospital or clinic', 'health'], coop: ['Cooperative', 'coop'], listed: ['Public listed company', 'listed'], enterprise: ['Enterprise', 'enterprise'], private: ['Private limited company', 'org'], public: ['Public limited company', 'org'], llp: ['Limited liability partnership', 'partner'], partnership: ['Partnership firm', 'partner'], sole: ['Sole proprietorship', 'sole'], startup: ['Startup', 'startup'], company: ['Company', 'org'], branch: ['Subsidiary', 'org'] };
  // In India the tax number itself says what kind of organisation holds it (4th letter of the PAN inside the GSTIN).
  function kindOf({ name = '', said = '', gstin = '', size = '', text = '' }) {
    const n = name, s = said.toLowerCase(), pan = gstinOk(gstin) ? gstin[5] : '';
    let k = /\b(ministry|municipal|government|govt\.?|authority|panchayat|council of)\b/i.test(n) || pan === 'G' || pan === 'L' || /government/.test(s) ? 'government' : /\b(foundation|trust|society|ngo|sansthan|charit\w+|association)\b/i.test(n) || pan === 'T' || /non-?profit|ngo|charit|trust|section 8/.test(s) ? 'nonprofit' : /\b(university|college|school|vidyalaya|institute of)\b/i.test(n) || /education|university|school/.test(s) ? 'education' : /\b(co-?operative)\b/i.test(n) || /co-?operative/.test(s) ? 'coop'
      : /\bLLP\b|limited liability partnership/i.test(n) || /\bllp\b/.test(s) ? 'llp' : /listed/.test(s) ? 'listed' : /(pvt|private|\(p\)|gmbh|\bllc\b|\binc\b|pte|pty|sdn|srl|s\.r\.l|\bb\.?v\b|fze|fzco)/i.test(n) || (pan === 'C' && /private/.test(s)) ? 'private' : pan === 'P' ? 'sole' : pan === 'F' ? 'partnership' : /\b(ltd|limited|plc|corp|corporation|ag|s\.?p\.?a|s\.?a)\b\.?$/i.test(n) ? 'public' : /proprietor/.test(s) ? 'sole' : /partnership/.test(s) ? 'partnership' : /startup/.test(s) ? 'startup' : /private/.test(s) ? 'private' : /subsidiary/.test(s) ? 'branch' : /\bhospital|\bclinic/i.test(n) ? 'health' : 'company';
    if (/\b(NSE|BSE|NYSE|NASDAQ|LSE)\s*:\s*[A-Z0-9]{2,}/.test(text) && ['public', 'company'].includes(k)) k = 'listed';
    const big = range(size); if (k === 'company' && big && big[0] >= 1000) k = 'enterprise';
    return { kind: k, label: KINDS[k][0], icon: KINDS[k][1] };
  }

  // ---------- social profiles, read from the company's own links ----------
  const SOCIAL = [['linkedin', /^https?:\/\/([\w-]+\.)?linkedin\.com\/(company|school|in|showcase)\/[^/?#]+/i], ['instagram', /^https?:\/\/(www\.)?instagram\.com\/(?!p\/|reel|explore|share)[\w.]+/i], ['facebook', /^https?:\/\/([\w-]+\.)?facebook\.com\/(?!sharer|share|dialog|plugins|tr\b|policy)[\w.%-]+(\/[\w.%-]+)?/i], ['x', /^https?:\/\/(www\.)?(x|twitter)\.com\/(?!share|intent|home|search|hashtag)\w+/i], ['youtube', /^https?:\/\/(www\.)?youtube\.com\/(@|channel\/|c\/|user\/)[\w.-]+/i], ['whatsapp', /^https?:\/\/(wa\.me\/\d+|api\.whatsapp\.com\/send\?phone=\d+)/i], ['github', /^https?:\/\/(www\.)?github\.com\/[\w-]+(?=\/?$)/i], ['pinterest', /^https?:\/\/([\w-]+\.)?pinterest\.[a-z.]+\/(?!pin\/)[\w-]+/i], ['threads', /^https?:\/\/(www\.)?threads\.(net|com)\/@[\w.]+/i], ['tiktok', /^https?:\/\/(www\.)?tiktok\.com\/@[\w.]+/i]];
  function socials(links) { const out = {}; for (const [id, re] of SOCIAL) for (const l of links) { const m = String(l).match(re); if (m && (id !== 'linkedin' || !/\/in\//.test(m[0]))) { out[id] = m[0].replace(/^http:/, 'https:'); break; } } return out; }

  // ---------- size and place compared with the ideal customer, by code ----------
  function range(s) { const t = String(s || '').toLowerCase().replace(/[,\s](?=\d{3}\b)/g, ''), k = (n, x) => +n * (x === 'k' ? 1000 : 1), m = t.match(/(\d+(?:\.\d+)?)(k)?\s*(?:-|–|—|to)\s*(\d+(?:\.\d+)?)(k)?/); if (m) return [k(m[1], m[2]), k(m[3], m[4])]; const p = t.match(/(\d+(?:\.\d+)?)(k)?\s*\+|(?:over|above|more than)\s*(\d+)(k)?/); if (p) return [k(p[1] || p[3], p[2] || p[4]), Infinity]; const u = t.match(/(?:under|below|less than|up to)\s*(\d+)/); if (u) return [1, +u[1]]; const o = t.match(/(\d+)/); return o ? [+o[1], +o[1]] : null; }
  const many = (r) => r[1] === Infinity ? `${r[0].toLocaleString('en-IN')}+` : r[0] === r[1] ? r[0].toLocaleString('en-IN') : `${r[0].toLocaleString('en-IN')}-${r[1].toLocaleString('en-IN')}`;
  function sizeFit(size, wanted) {
    const have = range(size), list = (wanted || []).map(range).filter(Boolean); if (!have || !list.length) return { m: 'unknown', why: !have ? 'Company size not found' : 'No sizes in your ICP' };
    const lo = Math.min(...list.map((r) => r[0])), hi = Math.max(...list.map((r) => r[1])), say = `${many(have)} people, you target ${many([lo, hi])}`;
    if (list.some((r) => have[0] <= r[1] && have[1] >= r[0] && !(have[0] < r[0] / 2 && have[1] === r[0]))) return { m: 'ideal', why: say };
    return { m: have[1] >= lo / 2 && have[0] <= hi * 2 ? 'close' : 'outside', why: say };
  }
  function placeFit(place, icp, home) {
    const dom = icp.domesticLocations || [], int = icp.internationalLocations || [], text = String(place || '').toLowerCase(); if (!text) return { m: 'unknown', why: 'Location not found' }; if (!dom.length && !int.length) return { m: 'unknown', why: 'No places in your ICP' };
    const parts = (x) => x.toLowerCase().replace(/\(.*?\)/g, (p) => ',' + p.slice(1, -1)).split(/[,/&]| and /).map((v) => v.trim()).filter((v) => v.length > 2), hit = [...dom, ...int].find((x) => parts(x).some((v) => new RegExp(`(?<![\\p{L}])${esc(v)}(?![\\p{L}])`, 'u').test(text))), c = countryOf(place), short = String(place).split(',').slice(0, 2).join(',');
    if (hit) return { m: 'ideal', why: `${short} is in your places` };
    if (home && c === home) { const code = c === 'IN' && stateCode(place), same = code && dom.some((x) => stateCode(x) === code); return same || dom.some((x) => countryOf(x) === c && /^(pan|all)?[ -]?(india|across|nationwide)/i.test(x)) ? { m: 'ideal', why: `${short} is in your places` } : { m: 'close', why: `${short} is in your country, but not on your list` }; }
    if (c && int.some((x) => countryOf(x) === c)) return { m: 'ideal', why: `${countryName(c)} is one of your countries` };
    return c ? { m: 'outside', why: `${countryName(c)} isn’t one of your places` } : { m: 'unknown', why: 'The country isn’t clear' };
  }
  // "In your country" holds only places in your country, and "International" only the others.
  function sortPlaces(icp, home) {
    if (!home) return icp; const all = [...(icp.domesticLocations || []).map((x) => [x, 1]), ...(icp.internationalLocations || []).map((x) => [x, 0])], dom = [], int = [];
    for (const [x, d] of all) { const c = countryOf(x); if (c ? c === home : d) dom.push(x); else int.push(x); }
    return { ...icp, domesticLocations: [...new Set(dom)], internationalLocations: [...new Set(int)] };
  }

  // ---------- a quick technical check of a public website ----------
  const has = (h, re) => re.test(h), STACK = [['WordPress', /wp-content|wp-includes/i], ['Shopify', /cdn\.shopify|shopify\.com\/s/i], ['Wix', /wixstatic|wix\.com/i], ['Squarespace', /squarespace/i], ['Webflow', /webflow/i], ['Magento', /mage\/|magento/i], ['Drupal', /drupal/i], ['Joomla', /joomla/i], ['Next.js', /_next\/static/i], ['Angular', /ng-version/i], ['Blogger', /blogger\.com|blogspot/i]];
  function audit(doc, html, url, ms) {
    const q = (s) => doc.querySelectorAll(s), out = [], add = (bad, text) => out.push({ bad, text }), imgs = [...q('img')], noAlt = imgs.filter((i) => !i.getAttribute('alt')?.trim()).length, desc = doc.querySelector('meta[name="description"]')?.getAttribute('content')?.trim(), year = new Date().getFullYear(), c = [...html.matchAll(/(?:©|&copy;|copyright)[^<\d]{0,40}(?:\d{4}\s?[-–]\s?)?(20\d{2})/gi)].map((m) => +m[1]).sort().at(-1), stack = STACK.filter(([, re]) => has(html, re)).map(([n]) => n), jq = html.match(/jquery[.-]([12]\.\d+)/i), wp = html.match(/content="WordPress (\d+\.\d+)/i);
    if (ms > 1800) add(1, `The home page took ${(ms / 1000).toFixed(1)} seconds to answer`);
    if (!doc.querySelector('meta[name="viewport"]')) add(1, 'The site isn’t set up for phones (no viewport setting)');
    if (!desc) add(1, 'The home page has no description for Google'); if (!q('h1').length) add(1, 'The home page has no main heading (H1)'); if (doc.title.trim().length < 15) add(1, 'The page title is missing or very short');
    if (imgs.length > 4 && noAlt / imgs.length > .4) add(1, `${noAlt} of ${imgs.length} images on the home page have no description`);
    if (!has(html, /application\/ld\+json|itemscope/i)) add(1, 'No structured data, so Google can’t show rich results');
    if (!has(html, /googletagmanager|google-analytics|gtag\(|clarity\.ms|hotjar|plausible|matomo|segment\.com|fbevents/i)) add(1, 'No visitor analytics found on the home page');
    if (!has(html, /tawk\.to|intercom|crisp\.chat|zendesk|zopim|drift|tidio|freshchat|livechat|hs-scripts|wa\.me|api\.whatsapp|chatbot/i)) add(1, 'No live chat, chatbot or WhatsApp button found');
    if (!has(html, /cart|checkout|add-to-cart|book now|book an appointment|calendly|get a quote|request a quote/i)) add(1, 'No way found to order, book or ask for a quote online'); if (!has(html, /play\.google\.com\/store|apps\.apple\.com/i)) add(0, 'No link to a mobile app');
    if (jq) add(1, `Uses jQuery ${jq[1]}, an old version`); if (c && c < year - 1) add(1, `The copyright line still says ${c}`); if (html.length > 600000) add(1, `The home page is heavy (${Math.round(html.length / 1024)} KB before images)`);
    if (stack.length) add(0, 'Built with ' + stack.join(', ') + (wp ? ' ' + wp[1] : ''));
    return out;
  }
  return { countryOf, mainCountry, mobile, whatsapp, labelled, countryName, tldCountry, dialCountry, stateCode, taxName, taxLook, findTax, gstinOk, fullName, kindOf, KINDS, socials, SOCIAL, range, sizeFit, placeFit, sortPlaces, audit, brandWords, ISO, TAX };
})();
