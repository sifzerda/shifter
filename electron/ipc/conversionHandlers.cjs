// electron/ipc/conversionHandlers.cjs

const { ipcMain, shell } = require("electron");
const path = require("node:path");
const { convertAudio } = require("../converters/audioConverter.cjs");
const { convertImage } = require("../converters/imageConverter.cjs");
const { convertVideo } = require("../converters/videoConverter.cjs");
const selectedFiles = new Set();
const selectedFolders = new Set();
const convertedFiles = new Set();

const { convertDocument } = require("../converters/documentConverter.cjs");
const { isPandocAvailable } = require("../utils/pandocPath.cjs");

const converters = {
    image: convertImage,
    audio: convertAudio,
    video: convertVideo,
    document: convertDocument,
};

function authorizeFiles(files) {
    for (const file of files) {
        selectedFiles.add(path.resolve(file));
    }
}

function authorizeFolder(folder) {
    selectedFolders.add(path.resolve(folder));
}

function registerConversionHandlers(getWindow) {
    function validateSender(event) {
        const win = getWindow();

        if (
            !win ||
            win.isDestroyed() ||
            event.sender !== win.webContents ||
            event.senderFrame !== win.webContents.mainFrame
        ) {
            throw new Error("Unauthorized IPC request.");
        }
    }

    ipcMain.handle("conversion:convert",
        async (event, request) => {
            validateSender(event);

            const {
                jobId,
                category,
                inputPath,
                outputFolder,
                outputFormat,
                settings,
            } = request;

            const converter = converters[category];

            if (
                !Object.hasOwn(converters, category) ||
                typeof converter !== "function"
            ) {
                throw new Error("This converter is not available yet.");
            }

            if (!selectedFiles.has(path.resolve(inputPath))) {
                throw new Error("Input file is not authorized.");
            }

            if (
                !selectedFolders.has(path.resolve(outputFolder))
            ) {
                throw new Error("Output folder is not authorized.");
            }

            const result = await converter({
                inputPath,
                outputFolder,
                outputFormat,
                settings,

                onProgress: (progress) => {
                    if (!event.sender.isDestroyed()) {
                        event.sender.send(
                            "conversion:progress",
                            {
                                jobId,
                                progress,
                            }
                        );
                    }
                },
            });

            if (result.outputPath) {
                convertedFiles.add(
                    path.resolve(result.outputPath)
                );
            }

            if (Array.isArray(result.outputFiles)) {
                for (const file of result.outputFiles) {
                    convertedFiles.add(
                        path.resolve(file.path)
                    );
                }
            }

            return result;
        }
    );

    ipcMain.handle("conversion:open-file",
        async (event, filePath) => {
            validateSender(event);

            if (!convertedFiles.has(path.resolve(filePath))) {
                throw new Error("Unauthorized file.");
            }

            const error = await shell.openPath(filePath);

            if (error) throw new Error(error);
        }
    );

    ipcMain.handle("conversion:show-in-folder",
        (event, filePath) => {
            validateSender(event);

            if (!convertedFiles.has(path.resolve(filePath))) {
                throw new Error("Unauthorized file.");
            }

            shell.showItemInFolder(filePath);
        }
    );

    ipcMain.handle(
        "conversion:document-engines",
        (event) => {
            validateSender(event);

            return {
                pandoc: {
                    available: isPandocAvailable(),
                },
            };
        }
    );

}

module.exports = {
    registerConversionHandlers,
    authorizeFiles,
    authorizeFolder,
};