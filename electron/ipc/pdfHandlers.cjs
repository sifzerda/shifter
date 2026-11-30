// electron/ipc/pdfHandlers.cjs

const {
    ipcMain,
    dialog,
    shell,
} = require("electron");

const fs = require("node:fs/promises");
const path = require("node:path");

const {
    mergePDF,
} = require("../pdf/mergePDF.cjs");

const {
    splitPDF,
} = require("../pdf/splitPDF.cjs");

const {
    rotatePDF,
} = require("../pdf/rotatePDF.cjs");

const {
    combineImages,
} = require("../pdf/combineImages.cjs");

const OPERATIONS = {
    merge: mergePDF,
    split: splitPDF,
    rotate: rotatePDF,
    images: combineImages,
};

const IMAGE_EXTENSIONS = [
    "png",
    "jpg",
    "jpeg",
    "webp",
    "tiff",
    "tif",
    "gif",
    "svg",
    "avif",
];

const MAX_TOTAL_SIZE =
    250 * 1024 * 1024;

const MAX_INPUT_FILES = 100;

function registerPDFHandlers(getMainWindow) {
    const authorisedFiles = new Set();
    const authorisedFolders = new Set();
    const generatedFiles = new Set();

    let processing = false;

    function validateSender(event) {
        const window = getMainWindow();

        if (
            !window ||
            window.isDestroyed() ||
            event.sender !== window.webContents ||
            event.senderFrame !== window.webContents.mainFrame
        ) {
            throw new Error(
                "Unauthorised PDF request."
            );
        }
    }

    function validateFilename(filename) {
        if (!filename) return;

        if (
            typeof filename !== "string" ||
            filename.length > 120 ||
            /[<>:"/\\|?*\x00-\x1f]/.test(filename) ||
            /[. ]$/.test(filename) ||
            /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(filename)
        ) {
            throw new Error(
                "Invalid output filename."
            );
        }
    }

    ipcMain.handle(
        "pdf:select-files",
        async (event, operation) => {
            validateSender(event);

            if (!Object.hasOwn(OPERATIONS, operation)) {
                throw new Error(
                    "Unsupported PDF operation."
                );
            }

            const images = operation === "images";

            const multiple =
                operation === "merge" ||
                operation === "images";

            const result = await dialog.showOpenDialog(
                getMainWindow(),
                {
                    properties: multiple
                        ? ["openFile", "multiSelections"]
                        : ["openFile"],

                    filters: [
                        {
                            name: images
                                ? "Images"
                                : "PDF documents",

                            extensions: images
                                ? IMAGE_EXTENSIONS
                                : ["pdf"],
                        },
                    ],
                }
            );

            if (result.canceled) return [];

            const files = [];

            for (const filePath of result.filePaths) {
                const resolved = await fs.realpath(filePath);
                const stats = await fs.stat(resolved);

                if (!stats.isFile()) continue;

                authorisedFiles.add(resolved);

                files.push({
                    path: resolved,
                    name: path.basename(resolved),
                    size: stats.size,
                });
            }

            return files;
        }
    );

    ipcMain.handle(
        "pdf:select-output",
        async (event) => {
            validateSender(event);

            const result = await dialog.showOpenDialog(
                getMainWindow(),
                {
                    properties: [
                        "openDirectory",
                        "createDirectory",
                    ],
                }
            );

            if (result.canceled) return null;

            const folder = await fs.realpath(
                result.filePaths[0]
            );

            authorisedFolders.add(folder);

            return folder;
        }
    );

    ipcMain.handle(
        "pdf:execute",
        async (event, request) => {
            validateSender(event);

            if (processing) {
                throw new Error(
                    "A PDF operation is already running."
                );
            }

            const {
                operation,
                inputPaths,
                outputFolder,
                settings = {},
            } = request;

            if (!Object.hasOwn(OPERATIONS, operation)) {
                throw new Error(
                    "Unsupported PDF operation."
                );
            }

            if (
                !Array.isArray(inputPaths) ||
                inputPaths.length === 0 ||
                inputPaths.length > MAX_INPUT_FILES
            ) {
                throw new Error(
                    "Invalid number of input files."
                );
            }

            if (
                ["split", "rotate"].includes(operation) &&
                inputPaths.length !== 1
            ) {
                throw new Error(
                    "Select exactly one PDF document."
                );
            }

            validateFilename(settings.filename);

            processing = true;

            try {
                const folder = await fs.realpath(
                    outputFolder
                );

                if (!authorisedFolders.has(folder)) {
                    throw new Error(
                        "Output folder has not been authorised."
                    );
                }

                let totalSize = 0;

                const validatedPaths = [];

                for (const inputPath of inputPaths) {
                    const resolved = await fs.realpath(
                        inputPath
                    );

                    if (!authorisedFiles.has(resolved)) {
                        throw new Error(
                            "Input file has not been authorised."
                        );
                    }

                    const extension = path
                        .extname(resolved)
                        .slice(1)
                        .toLowerCase();

                    const supported =
                        operation === "images"
                            ? IMAGE_EXTENSIONS
                            : ["pdf"];

                    if (!supported.includes(extension)) {
                        throw new Error(
                            "Unsupported input file."
                        );
                    }

                    const stats = await fs.stat(resolved);

                    if (!stats.isFile()) {
                        throw new Error(
                            "Invalid input file."
                        );
                    }

                    totalSize += stats.size;

                    if (totalSize > MAX_TOTAL_SIZE) {
                        throw new Error(
                            "Selected files exceed the 250 MB limit."
                        );
                    }

                    validatedPaths.push(resolved);
                }

                const outputs = await OPERATIONS[operation]({
                    inputPaths: validatedPaths,

                    outputFolder: folder,

                    settings,

                    onProgress: (progress) => {
                        if (!event.sender.isDestroyed()) {
                            event.sender.send(
                                "pdf:progress",
                                progress
                            );
                        }
                    },
                });

                for (const output of outputs) {
                    generatedFiles.add(
                        path.resolve(output.path)
                    );
                }

                return outputs;

            } finally {
                processing = false;
            }
        }
    );

    ipcMain.handle(
        "pdf:open-file",
        async (event, filePath) => {
            validateSender(event);

            const resolved = path.resolve(filePath);

            if (!generatedFiles.has(resolved)) {
                throw new Error(
                    "File has not been authorised."
                );
            }

            const error = await shell.openPath(resolved);

            if (error) {
                throw new Error(error);
            }
        }
    );

    ipcMain.handle(
        "pdf:show-in-folder",
        (event, filePath) => {
            validateSender(event);

            const resolved = path.resolve(filePath);

            if (!generatedFiles.has(resolved)) {
                throw new Error(
                    "File has not been authorised."
                );
            }

            shell.showItemInFolder(resolved);
        }
    );
}

module.exports = {
    registerPDFHandlers,
};