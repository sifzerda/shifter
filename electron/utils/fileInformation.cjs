const fs = require("node:fs/promises");
const path = require("node:path");

const { positive, parseFrameRate } = require("./numbers.cjs");

function summarizeMedia(metadata) {
    const streams = metadata.streams || [];
    const video = streams.find((s) => s.codec_type === "video" && !s.disposition?.attached_pic);
    const audio = streams.find((s) => s.codec_type === "audio");
    return {
        duration: positive(metadata.format?.duration),
        containerBitrate: positive(metadata.format?.bit_rate),
        width: positive(video?.width),
        height: positive(video?.height),
        videoCodec: video?.codec_name || null,
        videoBitrate: positive(video?.bit_rate),
        frameRate: parseFrameRate(video?.avg_frame_rate) || parseFrameRate(video?.r_frame_rate),
        pixelFormat: video?.pix_fmt || null,
        videoBitDepth: positive(video?.bits_per_raw_sample),
        audioCodec: audio?.codec_name || null,
        audioBitrate: positive(audio?.bit_rate),
        sampleRate: positive(audio?.sample_rate),
        channels: positive(audio?.channels),
        channelLayout: audio?.channel_layout || null,
        bitDepth: positive(audio?.bits_per_raw_sample) || positive(audio?.bits_per_sample),
    };
}

async function inspectFile(filePath) {
    const stats = await fs.stat(filePath);
    if (!stats.isFile()) throw new Error("Not a regular file.");
    const extension = path.extname(filePath).slice(1).toLowerCase();
    const { getCategory } = await import("../../shared/formats.js");
    const category = getCategory(extension);
    const basic = { name: path.basename(filePath), extension, size: stats.size };
    try {
        if (category === "image") {
            const image = await require("sharp")(filePath).metadata();
            return { ...basic, width: image.width, height: image.height, channels: image.channels, pixelFormat: image.space, bitDepth: positive(image.bitsPerSample), imageDepth: image.depth, pages: image.pages };
        }
        if (category === "audio" || category === "video") {
            const { probeMedia } = require("./ffmpeg.cjs");
            return { ...basic, ...summarizeMedia(await probeMedia(filePath, stats)) };
        }
        return basic;
    } catch {
        return { ...basic, warning: "Detailed properties could not be read." };
    }
}

module.exports = { inspectFile, summarizeMedia };
