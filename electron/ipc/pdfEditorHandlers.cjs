// electron/ipc/pdfEditorHandlers.cjs

const { ipcMain, dialog, shell } = require("electron");
const { prepareImage } = require("../pdf/editor/prepareImage.cjs");
const fs = require("node:fs/promises");
const path = require("node:path");
const { randomUUID } = require("node:crypto");
const { exportPDF } = require("../pdf/editor/exportPDF.cjs");

const MAX_PDF_SIZE = 100 * 1024 * 1024;

function registerPDFEditorHandlers(
    getMainWindow
) {
    const documents = new Map();
    const savedFiles = new Set();

    let saving = false;

    function validateSender(event) {
        const window = getMainWindow();

        if (
            !window ||
            window.isDestroyed() ||
            event.sender !== window.webContents ||
            event.senderFrame !== window.webContents.mainFrame
        ) {
            throw new Error("Unauthorised PDF editor request.");
        }
    }

    ipcMain.handle(
        "pdf-editor:open",
        async (event) => {
            validateSender(event);

            const result = await dialog.showOpenDialog(
                getMainWindow(),
                {
                    title: "Open PDF document",
                    properties: ["openFile"],
                    filters: [
                        {
                            name: "PDF Documents",
                            extensions: ["pdf"],
                        },
                    ],
                }
            );

            if (result.canceled) {
                return null;
            }

            const filePath = await fs.realpath(result.filePaths[0]);
            const stats = await fs.stat(filePath);

            if (
                !stats.isFile() ||
                path.extname(filePath).toLowerCase() !== ".pdf"
            ) {
                throw new Error("Invalid PDF document.");
            }

            if (stats.size > MAX_PDF_SIZE) {
                throw new Error("PDF exceeds the current 100 MB limit.");
            }

            const bytes = await fs.readFile(filePath);

            if (bytes.length > MAX_PDF_SIZE) {
                throw new Error("PDF exceeds the current 100 MB limit.");
            }

            const documentId = randomUUID();

            documents.set(documentId, {
                filePath,
                bytes,
            });

            return {
                id: documentId,
                name: path.basename(filePath),
                size: bytes.length,
                data: new Uint8Array(bytes),
            };
        }
    );

    ipcMain.handle("pdf-editor:close",
        (event, documentId) => {
            validateSender(event);
            documents.delete(documentId);
        }
    );

    ipcMain.handle(
        "pdf-editor:select-image",
        async (event) => {
            validateSender(event);

            const result = await dialog.showOpenDialog(
                getMainWindow(),
                {
                    title: "Select image",
                    properties: ["openFile"],

                    filters: [
                        {
                            name: "Images",
                            extensions: [
                                "png",
                                "jpg",
                                "jpeg",
                                "webp",
                                "avif",
                                "tif",
                                "tiff",
                                "gif",
                                "svg",
                            ],
                        },
                    ],
                }
            );

            if (result.canceled) {
                return null;
            }

            const filePath = await fs.realpath(result.filePaths[0]);

            return prepareImage(filePath);
        }
    );

    ipcMain.handle(
        "pdf-editor:save",
        async (event, request) => {
            validateSender(event);

            if (saving) {
                throw new Error("A PDF save operation is already running.");
            }

            const source = documents.get(request.documentId);

            if (!source) {
                throw new Error("The source document is no longer available.");
            }

            saving = true;

            try {
                const basename = path.parse(source.filePath).name;
                const result = await dialog.showSaveDialog(
                    getMainWindow(),
                    {
                        title: "Save edited PDF",
                        defaultPath: path.join(path.dirname(source.filePath), `${basename}-edited.pdf`),
                        filters: [
                            {
                                name: "PDF Documents",
                                extensions: ["pdf"],
                            },
                        ],
                    }
                );

                if (result.canceled) {
                    return null;
                }

                let outputPath = result.filePath;

                if (
                    path.extname(outputPath).toLowerCase() !== ".pdf"
                ) {
                    outputPath += ".pdf";
                }

                const output = await exportPDF({
                    sourceBytes: source.bytes,
                    outputPath,
                    pages: request.pages,
                    objects: request.objects ?? [],
                    assets: request.assets ?? [],
                });

                savedFiles.add(path.resolve(output.path));

                return output;
            } finally {
                saving = false;
            }
        }
    );

    ipcMain.handle("pdf-editor:open-output",
        async (event, filePath) => {
            validateSender(event);

            const resolved = path.resolve(filePath);

            if (!savedFiles.has(resolved)) {
                throw new Error("Unauthorised output file.");
            }

            const error = await shell.openPath(resolved);

            if (error) {
                throw new Error(error);
            }
        }
    );

    ipcMain.handle("pdf-editor:show-output",
        (event, filePath) => {
            validateSender(event);

            const resolved = path.resolve(filePath);

            if (!savedFiles.has(resolved)) {
                throw new Error("Unauthorised output file.");
            }

            shell.showItemInFolder(resolved);
        }
    );
}

module.exports = {
    registerPDFEditorHandlers,
};