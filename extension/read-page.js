// Runs in the open tab only when you press Analyse. Returns what is visible on that page.
(async () => {
  const clean = (s) => (s || '').replace(/\u00a0/g, ' ').replace(/[ \t]+/g, ' ').replace(/\n\s*\n\s*\n+/g, '\n\n').trim();
  const visible = (el) => el && el.getClientRects().length > 0;
  const host = location.hostname;
  const picked = clean(String(getSelection()));

  if (host === 'mail.google.com') {
    const bodies = [...document.querySelectorAll('div.a3s')].filter(visible);
    const body = bodies[bodies.length - 1];
    if (!body) return { error: 'Open an email first, then press Analyse.' };
    const card = body.closest('.adn') || document;
    const from = card.querySelector('.gD[email]') || [...document.querySelectorAll('.gD[email]')].pop();
    const files = [...card.querySelectorAll('[download_url]')].map((el) => {
      const m = el.getAttribute('download_url').match(/^([^:]+):([^:]+):(https:.+)$/);
      return m && { content_type: m[1], name: decodeURIComponent(m[2]), url: m[3] };
    }).filter(Boolean);
    return { kind: 'email', app: 'Gmail', title: clean(document.querySelector('h2.hP')?.innerText), text: clean(body.innerText),
      sender_email: from?.getAttribute('email') || '', sender_name: from?.getAttribute('name') || '',
      recipients: [...card.querySelectorAll('.g2[email]')].map((x) => x.getAttribute('email')), files: files.slice(0, 5), url: location.href };
  }

  if (/^outlook\./.test(host)) {
    const bodies = [...document.querySelectorAll('[aria-label="Message body"], [id^="UniqueMessageBody"]')].filter(visible);
    const body = bodies[bodies.length - 1];
    if (!body) return { error: 'Open an email first, then press Analyse.' };
    const pane = body.closest('[role="main"]') || document.body;
    const sender = pane.innerText.match(/([^\n<]{0,60})<([\w.+-]+@[\w.-]+\w)>/);
    return { kind: 'email', app: 'Outlook', title: clean(pane.querySelector('[role="heading"]')?.innerText), text: clean(body.innerText),
      sender_email: sender?.[2] || '', sender_name: clean(sender?.[1]), files: [], url: location.href };
  }

  if (/(^|\.)linkedin\.com$/.test(host) && /^\/in\//.test(location.pathname)) {
    const main = document.querySelector('main') || document.body;
    const name = clean(document.title.replace(/^\(\d+\)\s*/, '').split('|')[0]) || clean(main.querySelector('h1')?.innerText);
    // LinkedIn loads work experience only when you scroll, so scroll briefly and go back to where you were.
    const box = main.scrollHeight > main.clientHeight + 50 ? main : document.scrollingElement;
    const was = box.scrollTop;
    for (let i = 0; i < 6 && !/\nExperience\n/.test(main.innerText); i++) { box.scrollTop += 900; await new Promise((r) => setTimeout(r, 250)); }
    const all = clean(main.innerText);
    box.scrollTop = was;
    const part = (h, n) => { const i = all.indexOf('\n' + h + '\n'); return i < 0 ? '' : all.slice(i, i + n); };
    return { kind: 'linkedin', app: 'LinkedIn', title: name, sender_name: name, files: [], url: location.origin + location.pathname,
      text: [name, all.slice(0, 1500), part('About', 2500), part('Experience', 3500)].filter(Boolean).join('\n') };
  }

  const ld = [...document.querySelectorAll('script[type="application/ld+json"]')].map((s) => s.textContent).join('\n').slice(0, 3000);
  const links = [...new Set([...document.querySelectorAll('a[href^="tel:"], a[href^="mailto:"]')].map((a) => decodeURIComponent(a.getAttribute('href').replace(/^\w+:/, '').split('?')[0])))].slice(0, 15).join('\n');
  const desc = document.querySelector('meta[name="description"]')?.content || '';
  const text = clean(document.body.innerText);
  return { kind: 'website', app: 'Website', title: clean(document.title), url: location.href, files: [],
    text: [picked && 'Selected by the user:\n' + picked, desc, links && 'Contact links:\n' + links, text.slice(0, 6000), text.length > 6000 ? text.slice(-1500) : '', ld].filter(Boolean).join('\n\n') };
})();
