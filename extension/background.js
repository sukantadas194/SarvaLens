// Clicking the icon (or Alt+S) opens the panel on the right; Chrome slides the page to the left.
chrome.action.onClicked.addListener((tab) => chrome.sidePanel.open({ windowId: tab.windowId }));
// After installing, the setup page opens by itself.
chrome.runtime.onInstalled.addListener(({ reason }) => { if (reason === 'install') chrome.tabs.create({ url: 'settings.html' }); });
// Web pages can never reach the saved keys and leads.
chrome.storage.local.setAccessLevel({ accessLevel: 'TRUSTED_CONTEXTS' });
