// electron/converters/video/videoConverter.cjs

const fs = require("node:fs/promises");
const path = require("node:path");

const {
  reserveOutputPath,
} = require("../../utils/outputPath.cjs");

const {
  probeMedia,
  runFFmpeg,
} = require("../../utils/ffmpeg.cjs");

const {
  convertAudio,
} = require("../audio/audioConverter.cjs");

const INPUT_FORMATS = new Set([
  "mp4",
  "webm",
  "avi",
  "mov",
  "mkv",
  "mpeg",
  "mpg",
  "wmv",
]);

const AUDIO_FORMATS = new Set([
  "mp3",
  "wav",
  "flac",
  "aac",
  "ogg",
  "m4a",
  "wma",
  "aiff",
  "opus",
]);

const FORMATS = {
  mp4: {
    defaultCodec: "h264",
    codecs: ["h264", "h265", "mpeg4"],
    audioCodec: "aac",
  },

  webm: {
    defaultCodec: "vp9",
    codecs: ["vp8", "vp9"],
    audioCodec: "libopus",
  },

  mkv: {
    defaultCodec: "h264",
    codecs: ["h264", "h265", "vp8", "vp9", "mpeg4"],
    audioCodec: "aac",
  },

  avi: {
    defaultCodec: "mpeg4",
    codecs: ["mpeg4", "h264"],
    audioCodec: "libmp3lame",
  },

  mov: {
    defaultCodec: "h264",
    codecs: ["h264", "h265", "mpeg4"],
    audioCodec: "aac",
  },

  mpeg: {
    defaultCodec: "mpeg2",
    codecs: ["mpeg2"],
    audioCodec: "mp2",
  },

  wmv: {
    defaultCodec: "wmv2",
    codecs: ["wmv2"],
    audioCodec: "wmav2",
  },
};

const ENCODERS = {
  h264: "libx264",
  h265: "libx265",
  vp8: "libvpx",
  vp9: "libvpx-vp9",
  mpeg4: "mpeg4",
  mpeg2: "mpeg2video",
  wmv2: "wmv2",
};

const QUALITY = {
  maximum: {
    h264: 16,
    h265: 18,
    vp8: 10,
    vp9: 18,
    legacy: 2,
  },

  high: {
    h264: 19,
    h265: 21,
    vp8: 16,
    vp9: 24,
    legacy: 3,
  },

  balanced: {
    h264: 23,
    h265: 25,
    vp8: 24,
    vp9: 31,
    legacy: 5,
  },

  small: {
    h264: 28,
    h265: 30,
    vp8: 34,
    vp9: 38,
    legacy: 9,
  },

  smallest: {
    h264: 34,
    h265: 36,
    vp8: 44,
    vp9: 45,
    legacy: 15,
  },
};

const RESOLUTIONS = {
  "480p": [854, 480],
  "720p": [1280, 720],
  "1080p": [1920, 1080],
  "1440p": [2560, 1440],
  "2160p": [3840, 2160],
};

const FRAME_RATES = [
  24,
  25,
  30,
  48,
  50,
  60,
  120,
];

const PRESETS = [
  "ultrafast",
  "superfast",
  "veryfast",
  "faster",
  "fast",
  "medium",
  "slow",
  "slower",
  "veryslow",
];

function clamp(value, min, max, fallback) {
  const number = Number(value);

  return Number.isFinite(number)
    ? Math.max(min, Math.min(max, number))
    : fallback;
}

function parseFrameRate(value) {
  if (!value) return null;

  const [numerator, denominator = 1] =
    String(value).split("/").map(Number);

  if (!denominator) return null;

  const fps = numerator / denominator;

  return Number.isFinite(fps) && fps > 0
    ? Math.round(fps * 100) / 100
    : null;
}

