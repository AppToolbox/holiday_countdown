const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  platform: process.platform as string,
  getCountdownsAsync: () => ipcRenderer.invoke('get-countdowns'),
});
