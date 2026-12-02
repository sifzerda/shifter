
// src/store/useConverterStore.js

import { create } from "zustand";
import { getConversionOutput } from "../utils/conversionResult";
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

const useConverterStore = create((set) => {
    const updateSettings = (key) => (changes) =>
        set((state) => ({ [key]: { ...state[key], ...changes } }));
    const resetSettings = (key, defaults) => () =>
        set({ [key]: { ...defaults } });

    return {
        category: "image",

        files: [],

        outputFolder: null,
        isConverting: false,
        batchStopRequested: false,
        batchPaused: false,
        batchWaiting: false,
        batchTiming: null,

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
                        ...getConversionOutput(),

                        outputFormat: formats.includes(defaultFormat)
                            ? defaultFormat
                            : formats[0],

                        status: STATUS.PENDING,
                        progress: 0,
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

        setImageSettings: updateSettings("imageSettings"),
        setAudioSettings: updateSettings("audioSettings"),
        setVideoSettings: updateSettings("videoSettings"),
        setDocumentSettings: updateSettings("documentSettings"),
        resetImageSettings: resetSettings("imageSettings", DEFAULT_IMAGE_SETTINGS),
        resetAudioSettings: resetSettings("audioSettings", DEFAULT_AUDIO_SETTINGS),
        resetVideoSettings: resetSettings("videoSettings", DEFAULT_VIDEO_SETTINGS),
        resetDocumentSettings: resetSettings("documentSettings", DEFAULT_DOCUMENT_SETTINGS),
    };
});

export default useConverterStore;
