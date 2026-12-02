const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { clamp, clampInteger, positive, parseFrameRate } = require('../electron/utils/numbers.cjs');
const { getTrimRange } = require('../electron/utils/mediaSettings.cjs');
const { getPageRange } = require('../electron/utils/pageRange.cjs');
const { encodeImage, PDF_IMAGE_FORMATS } = require('../electron/utils/imageEncoders.cjs');
const { withReservedOutput } = require('../electron/utils/outputPath.cjs');

test('numeric helpers preserve fractional and rounded settings', () => {
    assert.equal(clamp('2.7', 1, 10, 5), 2.7);
    assert.equal(clampInteger('2.7', 1, 10, 5), 3);
    assert.equal(clamp('bad', 1, 10, 5), 5);
    assert.equal(clampInteger(Infinity, 1, 10, 5), 5);
    assert.equal(clampInteger(99, 1, 10, 5), 10);
});

test('media trimming handles defaults, bounds and invalid ranges', () => {
    assert.deepEqual(getTrimRange({}, 60), { start: 0, length: 60 });
    assert.deepEqual(getTrimRange({ trimStart: '10', trimEnd: '80' }, 60), { start: 10, length: 50 });
    assert.deepEqual(getTrimRange({ trimStart: 5, trimEnd: '' }, 0), { start: 5, length: 0 });
    assert.throws(() => getTrimRange({ trimEnd: 'bad' }, 0), /finite number/);
    assert.throws(() => getTrimRange({ trimStart: 20, trimEnd: 10 }, 60), /Trim end/);
});

test('PDF page ranges retain one-based boundaries', () => {
    assert.deepEqual(getPageRange({}, 5), { first: 1, last: 5 });
    assert.deepEqual(getPageRange({ firstPage: '2', lastPage: '4' }, 5), { first: 2, last: 4 });
    for (const firstPage of [0, 6, 1.5, 'bad']) assert.throws(() => getPageRange({ firstPage }, 5), /Page must/);
    assert.throws(() => getPageRange({ firstPage: 4, lastPage: 2 }, 5), /Last page/);
});

test('shared encoder retains each conversion profile (mocked Sharp)', () => {
    const calls = [];
    const image = Object.fromEntries(['jpeg', 'png', 'webp', 'avif', 'gif', 'tiff'].map(format => [format, options => { calls.push([format, options]); return image; }]));
    const settings = { quality: 82, compressionLevel: 3, lossless: true, effort: 4 };
    for (const format of ['jpg', 'png', 'webp', 'avif', 'gif', 'tiff']) assert.equal(encodeImage(image, format, settings), image);
    assert.deepEqual(calls, [['jpeg', { quality: 82, mozjpeg: true }], ['png', { compressionLevel: 3 }], ['webp', { quality: 82, lossless: true, effort: 4 }], ['avif', { quality: 82, lossless: true, effort: 4 }], ['gif', { effort: 5 }], ['tiff', { compression: 'lzw' }]]);
    calls.length = 0;
    encodeImage(image, 'webp', { quality: 90 });
    encodeImage(image, 'png', { quality: 90 });
    assert.deepEqual(calls, [['webp', { quality: 90 }], ['png', { compressionLevel: 6 }]]);
    assert.deepEqual([...PDF_IMAGE_FORMATS], ['png', 'jpg', 'webp', 'tiff']);
    assert.throws(() => encodeImage(image, 'constructor'), /Unsupported/);
});

test('reserved outputs avoid overwrites and roll back failures', async () => {
    const folder = await fs.mkdtemp(path.join(os.tmpdir(), 'shifter-test-'));
    try {
        const original = path.join(folder, 'sample.png');
        await fs.writeFile(original, 'original');
        const result = await withReservedOutput('sample.jpg', folder, 'png', async file => {
            await fs.writeFile(file, 'converted');
            return file;
        });
        assert.equal(path.basename(result), 'sample (1).png');
        assert.equal(await fs.readFile(original, 'utf8'), 'original');
        assert.equal(await fs.readFile(result, 'utf8'), 'converted');
        await assert.rejects(withReservedOutput('sample.jpg', folder, 'png', async file => {
            await fs.writeFile(file, 'partial');
            throw new Error('conversion failed');
        }), /conversion failed/);
        assert.deepEqual((await fs.readdir(folder)).sort(), ['sample (1).png', 'sample.png']);
    } finally {
        await fs.rm(folder, { recursive: true, force: true });
    }
});


test('shared media numbers reject missing and invalid metadata without rounding frame rates', () => {
    for (const value of [null, undefined, '', 'N/A', 0, -1, Infinity, NaN]) assert.equal(positive(value), null);
    assert.equal(positive('44100'), 44100);
    assert.equal(parseFrameRate('30000/1001'), 30000 / 1001);
    assert.equal(parseFrameRate('25'), 25);
    for (const value of ['0/0', '1/0', 'N/A', '-25', '', undefined]) assert.equal(parseFrameRate(value), null);
});
