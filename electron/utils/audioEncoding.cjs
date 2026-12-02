const { clamp } = require("./numbers.cjs");

const LOSSY = new Set(["mp3", "aac", "m4a", "ogg", "wma", "opus"]);
const MP3_RATES = [8000, 11025, 12000, 16000, 22050, 24000, 32000, 44100, 48000];
const AAC_RATES = [7350, 8000, 11025, 12000, 16000, 22050, 24000, 32000, 44100, 48000, 64000, 88200, 96000];
const RATES = { mp3: MP3_RATES, aac: AAC_RATES, m4a: AAC_RATES, opus: [8000, 12000, 16000, 24000, 48000], wma: [8000, 11025, 16000, 22050, 32000, 44100, 48000] };
const MANUAL_RATES = [8000, 16000, 22050, 24000, 32000, 44100, 48000, 88200, 96000, 192000];

function positive(value) {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : null;
}

function resolveAudioEncoding(format, stream, settings = {}) {
  const preserve = settings.preserveExistingSettings !== false;
  const sourceRate = positive(stream.sample_rate);
  const sourceChannels = positive(stream.channels);
  const sourceBitrate = positive(stream.bit_rate);
  const sourceDepth = positive(stream.bits_per_raw_sample) || positive(stream.bits_per_sample);
  const args = [];
  let rate = preserve || !settings.sampleRate || settings.sampleRate === "original" ? sourceRate : Number(settings.sampleRate);
  if (!preserve && settings.sampleRate && settings.sampleRate !== "original" && !MANUAL_RATES.includes(rate)) throw new Error("Invalid sample rate.");
  if (rate && Object.hasOwn(RATES, format) && !RATES[format].includes(rate)) {
    if (!preserve && settings.sampleRate && settings.sampleRate !== "original") throw new Error("Selected sample rate is not supported by this output format.");
    rate = RATES[format].filter(value => value <= rate).at(-1);
    if (!rate) throw new Error("No supported output sample rate at or below the source rate.");
  }
  if (rate) args.push("-ar", String(rate));
  let channels = preserve || !["1", "2"].includes(String(settings.channels)) ? sourceChannels : Number(settings.channels);
  if (["mp3", "wma"].includes(format) && channels > 2) channels = 2;
  if (channels) args.push("-ac", String(channels));

  if (LOSSY.has(format)) {
    let bitrate = preserve ? Math.min(sourceBitrate || 192000, 320000) : Math.round(clamp(settings.bitrate, 32, 320, 192)) * 1000;
    if (format === "mp3") {
      const rates = rate && rate < 32000 ? [8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160] : [32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320];
      bitrate = rates.filter(value => value * 1000 <= bitrate).at(-1) * 1000;
      if (!bitrate) throw new Error("Source bitrate is below the supported MP3 bitrate range.");
    }
    args.push("-b:a", String(Math.floor(bitrate)));
  }

  let codec = null;
  if (["wav", "aiff", "flac"].includes(format)) {
    const maxDepth = format === "flac" ? 24 : 32;
    const depth = preserve ? Math.min(sourceDepth || 16, maxDepth) : Number(settings.bitDepth || 16);
    const supported = format === "flac" ? [16, 24] : [8, 16, 24, 32];
    const selected = supported.find(value => value >= depth);
    if (!selected) throw new Error("Unsupported output bit depth.");
    if (format === "flac") {
      args.push("-sample_fmt", selected === 24 ? "s32" : "s16", "-bits_per_raw_sample", String(selected));
    } else {
      const endian = format === "wav" ? "le" : "be";
      const float = preserve && /^pcm_f(32|64)/.test(stream.codec_name || "");
      codec = float ? `pcm_f${sourceDepth === 64 ? 64 : 32}${endian}` : selected === 8 ? (format === "wav" ? "pcm_u8" : "pcm_s8") : `pcm_s${selected}${endian}`;
    }
  }
  return { args, codec };
}

// Conservative codec allowlist: do not change the expected output codec family.
const COPY_CODECS = {
  mp3: ["mp3"], aac: ["aac"], m4a: ["aac", "alac"],
  ogg: ["vorbis"], opus: ["opus"], flac: ["flac"], wma: ["wmav2"],
  wav: ["pcm_u8", "pcm_s16le", "pcm_s24le", "pcm_s32le", "pcm_f32le", "pcm_f64le"],
  aiff: ["pcm_s8", "pcm_s16be", "pcm_s24be", "pcm_s32be", "pcm_f32be", "pcm_f64be"],
};

function canCopyAudio(format, stream, settings = {}) {
  return settings.preserveExistingSettings !== false && Object.hasOwn(COPY_CODECS, format) && COPY_CODECS[format].includes(stream.codec_name);
}

module.exports = { resolveAudioEncoding, canCopyAudio };
