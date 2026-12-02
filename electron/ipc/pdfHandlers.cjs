// electron/ipc/pdfHandlers.cjs

const {
    IMAGE_EXTENSIONS, createHandlerRegistrar, requireAuthorized,
    registerOutputHandlers, pickFiles, pickFolder, describeFile, progressReporter,
} = require("./ipcHelpers.cjs");

const { createJob } = require("../utils/cancellation.cjs");
const fs = require("node:fs/promises");
const path = require("node:path");

const OPERATIONS = {
    ocr: (request) => require("../pdf/ocrPDF.cjs").ocrPDF(request),
    headerFooter: (request) => require("../pdf/headerFooterPDF.cjs").headerFooterPDF(request),
    crop: (request) => require("../pdf/cropPDF.cjs").cropPDF(request),
    compress: (request) => require("../pdf/compressPDF.cjs").compressPDF(request),
    merge: (request) => require("../pdf/mergePDF.cjs").mergePDF(request),
    split: (request) => require("../pdf/splitPDF.cjs").splitPDF(request),
    rotate: (request) => require("../pdf/rotatePDF.cjs").rotatePDF(request),
    images: (request) => require("../pdf/combineImages.cjs").combineImages(request),
};

const MAX_TOTAL_SIZE =
    250 * 1024 * 1024;

const MAX_INPUT_FILES = 100;

function registerPDFHandlers(getMainWindow) {
    const authorisedFiles = new Set();
    const authorisedFolders = new Set();
    const generatedFiles = new Set();

    let processing = false;
    let activeOCR = null;

    const handle = createHandlerRegistrar(getMainWindow);

    handle("pdf:cancel-ocr", () => activeOCR?.cancel() ?? false);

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

    handle(
        "pdf:select-files",
        async (event, operation) => {

            if (!Object.hasOwn(OPERATIONS, operation)) {
                throw new Error(
                    "Unsupported PDF operation."
                );
            }

            const images = operation === "images";

            const multiple =
                operation === "merge" ||
                operation === "images";

            const paths = await pickFiles(getMainWindow(), {
                multiple,
                name: images ? "Images" : "PDF documents",
                extensions: images ? IMAGE_EXTENSIONS : ["pdf"],
            });
            const files = [];
            for (const filePath of paths) {
                const file = await describeFile(await fs.realpath(filePath));
                if (!file) continue;
                authorisedFiles.add(file.path);
                files.push(file);
            }

            return files;
        }
    );

    handle(
        "pdf:select-output",
        async (event) => {

            const selected = await pickFolder(getMainWindow());
            if (!selected) return null;
            const folder = await fs.realpath(selected);

            authorisedFolders.add(folder);

            return folder;
        }
    );

    handle(
        "pdf:execute",
        async (event, request) => {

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
                ["split", "rotate", "compress", "crop", "headerFooter", "ocr"].includes(operation) &&
                inputPaths.length !== 1
            ) {
                throw new Error(
                    "Select exactly one PDF document."
                );
            }

            validateFilename(settings.filename);

            processing = true;
            activeOCR = operation === "ocr" ? createJob() : null;

            try {
                const folder = await fs.realpath(
                    outputFolder
                );

                requireAuthorized(authorisedFolders, folder, "Output folder has not been authorised.");

                let totalSize = 0;

                const validatedPaths = [];

                for (const inputPath of inputPaths) {
                    const resolved = await fs.realpath(
                        inputPath
                    );

                    requireAuthorized(authorisedFiles, resolved, "Input file has not been authorised.");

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

                const work = () => OPERATIONS[operation]({
                    inputPaths: validatedPaths,

                    outputFolder: folder,

                    settings,

                    onProgress: progressReporter(event, "pdf:progress"),
                });

                const outputs = await (activeOCR ? activeOCR.run(work) : work());

                for (const output of outputs) {
                    generatedFiles.add(
                        path.resolve(output.path)
                    );
                }

                return outputs;

            } catch (error) {
                if (activeOCR?.cancelled && error.message === "Conversion cancelled.") return { cancelled: true };
                throw error;
            } finally {
                activeOCR = null;
                processing = false;
            }
        }
    );

    registerOutputHandlers(handle, generatedFiles, "pdf:open-file",
        "pdf:show-in-folder", "File has not been authorised.");
}

module.exports = {
    registerPDFHandlers,
};