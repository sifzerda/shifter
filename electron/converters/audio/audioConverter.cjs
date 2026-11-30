// electron/converters/audio/audioConverter.cjs

const fs = require("node:fs/promises");
const path = require("node:path");

const { reserveOutputPath } = require("../../utils/outputPath.cjs");
const { probeMedia, runFFmpeg } = require("../../utils/ffmpeg.cjs");

const INPUT_FORMATS = new Set([
  // Audio
  "mp3",
  "wav",
  "flac",
  "aac",
  "ogg",
  "m4a",
  "wma",
  "aiff",
  "aif",
  "opus",

  // Video (audio extraction)
  "mp4",
  "webm",
  "avi",
  "mov",
  "mkv",
  "mpeg",
  "mpg",
  "wmv",
]);

const CODECS = {
  mp3: {
    codec: "libmp3lame",
    bitrate: true,
  },

  wav: {
    codec: "pcm_s16le",
    bitrate: false,
  },

  flac: {
    codec: "flac",
    bitrate: false,
  },

  aac: {
    codec: "aac",
    bitrate: true,
  },

  ogg: {
    codec: "libvorbis",
    bitrate: true,
  },

  m4a: {
    codec: "aac",
    bitrate: true,
  },

  wma: {
    codec: "wmav2",
    bitrate: true,
  },

  aiff: {
    codec: "pcm_s16be",
    bitrate: false,
  },

  opus: {
    codec: "libopus",
    bitrate: true,
  },
};

function clamp(value, min, max, fallback) {
  const number = Number(value);

  return Number.isFinite(number)
    ? Math.min(max, Math.max(min, number))
    : fallback;
}

function getTrimRange(settings, duration) {
  const start = clamp(
    settings.trimStart,
    0,
    duration || Number.MAX_SAFE_INTEGER,
    0
  );

  const end =
    settings.trimEnd === "" ||
    settings.trimEnd == null
      ? duration || null
      : clamp(
          settings.trimEnd,
          0,
          duration || Number.MAX_SAFE_INTEGER,
          duration
        );

  if (end !== null && end <= start) {
    throw new Error(
      "Trim end must be greater than trim start."
    );
  }

  return {
    start,
    length: end === null ? 0 : end - start,
  };
}

async function convertAudio({
  inputPath,
  outputFolder,
  outputFormat,
  settings = {},
  onProgress = () => {},
}) {
  const extension = path.extname(inputPath)
    .slice(1)
    .toLowerCase();

  if (!INPUT_FORMATS.has(extension)) {
    throw new Error(
      "Unsupported input audio format."
    );
  }

  if (!Object.hasOwn(CODECS, outputFormat)) {
    throw new Error(
      "Unsupported output audio format."
    );
  }

  const inputStats = await fs.stat(inputPath);

  if (!inputStats.isFile()) {
    throw new Error("Invalid input file.");
  }

  const metadata = await probeMedia(inputPath);

  const audioStream = metadata.streams?.find(
    (stream) => stream.codec_type === "audio"
  );

  if (!audioStream) {
    throw new Error(
      "The selected file contains no audio stream."
    );
  }

  const sourceDuration = Number(
    metadata.format?.duration ||
    audioStream.duration
  );

  const duration =
    Number.isFinite(sourceDuration) &&
    sourceDuration > 0
      ? sourceDuration
      : 0;

  const trim = getTrimRange(settings, duration);

  const config = CODECS[outputFormat];

  const bitrate = Math.round(
    clamp(settings.bitrate, 32, 320, 192)
  );

  const volume = clamp(
    settings.volume,
    0,
    200,
    100
  );

  const args = [
    "-y",
    "-protocol_whitelist", "file",
  ];

  if (trim.start > 0) {
    args.push("-ss", String(trim.start));
  }

  args.push(
    "-i", inputPath,

    // Select the first audio stream.
    "-map", "0:a:0",

    // Ignore video, subtitles and data streams.
    "-vn",
    "-sn",
    "-dn",

    "-c:a", config.codec
  );

  if (trim.length > 0) {
    args.push("-t", String(trim.length));
  }

  if (config.bitrate) {
    args.push("-b:a", `${bitrate}k`);
  }

  // Preserve the original sample rate unless
  // a specific output rate is selected.
  if (
    settings.sampleRate &&
    settings.sampleRate !== "original"
  ) {
    const rate = Number(settings.sampleRate);

    const supportedRates = [
      8000,
      16000,
      22050,
      24000,
      32000,
      44100,
      48000,
      88200,
      96000,
      192000,
    ];

    if (!supportedRates.includes(rate)) {
      throw new Error("Invalid sample rate.");
    }

    args.push("-ar", String(rate));
  }

  if (["1", "2"].includes(String(settings.channels))) {
    args.push(
      "-ac",
      String(settings.channels)
    );
  }

  if (volume !== 100) {
    args.push(
      "-af",
      `volume=${volume / 100}`
    );
  }

  args.push(
    "-map_metadata",
    settings.preserveMetadata === false
      ? "-1"
      : "0"
  );

  args.push("-map_chapters", "-1");

  // Format-specific options.
  if (outputFormat === "flac") {
    args.push("-compression_level", "5");
  }

  if (outputFormat === "mp3") {
    args.push("-id3v2_version", "3");
  }

  if (outputFormat === "m4a") {
    args.push("-movflags", "+faststart");
  }

  const outputPath = await reserveOutputPath(
    inputPath,
    outputFolder,
    outputFormat
  );

  try {
    await runFFmpeg(
      [...args, outputPath],
      {
        duration: trim.length || duration,
        onProgress,
      }
    );

    const outputStats = await fs.stat(outputPath);

    const outputMetadata =
      await probeMedia(outputPath);

    const outputAudio =
      outputMetadata.streams?.find(
        (stream) =>
          stream.codec_type === "audio"
      );

    return {
      outputPath,

      outputSize: outputStats.size,
      originalSize: inputStats.size,

      format: outputFormat,

      duration: Number(
        outputMetadata.format?.duration
      ) || null,

      sampleRate: Number(
        outputAudio?.sample_rate
      ) || null,

      channels: outputAudio?.channels || null,

      bitrate: Number(
        outputAudio?.bit_rate ||
        outputMetadata.format?.bit_rate
      ) || null,

      codec: outputAudio?.codec_name || null,
    };
  } catch (error) {
    await fs.unlink(outputPath).catch(() => {});

    throw error;
  }
}

module.exports = {
  convertAudio,
};