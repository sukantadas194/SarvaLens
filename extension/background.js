// Clicking the icon (or Alt+S) opens the panel on the right; Chrome slides the page to the left.
chrome.action.onClicked.addListener((tab) => chrome.sidePanel.open({ windowId: tab.windowId }));
