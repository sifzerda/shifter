const { test } = require('node:test');
const assert = require('node:assert/strict');
const { inspectSignatures, assertSafeRewrite } = require('../electron/pdf/signatureProtection.cjs');
class Dict extends Map {}
class Arr extends Array { size() { return this.length; } get(i) { return this[i]; } }
const lib = { PDFDict: Dict, PDFArray: Arr, PDFName: { of: name => name } };
const fixture = (objects = [], catalog = new Dict()) => ({ catalog, context: { enumerateIndirectObjects: () => objects.map((object, i) => [i, object]) } });
test('signature detection distinguishes empty signature fields from signed fields and permissions', () => {
    const empty = fixture([new Dict([['FT', '/Sig']])]);
    assert.equal(inspectSignatures(empty, lib).emptySignatureField, true);
    assert.doesNotThrow(() => assertSafeRewrite(empty, lib));
    assert.throws(() => assertSafeRewrite(empty, lib, { rejectEmptyFields: true }), /signature fields/);
    for (const object of [new Dict([['FT', '/Sig'], ['V', '10 0 R']]), new Dict([['Type', '/Sig']]), new Dict([['Type', '/DocTimeStamp']]), new Dict([['nested', new Arr(new Dict([['ByteRange', 1]]))]])]) {
        assert.throws(() => assertSafeRewrite(fixture([object]), lib), /digital signature/);
    }
    assert.throws(() => assertSafeRewrite(fixture([], new Dict([['Perms', 1]])), lib), /certification/);
    assert.throws(() => assertSafeRewrite(fixture(), lib, { bytes: Buffer.from('previous /ByteRange revision') }), /digital signature/);
});
test('signature scan handles repeated and cyclic objects; XFA policy remains separate', () => {
    const nested = new Dict([['XFA', 1]]);
    nested.set('cycle', nested);
    const pdf = fixture([nested, nested]);
    assert.equal(inspectSignatures(pdf, lib).xfa, true);
    assert.doesNotThrow(() => assertSafeRewrite(pdf, lib));
    assert.throws(() => assertSafeRewrite(pdf, lib, { rejectXFA: true }), /XFA/);
});
let available = true;
try { require.resolve('pdf-lib'); } catch { available = false; }
test('real PDF rewrite guard blocks protected PDF quick tools and editor export', { skip: !available }, async () => {
    const fs = require('node:fs/promises');
    const os = require('node:os');
    const path = require('node:path');
    const { PDFDocument, PDFName } = require('pdf-lib');
    const { loadPDF } = require('../electron/pdf/pdfUtils.cjs');
    const { assertSafePDFBytes } = require('../electron/pdf/signatureProtection.cjs');
    const { exportPDF } = require('../electron/pdf/editor/exportPDF.cjs');
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'shifter-protection-'));
    try {
        const pdf = await PDFDocument.create(); pdf.addPage();
        await assertSafePDFBytes(await pdf.save());
        pdf.catalog.set(PDFName.of('Perms'), pdf.context.obj({ DocMDP: pdf.context.register(pdf.context.obj({ Type: 'Sig', ByteRange: [0, 1, 2, 3] })) }));
        const bytes = await pdf.save();
        const input = path.join(dir, 'protected.pdf'); await fs.writeFile(input, bytes);
        await assert.rejects(loadPDF(input), /digital signature/);
        await assert.rejects(assertSafePDFBytes(bytes), /digital signature/);
        const outputPath = path.join(dir, 'output.pdf');
        await assert.rejects(exportPDF({sourceBytes: bytes, outputPath, pages:[{id:'page', sourceIndex:0, rotation:0}]}), /digital signature/);
        assert.deepEqual(await fs.readdir(dir), ['protected.pdf']);
    } finally { await fs.rm(dir, { recursive: true, force: true }); }
});
