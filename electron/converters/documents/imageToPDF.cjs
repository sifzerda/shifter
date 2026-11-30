// electron/converters/documents/imageToPDF.cjs

const fs = require("node:fs/promises");

const sharp = require("sharp");

const {
  PDFDocument,
  rgb,
} = require("pdf-lib");

const {
  reserveOutputPath,
} = require("../../utils/outputPath.cjs");

const MM_TO_PT = 72 / 25.4;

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
    ? Math.min(max, Math.max(min, number))
    : fallback;
}

function getPageDimensions(
  settings,
  imageWidth,
  imageHeight,
  margin
) {
  const size = settings.pdfPageSize || "A4";

  if (size === "image") {
    const dpi = clamp(
      settings.pdfImageDpi,
      72,
      600,
      150
    );

    return [
      imageWidth * 72 / dpi + margin * 2,
      imageHeight * 72 / dpi + margin * 2,
    ];
  }

  const dimensions =
    Object.hasOwn(PAGE_SIZES, size)
      ? PAGE_SIZES[size]
      : PAGE_SIZES.A4;

  const [width, height] = dimensions;

  const orientation =
    settings.pdfOrientation || "auto";

  const landscape =
    orientation === "landscape" ||
    (
      orientation === "auto" &&
      imageWidth > imageHeight
    );

  return landscape
    ? [height, width]
    : [width, height];
}

async function convertImageToPDF({
  inputPath,
  outputFolder,
  settings = {},
}) {
  const originalStats = await fs.stat(inputPath);

  const quality = Math.round(
    clamp(settings.quality, 1, 100, 90)
  );

  const margin =
    clamp(
      settings.pdfMargin,
      0,
      40,
      10
    ) * MM_TO_PT;

  const pdf = await PDFDocument.create();

  let imageBuffer;
  let embeddedImage;

  const lossless =
    settings.pdfLossless !== false;

  // Sharp handles all supported source
  // image formats and EXIF orientation.
  let image = sharp(inputPath, {
    animated: false,
    limitInputPixels: 50_000_000,
  }).autoOrient();

  if (lossless) {
    imageBuffer = await image
      .png()
      .toBuffer();

    embeddedImage = await pdf.embedPng(
      imageBuffer
    );
  } else {
    imageBuffer = await image
      .flatten({
        background: "#ffffff",
      })
      .jpeg({
        quality,
        mozjpeg: true,
      })
      .toBuffer();

    embeddedImage = await pdf.embedJpg(
      imageBuffer
    );
  }

  const [pageWidth, pageHeight] =
    getPageDimensions(
      settings,
      embeddedImage.width,
      embeddedImage.height,
      margin
    );

  if (
    pageWidth > 14400 ||
    pageHeight > 14400
  ) {
    throw new Error(
      "PDF page dimensions are too large. Select a standard page size."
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
      "Margins are too large for the selected page size."
    );
  }

  const scale = Math.min(
    availableWidth / embeddedImage.width,
    availableHeight / embeddedImage.height
  );

  const width =
    embeddedImage.width * scale;

  const height =
    embeddedImage.height * scale;

  const page = pdf.addPage([
    pageWidth,
    pageHeight,
  ]);

  // White page background.
  page.drawRectangle({
    x: 0,
    y: 0,
    width: pageWidth,
    height: pageHeight,
    color: rgb(1, 1, 1),
  });

  // Centre the image while preserving its ratio.
  page.drawImage(embeddedImage, {
    x: (pageWidth - width) / 2,

    y: (pageHeight - height) / 2,

    width,
    height,
  });

  pdf.setCreator("Shifter");
  pdf.setProducer("Shifter");

  const outputPath = await reserveOutputPath(
    inputPath,
    outputFolder,
    "pdf"
  );

  try {
    const bytes = await pdf.save();

    await fs.writeFile(
      outputPath,
      bytes
    );

    const outputStats = await fs.stat(
      outputPath
    );

    return {
      outputPath,

      outputSize: outputStats.size,

      originalSize: originalStats.size,

      pageCount: 1,

      format: "pdf",
    };
  } catch (error) {
    await fs.unlink(outputPath)
      .catch(() => {});

    throw error;
  }
}

module.exports = {
  convertImageToPDF,
};