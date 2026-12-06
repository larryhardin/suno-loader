const { app, BrowserWindow, ipcMain, screen, session } = require('electron');
const path = require('path');
const fs = require('fs');

let sunoWindow;
let outputWindow;

const injectCode = fs.readFileSync(path.join(__dirname, 'inject.js'), 'utf8');

// Network capture state
let captureActive = false;
let captureTimeout = null;
const CAPTURE_WINDOW_MS = 8000; // how long after trigger we log network activity

function startCapture(triggerInfo) {
  captureActive = true;
  if (captureTimeout) clearTimeout(captureTimeout);
  captureTimeout = setTimeout(() => {
    captureActive = false;
    if (outputWindow && !outputWindow.isDestroyed()) {
      outputWindow.webContents.send('network-event', {
        phase: 'capture-ended',
        message: 'Capture window closed'
      });
    }
  }, CAPTURE_WINDOW_MS);

  if (outputWindow && !outputWindow.isDestroyed()) {
    outputWindow.webContents.send('network-event', {
      phase: 'capture-started',
      trigger: triggerInfo,
      message: `Capturing round-trip for ${CAPTURE_WINDOW_MS / 1000}s...`
    });
  }
}

function setupNetworkCapture() {
  const filter = {
    urls: [
      'https://suno.com/*',
      'https://*.suno.com/*',
      'https://*.suno.ai/*',
      'https://api.suno.ai/*',
      'https://*.suno.ai/*'
    ]
  };

  session.defaultSession.webRequest.onBeforeRequest(filter, (details, callback) => {
    if (captureActive && outputWindow && !outputWindow.isDestroyed()) {
      let bodyPreview = null;
      if (details.uploadData) {
        try {
          bodyPreview = details.uploadData
            .map(u => (u.bytes ? Buffer.from(u.bytes).toString('utf8').slice(0, 2000) : u.file))
            .filter(Boolean)
            .join('\n');
        } catch (_) {}
      }

      outputWindow.webContents.send('network-event', {
        phase: 'request',
        id: details.id,
        method: details.method,
        url: details.url,
        timestamp: Date.now(),
        body: bodyPreview
      });
    }
    callback({});
  });

  session.defaultSession.webRequest.onCompleted(filter, (details) => {
    if (captureActive && outputWindow && !outputWindow.isDestroyed()) {
      outputWindow.webContents.send('network-event', {
        phase: 'response',
        id: details.id,
        method: details.method,
        url: details.url,
        statusCode: details.statusCode,
        timestamp: Date.now()
      });
    }
  });

  session.defaultSession.webRequest.onErrorOccurred(filter, (details) => {
    if (captureActive && outputWindow && !outputWindow.isDestroyed()) {
      outputWindow.webContents.send('network-event', {
        phase: 'error',
        id: details.id,
        url: details.url,
        error: details.error,
        timestamp: Date.now()
      });
    }
  });
}

function createWindows() {
  const displays = screen.getAllDisplays();
  const primary = screen.getPrimaryDisplay();
  const secondary = displays.find(d => d.id !== primary.id) || primary;

  // Main Suno window (primary display)
  sunoWindow = new BrowserWindow({
    x: primary.bounds.x,
    y: primary.bounds.y,
    width: primary.workArea.width,
    height: primary.workArea.height,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js')
    },
    title: 'Suno Loader'
  });

  sunoWindow.loadURL('https://suno.com');

  // Inject the capture script after load
  sunoWindow.webContents.on('did-finish-load', () => {
    sunoWindow.webContents.executeJavaScript(injectCode)
      .catch(err => console.error('Inject failed:', err));
  });

  // Output window (secondary display or offset)
  outputWindow = new BrowserWindow({
    x: secondary.bounds.x + 50,
    y: secondary.bounds.y + 50,
    width: 520,
    height: 760,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'output-preload.js')
    },
    title: 'Suno Element Output',
    alwaysOnTop: true
  });

  outputWindow.loadFile('output.html');

  sunoWindow.on('closed', () => {
    sunoWindow = null;
    if (outputWindow) outputWindow.close();
  });

  outputWindow.on('closed', () => {
    outputWindow = null;
  });
}

app.whenReady().then(() => {
  setupNetworkCapture();
  createWindows();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindows();
});

// IPC from injected script
ipcMain.on('element-event', (event, data) => {
  if (data.type === 'trigger-capture') {
    startCapture(data.info);
  }

  if (outputWindow && !outputWindow.isDestroyed()) {
    outputWindow.webContents.send('element-update', data);
  }
});
