const { test } = require("node:test");
const assert = require("node:assert/strict");
const { summarizeMedia } = require("../electron/utils/fileInformation.cjs");

test("media information separates audio, video and container bitrates and ignores cover art", () => {
    const result = summarizeMedia({ format: { duration: "12.5", bit_rate: "700000" }, streams: [
        { codec_type: "video", disposition: { attached_pic: 1 }, width: 500 },
        { codec_type: "video", codec_name: "h264", width: 1920, height: 1080, avg_frame_rate: "30000/1001", bit_rate: "500000" },
        { codec_type: "audio", codec_name: "aac", bit_rate: "128000", sample_rate: "44100", channels: 2, bits_per_sample: 0 },
    ] });
    assert.equal(result.width, 1920);
    assert.equal(result.audioBitrate, 128000);
    assert.equal(result.videoBitrate, 500000);
    assert.equal(result.containerBitrate, 700000);
    assert.equal(result.frameRate, 30000 / 1001);
    assert.equal(result.bitDepth, null);
    assert.equal(summarizeMedia({ streams: [{ codec_type: "video", avg_frame_rate: "0/0" }] }).frameRate, null);
});
