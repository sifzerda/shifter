// electron/utils/binaryPaths.cjs

const ffmpegPath = require("ffmpeg-static");
const ffprobe = require("ffprobe-static");

function resolveBinary(binaryPath) {
  if (!binaryPath) {
    throw new Error("Conversion executable is unavailable on this platform.");
  }

  return binaryPath.replace(
    /([\\/])app\.asar([\\/])/, "$1app.asar.unpacked$2"
);
}

function getFFmpegPath() {
  return resolveBinary(ffmpegPath);
}

function getFFprobePath() {
  return resolveBinary(ffprobe.path);
}

module.exports = {
  getFFmpegPath,
  getFFprobePath,
};