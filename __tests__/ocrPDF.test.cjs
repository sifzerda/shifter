const test = require('node:test');
const assert = require('node:assert/strict');
const { validateOCR } = require('../electron/pdf/ocrPDF.cjs');

test('OCR accepts known languages, output formats and bounded DPI', () => {
    assert.deepEqual(validateOCR(), { language: 'eng', format: 'pdf', dpi: 300 });
    assert.deepEqual(validateOCR({ ocrLanguage: 'fra', ocrFormat: 'txt', ocrDpi: '150' }), { language: 'fra', format: 'txt', dpi: 150 });
    for (const settings of [{ ocrLanguage: '../eng' }, { ocrFormat: 'hocr' }, { ocrDpi: 600 }, { ocrDpi: NaN }]) {
        assert.throws(() => validateOCR(settings));
    }
});


test('OCR rejects oversized files before starting the native engine', async () => {
    const fs = require('node:fs/promises');
    const os = require('node:os');
    const path = require('node:path');
    const { ocrPDF } = require('../electron/pdf/ocrPDF.cjs');
    const folder = await fs.mkdtemp(path.join(os.tmpdir(), 'shifter-ocr-limit-'));
    try {
        const input = path.join(folder, 'large.pdf');
        await fs.writeFile(input, '');
        await fs.truncate(input, 100 * 1024 * 1024 + 1);
        await assert.rejects(ocrPDF({ inputPaths: [input], outputFolder: folder }), /OCR input exceeds 100 MB/);
        assert.deepEqual(await fs.readdir(folder), ['large.pdf']);
    } finally {
        await fs.rm(folder, { recursive: true, force: true });
    }
});
