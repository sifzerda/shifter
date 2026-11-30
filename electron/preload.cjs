// electron/preload.cjs

const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("electronAPI", {
  getVersion: () => ipcRenderer.invoke("app:get-version"),
  selectFiles: () => ipcRenderer.invoke("files:select"),
  selectOutputFolder: () => ipcRenderer.invoke("files:select-output"),
  convertFile: (request) => ipcRenderer.invoke("conversion:convert", request),
  openFile: (filePath) => ipcRenderer.invoke("conversion:open-file", filePath),
  showInFolder: (filePath) => ipcRenderer.invoke("conversion:show-in-folder", filePath),
  getDocumentEngines: () => ipcRenderer.invoke("conversion:document-engines"),

  // PDF tools

  selectPDFFiles: (operation) => ipcRenderer.invoke("pdf:select-files", operation),
  selectPDFOutputFolder: () => ipcRenderer.invoke("pdf:select-output"),
  executePDFOperation: (request) => ipcRenderer.invoke("pdf:execute", request),
  openPDFOutput: (filePath) => ipcRenderer.invoke("pdf:open-file", filePath),
  showPDFOutputInFolder: (filePath) => ipcRenderer.invoke("pdf:show-in-folder", filePath),

  onPDFProgress: (callback) => {
    const listener = (_event, progress) => {
      callback(progress);
    };

    ipcRenderer.on("pdf:progress", listener);

    return () => {
      ipcRenderer.removeListener("pdf:progress", listener);
    };
  },

  onConversionProgress: (callback) => {
    const listener = (_event, data) => {
      callback(data);
    };

    ipcRenderer.on("conversion:progress", listener);

    return () => {
      ipcRenderer.removeListener("conversion:progress", listener);
    };
  },

  // Interactive PDF editor

  openPDFEditorDocument: () => ipcRenderer.invoke("pdf-editor:open"),
  closePDFEditorDocument: (documentId) => ipcRenderer.invoke("pdf-editor:close", documentId),
  savePDFEditorDocument: (request) => ipcRenderer.invoke("pdf-editor:save", request),
  openPDFEditorOutput: (filePath) => ipcRenderer.invoke("pdf-editor:open-output", filePath),
  showPDFEditorOutput: (filePath) => ipcRenderer.invoke("pdf-editor:show-output", filePath),
  selectPDFEditorImage: () => ipcRenderer.invoke("pdf-editor:select-image"),

});