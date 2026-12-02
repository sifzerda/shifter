// electron/ipc/converterFiles.cjs

const fs = require("node:fs/promises");
const path = require("node:path");

const MAX_FILES_PER_IMPORT = 500;

async function getConverterInputExtensions() {
    const { INPUT_FORMATS, getOutputFormats } = await import("../../shared/formats.js");
    return [...new Set(Object.values(INPUT_FORMATS).flat())].filter((extension) => getOutputFormats(extension).length);
}

async function describeConverterFiles(paths) {
    if (
        !Array.isArray(paths) || paths.length > MAX_FILES_PER_IMPORT
    ) {
        throw new Error(`Select up to ${MAX_FILES_PER_IMPORT} files at a time.`);
    }

    const { getOutputFormats } = await import("../../shared/formats.js");

    const files = [];
    const seen = new Set();

    let rejected = 0;

    for (const input of paths) {
        if (
            typeof input !== "string" || !path.isAbsolute(input)
        ) {
            rejected++;
            continue;
        }

        const filePath = path.resolve(input);

        const extension = path
            .extname(filePath)
            .slice(1)
            .toLowerCase();

        if (seen.has(filePath)) {
            continue;
        }

        seen.add(filePath);

        if (!getOutputFormats(extension).length) {
            rejected++;
            continue;
        }

        const stats = await fs
            .stat(filePath)
            .catch(() => null);

        if (!stats?.isFile()) {
            rejected++;
            continue;
        }

        files.push({
            path: filePath,
            name: path.basename(filePath),
            size: stats.size,
            extension,
        });
    }

    return {
        files,
        rejected,
    };
}

module.exports = {
    describeConverterFiles, getConverterInputExtensions,
};