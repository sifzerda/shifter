const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

test("non-cancellable jobs reject duplicate IDs and release the ID after completion or failure", async () => {
    const handlers = new Map();
    const module = { exports: {} };
    let finish, fail;
    let received;
    const source = fs.readFileSync(path.join(__dirname, "../electron/ipc/conversionHandlers.cjs"), "utf8");
    const helpers = {
        createHandlerRegistrar: () => (channel, handler) => handlers.set(channel, handler),
        requireAuthorized: (paths, value, message) => {
            const resolved = path.resolve(value);
            if (!paths.has(resolved)) throw new Error(message);
            return resolved;
        },
        registerOutputHandlers() {},
        progressReporter: () => () => {},
    };
    vm.runInNewContext(source, { module, require(name) {
        if (name === "./ipcHelpers.cjs") return helpers;
        if (name === "../utils/pandocPath.cjs") return { isPandocAvailable: () => false };
        if (name === "../utils/cancellation.cjs") return require("../electron/utils/cancellation.cjs");
        if (name === "../converters/images/imageConverter.cjs") return { convertImage: (request) => {
            received = request;
            return new Promise((resolve, reject) => { finish = resolve; fail = reject; });
        } };
        return require(name);
    } });
    const inputPath = path.resolve("image.png");
    const outputFolder = path.resolve("output");
    module.exports.authorizeFiles([inputPath]);
    module.exports.authorizeFolder(outputFolder);
    module.exports.registerConversionHandlers(() => null);
    const convert = handlers.get("conversion:convert");
    const request = { jobId: "test", category: "image", inputPath, outputFolder };
    const first = convert({}, request);
    await assert.rejects(convert({}, request), /Job already running/);
    assert.equal(handlers.get("conversion:cancel")({}, "test"), false);
    assert.equal(received.inputPath, inputPath);
    finish({ outputPath: path.join(outputFolder, "image.jpg") });
    await first;
    const second = convert({}, request);
    fail(new Error("Encoder failed"));
    await assert.rejects(second, /Encoder failed/);
    const third = convert({}, request);
    finish({});
    await third;
});
