const { test } = require("node:test");
const assert = require("node:assert/strict");
const { resolveVideoPreservation } = require("../electron/utils/videoEncoding.cjs");
const video = { codec_name: "h264", bit_rate: "1500000" };
const audio = { codec_name: "aac", bit_rate: "128000" };
test("video preservation independently selects compatible streams", () => {
  assert.deepEqual(resolveVideoPreservation("mp4", video, audio), { preserve: true, videoCopy: true, audioCopy: true, videoBitrate: 1500000, audioBitrate: 128000 });
  assert.equal(resolveVideoPreservation("webm", video, { codec_name: "opus" }).audioCopy, true);
  assert.equal(resolveVideoPreservation("webm", video, audio).videoCopy, false);
  assert.equal(resolveVideoPreservation("mp4", video, { codec_name: "opus" }).audioCopy, false);
});
test("manual settings disable copying and missing audio is handled", () => {
  const plan = resolveVideoPreservation("mp4", video, audio, { preserveExistingSettings: false });
  assert.equal(plan.videoCopy, false);
  assert.equal(plan.audioCopy, false);
  assert.equal(resolveVideoPreservation("mp4", {}, undefined).audioBitrate, null);
});