function getTrimRange(settings, duration) {
  const maximum =
    duration || Number.MAX_SAFE_INTEGER;

  const start = clamp(
    settings.trimStart,
    0,
    maximum,
    0
  );

  const hasEnd =
    settings.trimEnd !== "" &&
    settings.trimEnd != null;

  const end = hasEnd
    ? clamp(
        settings.trimEnd,
        0,
        maximum,
        maximum
      )
    : duration || null;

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

function getCodec(format, requestedCodec) {
  const config = FORMATS[format];

  if (
    !requestedCodec ||
    requestedCodec === "auto"
  ) {
    return config.defaultCodec;
  }

  // Batch files may use different output formats.
  // Fall back to the compatible default.
  return config.codecs.includes(requestedCodec)
    ? requestedCodec
    : config.defaultCodec;
}

function getQualityArguments(
  codec,
  quality,
  preset
) {
  const config =
    QUALITY[quality] || QUALITY.balanced;

  const safePreset = PRESETS.includes(preset)
    ? preset
    : "medium";

  if (codec === "h264" || codec === "h265") {
    return [
      "-crf",
      String(config[codec]),

      "-preset",
      safePreset,
    ];
  }

  if (codec === "vp9") {
    return [
      "-crf",
      String(config.vp9),

      "-b:v",
      "0",

      "-deadline",
      "good",

      "-cpu-used",
      "2",

      "-row-mt",
      "1",
    ];
  }

  if (codec === "vp8") {
    return [
      "-crf",
      String(config.vp8),

      "-b:v",
      "2M",

      "-deadline",
      "good",

      "-cpu-used",
      "2",
    ];
  }

  return [
    "-q:v",
    String(config.legacy),
  ];
}

function getVideoFilters(settings) {
  const filters = [];

  const resolution =
    RESOLUTIONS[settings.resolution];

  if (resolution) {
    const [width, height] = resolution;

    filters.push(
      `scale=w='min(iw,${width})':h='min(ih,${height})':` +
      "force_original_aspect_ratio=decrease:" +
      "force_divisible_by=2"
    );
  } else {
    // Most common video encoders require
    // dimensions divisible by two.
    filters.push(
      "pad=ceil(iw/2)*2:ceil(ih/2)*2"
    );
  }

  return filters;
}

async function convertVideo({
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
      "Unsupported input video format."
    );
  }

  // Extract audio using the existing audio engine.
  if (AUDIO_FORMATS.has(outputFormat)) {
    return convertAudio({
      inputPath,
      outputFolder,
      outputFormat,
      onProgress,

      settings: {
        bitrate: settings.audioBitrate || 192,
        preserveMetadata: settings.preserveMetadata,
        trimStart: settings.trimStart,
        trimEnd: settings.trimEnd,
      },
    });
  }

  if (!Object.hasOwn(FORMATS, outputFormat)) {
    throw new Error(
      "Unsupported output video format."
    );
  }

  const inputStats = await fs.stat(inputPath);

  if (!inputStats.isFile()) {
    throw new Error("Invalid input file.");
  }

  const metadata = await probeMedia(inputPath);

  const videoStream = metadata.streams?.find(
    (stream) =>
      stream.codec_type === "video" &&
      stream.disposition?.attached_pic !== 1
  );

  if (!videoStream) {
    throw new Error(
      "The selected file contains no video stream."
    );
  }

  const audioStream = metadata.streams?.find(
    (stream) => stream.codec_type === "audio"
  );

  const sourceDuration = Number(
    metadata.format?.duration ||
    videoStream.duration
  );

  const duration =
    Number.isFinite(sourceDuration) &&
    sourceDuration > 0
      ? sourceDuration
      : 0;

  const trim = getTrimRange(
    settings,
    duration
  );

  const config = FORMATS[outputFormat];

  const codec = getCodec(
    outputFormat,
    settings.codec
  );

  const args = [
    "-y",
    "-protocol_whitelist",
    "file",
  ];

  if (trim.start > 0) {
    args.push(
      "-ss",
      String(trim.start)
    );
  }

  args.push(
    "-i",
    inputPath,

    "-map",
    `0:${videoStream.index}`,

    "-sn",
    "-dn"
  );

  if (trim.length > 0) {
    args.push(
      "-t",
      String(trim.length)
    );
  }

  // Video encoder.
  args.push(
    "-c:v",
    ENCODERS[codec]
  );

  args.push(
    ...getQualityArguments(
      codec,
      settings.quality,
      settings.preset
    )
  );

  // Use a widely supported pixel format.
  args.push(
    "-pix_fmt",
    "yuv420p"
  );

  // Resolution and dimensions.
  const filters = getVideoFilters(settings);

  if (filters.length) {
    args.push(
      "-vf",
      filters.join(",")
    );
  }

  // Frame rate.
  const frameRate = Number(
    settings.frameRate
  );

  if (FRAME_RATES.includes(frameRate)) {
    args.push(
      "-r",
      String(frameRate)
    );
  } else if (outputFormat === "mpeg") {
    // MPEG-2 requires compatible frame rates.
    const sourceRate = parseFrameRate(
      videoStream.avg_frame_rate
    );

    const supported = [
      23.98,
      24,
      25,
      29.97,
      30,
      50,
      59.94,
      60,
    ];

    if (!supported.includes(sourceRate)) {
      args.push("-r", "30");
    }
  }

  // Audio settings.
  if (settings.removeAudio || !audioStream) {
    args.push("-an");
  } else {
    const audioBitrate = Math.round(
      clamp(
        settings.audioBitrate,
        64,
        320,
        192
      )
    );

    args.push(
      "-map",
      "0:a:0",

      "-c:a",
      config.audioCodec,

      "-b:a",
      `${audioBitrate}k`,

      "-ar",
      "48000",

      "-ac",
      "2"
    );
  }

  // Metadata.
  args.push(
    "-map_metadata",
    settings.preserveMetadata === false
      ? "-1"
      : "0",

    "-map_chapters",
    "-1"
  );

  // MP4 and MOV optimisation.
  if (
    outputFormat === "mp4" ||
    outputFormat === "mov"
  ) {
    args.push(
      "-movflags",
      "+faststart"
    );

    if (codec === "h265") {
      args.push(
        "-tag:v",
        "hvc1"
      );
    }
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

    const outputStats = await fs.stat(
      outputPath
    );

    const outputMetadata = await probeMedia(
      outputPath
    );

    const outputVideo =
      outputMetadata.streams?.find(
        (stream) =>
          stream.codec_type === "video"
      );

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

      width: outputVideo?.width || null,
      height: outputVideo?.height || null,

      duration: Number(
        outputMetadata.format?.duration
      ) || null,

      frameRate: parseFrameRate(
        outputVideo?.avg_frame_rate
      ),

      codec: outputVideo?.codec_name || null,

      videoBitrate: Number(
        outputVideo?.bit_rate
      ) || null,

      bitrate: Number(
        outputMetadata.format?.bit_rate
      ) || null,

      audioCodec: outputAudio?.codec_name || null,

      sampleRate: Number(
        outputAudio?.sample_rate
      ) || null,

      channels: outputAudio?.channels || null,
    };
  } catch (error) {
    await fs.unlink(outputPath).catch(() => {});

    throw error;
  }
}

module.exports = {
  convertVideo,
};