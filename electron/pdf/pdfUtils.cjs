// electron/pdf/pdfUtils.cjs

const fs = require("node:fs/promises");
const path = require("node:path");
const { PDFDocument } = require("pdf-lib");
const { reserveOutputPath } = require("../utils/outputPath.cjs");

async function loadPDF(filePath) {
    const bytes = await fs.readFile(filePath);

    return PDFDocument.load(bytes);
}

function getPageIndices(pageCount, settings = {}) {
    function parsePage(value, fallback) {
        if (value === "" || value == null) {
            return fallback;
        }

        const page = Number(value);

        if (
            !Number.isInteger(page) || page < 1 || page > pageCount
        ) {
            throw new Error(`Page must be between 1 and ${pageCount}.`);
        }

        return page;
    }

    const first = parsePage(settings.firstPage, 1);
    const last = parsePage(settings.lastPage, pageCount);

    if (last < first) {
        throw new Error("Last page cannot precede first page.");
    }

    return Array.from(
        { length: last - first + 1 },
        (_, index) => first - 1 + index
    );
}

async function savePDF({
    pdf,
    outputFolder,
    filename,
}) {
    const outputPath = await reserveOutputPath(path.join(outputFolder, `${filename}.pdf`), outputFolder, "pdf");

    try {
        const bytes = await pdf.save();

        await fs.writeFile(outputPath, bytes);

        return {
            path: outputPath,
            name: path.basename(outputPath),
            size: bytes.length,
            pageCount: pdf.getPageCount(),
        };
        
    } catch (error) {
        await fs.unlink(outputPath).catch(() => {});

        throw error;
    }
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