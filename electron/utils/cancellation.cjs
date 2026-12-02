const { AsyncLocalStorage } = require("node:async_hooks");
const { execFile } = require("node:child_process");
const scope = new AsyncLocalStorage();

function createJob() {
    const controller = new AbortController();
    const job = { signal: controller.signal, committed: false };
    return {
        run: (work) => scope.run(job, work),
        cancel: () => {
            if (job.committed || job.signal.aborted) return false;
            controller.abort(new Error("Conversion cancelled."));
            return true;
        },
        get cancelled() { return job.signal.aborted; },
    };
}

function currentSignal() { return scope.getStore()?.signal; }
function checkCancelled() { currentSignal()?.throwIfAborted(); }
function commitOutput() {
    checkCancelled();
    const job = scope.getStore();
    if (job) job.committed = true;
}

// Wait for close before releasing files owned by a native process.
function watchChild(child) {
    const signal = currentSignal();
    const stop = () => { if (child.exitCode === null && child.signalCode === null) child.kill("SIGKILL"); };
    signal?.addEventListener("abort", stop, { once: true });
    if (signal?.aborted) stop();
    child.once("close", () => signal?.removeEventListener("abort", stop));
}

function execCancelable(executable, args, options) {
    checkCancelled();
    const signal = currentSignal();
    return new Promise((resolve, reject) => {
        let result, failure;
        const child = execFile(executable, args, options, (error, stdout, stderr) => {
            failure = error;
            result = { stdout, stderr };
        });
        watchChild(child);
        child.once("close", () => {
            if (signal?.aborted) return reject(signal.reason);
            if (failure) return reject(failure);
            resolve(result);
        });
    });
}

module.exports = { createJob, currentSignal, checkCancelled, commitOutput, watchChild, execCancelable };
