// src/utils/conversionTiming.js

export function createConversionTiming(total, now = () => performance.now()) {
    let elapsed = 0;
    let activeSince = null;
    let progress = null;
    let finished = 0;
    let successful = 0;
    let successfulSeconds = 0;

    return {
        start() {
            activeSince = now();
            progress = null;
        },
        report(value) {
            if (activeSince === null || !Number.isFinite(value)) return;
            progress = Math.max(progress ?? 0, Math.min(99, Math.max(0, value)));
        },
        finish(completed) {
            if (activeSince === null) return;
            const seconds = Math.max(0, (now() - activeSince) / 1000);
            elapsed += seconds;
            finished++;
            if (completed) {
                successful++;
                successfulSeconds += seconds;
            }
            activeSince = null;
            progress = null;
        },
        snapshot() {
            const active = activeSince !== null;
            const fileElapsed = active ? Math.max(0, (now() - activeSince) / 1000) : 0;
            const fileRemaining = active && fileElapsed >= 2 && progress >= 5 ? Math.max(0, fileElapsed * (100 - progress) / progress) : null;
            const pending = Math.max(0, total - finished - Number(active));
            const average = successful ? successfulSeconds / successful : null;
            const remaining = (active && fileRemaining === null) || (pending && average === null) ? null : (fileRemaining ?? 0) + pending * (average ?? 0);
            return { total, finished, active, fileElapsed, fileRemaining, elapsed: elapsed + fileElapsed, remaining, percent: total ? Math.min(100, (finished + (active ? (progress ?? 0) / 100 : 0)) / total * 100) : 0 };
        },
    };
}
