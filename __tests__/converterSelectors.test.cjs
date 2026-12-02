const { test } = require("node:test");
const assert = require("node:assert/strict");

test("queue counts ignore progress and unrelated categories but track retryable status", async () => {
    const { selectQueueCounts } = await import("../src/utils/converterSelectors.js");
    const files = [
        { category: "video", status: "pending" },
        { category: "video", status: "failed" },
        { category: "video", status: "completed" },
        { category: "video", status: "converting", progress: 10 },
        { category: "video", status: "cancelled" },
        { category: "audio", status: "pending" },
    ];
    const state = { category: "video", files };
    const expected = { totalCount: 5, pendingCount: 2, completedCount: 1 };
    assert.deepEqual(selectQueueCounts(state), expected);
    assert.deepEqual(selectQueueCounts({ ...state, files: files.map((file) => ({ ...file, progress: 50 })) }), expected);
    assert.deepEqual(selectQueueCounts({ ...state, category: "audio" }), { totalCount: 1, pendingCount: 1, completedCount: 0 });
    assert.deepEqual(selectQueueCounts({ ...state, files: files.map((file) => file.status === "converting" ? { ...file, status: "completed" } : file) }), { ...expected, completedCount: 2 });
});

test("audio flags retain empty, lossy, lossless and mixed format behavior", async () => {
    const { selectAudioOptions } = await import("../src/utils/converterSelectors.js");
    const flags = (...formats) => selectAudioOptions({ files: formats.map((outputFormat) => ({ category: "audio", outputFormat })) });
    assert.deepEqual(flags(), { showBitrate: true, showDepth: true, hasFlac: false });
    assert.deepEqual(flags("mp3"), { showBitrate: true, showDepth: false, hasFlac: false });
    assert.deepEqual(flags("wav"), { showBitrate: false, showDepth: true, hasFlac: false });
    assert.deepEqual(flags("flac", "mp3"), { showBitrate: true, showDepth: true, hasFlac: true });
});

test("document flags distinguish PDF input and output and ignore image-to-PDF jobs", async () => {
    const { selectDocumentOptions } = await import("../src/utils/converterSelectors.js");
    const image = { category: "image", outputFormat: "pdf" };
    const input = { category: "document", extension: "pdf", outputFormat: "png" };
    const output = { category: "document", extension: "docx", outputFormat: "pdf" };
    assert.deepEqual(selectDocumentOptions({ files: [image] }), { hasPDFInput: false, hasPDFOutput: false });
    assert.deepEqual(selectDocumentOptions({ files: [image, input] }), { hasPDFInput: true, hasPDFOutput: false });
    assert.deepEqual(selectDocumentOptions({ files: [image, output] }), { hasPDFInput: false, hasPDFOutput: true });
    assert.deepEqual(selectDocumentOptions({ files: [input, output] }), { hasPDFInput: true, hasPDFOutput: true });
});
