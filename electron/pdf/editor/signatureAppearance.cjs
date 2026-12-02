const CORNERS = ['bottom-left', 'bottom-right', 'top-left', 'top-right'];

function validateAppearance(value) {
    if (value == null) return null;
    if (typeof value !== 'object' || Array.isArray(value) ||
        !Number.isInteger(value.page) || value.page < 1 || value.page > 500 ||
        !CORNERS.includes(value.corner) || typeof value.label !== 'string' ||
        !/^[\x20-\x7e]{0,80}$/.test(value.label)) {
        throw new Error('Invalid visible signature settings. Use a page number, corner and up to 80 ASCII label characters.');
    }
    return { page: value.page, corner: value.corner, label: value.label };
}

function getAppearancePlacement(pdf, appearance) {
    const page = pdf.getPages()[appearance.page - 1];
    if (!page) throw new Error('Signature page does not exist.');
    if (page.getRotation().angle % 360 !== 0) throw new Error('Visible signing currently requires an unrotated page.');
    const { x, y, width, height } = page.getCropBox();
    if (![x, y, width, height].every(Number.isFinite) || width < 204 || height < 114) {
        throw new Error('Page is too small for a visible signature.');
    }
    const w = Math.min(300, width - 24), h = 90;
    const left = x + (appearance.corner.endsWith('right') ? width - w - 12 : 12);
    const bottom = y + (appearance.corner.startsWith('top') ? height - h - 12 : 12);
    return { page, rect: [left, bottom, left + w, bottom + h], width: w, height: h };
}

async function addVisibleAppearance(pdf, existingRefs, placement, appearance, reason, date, lib) {
    const { PDFDict, PDFName, StandardFonts } = lib;
    const widgets = pdf.context.enumerateIndirectObjects().filter(([ref, object]) =>
        !existingRefs.has(ref.toString()) && object instanceof PDFDict &&
        object.get(PDFName.of('FT'))?.toString() === '/Sig');
    if (widgets.length !== 1) throw new Error('Could not identify the new signature widget.');
    const widget = widgets[0][1];
    const font = await pdf.embedFont(StandardFonts.Helvetica);
    const { width, height } = placement;
    const lines = ['Digitally signed', `Local signing time (UTC): ${date.toISOString().slice(0, 19).replace('T', ' ')}`];
    if (appearance.label) lines.push(`Display label: ${appearance.label}`);
    if (reason) lines.push(`Reason: ${reason}`);
    lines.push('Check certificate and signature in your PDF reader.');
    // Encode all user text as PDF hex strings; never interpolate it into operators.
    const fit = text => {
        const max = width - 16;
        if (font.widthOfTextAtSize(text, 9) <= max) return text;
        while (text.length && font.widthOfTextAtSize(text + '...', 9) > max) text = text.slice(0, -1);
        return text + '...';
    };
    const ops = ['q', `1 1 1 rg 0 0 ${width} ${height} re f`,
        `0.2 0.3 0.45 RG 1 w 0.5 0.5 ${width - 1} ${height - 1} re S`, '0.12 0.16 0.22 rg'];
    lines.forEach((line, i) => ops.push(`BT /SigFont 9 Tf 8 ${height - 15 - i * 14} Td ${font.encodeText(fit(line)).toString()} Tj ET`));
    ops.push('Q');
    const stream = pdf.context.flateStream(ops.join('\n'), {
        Type: 'XObject', Subtype: 'Form', FormType: 1,
        BBox: [0, 0, width, height], Resources: { Font: { SigFont: font.ref } },
    });
    widget.set(PDFName.of('AP'), pdf.context.obj({ N: pdf.context.register(stream) }));
}

module.exports = { validateAppearance, getAppearancePlacement, addVisibleAppearance };
