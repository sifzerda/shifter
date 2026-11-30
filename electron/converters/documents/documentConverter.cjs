// electron/converters/documentConverter.cjs

const fs = require("node:fs/promises");
const path = require("node:path");
const os = require("node:os");

const {
  normalizeDocumentFormat,
  getDocumentOutputFormats,
} = require("../../shared/documentFormats.cjs");
const {
  convertPDFToImages,
} = require("./documents/pdfToImage.cjs");
const {
  reserveOutputPath,
} = require("../utils/outputPath.cjs");

const {
  convertWithPandoc,
} = require("./documents/pandocConverter.cjs");

const {
  wordToHTML,
  wordToText,
  textToWord,
} = require("./documents/wordConverter.cjs");

const {
  extractPDFText,
} = require("./documents/pdfConverter.cjs");

const {
  sanitizeDocumentHTML,
  htmlToMarkdown,
  createHTMLDocument,
} = require("./documents/htmlConverter.cjs");

const {
  markdownToHTML,
} = require("./documents/markdownConverter.cjs");

const {
  textToHTML,
  textToMarkdown,
} = require("./documents/textConverter.cjs");

const {
  printHTMLToPDF,
} = require("./documents/printToPDF.cjs");

const MAX_DOCUMENT_SIZE = 100 * 1024 * 1024;

const PDF_IMAGE_FORMATS = new Set([
  "png",
  "jpg",
  "webp",
  "tiff",
]);

async function writeHTML(
  html,
  outputPath
) {
  await fs.writeFile(
    outputPath,

    createHTMLDocument(html),

    "utf8"
  );

  return outputPath;
}

async function documentToHTML({
  inputPath,
  inputFormat,
  workingFolder,
}) {
  switch (inputFormat) {
    case "docx":
      return wordToHTML(inputPath);

    case "md":
      return markdownToHTML(
        await fs.readFile(
          inputPath,
          "utf8"
        )
      );

    case "txt":
      return textToHTML(
        await fs.readFile(
          inputPath,
          "utf8"
        )
      );

    case "html":
      return sanitizeDocumentHTML(
        await fs.readFile(
          inputPath,
          "utf8"
        )
      );

    case "odt":
    case "rtf": {
      const intermediate = path.join(
        workingFolder,
        "intermediate.html"
      );

      await convertWithPandoc({
        inputPath,

        outputPath: intermediate,

        inputFormat,

        outputFormat: "html",
      });

      return sanitizeDocumentHTML(
        await fs.readFile(
          intermediate,
          "utf8"
        )
      );
    }

    default:
      throw new Error(
        `Cannot convert ${inputFormat} into HTML.`
      );
  }
}

async function convertFromPDF({
  inputPath,
  outputPath,
  outputFormat,
  settings,
  onProgress,
}) {
  const { text } = await extractPDFText({
    inputPath,
    settings,
    onProgress,
  });

  switch (outputFormat) {
    case "txt":
      await fs.writeFile(
        outputPath,
        text,
        "utf8"
      );

      return;

    case "md":
      await fs.writeFile(
        outputPath,
        textToMarkdown(text),
        "utf8"
      );

      return;

    case "html":
      await writeHTML(
        textToHTML(text),
        outputPath
      );

      return;

    case "docx":
      await textToWord({
        text,
        outputPath,
        settings,
      });

      return;

    default:
      throw new Error(
        "Unsupported PDF conversion."
      );
  }
}

