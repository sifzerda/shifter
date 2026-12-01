const fs = require('node:fs/promises');
const path = require('node:path');
const { getPageRange } = require('../utils/pageRange.cjs');
const { withReservedOutput } = require('../utils/outputPath.cjs');
const { assertSafeRewrite } = require('./signatureProtection.cjs');
const { assertFontCoverage } = require('./editor/fontCoverage.cjs');

const FONTS = { Helvetica: 'Helvetica', Times: 'Times-Roman', Courier: 'Courier', 'Noto Sans': 'NotoSans-Regular.ttf' };
const ALIGN = { left: (w, t, m) => m, center: (w, t) => (w - t) / 2, right: (w, t, m) => w - m - t };

function validateSettings(s = {}) {
    const number = (key, fallback, min, max, integer = false) => {
        const raw = s[key] ?? fallback;
        const n = typeof raw === 'number' || (typeof raw === 'string' && raw.trim()) ? Number(raw) : NaN;
        if (!Number.isFinite(n) || n < min || n > max || (integer && !Number.isInteger(n))) throw new Error(`Invalid ${key}.`);
        return n;
    };
    const text = key => {
        const value = s[key] ?? (key === 'footerText' ? 'Page {page} of {total}' : '');
        if (typeof value !== 'string' || value.length > 300 || /[\x00-\x1f\x7f]/.test(value)) throw new Error('Header and footer must be single lines of up to 300 characters.');
        return value;
    };
    const headerText = text('headerText'), footerText = text('footerText');
    if (!headerText.trim() && !footerText.trim()) throw new Error('Enter header or footer text.');
    const headerAlign = s.headerAlign ?? 'center', footerAlign = s.footerAlign ?? 'center';
    const font = s.stampFont ?? 'Noto Sans', color = s.stampColor ?? '#000000';
    if (![headerAlign, footerAlign].every(a => Object.hasOwn(ALIGN, a))) throw new Error('Invalid alignment.');
    if (!Object.hasOwn(FONTS, font)) throw new Error('Invalid font.');
    if (typeof color !== 'string' || !/^#[0-9a-f]{6}$/i.test(color)) throw new Error('Invalid text colour.');
    return { headerText, footerText, headerAlign, footerAlign, font, color,
        fontSize: number('stampFontSize', 12, 6, 72), margin: number('stampMargin', 24, 0, 500), start: number('stampStart', 1, 0, 1000000, true) };
}

function expandText(text, page, total, index) {
    return text.replace(/\{(page|total|index)\}/g, (_, token) => String({ page, total, index }[token]));
}

function placement(crop, media, rotation, width, ascent, descent, margin, align, header) {
    const x = Math.max(crop.x, media.x), y = Math.max(crop.y, media.y);
    const w = Math.min(crop.x + crop.width, media.x + media.width) - x;
    const h = Math.min(crop.y + crop.height, media.y + media.height) - y;
    const angle = ((rotation % 360) + 360) % 360;
    const transforms = {
        0: (u, v) => [u, v], 90: (u, v) => [w - v, u],
        180: (u, v) => [w - u, h - v], 270: (u, v) => [v, h - u],
    };
    if (!Object.hasOwn(transforms, angle)) throw new Error('Unsupported page rotation.');
    const [dw, dh] = angle % 180 ? [h, w] : [w, h];
    if (![x,y,dw,dh,width,ascent,descent,margin].every(Number.isFinite) || width + 2 * margin > dw || ascent + descent + 2 * margin > dh) throw new Error('Header or footer does not fit the visible page. Reduce text, size or margins.');
    const u = ALIGN[align](dw, width, margin);
    const v = header ? dh - margin - ascent : margin + descent;
    const [px, py] = transforms[angle](u, v);
    return { x: x + px, y: y + py, angle, height: dh };
}

async function headerFooterPDF({ inputPaths, outputFolder, settings = {}, onProgress = () => {} }) {
    if (inputPaths.length !== 1) throw new Error('Select exactly one PDF document.');
    const config = validateSettings(settings);
    const input = inputPaths[0];
    const bytes = await fs.readFile(input);
    const lib = require('pdf-lib');
    const pdf = await lib.PDFDocument.load(bytes, { updateMetadata: false, throwOnInvalidObject: true });
    assertSafeRewrite(pdf, lib, { bytes, rejectXFA: true });
    const pages = pdf.getPages();
    const { first, last } = getPageRange(settings, pages.length);
    let source = FONTS[config.font];
    const custom = source.endsWith('.ttf');
    if (custom) {
        pdf.registerFontkit(require('@pdf-lib/fontkit'));
        source = await fs.readFile(path.join(__dirname, '../../resources/fonts', source));
    }
    const font = await pdf.embedFont(source, { subset: custom });
    const color = lib.rgb(...config.color.slice(1).match(/../g).map(hex => parseInt(hex, 16) / 255));
    for (let index = first - 1; index < last; index++) {
        const page = pages[index];
        const unit = page.node.lookupMaybe(lib.PDFName.of('UserUnit'), lib.PDFNumber)?.asNumber() ?? 1;
        if (!Number.isFinite(unit) || unit <= 0) throw new Error('Invalid PDF page unit.');
        const size = config.fontSize / unit, margin = config.margin / unit;
        const ascent = font.heightAtSize(size, { descender: false });
        const descent = Math.max(0, font.heightAtSize(size) - ascent);
        const entries = [[config.headerText, config.headerAlign, true], [config.footerText, config.footerAlign, false]].filter(([text]) => text.trim());
        const draws = entries.map(([template, align, header]) => {
            const text = expandText(template, config.start + index - first + 1, pages.length, index + 1);
            assertFontCoverage(font, text, config.font);
            const pos = placement(page.getCropBox(), page.getMediaBox(), page.getRotation().angle, font.widthOfTextAtSize(text, size), ascent, descent, margin, align, header);
            return { text, pos };
        });
        if (draws.length === 2 && 2 * (margin + ascent + descent) > draws[0].pos.height) throw new Error('Header and footer overlap. Reduce font size or margins.');
        for (const { text, pos } of draws) page.drawText(text, { x: pos.x, y: pos.y, rotate: lib.degrees(pos.angle), font, size, color });
        onProgress(10 + 70 * (index - first + 2) / (last - first + 1));
    }
    const result = await pdf.save({ updateFieldAppearances: false, addDefaultPage: false });
    const filename = settings.filename || `${path.parse(input).name}-numbered`;
    return [await withReservedOutput(path.join(outputFolder, `${filename}.pdf`), outputFolder, 'pdf', async output => {
        await fs.writeFile(output, result);
        return { path: output, name: path.basename(output), size: result.length, pageCount: pages.length };
    })];
}

module.exports = { validateSettings, expandText, placement, headerFooterPDF };
