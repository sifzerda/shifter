const fs = require('node:fs/promises');
const path = require('node:path');
const { withReservedOutput } = require('../utils/outputPath.cjs');
const { assertSafeRewrite } = require('./signatureProtection.cjs');

function chooseSmaller(original, candidate) {
    return candidate.length < original.length ? candidate : original;
}

async function compressPDF({ inputPaths, outputFolder, settings = {}, onProgress = () => {} }) {
    if (inputPaths.length !== 1) throw new Error('Select exactly one PDF document.');
    const input = inputPaths[0];
    const original = await fs.readFile(input);
    const { PDFDocument } = require('pdf-lib');
    const pdf = await PDFDocument.load(original, { updateMetadata: false, throwOnInvalidObject: true });
    assertSafeRewrite(pdf, undefined, { bytes: original, rejectXFA: true });
    onProgress(35);
    const candidate = await pdf.save({ useObjectStreams: true, updateFieldAppearances: false, addDefaultPage: false });
    const bytes = chooseSmaller(original, candidate);
    onProgress(85);
    const filename = settings.filename || `${path.parse(input).name}-compressed`;
    return [await withReservedOutput(path.join(outputFolder, `${filename}.pdf`), outputFolder, 'pdf', async output => {
        await fs.writeFile(output, bytes);
        return { path: output, name: path.basename(output), size: bytes.length,
            originalSize: original.length, pageCount: pdf.getPageCount() };
    })];
}

module.exports = { compressPDF, chooseSmaller };
