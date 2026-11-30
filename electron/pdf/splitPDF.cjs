// electron/pdf/splitPDF.cjs

const path = require("node:path");

const {
    PDFDocument,
} = require("pdf-lib");

const {
    loadPDF,
    getPageIndices,
    savePDF,
    removeOutputs,
} = require("./pdfUtils.cjs");

async function splitPDF({
    inputPaths,
    outputFolder,
    settings = {},
    onProgress = () => {},
}) {
    const inputPath = inputPaths[0];

    const source = await loadPDF(inputPath);

    const indices = getPageIndices(
        source.getPageCount(),
        settings
    );

    if (indices.length > 500) {
        throw new Error(
            "Select no more than 500 pages per operation."
        );
    }

    const filename =
        settings.filename ||
        path.parse(inputPath).name;

    const padding = Math.max(
        3,
        String(source.getPageCount()).length
    );

    const outputs = [];

    try {
        for (let index = 0; index < indices.length; index++) {
            const pageIndex = indices[index];

            const document = await PDFDocument.create();

            const [page] = await document.copyPages(
                source,
                [pageIndex]
            );

            document.addPage(page);

            const pageNumber = String(
                pageIndex + 1
            ).padStart(padding, "0");

            const result = await savePDF({
                pdf: document,
                outputFolder,
                filename: `${filename}-page-${pageNumber}`,
            });

            outputs.push(result);

            onProgress(
                Math.round(
                    ((index + 1) / indices.length) * 99
                )
            );
        }

        return outputs;
    } catch (error) {
        await removeOutputs(outputs);

        throw error;
    }
}

module.exports = {
    splitPDF,
};