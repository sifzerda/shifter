// electron/converters/documents/pdfToImage.cjs

const fs = require("node:fs/promises");
const path = require("node:path");

const sharp = require("sharp");

const {
  loadPDF,
  getPageRange,
} = require("./pdfConverter.cjs");

const {
  reserveOutputPath,
} = require("../../utils/outputPath.cjs");

const OUTPUT_FORMATS = new Set([
  "png",
  "jpg",
  "webp",
  "tiff",
]);

const MAX_PAGE_PIXELS = 50_000_000;
const MAX_PAGES_PER_JOB = 500;

function clamp(value, min, max, fallback) {
  const number = Number(value);

  return Number.isFinite(number)
    ? Math.min(max, Math.max(min, number))
    : fallback;
}

async function convertPDFToImages({
  inputPath,
  outputFolder,
  outputFormat,
  settings = {},
  onProgress = () => {},
}) {
  if (!OUTPUT_FORMATS.has(outputFormat)) {
    throw new Error(
      "Unsupported PDF image output format."
    );
  }

  const dpi = clamp(
    settings.renderDpi,
    72,
    600,
    150
  );

  const quality = Math.round(
    clamp(settings.imageQuality, 1, 100, 90)
  );

  const scale = dpi / 72;

  const originalStats = await fs.stat(inputPath);

  const loadingTask = await loadPDF(inputPath);

  const outputFiles = [];

  // Track all reserved paths, including unfinished files.
  const reservedPaths = [];

  try {
    const document = await loadingTask.promise;

    const { first, last } = getPageRange(
      settings,
      document.numPages
    );

    const totalPages = last - first + 1;

    if (totalPages > MAX_PAGES_PER_JOB) {
      throw new Error(
        `Select no more than ${MAX_PAGES_PER_JOB} pages per conversion.`
      );
    }

    const baseName = path.parse(inputPath).name;

    const padding = Math.max(
      3,
      String(document.numPages).length
    );

    for (
      let pageNumber = first;
      pageNumber <= last;
      pageNumber++
    ) {
      const page = await document.getPage(
        pageNumber
      );

      const viewport = page.getViewport({
        scale,
      });

      const width = Math.ceil(viewport.width);
      const height = Math.ceil(viewport.height);

      if (width * height > MAX_PAGE_PIXELS) {
        page.cleanup();

        throw new Error(
          `Page ${pageNumber} is too large at ${dpi} DPI. Select a lower DPI.`
        );
      }

      const canvasFactory = document.canvasFactory;

      const canvasAndContext =
        canvasFactory.create(width, height);

      try {
        await page.render({
          canvas: canvasAndContext.canvas,

          canvasContext:
            canvasAndContext.context,

          viewport,

          background: "#ffffff",
        }).promise;

        const pngBuffer =
          canvasAndContext.canvas.toBuffer(
            "image/png"
          );

        let image = sharp(pngBuffer)
          .withMetadata({
            density: dpi,
          });

        switch (outputFormat) {
          case "png":
            image = image.png({
              compressionLevel: 6,
            });
            break;

          case "jpg":
            image = image.jpeg({
              quality,
              mozjpeg: true,
            });
            break;

          case "webp":
            image = image.webp({
              quality,
            });
            break;

          case "tiff":
            image = image.tiff({
              compression: "lzw",
            });
            break;
        }

        const pageLabel = String(pageNumber)
          .padStart(padding, "0");

        const virtualInputPath = path.join(
          path.dirname(inputPath),
          `${baseName}-page-${pageLabel}.pdf`
        );

        const outputPath =
          await reserveOutputPath(
            virtualInputPath,
            outputFolder,
            outputFormat
          );

        reservedPaths.push(outputPath);

        const result = await image.toFile(
          outputPath
        );

        outputFiles.push({
          path: outputPath,

          name: path.basename(outputPath),

          size: result.size,

          width: result.width,
          height: result.height,

          pageNumber,
        });

        onProgress(
          Math.min(
            99,
            Math.round(
              (
                (pageNumber - first + 1) /
                totalPages
              ) * 100
            )
          )
        );
      } finally {
        page.cleanup();

        canvasFactory.destroy(
          canvasAndContext
        );
      }
    }

    const outputSize = outputFiles.reduce(
      (total, file) => total + file.size,
      0
    );

    return {
      outputPath: outputFiles[0].path,

      outputFiles,

      outputCount: outputFiles.length,

      outputSize,

      originalSize: originalStats.size,

      pageCount: totalPages,

      format: outputFormat,
    };
  } catch (error) {
    // Remove incomplete conversion results.
    await Promise.allSettled(
      reservedPaths.map((filePath) =>
        fs.unlink(filePath)
      )
    );

    throw error;
  } finally {
    await loadingTask.destroy();
  }
}

module.exports = {
  convertPDFToImages,
};