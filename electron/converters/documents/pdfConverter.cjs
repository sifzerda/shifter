// electron/converters/documents/pdfConverter.cjs

const { getPageRange } = require("../../utils/pageRange.cjs");
const fs = require("node:fs/promises");
const path = require("node:path");

async function loadPDF(inputPath) {
  return loadPDFBytes(await fs.readFile(inputPath));
}

async function loadPDFBytes(bytes) {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  // PDF.js may transfer the backing buffer. Keep the caller’s bytes intact.
  const data = new Uint8Array(bytes);

  const packageRoot = path.dirname(
    require.resolve("pdfjs-dist/package.json")
  );

  const loadingTask = pdfjs.getDocument({
    data,

    isEvalSupported: false,
    useSystemFonts: true,
    useWorkerFetch: false,

    cMapUrl:
      path.join(packageRoot, "cmaps") +
      path.sep,

    cMapPacked: true,

    standardFontDataUrl:
      path.join(
        packageRoot,
        "standard_fonts"
      ) + path.sep,
  });

  return loadingTask;
}

async function extractPDFText({
  inputPath,
  settings = {},
  onProgress = () => {},
}) {
  const loadingTask = await loadPDF(
    inputPath
  );

  try {
    const document = await loadingTask.promise;

    const { first, last } = getPageRange(
      settings,
      document.numPages
    );

    const pages = [];

    const total = last - first + 1;

    for (
      let pageNumber = first;
      pageNumber <= last;
      pageNumber++
    ) {
      const page = await document.getPage(
        pageNumber
      );

      const content =
        await page.getTextContent();

      const text = content.items
        .filter(
          (item) =>
            typeof item.str === "string"
        )
        .map((item) => {
          if (settings.preserveLayout === false) {
            return `${item.str} `;
          }

          return item.str +
            (item.hasEOL ? "\n" : " ");
        })
        .join("")
        .trim();

      pages.push(text);

      page.cleanup();

      onProgress(
        Math.round(
          (
            (pageNumber - first + 1) /
            total
          ) * 90
        )
      );
    }

    const text = pages
      .join("\n\n")
      .trim();

    if (!text) {
      throw new Error(
        "No embedded text found. This PDF may require OCR."
      );
    }

    return {
      text,
      pageCount: total,
    };
  } finally {
    await loadingTask.destroy();
  }
}

module.exports = {
  loadPDF,
  loadPDFBytes,
  getPageRange,
  extractPDFText,
};