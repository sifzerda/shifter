// Keep expensive canvas work bounded, and prioritise the active page over thumbnails.
export function createRenderQueue(limit = 2) {
    let running = 0;
    const pending = [];

    function drain() {
        while (running < limit && pending.length) {
            const job = pending.shift();
            job.signal?.removeEventListener("abort", job.abort);
            if (job.signal?.aborted) {
                job.resolve();
                continue;
            }
            running++;
            Promise.resolve().then(() => {
                if (!job.signal?.aborted) return job.run();
            }).then(job.resolve, job.reject).finally(() => {
                running--;
                drain();
            });
        }
    }

    return function enqueue(run, { signal, priority = false } = {}) {
        return new Promise((resolve, reject) => {
            if (signal?.aborted) return resolve();
            const job = { run, signal, resolve, reject };
            job.abort = () => {
                const index = pending.indexOf(job);
                if (index !== -1) pending.splice(index, 1);
                resolve();
            };
            signal?.addEventListener("abort", job.abort, { once: true });
            if (priority) pending.unshift(job);
            else pending.push(job);
            drain();
        });
    };
}

export const queuePDFRender = createRenderQueue(2);
