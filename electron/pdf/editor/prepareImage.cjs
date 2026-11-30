// electron/pdf/editor/prepareImage.cjs

const sharp = require("sharp");
const fs = require("node:fs/promises");
const path = require("node:path");

const MAX_IMAGE_SIZE = 25 * 1024 * 1024;
const MAX_IMAGE_PIXELS = 40_000_000;
const MAX_IMAGE_DIMENSION = 4096;

const SUPPORTED_EXTENSIONS = new Set([
    "png",
    "jpg",
    "jpeg",
    "webp",
    "avif",
    "tif",
    "tiff",
    "gif",
    "svg",
]);

async function prepareImage(inputPath) {
    const extension = path.extname(inputPath)
        .slice(1)
        .toLowerCase();

    if (!SUPPORTED_EXTENSIONS.has(extension)) {
        throw new Error("Unsupported image format.");
    }

    const stats = await fs.stat(inputPath);

    if (!stats.isFile()) {
        throw new Error("Invalid image file.");
    }

    if (stats.size > MAX_IMAGE_SIZE) {
        throw new Error("Image exceeds the 25 MB limit.");
    }

    const { data, info } = await sharp(inputPath, {
        animated: false,
        limitInputPixels: MAX_IMAGE_PIXELS,
        failOn: "error",
    })
        .autoOrient()
        .resize({
            width: MAX_IMAGE_DIMENSION,
            height: MAX_IMAGE_DIMENSION,
            fit: "inside",
            withoutEnlargement: true,
        })
        .png({
            compressionLevel: 6,
        })
        .toBuffer({
            resolveWithObject: true,
        });

    if (data.length > MAX_IMAGE_SIZE) {
        throw new Error("Prepared image exceeds the size limit.");
    }

    return {
        name: path.basename(inputPath),

        width: info.width,
        height: info.height,

        size: data.length,

        mimeType: "image/png",

        dataUrl: `data:image/png;base64,${data.toString("base64")}`,
    };
}

module.exports = {
    prepareImage,
};