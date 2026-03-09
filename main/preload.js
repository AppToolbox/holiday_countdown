"use strict";
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('electronAPI', {
    platform: process.platform,
    getCountdownsAsync: () => ipcRenderer.invoke('get-countdowns'),
});
