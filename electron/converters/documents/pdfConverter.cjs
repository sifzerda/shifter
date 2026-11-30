// electron/converters/documents/pdfConverter.cjs

const fs = require("node:fs/promises");
const path = require("node:path");

async function loadPDF(inputPath) {
  const pdfjs = await import(
    "pdfjs-dist/legacy/build/pdf.mjs"
  );

  const data = new Uint8Array(
    await fs.readFile(inputPath)
  );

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

function getPageRange(
  settings,
  pageCount
) {
  function parsePage(value, fallback) {
    if (
      value === "" ||
      value == null
    ) {
      return fallback;
    }

    const page = Number(value);

    if (
      !Number.isInteger(page) ||
      page < 1 ||
      page > pageCount
    ) {
      throw new Error(
        `Page must be between 1 and ${pageCount}.`
      );
    }

    return page;
  }

  const first = parsePage(
    settings.firstPage,
    1
  );

  const last = parsePage(
    settings.lastPage,
    pageCount
  );

  if (last < first) {
    throw new Error(
      "Last page cannot precede first page."
    );
  }

  return { first, last };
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
  getPageRange,
  extractPDFText,
};