// electron/preload.cjs

const {
    contextBridge,
    ipcRenderer,
    webUtils,
} = require("electron");

/* -------------------- SUBSCRIPTIONS -------------------- */

function subscribe(channel, callback) {
    const listener = (_event, data) => callback(data);

    ipcRenderer.on(channel, listener);

    return () => {
        ipcRenderer.removeListener(channel, listener);
    };
}

/* -------------------- NATIVE FILE DROP -------------------- */

function onConverterDrop(callback) {
    let active = true;

    async function listener(event) {
        // Only accept genuine browser/OS-generated drop events.
        if (!event.isTrusted) return;

        const zone = event.target?.closest?.(
            "[data-converter-dropzone]"
        );

        if (!zone) return;

        if (!event.dataTransfer?.files.length) return;

        event.preventDefault();

        if (zone.getAttribute("aria-disabled") === "true") {
            return;
        }

        try {
            const files = Array.from(
                event.dataTransfer.files
            );

            if (files.length > 500) {
                throw new Error(
                    "Drop up to 500 files at a time."
                );
            }

            const paths = files.map((file) =>
                webUtils.getPathForFile(file)
            );

            const result = await ipcRenderer.invoke(
                "files:drop",
                paths
            );

            if (active) {
                callback(result);
            }
        } catch (error) {
            if (active) {
                callback({
                    error: error.message,
                });
            }
        }
    }

    window.addEventListener("drop", listener, true);

    return () => {
        active = false;

        window.removeEventListener(
            "drop",
            listener,
            true
        );
    };
}

/* -------------------- ELECTRON API -------------------- */

contextBridge.exposeInMainWorld("electronAPI", {
    /* -------------------- APPLICATION -------------------- */

    getVersion: () =>
        ipcRenderer.invoke("app:get-version"),

    /* -------------------- FILE CONVERTER -------------------- */

    onConverterDrop,

    selectFiles: () =>
        ipcRenderer.invoke("files:select"),

    selectOutputFolder: () =>
        ipcRenderer.invoke("files:select-output"),

    convertFile: (request) =>
        ipcRenderer.invoke(
            "conversion:convert",
            request
        ),

    openFile: (filePath) =>
        ipcRenderer.invoke(
            "conversion:open-file",
            filePath
        ),

    showInFolder: (filePath) =>
        ipcRenderer.invoke(
            "conversion:show-in-folder",
            filePath
        ),

    getDocumentEngines: () =>
        ipcRenderer.invoke(
            "conversion:document-engines"
        ),

    onConversionProgress: (callback) =>
        subscribe(
            "conversion:progress",
            callback
        ),

    /* -------------------- PDF TOOLS -------------------- */

    selectPDFFiles: (operation) =>
        ipcRenderer.invoke(
            "pdf:select-files",
            operation
        ),

    selectPDFOutputFolder: () =>
        ipcRenderer.invoke("pdf:select-output"),

    executePDFOperation: (request) =>
        ipcRenderer.invoke(
            "pdf:execute",
            request
        ),

    openPDFOutput: (filePath) =>
        ipcRenderer.invoke(
            "pdf:open-file",
            filePath
        ),

    showPDFOutputInFolder: (filePath) =>
        ipcRenderer.invoke(
            "pdf:show-in-folder",
            filePath
        ),

    onPDFProgress: (callback) =>
        subscribe(
            "pdf:progress",
            callback
        ),

    /* -------------------- PDF FORM FILLING -------------------- */

    inspectExistingPDFForm: () =>
        ipcRenderer.invoke(
            "pdf-editor:inspect-form"
        ),

    closeExistingPDFForm: (id) =>
        ipcRenderer.invoke(
            "pdf-editor:close-form",
            id
        ),

    fillExistingPDFForm: (request) =>
        ipcRenderer.invoke(
            "pdf-editor:fill-form",
            request
        ),

    /* -------------------- DIGITAL SIGNING -------------------- */

    signPDFWithCertificate: (request) =>
        ipcRenderer.invoke(
            "pdf-editor:sign-certificate",
            request
        ),

    /* -------------------- PDF EDITOR -------------------- */

    openPDFEditorDocument: () =>
        ipcRenderer.invoke("pdf-editor:open"),

    openPDFEditorProject: () =>
        ipcRenderer.invoke(
            "pdf-editor:open-project"
        ),

    savePDFEditorProject: (request) =>
        ipcRenderer.invoke(
            "pdf-editor:save-project",
            request
        ),

    closePDFEditorDocument: (
        documentId,
        discardRecovery
    ) =>
        ipcRenderer.invoke(
            "pdf-editor:close",
            documentId,
            discardRecovery
        ),

    savePDFEditorDocument: (request) =>
        ipcRenderer.invoke(
            "pdf-editor:save",
            request
        ),

    openPDFEditorOutput: (filePath) =>
        ipcRenderer.invoke(
            "pdf-editor:open-output",
            filePath
        ),

    showPDFEditorOutput: (filePath) =>
        ipcRenderer.invoke(
            "pdf-editor:show-output",
            filePath
        ),

    selectPDFEditorImage: () =>
        ipcRenderer.invoke(
            "pdf-editor:select-image"
        ),

    /* -------------------- AUTOSAVE AND RECOVERY -------------------- */

    getPDFRecovery: () =>
        ipcRenderer.invoke(
            "pdf-editor:recovery-status"
        ),

    discardPDFRecovery: () =>
        ipcRenderer.invoke(
            "pdf-editor:recovery-discard"
        ),

    savePDFRecovery: (request) =>
        ipcRenderer.invoke(
            "pdf-editor:recovery-save",
            request
        ),

    openPDFRecovery: () =>
        ipcRenderer.invoke(
            "pdf-editor:recovery-open"
        ),

    /* -------------------- SIGNATURE LIBRARY -------------------- */

    listSavedSignatures: () =>
        ipcRenderer.invoke(
            "pdf-editor:signatures-list"
        ),

    saveLibrarySignature: (request) =>
        ipcRenderer.invoke(
            "pdf-editor:signatures-save",
            request
        ),

    updateLibrarySignature: (request) =>
        ipcRenderer.invoke(
            "pdf-editor:signatures-update",
            request
        ),
});