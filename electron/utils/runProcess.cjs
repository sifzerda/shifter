// electron/utils/runProcess.cjs

const { execFile } = require("node:child_process");
const { promisify } = require("node:util");

const execFileAsync = promisify(execFile);

async function runProcess(
  executable,
  args,
  options = {}
) {
  const {
    timeout = 120000,
    cwd,
  } = options;

  try {
    const result = await execFileAsync(
      executable,
      args,
      {
        shell: false,
        windowsHide: true,
        timeout,
        cwd,

        maxBuffer: 16 * 1024 * 1024,

        encoding: "utf8",
      }
    );

    return {
      stdout: result.stdout,
      stderr: result.stderr,
    };
  } catch (error) {
    throw new Error(
      error.stderr?.trim() ||
      error.message ||
      "Document conversion failed."
    );
  }
}

module.exports = {
  runProcess,
};