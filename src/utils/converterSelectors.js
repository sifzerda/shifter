export function selectQueueCounts({ files, category }) {
    let totalCount = 0;
    let pendingCount = 0;
    let completedCount = 0;

    for (const file of files) {
        if (file.category !== category) continue;
        totalCount++;
        if (file.status === "pending" || file.status === "failed") pendingCount++;
        if (file.status === "completed") completedCount++;
    }

    return { totalCount, pendingCount, completedCount };
}

const LOSSLESS_AUDIO = new Set(["wav", "aiff", "flac"]);

export function selectAudioOptions({ files }) {
    let hasAudio = false;
    let showBitrate = false;
    let showDepth = false;
    let hasFlac = false;

    for (const file of files) {
        if (file.category !== "audio") continue;
        hasAudio = true;
        if (LOSSLESS_AUDIO.has(file.outputFormat)) showDepth = true;
        else showBitrate = true;
        if (file.outputFormat === "flac") hasFlac = true;
    }

    return { showBitrate: !hasAudio || showBitrate, showDepth: !hasAudio || showDepth, hasFlac };
}

export function selectDocumentOptions({ files }) {
    let hasPDFInput = false;
    let hasPDFOutput = false;

    for (const file of files) {
        if (file.category !== "document") continue;
        if (file.extension === "pdf") hasPDFInput = true;
        if (file.outputFormat === "pdf") hasPDFOutput = true;
        if (hasPDFInput && hasPDFOutput) break;
    }

    return { hasPDFInput, hasPDFOutput };
}
