// electron/preload.cjs

const { contextBridge, ipcRenderer } = require("electron");

function subscribe(channel, callback) {
  const listener = (_event, data) => callback(data);
  ipcRenderer.on(channel, listener);
  return () => ipcRenderer.removeListener(channel, listener);
}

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

  onPDFProgress: (callback) => subscribe("pdf:progress", callback),

  onConversionProgress: (callback) => subscribe("conversion:progress", callback),

  // Interactive PDF editor

  inspectExistingPDFForm: () => ipcRenderer.invoke("pdf-editor:inspect-form"),
  closeExistingPDFForm: (id) => ipcRenderer.invoke("pdf-editor:close-form", id),
  fillExistingPDFForm: (request) => ipcRenderer.invoke("pdf-editor:fill-form", request),
  signPDFWithCertificate: (request) => ipcRenderer.invoke("pdf-editor:sign-certificate", request),
  openPDFEditorDocument: () => ipcRenderer.invoke("pdf-editor:open"),
  openPDFEditorProject: () => ipcRenderer.invoke("pdf-editor:open-project"),
  savePDFEditorProject: (request) => ipcRenderer.invoke("pdf-editor:save-project", request),
  closePDFEditorDocument: (documentId, discardRecovery) => ipcRenderer.invoke("pdf-editor:close", documentId, discardRecovery),
  getPDFRecovery: () => ipcRenderer.invoke("pdf-editor:recovery-status"),
  discardPDFRecovery: () => ipcRenderer.invoke("pdf-editor:recovery-discard"),
  savePDFRecovery: (request) => ipcRenderer.invoke("pdf-editor:recovery-save", request),
  openPDFRecovery: () => ipcRenderer.invoke("pdf-editor:recovery-open"),
  savePDFEditorDocument: (request) => ipcRenderer.invoke("pdf-editor:save", request),
  openPDFEditorOutput: (filePath) => ipcRenderer.invoke("pdf-editor:open-output", filePath),
  showPDFEditorOutput: (filePath) => ipcRenderer.invoke("pdf-editor:show-output", filePath),
  listSavedSignatures: () => ipcRenderer.invoke("pdf-editor:signatures-list"),
  saveLibrarySignature: (request) => ipcRenderer.invoke("pdf-editor:signatures-save", request),
  updateLibrarySignature: (request) => ipcRenderer.invoke("pdf-editor:signatures-update", request),
  selectPDFEditorImage: () => ipcRenderer.invoke("pdf-editor:select-image"),

});