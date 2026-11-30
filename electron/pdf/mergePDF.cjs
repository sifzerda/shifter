// electron/pdf/mergePDF.cjs

const { PDFDocument } = require("pdf-lib");

const {
    loadPDF,
    savePDF,
} = require("./pdfUtils.cjs");

async function mergePDF({
    inputPaths,
    outputFolder,
    settings = {},
    onProgress = () => {},
}) {
    if (inputPaths.length < 2) {
        throw new Error(
            "Select at least two PDF documents."
        );
    }

    const merged = await PDFDocument.create();

    for (let index = 0; index < inputPaths.length; index++) {
        const source = await loadPDF(
            inputPaths[index]
        );

        const pages = await merged.copyPages(
            source,
            source.getPageIndices()
        );

        for (const page of pages) {
            merged.addPage(page);
        }

        onProgress(
            Math.round(
                ((index + 1) / inputPaths.length) * 90
            )
        );
    }

    merged.setCreator("Shifter");

    const result = await savePDF({
        pdf: merged,
        outputFolder,
        filename: settings.filename || "merged-document",
    });

    return [result];
}

module.exports = {
    mergePDF,
};