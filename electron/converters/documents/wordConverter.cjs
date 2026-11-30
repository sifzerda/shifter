// electron/converters/documents/wordConverter.cjs

const mammoth = require("mammoth");

const fs = require("node:fs/promises");

const {
  Document,
  Packer,
  Paragraph,
  TextRun,
} = require("docx");

const {
  sanitizeDocumentHTML,
} = require("./htmlConverter.cjs");

async function wordToHTML(inputPath) {
  const result = await mammoth.convertToHtml(
    {
      path: inputPath,
    },
    {
      externalFileAccess: false,
    }
  );

  return sanitizeDocumentHTML(result.value);
}

async function wordToText(inputPath) {
  const result = await mammoth.extractRawText({
    path: inputPath,
  });

  return result.value;
}

async function textToWord({
  text,
  outputPath,
  settings = {},
}) {
  const requestedSize = Number(
    settings.fontSize
  );

  const fontSize = Number.isFinite(requestedSize)
    ? Math.max(8, Math.min(36, requestedSize))
    : 12;

  const paragraphs = String(text)
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map(
      (line) =>
        new Paragraph({
          children: [
            new TextRun({
              text: line,

              font: "Calibri",

              size: fontSize * 2,
            }),
          ],

          spacing: {
            after: 120,
          },
        })
    );

  const document = new Document({
    sections: [
      {
        children: paragraphs,
      },
    ],
  });

  const buffer = await Packer.toBuffer(
    document
  );

  await fs.writeFile(
    outputPath,
    buffer
  );

  return outputPath;
}

module.exports = {
  wordToHTML,
  wordToText,
  textToWord,
};