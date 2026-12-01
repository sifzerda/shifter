const { test } = require('node:test');
const assert = require('node:assert/strict');
const { validateSigningRequest } = require('../electron/pdf/editor/digitalSigning.cjs');
const { addCertification } = require('../electron/pdf/editor/certification.cjs');

test('certification accepts only numeric permission levels and defaults to approval', () => {
    for (const certification of [0, 1, 2, 3]) assert.equal(validateSigningRequest({ password: '', certification }).certification, certification);
    for (const certification of [-1, 4, '2', 1.5, true]) assert.throws(() => validateSigningRequest({ password: '', certification }));
});

// Lightweight fixture exercises the actual placeholder mutation without dependencies.
function fixture() {
    class PDFRef { toString() { return '10 0 R'; } }
    class PDFDict extends Map {}
    class PDFInvalidObject {
        constructor(bytes) { this.bytes = bytes; }
        static of(bytes) { return new this(bytes); }
        sizeInBytes() { return this.bytes.length; }
        copyBytesInto(buffer, offset) { this.bytes.copy(buffer, offset); }
    }
    const types = { PDFName: { of: value => value }, PDFDict, PDFRef, PDFInvalidObject };
    const ref = new PDFRef();
    const bytes = Buffer.from('<< /Type /Sig /Contents <0000> /ByteRange [0 /********** /********** /**********] >>');
    let placeholder = PDFInvalidObject.of(bytes);
    const pdf = { catalog: new Map(), context: {
        enumerateIndirectObjects: () => [['11 0 R', new PDFDict([['FT', '/Sig'], ['V', ref]])]],
        lookup: () => placeholder,
        assign: (key, value) => { assert.equal(key, ref); placeholder = value; },
        obj: value => value,
    } };
    return { pdf, types, ref, bytes, getPlaceholder: () => placeholder.bytes };
}

test('DocMDP attaches all three permission levels to the new signature before signing', () => {
    for (const permission of [1, 2, 3]) {
        const f = fixture();
        addCertification(f.pdf, new Set(), permission, f.types);
        const result = f.getPlaceholder().toString();
        assert.match(result, new RegExp(`/TransformMethod /DocMDP .* /P ${permission} /V /1\\.2`));
        assert.ok(result.endsWith(f.bytes.subarray(2).toString()));
        assert.equal(f.pdf.catalog.get('Perms').DocMDP, f.ref);
    }
});

test('certification rejects existing permissions and pre-existing signature references', () => {
    const f = fixture();
    assert.throws(() => addCertification(f.pdf, new Set(['10 0 R']), 2, f.types), /reference/);
    f.pdf.catalog.set('Perms', {});
    assert.throws(() => addCertification(f.pdf, new Set(), 2, f.types), /permissions/);
    assert.deepEqual(f.getPlaceholder(), f.bytes);
});

const runtimeAvailable = ['pdf-lib', '@signpdf/placeholder-pdf-lib', '@signpdf/signpdf', '@signpdf/signer-p12', 'node-forge'].every(name => {
    try { require.resolve(name); return true; } catch { return false; }
});

test('real signing stack produces a parseable PDF with DocMDP and a populated ByteRange', { skip: !runtimeAvailable }, async () => {
    const { PDFDocument, PDFName, PDFDict, PDFArray, PDFNumber } = require('pdf-lib');
    const forge = require('node-forge');
    const { signPDF } = require('../electron/pdf/editor/digitalSigning.cjs');
    const keys = forge.pki.rsa.generateKeyPair({ bits: 2048 });
    const cert = forge.pki.createCertificate();
    cert.publicKey = keys.publicKey;
    cert.serialNumber = '01';
    cert.validity.notBefore = new Date(Date.now() - 60000);
    cert.validity.notAfter = new Date(Date.now() + 86400000);
    cert.setSubject([{ name: 'commonName', value: 'Shifter integration test' }]);
    cert.setIssuer(cert.subject.attributes);
    cert.sign(keys.privateKey, forge.md.sha256.create());
    const p12 = forge.pkcs12.toPkcs12Asn1(keys.privateKey, [cert], 'test', { algorithm: '3des' });
    const certificate = Buffer.from(forge.asn1.toDer(p12).getBytes(), 'binary');
    const source = await PDFDocument.create();
    source.addPage();
    const bytes = Buffer.from(await source.save());
    for (const certification of [1, 2, 3]) {
        const signed = await signPDF(bytes, certificate, { password: 'test', certification });
        const parsed = await PDFDocument.load(signed);
        const perms = parsed.catalog.lookup(PDFName.of('Perms'), PDFDict);
        const signature = perms.lookup(PDFName.of('DocMDP'), PDFDict);
        const reference = signature.lookup(PDFName.of('Reference'), PDFArray).lookup(0, PDFDict);
        assert.equal(reference.get(PDFName.of('TransformMethod')).toString(), '/DocMDP');
        assert.equal(reference.lookup(PDFName.of('TransformParams'), PDFDict).lookup(PDFName.of('P'), PDFNumber).asNumber(), certification);
        const range = signature.lookup(PDFName.of('ByteRange'), PDFArray);
        const values = Array.from({ length: range.size() }, (_, i) => range.lookup(i, PDFNumber).asNumber());
        assert.equal(values.length, 4);
        assert.equal(values[0], 0);
        assert.ok(values[1] > 0 && values[2] > values[1]);
        assert.equal(values[2] + values[3], signed.length);
    }
    const visible = await signPDF(bytes, certificate, { password: 'test', certification: 2,
        appearance: { page: 1, corner: 'bottom-right', label: 'Test label' } });
    const parsedVisible = await PDFDocument.load(visible);
    const widget = parsedVisible.context.enumerateIndirectObjects().map(([, value]) => value).find(value =>
        value instanceof PDFDict && value.get(PDFName.of('FT'))?.toString() === '/Sig');
    assert.ok(widget);
    const rect = widget.lookup(PDFName.of('Rect'), PDFArray);
    assert.ok(rect.lookup(2, PDFNumber).asNumber() > rect.lookup(0, PDFNumber).asNumber());
    const stream = widget.lookup(PDFName.of('AP'), PDFDict).lookup(PDFName.of('N'));
    assert.ok(stream.getContentsSize() > 0);

});
