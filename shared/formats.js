
// shared/formats.js

export const CATEGORIES = {
  IMAGE: "image",
  AUDIO: "audio",
  VIDEO: "video",
  DOCUMENT: "document",
};

export const INPUT_FORMATS = {
  image: [
    "png",
    "jpg",
    "jpeg",
    "webp",
    "gif",
    "tiff",
    "tif",
    "svg",
    "avif",
  ],

  audio: [
    "mp3",
    "wav",
    "flac",
    "aac",
    "ogg",
    "m4a",
    "wma",
    "aiff",
  ],

  video: [
    "mp4",
    "webm",
    "avi",
    "mov",
    "mkv",
    "mpeg",
    "wmv",
  ],

  document: [
    "pdf",
    "docx",
    "doc",
    "txt",
    "rtf",
    "odt",
    "html",
    "md",
  ],
};

export const OUTPUT_FORMATS = {
  image: [
    "png",
    "jpg",
    "webp",
    "gif",
    "tiff",
    "avif",
  ],

audio: [
  "mp3",
  "wav",
  "flac",
  "aac",
  "ogg",
  "m4a",
  "wma",
  "aiff",
  "opus",
],

  video: [
    "mp4",
    "webm",
    "avi",
    "mov",
    "mkv",
  ],

  document: [
    "pdf",
    "docx",
    "txt",
    "rtf",
    "odt",
    "html",
    "md",
  ],
};

export const DEFAULT_FORMATS = {
  image: "png",
  audio: "mp3",
  video: "mp4",
  document: "pdf",
};

export function normalizeFormat(extension) {
  const format = extension
    .toLowerCase()
    .replace(/^\./, "");

  if (format === "jpeg") return "jpg";
  if (format === "tif") return "tiff";
  if (format === "aif") return "aiff";

  return format;
}

export function getCategory(extension) {
  const normalized = normalizeFormat(extension);

  return (
    Object.keys(INPUT_FORMATS).find((category) =>
      INPUT_FORMATS[category].includes(normalized)
    ) || null
  );
}

export function getOutputFormats(extension) {
  const normalized = normalizeFormat(extension);
  const category = getCategory(normalized);

  if (!category) return [];

  return OUTPUT_FORMATS[category].filter(
    (format) => format !== normalized
  );
}

export const AVAILABLE_CONVERTERS = [
  "image",
  "audio",
];

export const DEFAULT_IMAGE_SETTINGS = {
  quality: 90,
  compressionLevel: 6,
  width: "",
  height: "",
  maintainAspectRatio: true,
  preserveMetadata: false,
  preserveTransparency: true,
  preserveAnimation: true,
  background: "#ffffff",
  lossless: false,
};

export const DEFAULT_AUDIO_SETTINGS = {
  bitrate: 192,
  sampleRate: "original",
  channels: "original",
  volume: 100,
  preserveMetadata: true,
  trimStart: "",
  trimEnd: "",
};