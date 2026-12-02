// src/services/conversionService.js

import useConverterStore, { STATUS } from "../store/useConverterStore";
import { AVAILABLE_CONVERTERS } from "../../shared/formats";
import usePDFStore from "../store/usePDFStore";
import { getConversionOutput } from "../utils/conversionResult";
import { createConversionBatch } from "../utils/conversionBatch";
import { createConversionTiming } from "../utils/conversionTiming";

let activeBatch = null;

export function pauseConversionBatch() {
    if (!activeBatch?.pause()) return false;
    useConverterStore.setState({ batchPaused: true });
    return true;
}

export function resumeConversionBatch() {
    if (!activeBatch?.resume()) return false;
    useConverterStore.setState({ batchPaused: false });
    return true;
}

export async function cancelConversionBatch() {
    if (!activeBatch || activeBatch.stopped) return false;
    const batch = activeBatch;
    // Stop scheduling before awaiting IPC, even if cancellation fails.
    const request = batch.stop();
    useConverterStore.setState({ batchStopRequested: true, batchPaused: false });
    return request;
}

function getCategorySettings(state, category) {
    return state[`${category}Settings`] || {};
}

export async function convertCategory(category) {
    const state = useConverterStore.getState();

    if (state.isConverting) return;

    if (usePDFStore.getState().isProcessing) {
        throw new Error("Wait for the current PDF operation to finish.");
    }

    if (!AVAILABLE_CONVERTERS.includes(category)) {
        throw new Error("This converter is not available yet.");
    }

    if (!state.outputFolder) {
        throw new Error("Please select an output folder.");
    }

    const files = state.files.filter(
        (file) => file.category === category &&
            (
                file.status === STATUS.PENDING ||
                file.status === STATUS.FAILED
            )
    );

    if (!files.length) return;

    const {
        updateFile,
        setIsConverting,
        outputFolder,
    } = state;

    const categorySettings =
        getCategorySettings(state, category);

    let activeJobId = null;
    let unsubscribe = () => { };

    const batch = createConversionBatch((jobId) => window.electronAPI.cancelConversion(jobId));
    const timing = createConversionTiming(files.length);
    const publishTiming = () => useConverterStore.setState({ batchTiming: timing.snapshot() });
    activeBatch = batch;
    useConverterStore.setState({ batchStopRequested: false, batchPaused: false, batchWaiting: false });
    setIsConverting(true);
    publishTiming();
    const timer = setInterval(publishTiming, 1000);

    try {
        unsubscribe =
            window.electronAPI.onConversionProgress(
                ({ jobId, progress }) => {
                    if (jobId !== activeJobId || !Number.isFinite(progress)) return;

                    timing.report(progress);
                    updateFile(jobId, {
                        progress: Math.min(
                            99,
                            Math.max(0, progress)
                        ),
                    });
                }
            );

        for (const file of files) {
            while (batch.paused && !batch.stopped) {
                useConverterStore.setState({ batchWaiting: true });
                await batch.waitUntilReady();
            }
            useConverterStore.setState({ batchWaiting: false });
            if (batch.stopped) break;
            batch.setActive(file);
            activeJobId = file.id;
            timing.start();
            publishTiming();
            let completed = false;

            updateFile(file.id, {
                status: STATUS.CONVERTING,

                progress: null,
                error: null,

                ...getConversionOutput(),
            });

            try {
                const settings = {
                    ...categorySettings,
                    ...file.settings,
                };

                const result =
                    await window.electronAPI.convertFile({
                        jobId: file.id,

                        category: file.category,
                        inputPath: file.path,

                        outputFolder,
                        outputFormat: file.outputFormat,

                        settings,
                    });

                if (result.cancelled) {
                    updateFile(file.id, { status: STATUS.CANCELLED, progress: 0, error: null });
                    continue;
                }

                completed = true;
                updateFile(file.id, {
                    status: STATUS.COMPLETED,
                    progress: 100,

                    ...getConversionOutput(result),
                    error: null,
                });

            } catch (error) {
                updateFile(file.id, {
                    status: STATUS.FAILED,
                    progress: 0,
                    error: error instanceof Error ? error.message : String(error),
                });
            } finally {
                updateFile(file.id, { cancelRequested: false });
                activeJobId = null;
                batch.setActive(null);
                timing.finish(completed);
                publishTiming();
            }
        }
    } finally {
        try {
            unsubscribe();
        } finally {
            clearInterval(timer);
            activeBatch = null;
            useConverterStore.setState({ batchStopRequested: false, batchPaused: false, batchWaiting: false, batchTiming: null, isConverting: false });
        }
    }
}