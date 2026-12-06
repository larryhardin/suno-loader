const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  onElementUpdate: (callback) => ipcRenderer.on('element-update', (_event, data) => callback(data)),
  onNetworkEvent: (callback) => ipcRenderer.on('network-event', (_event, data) => callback(data))
});
