const { app, BrowserWindow, ipcMain, screen } = require('electron');
const path = require('path');
const fs = require('fs');

let sunoWindow;
let outputWindow;

const injectCode = fs.readFileSync(path.join(__dirname, 'inject.js'), 'utf8');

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
    width: 480,
    height: 720,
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

app.whenReady().then(createWindows);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindows();
});

// IPC from injected script
ipcMain.on('element-event', (event, data) => {
  if (outputWindow && !outputWindow.isDestroyed()) {
    outputWindow.webContents.send('element-update', data);
  }
});
