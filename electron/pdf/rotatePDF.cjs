// electron/pdf/rotatePDF.cjs

const path = require("node:path");

const {
    degrees,
} = require("pdf-lib");

const {
    loadPDF,
    getPageIndices,
    savePDF,
} = require("./pdfUtils.cjs");

async function rotatePDF({
    inputPaths,
    outputFolder,
    settings = {},
    onProgress = () => {},
}) {
    const inputPath = inputPaths[0];

    const document = await loadPDF(inputPath);

    const rotation = Number(
        settings.rotation ?? 90
    );

    if (![90, 180, 270].includes(rotation)) {
        throw new Error(
            "Rotation must be 90, 180 or 270 degrees."
        );
    }

    const indices = getPageIndices(
        document.getPageCount(),
        settings
    );

    const pages = document.getPages();

    for (const index of indices) {
        const page = pages[index];

        const current = page.getRotation().angle;

        const next =
            ((current + rotation) % 360 + 360) % 360;

        page.setRotation(
            degrees(next)
        );
    }

    onProgress(90);

    const result = await savePDF({
        pdf: document,
        outputFolder,
        filename:
            settings.filename ||
            `${path.parse(inputPath).name}-rotated`,
    });

    return [result];
}

module.exports = {
    rotatePDF,
};