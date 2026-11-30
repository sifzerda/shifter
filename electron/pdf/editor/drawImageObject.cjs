// electron/pdf/editor/drawImageObject.cjs

const sharp = require("sharp");

const MAX_ASSET_BYTES = 25 * 1024 * 1024;

async function getEmbeddedImage({
    document,
    asset,
    imageCache,
}) {
    if (imageCache.has(asset.id)) {
        return imageCache.get(asset.id);
    }

    if (
        typeof asset.dataUrl !== "string" ||
        !asset.dataUrl.startsWith("data:image/png;base64,")
    ) {
        throw new Error("Invalid image asset.");
    }

    const encoded = asset.dataUrl.slice(
        "data:image/png;base64,".length
    );

    if (encoded.length > Math.ceil(MAX_ASSET_BYTES / 3) * 4) {
        throw new Error("Image asset exceeds the size limit.");
    }

    const bytes = Buffer.from(encoded, "base64");

    if (
        !bytes.length ||
        bytes.length > MAX_ASSET_BYTES
    ) {
        throw new Error("Invalid image data.");
    }

    // Validate and normalise renderer-supplied image data.
    const png = await sharp(bytes, {
        limitInputPixels: 40_000_000,
        animated: false,
        failOn: "error",
    })
        .resize({
            width: 4096,
            height: 4096,
            fit: "inside",
            withoutEnlargement: true,
        })
        .png()
        .toBuffer();

    const image = await document.embedPng(png);

    imageCache.set(asset.id, image);

    return image;
}

async function drawImageObject({
    document,
    page,
    object,
    assets,
    imageCache,
}) {
    const asset = assets.get(object.assetId);

    if (!asset) {
        throw new Error("An editing image is missing.");
    }

    const image = await getEmbeddedImage({
        document,
        asset,
        imageCache,
    });

    const opacity = Number.isFinite(object.opacity)
        ? Math.max(0, Math.min(1, object.opacity))
        : 1;

    page.drawImage(image, {
        x: object.pdfLeft + object.x,

        y:
            object.pdfTop -
            object.y -
            object.height,

        width: object.width,

        height: object.height,

        opacity,
    });
}

module.exports = {
    drawImageObject,
};