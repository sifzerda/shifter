const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { compressPDF, chooseSmaller } = require('../electron/pdf/compressPDF.cjs');

test('compression never selects a larger output', () => {
    const original = Buffer.alloc(10);
    assert.equal(chooseSmaller(original, Buffer.alloc(11)), original);
    assert.equal(chooseSmaller(original, Buffer.alloc(10)), original);
    const smaller = Buffer.alloc(9);
    assert.equal(chooseSmaller(original, smaller), smaller);
});

let lib;
try { lib = require('pdf-lib'); } catch (error) { if (error.code !== 'MODULE_NOT_FOUND') throw error; }
test('real PDF compression retains pages and form values, refuses signed PDFs', { skip: !lib }, async () => {
    const folder = await fs.mkdtemp(path.join(os.tmpdir(), 'shifter-compress-'));
    try {
        const pdf = await lib.PDFDocument.create();
        const page = pdf.addPage();
        const field = pdf.getForm().createTextField('name');
        field.addToPage(page); field.setText('Example');
        const original = await pdf.save({ useObjectStreams: false });
        const input = path.join(folder, 'input.pdf');
        await fs.writeFile(input, original);
        const [result] = await compressPDF({ inputPaths: [input], outputFolder: folder });
        assert.ok(result.size <= original.length);
        assert.equal(result.originalSize, original.length);
        const restored = await lib.PDFDocument.load(await fs.readFile(result.path));
        assert.equal(restored.getPageCount(), 1);
        assert.equal(restored.getForm().getTextField('name').getText(), 'Example');
        assert.deepEqual(await fs.readFile(input), Buffer.from(original));
        pdf.catalog.set(lib.PDFName.of('Perms'), pdf.context.obj({}));
        await fs.writeFile(input, await pdf.save());
        await assert.rejects(compressPDF({ inputPaths: [input], outputFolder: folder }), /signature|certification/);
    } finally { await fs.rm(folder, { recursive: true, force: true }); }
});
