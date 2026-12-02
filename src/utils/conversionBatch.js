// src/utils/conversionBatch.js

export function createConversionBatch(cancelJob) {
    let stopped = false;
    let active = null;
    let paused = false;
    let wake = null;

    function release() {
        paused = false;
        const resolve = wake;
        wake = null;
        resolve?.();
    }

    return {
        get stopped() { return stopped; },
        get paused() { return paused; },
        get activeId() { return active?.id ?? null; },
        pause() {
            if (stopped || paused) return false;
            paused = true;
            return true;
        },
        resume() {
            if (stopped || !paused) return false;
            release();
            return true;
        },
        async waitUntilReady() {
            while (paused && !stopped) await new Promise((resolve) => { wake = resolve; });
            return !stopped;
        },
        setActive(file) { active = file; },
        async stop() {
            if (stopped) return false;
            stopped = true;
            release();
            if (!active || !["audio", "video"].includes(active.category)) return false;
            return cancelJob(active.id);
        },
    };
}
