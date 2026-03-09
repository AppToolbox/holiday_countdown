const { contextBridge } = require('electron');
const pathModule = require('path');
const { getCountdowns } = require(pathModule.join(__dirname, '../lib/holidays.js'));

contextBridge.exposeInMainWorld('electronAPI', {
  platform: process.platform as string,
  getCountdowns: getCountdowns as (from?: Date) => import('../lib/holidays').GetCountdownsResult,
});
