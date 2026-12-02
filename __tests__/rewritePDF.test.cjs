const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { loadRewritePDF, saveRewritePDF } = require('../electron/pdf/rewritePDF.cjs');

test('shared rewrite rejects invalid input counts before loading dependencies', async () => {
    for (const value of [undefined, [], ['a', 'b']]) {
        await assert.rejects(loadRewritePDF(value), /exactly one/);
    }
});

test('shared rewrite output preserves bytes, metadata and existing output', async () => {
    const folder = await fs.mkdtemp(path.join(os.tmpdir(), 'shifter-rewrite-'));
    try {
        const input = path.join(folder, 'source.pdf');
        await fs.writeFile(input, 'original');
        const options = { input, outputFolder: folder, settings: {}, suffix: 'cropped', bytes: Buffer.from('result'), pageCount: 2, metadata: { originalSize: 8 } };
        const [first] = await saveRewritePDF(options);
        const [second] = await saveRewritePDF(options);
        assert.equal(first.name, 'source-cropped.pdf');
        assert.equal(second.name, 'source-cropped (1).pdf');
        assert.equal(first.originalSize, 8);
        assert.equal(first.pageCount, 2);
        assert.equal(first.size, 6);
        assert.equal(await fs.readFile(first.path, 'utf8'), 'result');
        assert.equal(await fs.readFile(input, 'utf8'), 'original');
    } finally { await fs.rm(folder, { recursive: true, force: true }); }
});
