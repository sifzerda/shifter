const fs = require("node:fs/promises");
const { PDFDocument } = require("pdf-lib");
const { reserveOutputPath } = require("../../utils/outputPath.cjs");
const { addImagePage } = require("../../pdf/addImagePage.cjs");

async function convertImageToPDF({ inputPath, outputFolder, settings = {} }) {
  const originalStats = await fs.stat(inputPath);
  const pdf = await PDFDocument.create();
  await addImagePage(pdf, inputPath, {
    pageSize: settings.pdfPageSize || "A4",
    orientation: settings.pdfOrientation || "auto",
    margin: settings.pdfMargin,
    imageDpi: settings.pdfImageDpi,
    lossless: settings.pdfLossless,
    quality: settings.quality,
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