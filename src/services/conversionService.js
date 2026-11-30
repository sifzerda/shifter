// src/services/conversionService.js

import useConverterStore, { STATUS } from "../store/useConverterStore";
import { AVAILABLE_CONVERTERS } from "../../shared/formats";
import usePDFStore from "../store/usePDFStore";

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
                    if (jobId !== activeJobId) return;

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

                outputPath: null,
                outputSize: null,

                outputWidth: null,
                outputHeight: null,

                outputDuration: null,
                outputSampleRate: null,
                outputChannels: null,
                outputBitrate: null,
                outputCodec: null,

                outputFrameRate: null,
                outputVideoBitrate: null,
                outputAudioCodec: null,

                outputFiles: [],
                outputCount: 0,
                outputPageCount: null,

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

                updateFile(file.id, {
                    status: STATUS.COMPLETED,
                    progress: 100,

                    outputPath: result.outputPath,
                    outputSize: result.outputSize,

                    outputWidth: result.width ?? null,
                    outputHeight: result.height ?? null,

                    outputDuration: result.duration ?? null,

                    outputSampleRate: result.sampleRate ?? null,
                    outputChannels: result.channels ?? null,

                    outputBitrate: result.bitrate ?? null,
                    outputCodec: result.codec ?? null,

                    outputFrameRate: result.frameRate ?? null,
                    outputVideoBitrate: result.videoBitrate ?? null,
                    outputAudioCodec: result.audioCodec ?? null,


                    outputFiles: result.outputFiles ?? [],
                    outputCount: result.outputCount ?? (result.outputPath ? 1 : 0),
                    outputPageCount: result.pageCount ?? null,

                    error: null,
                });

            } catch (error) {
                updateFile(file.id, {
                    status: STATUS.FAILED,
                    progress: 0,
                    error: error.message,
                });
            } finally {
                activeJobId = null;
            }
        }
    } finally {
        unsubscribe();
        setIsConverting(false);
    }
}