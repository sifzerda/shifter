const { test } = require("node:test");
const assert = require("node:assert/strict");
const { resolveAudioEncoding, canCopyAudio } = require("../electron/utils/audioEncoding.cjs");

const mp3 = { codec_name: "mp3", sample_rate: "44100", channels: 2, bit_rate: "128000" };

test("automatic audio encoding uses source bitrate instead of manual options", () => {
  assert.deepEqual(resolveAudioEncoding("mp3", mp3, { bitrate: 320, sampleRate: 96000, channels: "1" }).args, ["-ar", "44100", "-ac", "2", "-b:a", "128000"]);
  assert.deepEqual(resolveAudioEncoding("wav", mp3), { args: ["-ar", "44100", "-ac", "2"], codec: "pcm_s16le" });
  assert.equal(resolveAudioEncoding("mp3", { ...mp3, bit_rate: "150000" }).args.at(-1), "128000");
});

test("automatic audio encoding preserves known depth and handles format limits", () => {
  const pcm = { sample_rate: "96000", channels: 2, bits_per_raw_sample: "24" };
  assert.equal(resolveAudioEncoding("wav", pcm).codec, "pcm_s24le");
  assert.deepEqual(resolveAudioEncoding("flac", pcm).args.slice(-4), ["-sample_fmt", "s32", "-bits_per_raw_sample", "24"]);
  assert.equal(resolveAudioEncoding("opus", mp3).args[1], "24000");
  assert.equal(resolveAudioEncoding("mp3", { ...mp3, channels: 6 }).args[3], "2");
  assert.equal(resolveAudioEncoding("wav", { ...pcm, codec_name: "pcm_f32le", bits_per_raw_sample: 32 }).codec, "pcm_f32le");
});

test("manual mode retains chosen encoding settings", () => {
  assert.deepEqual(resolveAudioEncoding("mp3", mp3, { preserveExistingSettings: false, bitrate: 320, sampleRate: 48000, channels: "1" }).args, ["-ar", "48000", "-ac", "1", "-b:a", "320000"]);
  assert.equal(resolveAudioEncoding("wav", mp3, { preserveExistingSettings: false, bitDepth: 24 }).codec, "pcm_s24le");
  assert.throws(() => resolveAudioEncoding("mp3", mp3, { preserveExistingSettings: false, sampleRate: 96000 }), /sample rate/);
});


test("stream copying is restricted to compatible codecs in automatic mode", () => {
  assert.equal(canCopyAudio("m4a", { codec_name: "aac" }), true);
  assert.equal(canCopyAudio("aac", { codec_name: "aac" }), true);
  assert.equal(canCopyAudio("mp3", mp3), true);
  assert.equal(canCopyAudio("wav", mp3), false);
  assert.equal(canCopyAudio("wav", { codec_name: "pcm_s24le" }), true);
  assert.equal(canCopyAudio("aiff", { codec_name: "pcm_s24le" }), false);
  assert.equal(canCopyAudio("mp3", mp3, { preserveExistingSettings: false }), false);
  assert.equal(canCopyAudio("ogg", { codec_name: "opus" }), false);
  assert.equal(canCopyAudio("unknown", mp3), false);
});
