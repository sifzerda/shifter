// electron/converters/documents/pandocConverter.cjs

const fs = require("node:fs/promises");
const path = require("node:path");

const {
  getPandocPath,
} = require("../../utils/pandocPath.cjs");

const {
  runProcess,
} = require("../../utils/runProcess.cjs");

const INPUT_FORMATS = {
  docx: "docx",
  odt: "odt",
  rtf: "rtf",
  html: "html",
  htm: "html",
  md: "markdown",
  markdown: "markdown",
};

const OUTPUT_FORMATS = {
  docx: "docx",
  odt: "odt",
  rtf: "rtf",
  txt: "plain",
  html: "html",
  md: "markdown",
};

async function convertWithPandoc({
  inputPath,
  outputPath,
  inputFormat,
  outputFormat,
}) {
  const from = Object.hasOwn(
    INPUT_FORMATS,
    inputFormat
  ) ? INPUT_FORMATS[inputFormat] : null;

  const to = Object.hasOwn(
    OUTPUT_FORMATS,
    outputFormat
  ) ? OUTPUT_FORMATS[outputFormat] : null;

  if (!from || !to) {
    throw new Error(
      `Pandoc cannot convert ${inputFormat} to ${outputFormat}.`
    );
  }

  const args = [
    "--sandbox",

    "--from", from,

    "--to", to,

    "--standalone",

    "--wrap=none",

    "--output", outputPath,

    inputPath,
  ];

  await runProcess(
    getPandocPath(),
    args,
    {
      cwd: path.dirname(outputPath),
    }
  );

  const stats = await fs.stat(outputPath);

  if (!stats.isFile() || stats.size === 0) {
    throw new Error(
      "Pandoc did not produce a valid output file."
    );
  }

  return outputPath;
}

module.exports = {
  convertWithPandoc,
};