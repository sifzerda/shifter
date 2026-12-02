// electron/converters/audio/audioConverter.cjs

const { getTrimRange } = require("../../utils/mediaSettings.cjs");
const { resolveAudioEncoding, canCopyAudio } = require("../../utils/audioEncoding.cjs");
const { clamp } = require("../../utils/numbers.cjs");
const fs = require("node:fs/promises");
const path = require("node:path");

const { withReservedOutput } = require("../../utils/outputPath.cjs");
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

  const metadata = await probeMedia(inputPath, inputStats);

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

  const preserve = settings.preserveExistingSettings !== false;
  const trim = getTrimRange(preserve ? {} : settings, duration);

  const config = CODECS[outputFormat];

  const streamCopy = canCopyAudio(outputFormat, audioStream, settings);
  const encoding = streamCopy ? { codec: "copy", args: [] } : resolveAudioEncoding(outputFormat, audioStream, settings);
  const volume = preserve ? 100 : clamp(settings.volume, 0, 200, 100);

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

    "-c:a", encoding.codec || config.codec
  );

  if (!preserve && trim.length > 0) {
    args.push("-t", String(trim.length));
  }

  args.push(...encoding.args);

  if (volume !== 100) {
    args.push(
      "-af",
      `volume=${volume / 100}`
    );
  }

  args.push(
    "-map_metadata",
    !preserve && settings.preserveMetadata === false
      ? "-1"
      : "0"
  );

  args.push("-map_chapters", "-1");

  // Format-specific options.
  if (!streamCopy && outputFormat === "flac") {
    args.push("-compression_level", "5");
  }

  if (outputFormat === "mp3") {
    args.push("-id3v2_version", "3");
  }

  if (outputFormat === "m4a") {
    args.push("-movflags", "+faststart");
  }

  return withReservedOutput(
    inputPath,
    outputFolder,
    outputFormat, async (outputPath) => {
    await runFFmpeg(
      [...args, outputPath],
      {
        duration: trim.length || duration,
        onProgress,
      }
    );

    const outputStats = await fs.stat(outputPath);

    const outputMetadata =
      await probeMedia(outputPath, outputStats);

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
      streamCopy,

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
  });
}

module.exports = {
  convertAudio,
};