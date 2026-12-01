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
