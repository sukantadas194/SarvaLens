// Clicking the icon (or Alt+S) opens the panel on the right; Chrome slides the page to the left.
chrome.action.onClicked.addListener((tab) => chrome.sidePanel.open({ windowId: tab.windowId }));
// After installing, the setup page opens by itself.
chrome.runtime.onInstalled.addListener(({ reason }) => { if (reason === 'install') chrome.tabs.create({ url: 'settings.html' }); chrome.action.setBadgeText({ text: '' }); });
// Web pages can never reach the saved keys and leads.
chrome.storage.local.setAccessLevel({ accessLevel: 'TRUSTED_CONTEXTS' });
// A dot on the icon when a new version needs your click.
chrome.runtime.onMessage.addListener((m) => { if (m?.badge) { chrome.action.setBadgeText({ text: ' ' }); chrome.action.setBadgeBackgroundColor({ color: '#E9A63C' }); } });
// A new version that is already in place starts once the panel is closed.
const open = new Set();
chrome.runtime.onConnect.addListener((p) => { if (p.name !== 'panel') return; open.add(p); p.onDisconnect.addListener(async () => { open.delete(p); const { updated } = await chrome.storage.local.get('updated'); if (!open.size && updated?.pending && updated.version !== chrome.runtime.getManifest().version) chrome.runtime.reload(); }); });
