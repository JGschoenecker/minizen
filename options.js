// Mini Zen Options Page

const defaultSettings = {
  autoMiniWindow: true,
  singleTabOnly: true,
  windowWidth: 400,
  windowHeight: 600,
  focusMiniWindow: false
};

// Load saved settings
async function loadSettings() {
  try {
    const settings = await browser.storage.local.get(defaultSettings);

    document.getElementById('autoMiniWindow').checked = settings.autoMiniWindow;
    document.getElementById('singleTabOnly').checked = settings.singleTabOnly;
    document.getElementById('focusMiniWindow').checked = settings.focusMiniWindow;
    document.getElementById('windowWidth').value = settings.windowWidth;
    document.getElementById('windowHeight').value = settings.windowHeight;
  } catch (error) {
    console.error('Error loading settings:', error);
  }
}

// Save settings
async function saveSettings() {
  try {
    const settings = {
      autoMiniWindow: document.getElementById('autoMiniWindow').checked,
      singleTabOnly: document.getElementById('singleTabOnly').checked,
      focusMiniWindow: document.getElementById('focusMiniWindow').checked,
      windowWidth: parseInt(document.getElementById('windowWidth').value),
      windowHeight: parseInt(document.getElementById('windowHeight').value)
    };

    await browser.storage.local.set(settings);

    // Show save confirmation
    const status = document.getElementById('saveStatus');
    status.textContent = 'Settings saved!';
    status.classList.add('show');

    setTimeout(() => {
      status.classList.remove('show');
    }, 3000);

    // Notify background script to reload settings
    await browser.runtime.sendMessage({ action: 'reloadSettings' });
  } catch (error) {
    console.error('Error saving settings:', error);
    const status = document.getElementById('saveStatus');
    status.textContent = 'Error saving settings';
    status.style.color = '#dc3545';
    status.classList.add('show');
  }
}

// Reset to defaults
async function resetSettings() {
  try {
    await browser.storage.local.set(defaultSettings);
    await loadSettings();

    const status = document.getElementById('saveStatus');
    status.textContent = 'Reset to defaults!';
    status.classList.add('show');

    setTimeout(() => {
      status.classList.remove('show');
    }, 3000);

    // Notify background script to reload settings
    await browser.runtime.sendMessage({ action: 'reloadSettings' });
  } catch (error) {
    console.error('Error resetting settings:', error);
  }
}

// Event listeners
document.getElementById('saveButton').addEventListener('click', saveSettings);
document.getElementById('resetButton').addEventListener('click', resetSettings);

// Auto-save on checkbox change
document.getElementById('autoMiniWindow').addEventListener('change', saveSettings);
document.getElementById('singleTabOnly').addEventListener('change', saveSettings);
document.getElementById('focusMiniWindow').addEventListener('change', saveSettings);

// Load settings when page opens
loadSettings();
