const fs = require("node:fs/promises");
const { PDFDocument } = require("pdf-lib");
const { withReservedOutput } = require("../../utils/outputPath.cjs");
const { addImagePage } = require("../../pdf/addImagePage.cjs");

async function convertImageToPDF({ inputPath, outputFolder, originalSize, settings = {} }) {
  const inputSize = originalSize ?? (await fs.stat(inputPath)).size;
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

  return withReservedOutput(
    inputPath,
    outputFolder,
    "pdf", async (outputPath) => {
    const bytes = await pdf.save();

    await fs.writeFile(
      outputPath,
      bytes
    );

    return {
      outputPath,

      outputSize: bytes.byteLength,

      originalSize: inputSize,

      pageCount: 1,

      format: "pdf",
    };
  });
}

module.exports = {
  convertImageToPDF,
};