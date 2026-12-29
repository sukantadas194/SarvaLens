// Keeps SarvāLens up to date without a store. Chrome doesn't update extensions installed from a file, so with your
// permission SarvāLens writes each new release from GitHub into its own folder and Chrome restarts it.
const Updates = (() => {
  const REPO = 'sukantadas194/SarvaLens', API = `https://api.github.com/repos/${REPO}`, now = chrome.runtime.getManifest();
  const store = !!now.update_url; // installed from a store, which updates it by itself
  const json = async (u) => { const r = await fetch(u, { credentials: 'omit', signal: AbortSignal.timeout(15000) }); if (!r.ok) throw new Error(r.status === 403 ? 'GitHub is busy. Try again in an hour.' : 'GitHub couldn’t be reached.'); return r.json(); };
  const newer = (a, b) => { const [x, y] = [a, b].map((v) => v.split('.').map(Number)); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return false; };

  // The chosen folder is remembered by Chrome itself.
  const db = () => new Promise((ok, no) => { const q = indexedDB.open('updates', 1); q.onupgradeneeded = () => q.result.createObjectStore('s'); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); });
  const folder = async (put) => { const d = await db(); return new Promise((ok) => { const t = d.transaction('s', put ? 'readwrite' : 'readonly').objectStore('s'), q = put ? t.put(put, 'dir') : t.get('dir'); q.onsuccess = () => ok(put || q.result); q.onerror = () => ok(null); }); };
  const access = async (h, ask) => h ? (ask ? h.requestPermission({ mode: 'readwrite' }) : h.queryPermission({ mode: 'readwrite' })) : 'none';
  const readManifest = async (h) => { try { return JSON.parse(await (await (await h.getFileHandle('manifest.json')).getFile()).text()); } catch { return null; } };

  // Is this folder the very copy Chrome is running? A small file written there must be readable at SarvāLens's own address.
  async function running(h) {
    const name = 'update-check.txt', mark = crypto.randomUUID();
    try { const w = await (await h.getFileHandle(name, { create: true })).createWritable(); await w.write(mark); await w.close(); return await (await fetch(chrome.runtime.getURL(name), { cache: 'no-store' })).text() === mark; } catch { return false; } finally { await h.removeEntry?.(name).catch(() => {}); }
  }

  async function latest(force) {
    const seen = await Core.get('latest', null); if (!force && seen && Date.now() - seen.at < 6 * 36e5) return seen.version;
    const version = String((await json(API + '/releases/latest')).tag_name).replace(/^v/, ''); if (!/^\d+\.\d+\.\d+$/.test(version)) throw new Error('GitHub gave an unexpected answer.');
    await Core.set('latest', { version, at: Date.now() }); return version;
  }
  const sha = async (b) => { const head = new TextEncoder().encode(`blob ${b.length}\0`), all = new Uint8Array(head.length + b.length); all.set(head); all.set(b, head.length); return [...new Uint8Array(await crypto.subtle.digest('SHA-1', all))].map((x) => x.toString(16).padStart(2, '0')).join(''); };
  // Everything is downloaded and checked before the first file is written. manifest.json goes last.
  async function write(dir, version) {
    const { tree, truncated } = await json(`${API}/git/trees/v${version}:extension?recursive=1`), list = tree.filter((t) => t.type === 'blob'); if (truncated || !list.some((t) => t.path === 'manifest.json')) throw new Error('The new version is incomplete.');
    const files = await Promise.all(list.map(async (t) => { if (!/^[\w./-]+$/.test(t.path) || t.path.includes('..')) throw new Error('The new version has an unexpected file.'); const r = await fetch(`https://raw.githubusercontent.com/${REPO}/v${version}/extension/${t.path}`, { credentials: 'omit', signal: AbortSignal.timeout(30000) }), b = new Uint8Array(await r.arrayBuffer()); if (!r.ok || await sha(b) !== t.sha) throw new Error('The download didn’t arrive in one piece. Try again.'); return [t.path, b]; }));
    for (const [path, b] of files.sort((x) => x[0] === 'manifest.json' ? 1 : -1)) { const parts = path.split('/'), name = parts.pop(); let d = dir; for (const x of parts) d = await d.getDirectoryHandle(x, { create: true }); const w = await (await d.getFileHandle(name, { create: true })).createWritable(); await w.write(b); await w.close(); }
  }

  // off: not set up. ask: Chrome wants a click. wrong: Chrome runs SarvāLens from another folder. on: all automatic.
  async function status() {
    if (store) return { state: 'store', version: now.version };
    const h = await folder(), a = await access(h);
    return { version: now.version, latest: (await Core.get('latest', null))?.version, state: !h ? 'off' : a !== 'granted' ? 'ask' : await running(h) ? 'on' : 'wrong', place: h?.name };
  }
  async function choose() {
    let h = await showDirectoryPicker({ mode: 'readwrite', id: 'sarvalens' }), found = await readManifest(h);
    if (found && found.key !== now.key) throw new Error('That folder holds another extension. Choose a different one.');
    if (!found) { h = await h.getDirectoryHandle('SarvaLens', { create: true }); found = await readManifest(h); }
    if (found?.version !== now.version) await write(h, await latest(true));
    await folder(h); return status();
  }
  const allow = async () => { await access(await folder(), true); return status(); };
  async function update(force) {
    const v = await latest(force); if (store || !newer(v, now.version)) return 'current';
    const h = await folder(); if (await access(h) !== 'granted' || (await readManifest(h))?.key !== now.key || !await running(h)) return 'manual';
    await write(h, v); await Core.set('updated', { version: v, pending: true }); return 'ready';
  }
  // Called when the panel opens. The restart waits until the panel is closed, so nothing disappears while you read.
  async function panel() {
    const last = await Core.get('updated', null); if (last?.pending && last.version === now.version) { await Core.set('updated', { version: now.version }); toast(`Updated to ${now.version}`); }
    chrome.runtime.connect({ name: 'panel' });
    if (store || !await folder()) return; // without automatic updates, GitHub is never contacted by itself
    try { if (await update() === 'manual') chrome.runtime.sendMessage({ badge: true }).catch(() => {}); } catch { /* tried again later */ }
  }
  return { status, choose, allow, update, latest, panel, restart: () => chrome.runtime.reload(), test: { newer, sha, running } };
})();
