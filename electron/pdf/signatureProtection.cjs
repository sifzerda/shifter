// Conservative detection, not cryptographic verification.
function inspectSignatures(pdf, lib = require('pdf-lib')) {
    const result = { signed: false, permissions: false, emptySignatureField: false, xfa: false };
    const key = name => lib.PDFName.of(name);
    result.permissions = pdf.catalog.has(key('Perms'));
    const pending = [pdf.catalog, ...pdf.context.enumerateIndirectObjects().map(([, value]) => value)];
    const seen = new Set();
    while (pending.length) {
        const value = pending.pop();
        if (!value || seen.has(value)) continue;
        seen.add(value);
        if (value instanceof lib.PDFDict) {
            const type = value.get(key('Type'))?.toString();
            if (value.has(key('ByteRange')) || type === '/Sig' || type === '/DocTimeStamp') result.signed = true;
            if (value.has(key('DocMDP'))) result.permissions = true;
            if (value.has(key('XFA'))) result.xfa = true;
            if (value.get(key('FT'))?.toString() === '/Sig') {
                const fieldValue = value.get(key('V'));
                if (fieldValue && fieldValue.toString() !== 'null') result.signed = true;
                else result.emptySignatureField = true;
            }
            for (const [, child] of value.entries()) pending.push(child);
        } else if (value instanceof lib.PDFArray) {
            for (let i = 0; i < value.size(); i++) pending.push(value.get(i));
        } else if (lib.PDFStream && value instanceof lib.PDFStream) pending.push(value.dict);
    }
    return result;
}

function assertSafeRewrite(pdf, lib, { rejectXFA = false, rejectEmptyFields = false, bytes } = {}) {
    const status = inspectSignatures(pdf, lib);
    // Historical incremental revisions may no longer be represented by parsed objects.
    const historicalMarker = bytes && Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength).includes('/ByteRange');
    if (status.signed || status.permissions || historicalMarker) throw new Error('This PDF may contain a digital signature or certification permissions. Shifter cannot rewrite it without risking invalidation. Use the original PDF in a compatible PDF reader.');
    if (rejectXFA && status.xfa) throw new Error('XFA forms are not supported.');
    if (rejectEmptyFields && status.emptySignatureField) throw new Error('Existing signature fields are not supported by this signing tool.');
    return status;
}

async function assertSafePDFBytes(bytes) {
    const lib = require('pdf-lib');
    const pdf = await lib.PDFDocument.load(bytes, { updateMetadata: false, throwOnInvalidObject: true });
    return assertSafeRewrite(pdf, lib, { bytes });
}

module.exports = { inspectSignatures, assertSafeRewrite, assertSafePDFBytes };
