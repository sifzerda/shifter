// electron/utils/pandocPath.cjs

const fs = require("node:fs");
const path = require("node:path");

function getPandocPath() {
  const executable =
    process.platform === "win32"
      ? "pandoc.exe"
      : "pandoc";

  const candidates = [
    process.resourcesPath &&
      path.join(
        process.resourcesPath,
        "resources",
        "pandoc",
        executable
      ),

    path.resolve(
      __dirname,
      "../../resources/pandoc",
      executable
    ),
  ].filter(Boolean);

  for (const candidate of candidates) {
    if (
      fs.existsSync(candidate) &&
      fs.statSync(candidate).isFile()
    ) {
      return candidate;
    }
  }

  throw new Error(
    "The bundled Pandoc executable could not be found."
  );
}

function isPandocAvailable() {
  try {
    getPandocPath();

    return true;
  } catch {
    return false;
  }
}

module.exports = {
  getPandocPath,
  isPandocAvailable,
};