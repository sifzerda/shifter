// __tests__/converterFiles.test.cjs

const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");

const { describeConverterFiles } = require("../electron/ipc/converterFiles.cjs");

test("converter import accepts supported regular files, deduplicates and skips invalid entries",
    async () => {
        const dir = await fs.mkdtemp(path.join(os.tmpdir(), "shifter-drop-"));

        try {
            const image = path.join(dir, "photo.JPG");
            const audio = path.join(dir, "track.mp3");
            const unsupported = path.join(dir, "program.exe");
            const folder = path.join(dir, "folder.png");

            await Promise.all([
                fs.writeFile(image, "abc"),
                fs.writeFile(audio, "abc"),
                fs.writeFile(unsupported, "abc"),
                fs.mkdir(folder),
            ]);

            const result = await describeConverterFiles([
                image,
                image,
                audio,
                unsupported,
                folder,
                "relative.png",
                path.join(dir, "missing.png"),
            ]);

            assert.deepEqual(result.files.map((file) => file.extension), ["jpg", "mp3"]);

            assert.equal(result.files[0].size, 3);
            assert.equal(result.rejected, 4);

            await assert.rejects(
                describeConverterFiles(Array(501).fill(image)), /500/);
        } finally {
            await fs.rm(dir, {
                recursive: true,
                force: true,
            });
        }
    }
);

test("native picker extensions match supported converter input formats", async () => {
    const { getConverterInputExtensions } = require("../electron/ipc/converterFiles.cjs");
    const { INPUT_FORMATS, getOutputFormats } = await import("../shared/formats.js");
    const extensions = await getConverterInputExtensions();
    assert.deepEqual(extensions, [...new Set(Object.values(INPUT_FORMATS).flat())]);
    assert.ok(extensions.includes("aif"));
    assert.ok(!extensions.includes("opus"));
    assert.ok(extensions.every((extension) => getOutputFormats(extension).length));
});
