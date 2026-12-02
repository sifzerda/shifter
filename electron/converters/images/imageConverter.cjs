// electron/converters/images/imageConverter.cjs

const { encodeImage, IMAGE_ENCODERS } = require("../../utils/imageEncoders.cjs");
const { clampInteger: clamp } = require("../../utils/numbers.cjs");
const sharp = require("sharp");
const { resolveImageSettings } = require("../../utils/imageSettings.cjs");
const fs = require("node:fs/promises");
const path = require("node:path");
const { convertImageToPDF } = require("../documents/imageToPDF.cjs");
const { withReservedOutput } = require("../../utils/outputPath.cjs");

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

const ANIMATED_FORMATS = new Set([
  "gif",
  "webp",
]);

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

  const inputStats = await fs.stat(inputPath);

  if (!inputStats.isFile()) {
    throw new Error("Invalid input file.");
  }

  if (outputFormat === "pdf") {
    return convertImageToPDF({
      inputPath,
      originalSize: inputStats.size,
      outputFolder,
      settings: { ...settings, quality: resolveImageSettings(settings).quality },
    });
  }

  if (!Object.hasOwn(IMAGE_ENCODERS, outputFormat)) {
    throw new Error("Unsupported output image format.");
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
  } = resolveImageSettings(settings);

  const encoderSettings = {
    quality: clamp(
      quality,
      1,
      100,
      90
    ),

    compressionLevel: clamp(
      compressionLevel,
      0,
      9,
      6
    ),

    lossless,
    effort: 4,
  };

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

  image = encodeImage(image, outputFormat, encoderSettings);

  return withReservedOutput(
    inputPath,
    outputFolder,
    outputFormat, async (outputPath) => {
    const result = await image.toFile(
      outputPath
    );

    return {
      outputPath,

      outputSize: result.size,

      originalSize: inputStats.size,

      width: result.width,

      height:
        result.pageHeight ||
        result.height,

      format: outputFormat,
    };
  });
}

module.exports = {
  convertImage,
};
