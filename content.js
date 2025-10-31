// Mini Zen Content Script
// Adds UI controls to mini windows

let isMiniWindow = false;
let controlsInjected = false;
let miniWindowId = null; // Store the mini window ID

// Check if this is a mini window
async function checkMiniWindow() {
  try {
    const response = await browser.runtime.sendMessage({
      action: 'checkIfMiniWindow'
    });
    isMiniWindow = response.isMiniWindow;

    // Store the mini window ID so we can close it even after tab moves
    if (isMiniWindow && response.windowId) {
      miniWindowId = response.windowId;
    }

    if (isMiniWindow && !controlsInjected) {
      injectControls();
    }
  } catch (error) {
    console.error('Error checking mini window status:', error);
  }
}

// Inject control buttons
function injectControls() {
  if (controlsInjected) return;

  const controlBar = document.createElement('div');
  controlBar.id = 'minizen-controls';
  controlBar.innerHTML = `
    <button id="minizen-expand" title="Expand to main window">
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M2 2h5v2H4v3H2V2zm7 0h5v5h-2V4h-3V2zM2 14h5v-2H4v-3H2v5zm12 0h-5v-2h3v-3h2v5z" fill="currentColor"/>
      </svg>
    </button>
    <button id="minizen-close" title="Close mini window">
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M12.854 4.854L11.146 3.146 8 6.293 4.854 3.146 3.146 4.854 6.293 8l-3.147 3.146 1.708 1.708L8 9.707l3.146 3.147 1.708-1.708L9.707 8l3.147-3.146z" fill="currentColor"/>
      </svg>
    </button>
  `;

  document.body.appendChild(controlBar);
  controlsInjected = true;

  // Add event listeners
  document.getElementById('minizen-expand').addEventListener('click', expandToMainWindow);
  document.getElementById('minizen-close').addEventListener('click', closeMiniWindow);
}

// Expand to main window
async function expandToMainWindow() {
  try {
    await browser.runtime.sendMessage({
      action: 'expandToMainWindow',
      windowId: miniWindowId // Send the stored mini window ID
    });
  } catch (error) {
    console.error('Error expanding to main window:', error);
  }
}

// Close mini window
async function closeMiniWindow() {
  try {
    await browser.runtime.sendMessage({
      action: 'closeMiniWindow',
      windowId: miniWindowId // Send the stored mini window ID
    });
  } catch (error) {
    console.error('Error closing mini window:', error);
  }
}

// Initialize
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', checkMiniWindow);
} else {
  checkMiniWindow();
}

// Also check when the page becomes visible (in case window type changed)
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && !controlsInjected) {
    checkMiniWindow();
  }
});
