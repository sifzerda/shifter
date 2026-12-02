// electron/converters/video/videoConverter.cjs

const { resolveVideoPreservation } = require("../../utils/videoEncoding.cjs");
const { resolveAudioEncoding } = require("../../utils/audioEncoding.cjs");
const { getTrimRange } = require("../../utils/mediaSettings.cjs");
const { clamp } = require("../../utils/numbers.cjs");
const fs = require("node:fs/promises");
const path = require("node:path");

const {
  withReservedOutput,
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

  const preserve = settings.preserveExistingSettings !== false;

  // Extract audio using the existing audio engine.
  if (AUDIO_FORMATS.has(outputFormat)) {
    return convertAudio({
      inputPath,
      outputFolder,
      outputFormat,
      onProgress,

      settings: {
        preserveExistingSettings: preserve,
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

  const trim = preserve ? { start: 0, length: 0 } : getTrimRange(settings, duration);
  const plan = resolveVideoPreservation(outputFormat, videoStream, audioStream, settings);

  const config = FORMATS[outputFormat];

  const codec = getCodec(
    outputFormat,
    preserve ? "auto" : settings.codec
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

  if (plan.videoCopy) {
    args.push("-c:v", "copy");
  } else {
    args.push("-c:v", ENCODERS[codec]);
    if (preserve && plan.videoBitrate) {
      args.push("-b:v", String(Math.floor(plan.videoBitrate)));
      if (["h264", "h265"].includes(codec)) args.push("-preset", "medium");
    } else {
      args.push(...getQualityArguments(codec, preserve ? "balanced" : settings.quality, preserve ? "medium" : settings.preset));
    }
    args.push("-pix_fmt", "yuv420p");
    const filters = getVideoFilters(preserve ? {} : settings);
    if (filters.length) args.push("-vf", filters.join(","));
    const frameRate = Number(settings.frameRate);
    if (!preserve && FRAME_RATES.includes(frameRate)) {
      args.push("-r", String(frameRate));
    } else if (outputFormat === "mpeg") {
      const sourceRate = parseFrameRate(videoStream.avg_frame_rate);
      const supported = [23.98, 24, 25, 29.97, 30, 50, 59.94, 60];
      if (!supported.includes(sourceRate)) {
        const lower = supported.filter(rate => rate <= sourceRate).at(-1);
        if (preserve && !lower) throw new Error("Source frame rate is below supported MPEG-2 rates.");
        args.push("-r", String(lower || 30));
      }
    }
  }

  // Audio and video can be copied independently.
  if ((!preserve && settings.removeAudio) || !audioStream) {
    args.push("-an");
  } else {
    args.push("-map", `0:${audioStream.index}`);
    if (plan.audioCopy) {
      args.push("-c:a", "copy");
    } else if (preserve) {
      const audioFormat = { aac: "aac", libopus: "opus", libmp3lame: "mp3", wmav2: "wma" }[config.audioCodec];
      args.push("-c:a", config.audioCodec);
      if (audioFormat) {
        args.push(...resolveAudioEncoding(audioFormat, audioStream, { preserveExistingSettings: true }).args);
      } else {
        // MPEG program streams use MP2; restrict to standard rates and mono/stereo.
        const rate = [32000, 44100, 48000].filter(value => value <= Number(audioStream.sample_rate)).at(-1);
        if (!rate) throw new Error("Source sample rate is too low for MPEG audio.");
        const bitrate = [32, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320].filter(value => value * 1000 <= (plan.audioBitrate || 192000)).at(-1);
        if (!bitrate) throw new Error("Source bitrate is too low for MPEG audio.");
        args.push("-ar", String(rate), "-ac", String(Math.min(Number(audioStream.channels) || 2, 2)), "-b:a", `${bitrate}k`);
      }
    } else {
      const audioBitrate = Math.round(clamp(settings.audioBitrate, 64, 320, 192));
      args.push("-c:a", config.audioCodec, "-b:a", `${audioBitrate}k`, "-ar", "48000", "-ac", "2");
    }
  }

  // Metadata.
  args.push(
    "-map_metadata",
    !preserve && settings.preserveMetadata === false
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

    if ((!plan.videoCopy && codec === "h265") || (plan.videoCopy && videoStream.codec_name === "hevc")) {
      args.push(
        "-tag:v",
        "hvc1"
      );
    }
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
  });
}

module.exports = {
  convertVideo,
};