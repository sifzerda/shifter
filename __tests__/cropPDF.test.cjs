const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { cropBox, cropPDF } = require('../electron/pdf/cropPDF.cjs');

test('crop geometry honors existing boxes, displayed rotation and invalid margins', () => {
    const media = { x: 10, y: 20, width: 200, height: 300 };
    const box = { x: 20, y: 30, width: 180, height: 280 };
    const settings = { cropTop: 10, cropRight: 20, cropBottom: 30, cropLeft: 40 };
    assert.deepEqual(cropBox(box, media, 0, settings), { x: 60, y: 60, width: 120, height: 240 });
    assert.deepEqual(cropBox(box, media, 90, settings), { x: 30, y: 70, width: 140, height: 220 });
    assert.deepEqual(cropBox(box, media, 180, settings), { x: 40, y: 40, width: 120, height: 240 });
    assert.deepEqual(cropBox(box, media, 270, settings), { x: 50, y: 50, width: 140, height: 220 });
    assert.deepEqual(cropBox({ x: 0, y: 0, width: 300, height: 400 }, media, 0), media);
    for (const cropTop of [-1, 'bad', Infinity, 280, true]) {
        assert.throws(() => cropBox(box, media, 0, { cropTop }), /margin/i);
    }
});
let lib;
try { lib = require('pdf-lib'); } catch (error) { if (error.code !== 'MODULE_NOT_FOUND') throw error; }
test('real PDF crop retains source, page range, rotation and form values', { skip: !lib }, async () => {
    const folder = await fs.mkdtemp(path.join(os.tmpdir(), 'shifter-crop-'));
    try {
        const pdf = await lib.PDFDocument.create();
        const first = pdf.addPage([200, 300]);
        const second = pdf.addPage([200, 300]);
        second.setRotation(lib.degrees(90));
        const field = pdf.getForm().createTextField('name');
        field.addToPage(first, { x: 20, y: 20, width: 100, height: 20 });
        field.setText('Example');
        const original = Buffer.from(await pdf.save());
        const input = path.join(folder, 'source.pdf');
        await fs.writeFile(input, original);
        const [output] = await cropPDF({ inputPaths: [input], outputFolder: folder, settings: { firstPage: 2, cropTop: 10 } });
        const restored = await lib.PDFDocument.load(await fs.readFile(output.path));
        assert.deepEqual(restored.getPage(0).getCropBox(), { x: 0, y: 0, width: 200, height: 300 });
        assert.deepEqual(restored.getPage(1).getCropBox(), { x: 10, y: 0, width: 190, height: 300 });
        assert.equal(restored.getForm().getTextField('name').getText(), 'Example');
        assert.deepEqual(await fs.readFile(input), original);
        pdf.catalog.set(lib.PDFName.of('Perms'), pdf.context.obj({}));
        await fs.writeFile(input, await pdf.save());
        await assert.rejects(cropPDF({ inputPaths: [input], outputFolder: folder }), /signature|certification/);
    } finally { await fs.rm(folder, { recursive: true, force: true }); }
});
