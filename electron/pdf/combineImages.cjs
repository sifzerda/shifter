// electron/pdf/combineImages.cjs

const sharp = require("sharp");

const {
    PDFDocument,
    rgb,
} = require("pdf-lib");

const {
    savePDF,
} = require("./pdfUtils.cjs");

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

function getDimensions(image, settings, margin) {
    if (settings.pageSize === "image") {
        const dpi = clamp(
            settings.imageDpi,
            72,
            600,
            150
        );

        return [
            image.width * 72 / dpi + margin * 2,
            image.height * 72 / dpi + margin * 2,
        ];
    }

    const [width, height] =
        Object.hasOwn(PAGE_SIZES, settings.pageSize)
            ? PAGE_SIZES[settings.pageSize]
            : PAGE_SIZES.A4;

    const landscape =
        settings.orientation === "landscape" ||
        (
            settings.orientation === "auto" &&
            image.width > image.height
        );

    return landscape
        ? [height, width]
        : [width, height];
}

async function combineImages({
    inputPaths,
    outputFolder,
    settings = {},
    onProgress = () => {},
}) {
    const document = await PDFDocument.create();

    const margin = clamp(
        settings.margin,
        0,
        40,
        10
    ) * 72 / 25.4;

    const quality = Math.round(
        clamp(settings.quality, 1, 100, 90)
    );

    const lossless =
        settings.lossless !== false;

    for (let index = 0; index < inputPaths.length; index++) {
        const inputPath = inputPaths[index];

        let image = sharp(inputPath, {
            animated: false,
            limitInputPixels: 50_000_000,
        }).autoOrient();

        let embedded;

        if (lossless) {
            const buffer = await image
                .png()
                .toBuffer();

            embedded = await document.embedPng(buffer);
        } else {
            const buffer = await image
                .flatten({
                    background: "#ffffff",
                })
                .jpeg({
                    quality,
                    mozjpeg: true,
                })
                .toBuffer();

            embedded = await document.embedJpg(buffer);
        }

        const [pageWidth, pageHeight] =
            getDimensions(
                embedded,
                settings,
                margin
            );

        if (
            pageWidth > 14400 ||
            pageHeight > 14400
        ) {
            throw new Error(
                "PDF page dimensions are too large."
            );
        }

        const availableWidth =
            pageWidth - margin * 2;

        const availableHeight =
            pageHeight - margin * 2;

        if (
            availableWidth <= 0 ||
            availableHeight <= 0
        ) {
            throw new Error(
                "Page margins are too large."
            );
        }

        const scale = Math.min(
            availableWidth / embedded.width,
            availableHeight / embedded.height
        );

        const width = embedded.width * scale;
        const height = embedded.height * scale;

        const page = document.addPage([
            pageWidth,
            pageHeight,
        ]);

        page.drawRectangle({
            x: 0,
            y: 0,
            width: pageWidth,
            height: pageHeight,
            color: rgb(1, 1, 1),
        });

        page.drawImage(embedded, {
            x: (pageWidth - width) / 2,
            y: (pageHeight - height) / 2,
            width,
            height,
        });

        onProgress(
            Math.round(
                ((index + 1) / inputPaths.length) * 90
            )
        );
    }

    document.setCreator("Shifter");
    document.setProducer("Shifter");

    const result = await savePDF({
        pdf: document,
        outputFolder,
        filename: settings.filename || "combined-images",
    });

    return [result];
}

module.exports = {
    combineImages,
};