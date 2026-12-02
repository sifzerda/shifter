// src/utils/conversionBatch.js

export function createConversionBatch(cancelJob) {
    let stopped = false;
    let active = null;

    return {
        get stopped() { return stopped; },
        setActive(file) { active = file; },
        async stop() {
            if (stopped) return false;
            stopped = true;
            if (!active || !["audio", "video"].includes(active.category)) return false;
            return cancelJob(active.id);
        },
    };
}
