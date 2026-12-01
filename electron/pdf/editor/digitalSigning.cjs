const fs = require('node:fs/promises');
const path = require('node:path');
const { validateAppearance, getAppearancePlacement, addVisibleAppearance } = require('./signatureAppearance.cjs');

function validateSigningRequest(request) {
    if (typeof request?.password !== 'string' || request.password.length > 1024) {
        throw new Error('Invalid certificate password.');
    }
    const reason = request.reason ?? '';
    if (typeof reason !== 'string' || !/^[\x20-\x7e]{0,200}$/.test(reason)) {
        throw new Error('Use up to 200 printable ASCII characters for the signing reason.');
    }
    const certification = request.certification ?? 0;
    if (![0, 1, 2, 3].includes(certification)) throw new Error('Invalid signing mode.');
    const appearance = validateAppearance(request.appearance);
    return { password: request.password, reason, certification, ...(appearance ? { appearance } : {}) };
}

async function readLimited(filePath, limit) {
    const file = await fs.open(filePath, 'r');
    try {
        const stats = await file.stat();
        if (!stats.isFile() || !stats.size || stats.size > limit) throw new Error('Invalid file or file size exceeds the limit.');
        const data = Buffer.alloc(stats.size);
        const { bytesRead } = await file.read(data, 0, data.length, 0);
        if (bytesRead !== data.length || (await file.stat()).size !== stats.size) throw new Error('File changed while reading.');
        return data;
    } finally { await file.close(); }
}

async function writeNewFile(outputPath, bytes) {
    const file = await fs.open(outputPath, 'wx');
    try {
        await file.writeFile(bytes);
        await file.sync();
    } catch (error) {
        await file.close().catch(() => {});
        await fs.unlink(outputPath).catch(() => {});
        throw error;
    }
    await file.close();
    return { path: outputPath, name: path.basename(outputPath), size: bytes.length };
}

async function signPDF(pdfBytes, certificateBytes, request) {
    const { password, reason, certification, appearance } = validateSigningRequest(request);
    // Load on demand: missing optional signing dependencies must not prevent startup.
    const pdfLib = require('pdf-lib');
    const { PDFDocument } = pdfLib;
    const { addCertification } = require('./certification.cjs');
    const { pdflibAddPlaceholder } = require('@signpdf/placeholder-pdf-lib');
    const { P12Signer } = require('@signpdf/signer-p12');
    const { SignPdf } = require('@signpdf/signpdf');
    const pdf = await PDFDocument.load(pdfBytes, { updateMetadata: false, throwOnInvalidObject: true });
    require('../signatureProtection.cjs').assertSafeRewrite(pdf, pdfLib, { rejectXFA: true, rejectEmptyFields: true, bytes: pdfBytes });
    if (!pdf.getPageCount()) throw new Error('PDF has no pages.');
    const existingRefs = new Set(pdf.context.enumerateIndirectObjects().map(([ref]) => ref.toString()));
    const placement = appearance ? getAppearancePlacement(pdf, appearance) : null;
    const signingTime = new Date();
    pdflibAddPlaceholder({ pdfDoc: pdf, reason, name: '', location: '', contactInfo: '', signatureLength: 32768, signingTime,
        ...(placement ? { pdfPage: placement.page, widgetRect: placement.rect } : {}) });
    if (placement) await addVisibleAppearance(pdf, existingRefs, placement, appearance, reason, signingTime, pdfLib);
    if (certification) addCertification(pdf, existingRefs, certification, pdfLib);
    const prepared = Buffer.from(await pdf.save({ useObjectStreams: false, updateFieldAppearances: false }));
    try {
        const signer = new P12Signer(certificateBytes, { passphrase: password });
        return await new SignPdf().sign(prepared, signer);
    } catch {
        throw new Error('Signing failed. Check the certificate, password and certificate compatibility.');
    }
}

module.exports = { validateSigningRequest, readLimited, writeNewFile, signPDF };
