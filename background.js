// Mini Zen Background Script
// Handles window creation and management

// Default settings
let settings = {
  autoMiniWindow: true,
  singleTabOnly: true,
  windowWidth: 400,
  windowHeight: 600,
  focusMiniWindow: false // Don't steal focus from current app
};

// Track mini windows
const miniWindows = new Set();

// Track windows we've already processed to avoid double-processing
const processedWindows = new Set();

// Load settings from storage
async function loadSettings() {
  try {
    const stored = await browser.storage.local.get(settings);
    settings = { ...settings, ...stored };
    console.log('Settings loaded:', settings);
  } catch (error) {
    console.error('Error loading settings:', error);
  }
}

// Initialize settings on startup
loadSettings();

// Track tabs we've processed to avoid duplicates
const processedTabs = new Set();

// Track potential external tabs (created with about:blank and no opener)
const potentialExternalTabs = new Map(); // tabId -> { windowId, createdTime }

// Listen for new tabs being created
browser.tabs.onCreated.addListener(async (tab) => {
  console.log('New tab created:', tab.id, 'in window:', tab.windowId, 'openerTabId:', tab.openerTabId, 'url:', tab.url);

  // Skip if auto mini window is disabled
  if (!settings.autoMiniWindow) {
    console.log('Auto mini window disabled, skipping');
    return;
  }

  // Check if this tab was opened by another tab (internal navigation)
  if (tab.openerTabId !== undefined && tab.openerTabId !== null) {
    console.log('Tab has opener (internal navigation), skipping');
    return;
  }

  // Skip if this is already in a mini window
  if (miniWindows.has(tab.windowId)) {
    console.log('Tab is already in a mini window, skipping');
    return;
  }

  // If it's about:blank with no opener, mark it as a potential external tab
  if (!tab.url || tab.url === 'about:blank' || tab.url.startsWith('about:')) {
    console.log('Marking as potential external tab (about:blank with no opener)');
    potentialExternalTabs.set(tab.id, {
      windowId: tab.windowId,
      createdTime: Date.now()
    });
  }
});

// Listen for tab updates (when the URL changes)
browser.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  // Only care about URL changes
  if (!changeInfo.url) {
    return;
  }

  console.log('Tab updated:', tabId, 'new URL:', changeInfo.url);

  // Check if this is a potential external tab that just got a real URL
  if (!potentialExternalTabs.has(tabId)) {
    console.log('Not a tracked potential external tab, skipping');
    return;
  }

  // Skip if auto mini window is disabled
  if (!settings.autoMiniWindow) {
    console.log('Auto mini window disabled, skipping');
    potentialExternalTabs.delete(tabId);
    return;
  }

  // Skip if we've already processed this tab
  if (processedTabs.has(tabId)) {
    console.log('Tab already processed, skipping');
    potentialExternalTabs.delete(tabId);
    return;
  }

  // Skip about: pages
  if (changeInfo.url.startsWith('about:')) {
    console.log('Still an about: page, skipping');
    return;
  }

  const tabInfo = potentialExternalTabs.get(tabId);

  // Skip if this is already in a mini window
  if (miniWindows.has(tab.windowId)) {
    console.log('Tab is already in a mini window, skipping');
    potentialExternalTabs.delete(tabId);
    return;
  }

  // This looks like an external link - move it to a new mini window
  console.log('Detected external link! Creating mini window for tab:', tabId, 'URL:', changeInfo.url);
  processedTabs.add(tabId);
  potentialExternalTabs.delete(tabId);

  // Do everything synchronously without awaiting to minimize delay
  const url = changeInfo.url;

  // Strategy: Switch focus away from the external tab before removing it
  (async () => {
    try {
      // Get the window containing the external tab
      const window = await browser.windows.get(tab.windowId, { populate: true });

      // If there are other tabs in the window, focus one of them before removing the external tab
      if (window.tabs && window.tabs.length > 1) {
        const otherTab = window.tabs.find(t => t.id !== tabId);
        if (otherTab) {
          console.log('Focusing another tab before removal to minimize disruption');
          await browser.tabs.update(otherTab.id, { active: true });
        }
      }

      // Now remove the external tab
      await browser.tabs.remove(tabId);
      console.log('External tab removed');
    } catch (e) {
      console.log('Error during smart tab removal:', e.message);
    }
  })();

  // Create mini window immediately (don't await)
  openInMiniWindow(url).then(() => {
    console.log('Mini window created');
  }).catch(error => {
    console.error('Error creating mini window:', error);
  });
});

// Convert a window to a mini window
async function convertToMiniWindow(windowId) {
  try {
    // Get screen dimensions to center the window
    const currentWindow = await browser.windows.get(windowId);

    // Calculate center position using settings
    const left = Math.round((currentWindow.left || 0) + ((currentWindow.width || 800) - settings.windowWidth) / 2);
    const top = Math.round((currentWindow.top || 0) + ((currentWindow.height || 600) - settings.windowHeight) / 2);

    // Resize and reposition
    await browser.windows.update(windowId, {
      width: settings.windowWidth,
      height: settings.windowHeight,
      left: left,
      top: top,
      type: 'popup'
    });

    miniWindows.add(windowId);

    // Store window state
    await browser.storage.local.set({
      [`miniWindow_${windowId}`]: true
    });

    console.log('Mini window created successfully:', windowId);
  } catch (error) {
    console.error('Error converting to mini window:', error);
  }
}

