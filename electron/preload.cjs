const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  platform: process.platform,
  getPrinters: () => ipcRenderer.invoke('get-printers'),
  printReceipt: (payload) => ipcRenderer.invoke('print-receipt', payload),
  printTest: (payload) => ipcRenderer.invoke('print-test', payload),
  printHTML: (payload) => ipcRenderer.invoke('print-html', payload),
  isElectron: true,
});