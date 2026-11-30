
// src/store/useConverterStore.js

import { create } from "zustand";
import {
    DEFAULT_DOCUMENT_SETTINGS,
} from "../../shared/formats";
import {
    getCategory,
    getOutputFormats,
    DEFAULT_FORMATS,
    DEFAULT_IMAGE_SETTINGS,
    DEFAULT_AUDIO_SETTINGS,
    DEFAULT_VIDEO_SETTINGS,
} from "../../shared/formats";

export const STATUS = {
    PENDING: "pending",
    CONVERTING: "converting",
    COMPLETED: "completed",
    FAILED: "failed",
    CANCELLED: "cancelled",
};

const useConverterStore = create((set) => ({
    category: "image",

    files: [],

    outputFolder: null,
    isConverting: false,

    setCategory: (category) => set({ category }),
    setOutputFolder: (outputFolder) => set({ outputFolder }),
    setIsConverting: (isConverting) => set({ isConverting }),
    imageSettings: { ...DEFAULT_IMAGE_SETTINGS },
    audioSettings: { ...DEFAULT_AUDIO_SETTINGS },
    videoSettings: { ...DEFAULT_VIDEO_SETTINGS },
    documentSettings: { ...DEFAULT_DOCUMENT_SETTINGS },

    addFiles: (incomingFiles) =>
        set((state) => {
            const existingPaths = new Set(state.files.map((file) => file.path));

            const newFiles = [];

            for (const file of incomingFiles) {
                if (existingPaths.has(file.path)) continue;

                const category = getCategory(file.extension);

                if (!category) continue;

                const formats = getOutputFormats(file.extension);

                if (!formats.length) continue;

                const defaultFormat = DEFAULT_FORMATS[category];

                newFiles.push({
                    ...file,

                    id: crypto.randomUUID(),

                    category,
                    outputSize: null,
                    // image
                    outputWidth: null,
                    outputHeight: null,
                    // audio
                    outputDuration: null,
                    outputSampleRate: null,
                    outputChannels: null,
                    outputBitrate: null,
                    outputCodec: null,
                    // video
                    outputFrameRate: null,
                    outputVideoBitrate: null,
                    outputAudioCodec: null,

                    outputFormat: formats.includes(defaultFormat)
                        ? defaultFormat
                        : formats[0],

                    outputFiles: [],
                    outputCount: 0,
                    outputPageCount: null,

                    status: STATUS.PENDING,
                    progress: 0,
                    outputPath: null,
                    error: null,
                    settings: {},
                });

                existingPaths.add(file.path);
            }

            return {
                files: [...state.files, ...newFiles],
            };
        }),

    removeFile: (id) =>
        set((state) => ({
            files: state.files.filter((file) => file.id !== id),
        })),

    clearCategory: (category) =>
        set((state) => ({
            files: state.files.filter((file) => file.category !== category),
        })),

    clearFiles: () => set({ files: [] }),

    updateFile: (id, changes) =>
        set((state) => ({
            files: state.files.map((file) =>
                file.id === id
                    ? { ...file, ...changes }
                    : file
            ),
        })),

    setOutputFormat: (id, outputFormat) =>
        set((state) => ({
            files: state.files.map((file) =>
                file.id === id
                    ? { ...file, outputFormat }
                    : file
            ),
        })),

    updateFileSettings: (id, settings) =>
        set((state) => ({
            files: state.files.map((file) =>
                file.id === id
                    ? {
                        ...file,
                        settings: {
                            ...file.settings,
                            ...settings,
                        },
                    }
                    : file
            ),
        })),

    setImageSettings: (changes) =>
        set((state) => ({
            imageSettings: {
                ...state.imageSettings,
                ...changes,
            },
        })),

    setAudioSettings: (changes) =>
        set((state) => ({
            audioSettings: {
                ...state.audioSettings,
                ...changes,
            },
        })),

    resetAudioSettings: () =>
        set({
            audioSettings: {
                ...DEFAULT_AUDIO_SETTINGS,
            },
        }),

    setDocumentSettings: (changes) =>
        set((state) => ({
            documentSettings: {
                ...state.documentSettings,
                ...changes,
            },
        })),

    resetImageSettings: () =>
        set({
            imageSettings: {
                ...DEFAULT_IMAGE_SETTINGS,
            },
        }),

    setVideoSettings: (changes) =>
        set((state) => ({
            videoSettings: {
                ...state.videoSettings,
                ...changes,
            },
        })),

    resetVideoSettings: () =>
        set({
            videoSettings: {
                ...DEFAULT_VIDEO_SETTINGS,
            },
        }),

    resetDocumentSettings: () =>
        set({
            documentSettings: {
                ...DEFAULT_DOCUMENT_SETTINGS,
            },
        }),
}));

export default useConverterStore;
