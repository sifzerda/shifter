// electron/ipc/conversionHandlers.cjs

const { createHandlerRegistrar, requireAuthorized, registerOutputHandlers, progressReporter } = require("./ipcHelpers.cjs");
const path = require("node:path");
const selectedFiles = new Set();
const selectedFolders = new Set();
const convertedFiles = new Set();

const { isPandocAvailable } = require("../utils/pandocPath.cjs");

const converters = {
    image: (request) => require("../converters/images/imageConverter.cjs").convertImage(request),
    audio: (request) => require("../converters/audio/audioConverter.cjs").convertAudio(request),
    video: (request) => require("../converters/video/videoConverter.cjs").convertVideo(request),
    document: (request) => require("../converters/documents/documentConverter.cjs").convertDocument(request),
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
    const handle = createHandlerRegistrar(getWindow);

    handle("conversion:convert",
        async (event, request) => {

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

            requireAuthorized(selectedFiles, inputPath, "Input file is not authorized.");
            requireAuthorized(selectedFolders, outputFolder, "Output folder is not authorized.");

            const result = await converter({
                inputPath,
                outputFolder,
                outputFormat,
                settings,

                onProgress: progressReporter(event, "conversion:progress", (progress) => ({ jobId, progress })),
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

    handle("conversion:inspect-file", async (_event, filePath) => {
        if (typeof filePath !== "string" || !path.isAbsolute(filePath)) throw new Error("Invalid file path.");
        const resolved = path.resolve(filePath);
        if (!selectedFiles.has(resolved) && !convertedFiles.has(resolved)) throw new Error("Unauthorized file.");
        return require("../utils/fileInformation.cjs").inspectFile(resolved);
    });

    registerOutputHandlers(handle, convertedFiles, "conversion:open-file",
        "conversion:show-in-folder", "Unauthorized file.");

    handle(
        "conversion:document-engines",
        (event) => {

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