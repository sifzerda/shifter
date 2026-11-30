const sharp = require("sharp");
const { rgb } = require("pdf-lib");

const PAGE_SIZES = {
    A3: [841.89, 1190.55],
    A4: [595.28, 841.89],
    A5: [419.53, 595.28],
    Letter: [612, 792],
    Legal: [612, 1008],
};

function clamp(value, min, max, fallback) {
    const number = Number(value);
    return Number.isFinite(number)
        ? Math.max(min, Math.min(max, number))
        : fallback;
}

function getPageDimensions(image, { pageSize, orientation, imageDpi }, margin) {
    if (pageSize === "image") {
        const dpi = clamp(imageDpi, 72, 600, 150);
        return [image.width * 72 / dpi + margin * 2,
            image.height * 72 / dpi + margin * 2];
    }
    const [width, height] = Object.hasOwn(PAGE_SIZES, pageSize)
        ? PAGE_SIZES[pageSize] : PAGE_SIZES.A4;
    const landscape = orientation === "landscape" ||
        (orientation === "auto" && image.width > image.height);
    return landscape ? [height, width] : [width, height];
}

async function addImagePage(pdf, inputPath, settings = {}) {
    const margin = clamp(settings.margin, 0, 40, 10) * 72 / 25.4;
    const quality = Math.round(clamp(settings.quality, 1, 100, 90));
    const image = sharp(inputPath, {
        animated: false,
        limitInputPixels: 50_000_000,
    }).autoOrient();

    const embedded = settings.lossless !== false
        ? await pdf.embedPng(await image.png().toBuffer())
        : await pdf.embedJpg(await image.flatten({ background: "#ffffff" })
            .jpeg({ quality, mozjpeg: true }).toBuffer());

    const [pageWidth, pageHeight] = getPageDimensions(embedded, settings, margin);
    if (pageWidth > 14400 || pageHeight > 14400) {
        throw new Error("PDF page dimensions are too large.");
    }
    const availableWidth = pageWidth - margin * 2;
    const availableHeight = pageHeight - margin * 2;
    if (availableWidth <= 0 || availableHeight <= 0) {
        throw new Error("Page margins are too large.");
    }
    const scale = Math.min(availableWidth / embedded.width, availableHeight / embedded.height);
    const width = embedded.width * scale;
    const height = embedded.height * scale;
    const page = pdf.addPage([pageWidth, pageHeight]);
    page.drawRectangle({ x: 0, y: 0, width: pageWidth, height: pageHeight, color: rgb(1, 1, 1) });
    page.drawImage(embedded, { x: (pageWidth - width) / 2, y: (pageHeight - height) / 2, width, height });
}

module.exports = { addImagePage };
