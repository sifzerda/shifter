// electron/utils/outputPath.cjs

const fs = require("node:fs/promises");
const path = require("node:path");

async function reserveOutputPath(
  inputPath,
  outputFolder,
  outputFormat
) {
  await fs.mkdir(outputFolder, { recursive: true });

  const { name } = path.parse(inputPath);

  let index = 0;

  while (true) {
    const filename =
      index === 0
        ? `${name}.${outputFormat}`
        : `${name} (${index}).${outputFormat}`;

    const outputPath = path.join(outputFolder, filename);

    try {
      const handle = await fs.open(outputPath, "wx");

      await handle.close();

      return outputPath;
    } catch (error) {
      if (error.code !== "EEXIST") throw error;

      index++;
    }
  }
}

module.exports = { reserveOutputPath };