async function routeConversion({
  inputPath,
  inputFormat,
  outputPath,
  outputFormat,
  workingFolder,
  settings,
  onProgress,
}) {
  // PDF text extraction and reconstruction.
  if (inputFormat === "pdf") {
    return convertFromPDF({
      inputPath,
      outputPath,
      outputFormat,
      settings,
      onProgress,
    });
  }

  // All supported non-PDF formats -> PDF.
  if (outputFormat === "pdf") {
    const html = await documentToHTML({
      inputPath,
      inputFormat,
      workingFolder,
    });

    return printHTMLToPDF({
      html,
      outputPath,
      settings,
    });
  }

  // Document -> HTML.
  if (outputFormat === "html") {
    const html = await documentToHTML({
      inputPath,
      inputFormat,
      workingFolder,
    });

    return writeHTML(
      html,
      outputPath
    );
  }

  // Word -> plain text.
  if (
    inputFormat === "docx" &&
    outputFormat === "txt"
  ) {
    const text = await wordToText(
      inputPath
    );

    return fs.writeFile(
      outputPath,
      text,
      "utf8"
    );
  }

  // HTML -> Markdown.
  if (
    inputFormat === "html" &&
    outputFormat === "md"
  ) {
    const html = await fs.readFile(
      inputPath,
      "utf8"
    );

    return fs.writeFile(
      outputPath,
      htmlToMarkdown(html),
      "utf8"
    );
  }

  // Plain text conversions.
  if (inputFormat === "txt") {
    const text = await fs.readFile(
      inputPath,
      "utf8"
    );

    if (outputFormat === "docx") {
      return textToWord({
        text,
        outputPath,
        settings,
      });
    }

    if (outputFormat === "md") {
      return fs.writeFile(
        outputPath,
        textToMarkdown(text),
        "utf8"
      );
    }

    const intermediate = path.join(
      workingFolder,
      "plain-text.html"
    );

    await writeHTML(
      textToHTML(text),
      intermediate
    );

    return convertWithPandoc({
      inputPath: intermediate,

      outputPath,

      inputFormat: "html",

      outputFormat,
    });
  }

  // Sanitize imported HTML before passing
  // it to the native conversion engine.
  if (inputFormat === "html") {
    const html = await fs.readFile(
      inputPath,
      "utf8"
    );

    const intermediate = path.join(
      workingFolder,
      "sanitized.html"
    );

    await writeHTML(
      html,
      intermediate
    );

    return convertWithPandoc({
      inputPath: intermediate,

      outputPath,

      inputFormat: "html",

      outputFormat,
    });
  }

  // Remaining structured document conversions.
  return convertWithPandoc({
    inputPath,
    outputPath,
    inputFormat,
    outputFormat,
  });
}

async function convertDocument({
  inputPath,
  outputFolder,
  outputFormat,
  settings = {},
  onProgress = () => { },
}) {
  const inputFormat =
    normalizeDocumentFormat(
      path.extname(inputPath)
    );

  const supported =
    getDocumentOutputFormats(
      inputFormat
    );

  if (!supported.includes(outputFormat)) {
    throw new Error(
      `Unsupported conversion: ${inputFormat} to ${outputFormat}.`
    );
  }

  const originalStats = await fs.stat(
    inputPath
  );

  if (!originalStats.isFile()) {
    throw new Error(
      "Invalid input document."
    );
  }

  if (
    originalStats.size >
    MAX_DOCUMENT_SIZE
  ) {
    throw new Error(
      "Document exceeds the current 100 MB safety limit."
    );
  }

  if (
    inputFormat === "pdf" &&
    PDF_IMAGE_FORMATS.has(outputFormat)
  ) {
    return convertPDFToImages({
      inputPath,
      outputFolder,
      outputFormat,
      settings,
      onProgress,
    });
  }

  const workingFolder = await fs.mkdtemp(
    path.join(
      os.tmpdir(),
      "shifter-document-"
    )
  );

  let outputPath = null;

  try {
    const temporaryOutput = path.join(
      workingFolder,
      `converted.${outputFormat}`
    );

    await routeConversion({
      inputPath,
      inputFormat,

      outputPath: temporaryOutput,

      outputFormat,
      workingFolder,
      settings,
      onProgress,
    });

    const temporaryStats = await fs.stat(
      temporaryOutput
    );

    if (
      !temporaryStats.isFile() ||
      temporaryStats.size === 0
    ) {
      throw new Error(
        "The converter did not produce a valid document."
      );
    }

    outputPath = await reserveOutputPath(
      inputPath,
      outputFolder,
      outputFormat
    );

    await fs.copyFile(
      temporaryOutput,
      outputPath
    );

    const outputStats = await fs.stat(
      outputPath
    );

    onProgress(100);

    return {
      outputPath,
      outputSize: outputStats.size,
      originalSize: originalStats.size,
      format: outputFormat,
    };
  } catch (error) {
    if (outputPath) {
      await fs.unlink(outputPath)
        .catch(() => { });
    }

    throw error;
  } finally {
    await fs.rm(workingFolder, {
      recursive: true,
      force: true,
    }).catch(() => { });
  }
}

module.exports = {
  convertDocument,
};