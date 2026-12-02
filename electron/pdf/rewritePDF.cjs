const fs = require("node:fs/promises");
const path = require("node:path");
const { withReservedOutput } = require("../utils/outputPath.cjs");
const { assertSafeRewrite } = require("./signatureProtection.cjs");

async function loadSafePDF(input, options = {}) {
    const bytes = await fs.readFile(input);
    const lib = require("pdf-lib");
    const pdf = await lib.PDFDocument.load(bytes, { updateMetadata: false, throwOnInvalidObject: true });
    assertSafeRewrite(pdf, lib, { ...options, bytes });
    return { input, bytes, lib, pdf };
}

async function loadRewritePDF(inputPaths) {
    if (!Array.isArray(inputPaths) || inputPaths.length !== 1) {
        throw new Error("Select exactly one PDF document.");
    }
    return loadSafePDF(inputPaths[0], { rejectXFA: true });
}

async function saveRewritePDF({ input, outputFolder, settings, suffix, bytes, pageCount, metadata = {} }) {
    const filename = settings.filename || `${path.parse(input).name}-${suffix}`;
    return [await withReservedOutput(path.join(outputFolder, `${filename}.pdf`), outputFolder, "pdf", async output => {
        await fs.writeFile(output, bytes);
        return { ...metadata, path: output, name: path.basename(output), size: bytes.length, pageCount };
    })];
}

module.exports = { loadSafePDF, loadRewritePDF, saveRewritePDF };
