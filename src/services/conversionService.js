// src/services/conversionService.js

import useConverterStore, { STATUS } from "../store/useConverterStore";
import { AVAILABLE_CONVERTERS } from "../../shared/formats";
import usePDFStore from "../store/usePDFStore";
import { getConversionOutput } from "../utils/conversionResult";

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

    setIsConverting(true);

    try {
        unsubscribe =
            window.electronAPI.onConversionProgress(
                ({ jobId, progress }) => {
                    if (jobId !== activeJobId || !Number.isFinite(progress)) return;

                    updateFile(jobId, {
                        progress: Math.min(
                            99,
                            Math.max(0, progress)
                        ),
                    });
                }
            );

        for (const file of files) {
            activeJobId = file.id;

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
            }
        }
    } finally {
        try {
            unsubscribe();
        } finally {
            setIsConverting(false);
        }
    }
}