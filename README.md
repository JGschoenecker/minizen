# Mini Zen - Firefox/Zen Browser Extension

A Firefox extension that opens external links in a compact "Mini Zen" window with the ability to expand into your main browser window.

## Features

- **Auto-Detection**: Automatically opens external links in mini windows (configurable)
- **Mini Window Mode**: Opens links in compact popup windows (customizable size)
- **Expand Functionality**: Move pages from mini window to your main browser window
- **Clean UI**: Floating control buttons for expand/close actions
- **Settings Page**: Customize window size and behavior
- **Smart Detection**: Only converts single-tab windows from external sources
- **Seamless Integration**: Works with Firefox and Zen browser

## Installation

### For Development/Testing

1. Open Firefox or Zen browser
2. Navigate to `about:debugging#/runtime/this-firefox`
3. Click "Load Temporary Add-on"
4. Select the `manifest.json` file from this directory

## Usage

### Method 1: External Links (Automatic)
1. Set Firefox/Zen as your default browser
2. Make sure "Automatically open external links in Mini Zen windows" is enabled in settings
3. Click any link from Slack, Email, Discord, etc.
4. The link will automatically open in a mini window!

### Method 2: Extension Button (Manual)
Click the Mini Zen extension icon in your browser toolbar while viewing any page to open that page in a mini window.

### Settings
Right-click the extension icon → "Manage Extension" → "Options" to access:
- **Auto Mini Window**: Toggle automatic external link detection
- **Single Tab Only**: Only convert windows with a single tab
- **Window Size**: Customize width and height of mini windows

### Controls

When in a mini window, you'll see two floating buttons in the top-right:
- **Expand Button** (green): Moves the current tab to your main browser window
- **Close Button** (red): Closes the mini window

## How It Works

1. **Background Script** (`background.js`): Manages window creation, tracking, and tab movement
2. **Content Script** (`content.js`): Injects UI controls into mini windows
3. **Styling** (`content.css`): Provides the floating control panel design

## Configuration

Access settings by:
1. Right-clicking the Mini Zen extension icon
2. Select "Manage Extension"
3. Click "Options"

Or visit `about:addons`, find Mini Zen, and click "Options".

## Browser Permissions

- `tabs`: To manage and move tabs between windows
- `windows`: To create, modify, and track browser windows
- `storage`: To track which windows are mini windows

## Development

The extension uses Manifest V3 and the WebExtensions API, making it compatible with:
- Firefox (version 109+)
- Zen Browser (based on Firefox)


