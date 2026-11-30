// electron/preload.cjs

const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("electronAPI", {
  getVersion: () => ipcRenderer.invoke("app:get-version"),
  selectFiles: () => ipcRenderer.invoke("files:select"),
  selectOutputFolder: () => ipcRenderer.invoke("files:select-output"),
});