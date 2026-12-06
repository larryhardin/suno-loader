const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  sendElementEvent: (data) => ipcRenderer.send('element-event', data)
});
