// electron/pdf/pdfUtils.cjs

const { getPageRange } = require("../utils/pageRange.cjs");
const fs = require("node:fs/promises");
const path = require("node:path");
const { PDFDocument } = require("pdf-lib");
const { withReservedOutput } = require("../utils/outputPath.cjs");

async function loadPDF(filePath) {
    const bytes = await fs.readFile(filePath);

    const pdf = await PDFDocument.load(bytes, { updateMetadata: false, throwOnInvalidObject: true });
    require("./signatureProtection.cjs").assertSafeRewrite(pdf, undefined, { bytes });
    return pdf;
}

function getPageIndices(pageCount, settings = {}) {
    const { first, last } = getPageRange(settings, pageCount);
    return Array.from({ length: last - first + 1 }, (_, index) => first - 1 + index);
}

async function savePDF({
    pdf,
    outputFolder,
    filename,
}) {
    return withReservedOutput(path.join(outputFolder, `${filename}.pdf`), outputFolder, "pdf", async (outputPath) => {
        const bytes = await pdf.save();

        await fs.writeFile(outputPath, bytes);

        return {
            path: outputPath,
            name: path.basename(outputPath),
            size: bytes.length,
            pageCount: pdf.getPageCount(),
        };
        
    });
}

async function removeOutputs(files) {
    await Promise.allSettled(
        files.map((file) => fs.unlink(file.path))
    );
}

module.exports = {
    loadPDF,
    getPageIndices,
    savePDF,
    removeOutputs,
};