// Listen for messages from content script and options page
browser.runtime.onMessage.addListener(async (message, sender) => {
  // Handle messages from options page (no tab info)
  if (!sender.tab) {
    if (message.action === 'reloadSettings') {
      await loadSettings();
      return { success: true };
    }
    return;
  }

  console.log('Received message:', message.action, 'from tab:', sender.tab.id, 'in window:', sender.tab.windowId);

  if (message.action === 'expandToMainWindow') {
    // Use the window ID from the message if provided, otherwise use sender's window
    const windowId = message.windowId || sender.tab.windowId;
    await expandToMainWindow(windowId, sender.tab.id);
  } else if (message.action === 'closeMiniWindow') {
    // Use the window ID from the message if provided, otherwise use sender's window
    const windowId = message.windowId || sender.tab.windowId;
    await closeMiniWindow(windowId);
  } else if (message.action === 'checkIfMiniWindow') {
    const isMini = miniWindows.has(sender.tab.windowId);
    return {
      isMiniWindow: isMini,
      windowId: sender.tab.windowId // Return the window ID
    };
  } else if (message.action === 'openInMiniWindow') {
    // Open a URL in a mini window
    await openInMiniWindow(message.url);
  }
});

// Expand mini window tab to main browser window
async function expandToMainWindow(miniWindowId, tabId) {
  try {
    console.log('Expanding tab', tabId, 'from mini window', miniWindowId);

    // Find the main browser window (non-mini window)
    const allWindows = await browser.windows.getAll();
    console.log('All windows:', allWindows.map(w => ({ id: w.id, type: w.type, isMini: miniWindows.has(w.id) })));

    const mainWindow = allWindows.find(w =>
      !miniWindows.has(w.id) &&
      w.type === 'normal' &&
      w.id !== miniWindowId
    );

    console.log('Main window found:', mainWindow?.id);

    if (mainWindow) {
      // Get the tab info before moving to preserve URL
      const tab = await browser.tabs.get(tabId);
      const tabUrl = tab.url;
      console.log('Moving tab', tabId, 'with URL:', tabUrl, 'to window', mainWindow.id);

      try {
        await browser.tabs.move(tabId, {
          windowId: mainWindow.id,
          index: -1
        });
        console.log('Tab moved successfully');
      } catch (moveError) {
        // Firefox sometimes throws an error when moving tabs between popup and normal windows
        // but the move actually succeeds. Wait a bit and continue.
        console.log('Tab move threw error (may still have succeeded):', moveError.message);
        await new Promise(resolve => setTimeout(resolve, 100));
      }

      // Check if the tab still has its URL after moving
      const movedTab = await browser.tabs.get(tabId);
      console.log('Tab URL after move:', movedTab.url);

      // If URL was lost, reload it
      if (!movedTab.url || movedTab.url === 'about:blank') {
        console.log('Tab URL lost, reloading with:', tabUrl);
        await browser.tabs.update(tabId, { url: tabUrl });
      }

      // Focus the moved tab
      console.log('Focusing tab', tabId);
      await browser.tabs.update(tabId, { active: true });
      console.log('Tab focused successfully');

      // Focus the main window
      console.log('Focusing main window', mainWindow.id);
      await browser.windows.update(mainWindow.id, { focused: true });
      console.log('Main window focused successfully');

      console.log('Closing mini window', miniWindowId);
      // Close the mini window
      await closeMiniWindow(miniWindowId);
      console.log('Expand complete');
    } else {
      // No main window found, convert mini window to normal window
      console.log('No main window found, converting mini window to normal');
      await browser.windows.update(miniWindowId, {
        type: 'normal',
        state: 'maximized'
      });
      miniWindows.delete(miniWindowId);
      await browser.storage.local.remove(`miniWindow_${miniWindowId}`);
    }
  } catch (error) {
    console.error('Error expanding to main window:', error);
    console.error('Error details:', error.message, error.stack);
  }
}

// Close mini window
async function closeMiniWindow(windowId) {
  try {
    console.log('Attempting to close window ID:', windowId);
    console.log('Mini windows set:', Array.from(miniWindows));
    console.log('Is this a mini window?', miniWindows.has(windowId));

    miniWindows.delete(windowId);
    await browser.storage.local.remove(`miniWindow_${windowId}`);
    await browser.windows.remove(windowId);
  } catch (error) {
    console.error('Error closing mini window:', error);
  }
}

// Open URL in mini window
async function openInMiniWindow(url, shouldFocus = null) {
  try {
    // Use provided focus preference, or fall back to settings
    const focused = shouldFocus !== null ? shouldFocus : settings.focusMiniWindow;

    const window = await browser.windows.create({
      url: url,
      type: 'popup',
      width: settings.windowWidth,
      height: settings.windowHeight,
      focused: focused
    });

    console.log('Created mini window with ID:', window.id, 'focused:', focused);
    miniWindows.add(window.id);
    processedWindows.add(window.id); // Mark as processed to avoid auto-converting
    console.log('Mini windows set after creation:', Array.from(miniWindows));

    await browser.storage.local.set({
      [`miniWindow_${window.id}`]: true
    });
  } catch (error) {
    console.error('Error opening mini window:', error);
  }
}

// Clean up when window is closed
browser.windows.onRemoved.addListener((windowId) => {
  miniWindows.delete(windowId);
  processedWindows.delete(windowId);
  browser.storage.local.remove(`miniWindow_${windowId}`);
  console.log('Window', windowId, 'removed and cleaned up');
});

// Clean up when tab is removed
browser.tabs.onRemoved.addListener((tabId) => {
  processedTabs.delete(tabId);
  potentialExternalTabs.delete(tabId);
});

// Extension icon click - open mini window with current tab
browser.action.onClicked.addListener(async (tab) => {
  // When manually clicking the extension icon, always focus the mini window
  await openInMiniWindow(tab.url, true);
});
