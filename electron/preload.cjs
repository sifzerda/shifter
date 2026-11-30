// electron/preload.cjs

const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("electronAPI", {
  getVersion: () => ipcRenderer.invoke("app:get-version"),
  selectFiles: () => ipcRenderer.invoke("files:select"),
  selectOutputFolder: () => ipcRenderer.invoke("files:select-output"),
  convertFile: (request) => ipcRenderer.invoke("conversion:convert", request),
  openFile: (filePath) => ipcRenderer.invoke("conversion:open-file", filePath),
  showInFolder: (filePath) => ipcRenderer.invoke("conversion:show-in-folder", filePath),
});