// electron/utils/ffmpeg.cjs

const {
  spawn,
  execFile,
} = require("node:child_process");

const { promisify } = require("node:util");

const {
  getFFmpegPath,
  getFFprobePath,
} = require("./binaryPaths.cjs");

const execFileAsync = promisify(execFile);

async function probeMedia(inputPath) {
  const { stdout } = await execFileAsync(
    getFFprobePath(),
    [
      "-v", "error",
      "-protocol_whitelist", "file",
      "-show_format",
      "-show_streams",
      "-of", "json",
      inputPath,
    ],
    {
      windowsHide: true,
      maxBuffer: 8 * 1024 * 1024,
      timeout: 30000,
    }
  );

  return JSON.parse(stdout);
}

async function getMediaDuration(inputPath) {
  const metadata = await probeMedia(inputPath);

  const duration = Number(
    metadata.format?.duration
  );

  return Number.isFinite(duration) && duration > 0
    ? duration
    : 0;
}

function runFFmpeg(
  args,
  {
    duration = 0,
    onProgress = () => {},
  } = {}
) {
  return new Promise((resolve, reject) => {
    const process = spawn(
      getFFmpegPath(),
      [
        "-hide_banner",
        "-nostdin",
        "-loglevel", "error",
        "-progress", "pipe:1",
        "-nostats",
        ...args,
      ],
      {
        windowsHide: true,
        shell: false,
      }
    );

    let stderr = "";
    let buffer = "";
    let lastProgress = -1;

    process.stdout.setEncoding("utf8");
    process.stderr.setEncoding("utf8");

    process.stdout.on("data", (chunk) => {
      buffer += chunk;

      const lines = buffer.split(/\r?\n/);

      buffer = lines.pop() || "";

      for (const line of lines) {
        const separator = line.indexOf("=");

        if (separator === -1) continue;

        const key = line.slice(0, separator);
        const value = line.slice(separator + 1);

        if (key !== "out_time_us") continue;

        if (duration <= 0) continue;

        const microseconds = Number(value);

        if (!Number.isFinite(microseconds)) {
          continue;
        }

        const seconds = microseconds / 1_000_000;

        const progress = Math.min(
          99,
          Math.max(
            0,
            Math.floor(
              (seconds / duration) * 100
            )
          )
        );

        if (progress > lastProgress) {
          lastProgress = progress;
          onProgress(progress);
        }
      }
    });

    process.stderr.on("data", (chunk) => {
      stderr = (stderr + chunk).slice(-16000);
    });

    process.once("error", reject);

    process.once("close", (code) => {
      if (code === 0) {
        onProgress(100);
        resolve();
      } else {
        reject(
          new Error(
            stderr.trim() ||
            `FFmpeg exited with code ${code}.`
          )
        );
      }
    });
  });
}

module.exports = {
  probeMedia,
  getMediaDuration,
  runFFmpeg,
};