// electron/utils/runProcess.cjs

const { execCancelable: execFileAsync, checkCancelled } = require("./cancellation.cjs");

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
    checkCancelled();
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