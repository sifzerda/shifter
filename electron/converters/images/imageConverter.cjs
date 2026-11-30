// electron/converters/imageConverter.cjs

const sharp = require("sharp");
const fs = require("node:fs/promises");
const path = require("node:path");
const {
  convertImageToPDF,
} = require("../documents/imageToPDF.cjs");
const {
  reserveOutputPath,
} = require("../../utils/outputPath.cjs");

const INPUT_FORMATS = new Set([
  "png",
  "jpg",
  "jpeg",
  "webp",
  "gif",
  "tiff",
  "tif",
  "svg",
  "avif",
]);

const OUTPUT_FORMATS = new Set([
  "png",
  "jpg",
  "webp",
  "gif",
  "tiff",
  "avif",
]);

const ANIMATED_FORMATS = new Set([
  "gif",
  "webp",
]);

function clamp(value, min, max, fallback) {
  const number = Number(value);

  return Number.isFinite(number)
    ? Math.min(max, Math.max(min, Math.round(number)))
    : fallback;
}

function normalizeDimension(value) {
  if (!value) return undefined;

  return clamp(value, 1, 16384, undefined);
}

async function convertImage({
  inputPath,
  outputFolder,
  outputFormat,
  settings = {},
}) {
  const extension = path.extname(inputPath)
    .slice(1)
    .toLowerCase();

  if (!INPUT_FORMATS.has(extension)) {
    throw new Error("Unsupported input image format.");
  }

    if (outputFormat === "pdf") {
    return convertImageToPDF({
      inputPath,
      outputFolder,
      settings,
    });
  }

  if (!OUTPUT_FORMATS.has(outputFormat)) {
    throw new Error("Unsupported output image format.");
  }

  const inputStats = await fs.stat(inputPath);

  if (!inputStats.isFile()) {
    throw new Error("Invalid input file.");
  }

  const {
    quality = 90,
    compressionLevel = 6,
    width,
    height,
    maintainAspectRatio = true,
    preserveMetadata = false,
    preserveTransparency = true,
    background = "#ffffff",
    preserveAnimation = true,
    lossless = false,
  } = settings;

  const safeQuality = clamp(quality, 1, 100, 90);

  const safeCompression = clamp(
    compressionLevel,
    0,
    9,
    6
  );

  const safeWidth = normalizeDimension(width);
  const safeHeight = normalizeDimension(height);
  const animated = preserveAnimation && ANIMATED_FORMATS.has(outputFormat);

  let image = sharp(inputPath, {
    animated,
    limitInputPixels: 268402689,
    failOn: "error",
  }).autoOrient();

  // Resize the image when dimensions are provided.
  if (safeWidth || safeHeight) {
    image = image.resize({
      width: safeWidth,
      height: safeHeight,
      fit: maintainAspectRatio ? "inside" : "fill",
    });
  }

  // JPEG does not support transparency.
  if (
    outputFormat === "jpg" ||
    !preserveTransparency
  ) {
    image = image.flatten({ background });
  }

  // Sharp removes metadata by default.
  if (preserveMetadata) {
    image = image.keepMetadata();
  }

  switch (outputFormat) {
    case "jpg":
      image = image.jpeg({
        quality: safeQuality,
        mozjpeg: true,
      });
      break;

    case "png":
      image = image.png({
        compressionLevel: safeCompression,
      });
      break;

    case "webp":
      image = image.webp({
        quality: safeQuality,
        lossless,
        effort: 4,
      });
      break;

    case "avif":
      image = image.avif({
        quality: safeQuality,
        lossless,
        effort: 4,
      });
      break;

    case "gif":
      image = image.gif({
        effort: 5,
      });
      break;

    case "tiff":
      image = image.tiff({
        compression: "lzw",
      });
      break;


  }

  const outputPath = await reserveOutputPath(
    inputPath,
    outputFolder,
    outputFormat
  );

  try {
    const result = await image.toFile(outputPath);

    return {
      outputPath,
      outputSize: result.size,
      originalSize: inputStats.size,
      width: result.width,
      height: result.pageHeight || result.height,
      format: outputFormat,
    };
  } catch (error) {
    await fs.unlink(outputPath).catch(() => { });
    throw error;
  }
}

module.exports = { convertImage };