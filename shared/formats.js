// shared/formats.js

import {
    DOCUMENT_INPUT_FORMATS,
    DOCUMENT_OUTPUT_FORMATS,
    getDocumentOutputFormats,
} from "./documentFormats.js";

export {
    DEFAULT_DOCUMENT_SETTINGS,
} from "./documentFormats.js";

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
        "mpg",
        "wmv",
    ],

    document: DOCUMENT_INPUT_FORMATS,
};

export const OUTPUT_FORMATS = {
    image: [
        "png",
        "jpg",
        "webp",
        "gif",
        "tiff",
        "avif",
        "pdf",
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
        "mpeg",
        "mpg",
        "wmv",
    ],

    document: DOCUMENT_OUTPUT_FORMATS,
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
    if (format === "mpg") return "mpeg";
    if (format === "htm") return "html";
    if (format === "markdown") return "md";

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
    const normalized =
        normalizeFormat(extension);

    const category =
        getCategory(normalized);

    if (!category) return [];

    if (category === "document") {
        return getDocumentOutputFormats(normalized);
    }

    if (category === "video") {
        return [
            ...OUTPUT_FORMATS.video,
            ...VIDEO_AUDIO_FORMATS,
        ];
    }

    return OUTPUT_FORMATS[category].filter(
        (format) => format !== normalized
    );
}

export const AVAILABLE_CONVERTERS = [
    "image",
    "audio",
    "video",
    "document",
];

export const DEFAULT_IMAGE_SETTINGS = {
    preserveExistingSettings: true,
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
    pdfPageSize: "A4",
    pdfOrientation: "auto",
    pdfMargin: 10,
    pdfImageDpi: 150,
    pdfLossless: true,
};

export const DEFAULT_AUDIO_SETTINGS = {
    preserveExistingSettings: true,
    bitDepth: 16,
    bitrate: 192,
    sampleRate: "original",
    channels: "original",
    volume: 100,
    preserveMetadata: true,
    trimStart: "",
    trimEnd: "",
};

export const VIDEO_CODECS = {
    mp4: ["h264", "h265", "mpeg4"],
    webm: ["vp8", "vp9"],
    mkv: ["h264", "h265", "vp8", "vp9", "mpeg4"],
    avi: ["mpeg4", "h264"],
    mov: ["h264", "h265", "mpeg4"],
    mpeg: ["mpeg2"],
    wmv: ["wmv2"],
};

export const VIDEO_AUDIO_FORMATS = [
    "mp3",
    "wav",
    "flac",
    "aac",
    "ogg",
    "m4a",
    "wma",
    "aiff",
    "opus",
];

export const DEFAULT_VIDEO_SETTINGS = {
    preserveExistingSettings: true,
    codec: "auto",
    resolution: "original",
    frameRate: "original",
    quality: "balanced",
    preset: "medium",
    audioBitrate: 192,
    removeAudio: false,
    preserveMetadata: true,
    trimStart: "",
    trimEnd: "",
};