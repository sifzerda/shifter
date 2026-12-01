const fs = require('node:fs/promises');
const path = require('node:path');
const { getPageRange } = require('../utils/pageRange.cjs');
const { withReservedOutput } = require('../utils/outputPath.cjs');
const { assertSafeRewrite } = require('./signatureProtection.cjs');

function cropBox(box, media, rotation, settings = {}) {
    const margins = ['Top', 'Right', 'Bottom', 'Left'].map(side => {
        const raw = settings[`crop${side}`] ?? 0;
        const value = typeof raw === 'number' || typeof raw === 'string' ? Number(raw) : NaN;
        if (!Number.isFinite(value) || value < 0) throw new Error('Crop margins must be nonnegative numbers.');
        return value;
    });
    const angle = ((rotation % 360) + 360) % 360;
    if (![0, 90, 180, 270].includes(angle)) throw new Error('Unsupported page rotation.');
    // Map displayed top/right/bottom/left to unrotated top/right/bottom/left.
    const [top, right, bottom, left] = margins.map((_, i) => margins[(i + angle / 90) % 4]);
    const x = Math.max(box.x, media.x) + left;
    const y = Math.max(box.y, media.y) + bottom;
    const width = Math.min(box.x + box.width, media.x + media.width) - right - x;
    const height = Math.min(box.y + box.height, media.y + media.height) - top - y;
    if (![x, y, width, height].every(Number.isFinite) || width < 1 || height < 1) {
        throw new Error('Crop margins leave no usable page area.');
    }
    return { x, y, width, height };
}

async function cropPDF({ inputPaths, outputFolder, settings = {}, onProgress = () => {} }) {
    if (inputPaths.length !== 1) throw new Error('Select exactly one PDF document.');
    const input = inputPaths[0];
    const bytes = await fs.readFile(input);
    const lib = require('pdf-lib');
    const pdf = await lib.PDFDocument.load(bytes, { updateMetadata: false, throwOnInvalidObject: true });
    assertSafeRewrite(pdf, lib, { bytes, rejectXFA: true });
    const pages = pdf.getPages();
    const { first, last } = getPageRange(settings, pages.length);
    for (let index = first - 1; index < last; index++) {
        const page = pages[index];
        const unit = page.node.lookupMaybe(lib.PDFName.of('UserUnit'), lib.PDFNumber)?.asNumber() ?? 1;
        if (!Number.isFinite(unit) || unit <= 0) throw new Error('Invalid PDF page unit.');
        const scaled = Object.fromEntries(['Top', 'Right', 'Bottom', 'Left'].map(side => {
            const key = `crop${side}`;
            const raw = settings[key] ?? 0;
            return [key, typeof raw === 'string' || typeof raw === 'number' ? Number(raw) / unit : NaN];
        }));
        const { x, y, width, height } = cropBox(page.getCropBox(), page.getMediaBox(), page.getRotation().angle, scaled);
        page.setCropBox(x, y, width, height);
        onProgress(10 + 70 * (index - first + 2) / (last - first + 1));
    }
    const result = await pdf.save({ updateFieldAppearances: false, addDefaultPage: false });
    const filename = settings.filename || `${path.parse(input).name}-cropped`;
    return [await withReservedOutput(path.join(outputFolder, `${filename}.pdf`), outputFolder, 'pdf', async output => {
        await fs.writeFile(output, result);
        return { path: output, name: path.basename(output), size: result.length, pageCount: pages.length };
    })];
}

module.exports = { cropBox, cropPDF };
