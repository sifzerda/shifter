// src/store/usePDFStore.js

import { create } from "zustand";

import {
    PDF_TOOLS,
    DEFAULT_PDF_SETTINGS,
} from "../../shared/pdfTools";

function createWorkspace() {
    return {
        files: [],

        settings: {
            ...DEFAULT_PDF_SETTINGS,
        },

        outputs: [],

        progress: 0,
        error: null,
    };
}

const usePDFStore = create((set) => ({
    activeTool: PDF_TOOLS.MERGE,

    outputFolder: null,
    isProcessing: false,

    workspaces: {
        merge: createWorkspace(),
        split: createWorkspace(),
        images: createWorkspace(),
        rotate: createWorkspace(),
        compress: createWorkspace(),
        crop: createWorkspace(),
        headerFooter: createWorkspace(),
        ocr: createWorkspace(),
    },

    setActiveTool: (activeTool) =>
        set({ activeTool }),

    setOutputFolder: (outputFolder) =>
        set({ outputFolder }),

    setIsProcessing: (isProcessing) =>
        set({ isProcessing }),

    updateWorkspace: (tool, changes) =>
        set((state) => ({
            workspaces: {
                ...state.workspaces,

                [tool]: {
                    ...state.workspaces[tool],
                    ...changes,
                },
            },
        })),

    addFiles: (tool, files, multiple = true) =>
        set((state) => {
            const workspace = state.workspaces[tool];

            const existing = multiple
                ? workspace.files
                : [];

            const unique = new Map(
                existing.map((file) => [
                    file.path,
                    file,
                ])
            );

            for (const file of files) {
                unique.set(file.path, file);
            }

            return {
                workspaces: {
                    ...state.workspaces,

                    [tool]: {
                        ...workspace,

                        files: multiple
                            ? [...unique.values()]
                            : [...unique.values()].slice(0, 1),

                        outputs: [],
                        progress: 0,
                        error: null,
                    },
                },
            };
        }),

    removeFile: (tool, filePath) =>
        set((state) => {
            const workspace = state.workspaces[tool];

            return {
                workspaces: {
                    ...state.workspaces,

                    [tool]: {
                        ...workspace,

                        files: workspace.files.filter(
                            (file) => file.path !== filePath
                        ),

                        outputs: [],
                        progress: 0,
                    },
                },
            };
        }),

    moveFile: (tool, index, direction) =>
        set((state) => {
            const workspace = state.workspaces[tool];

            const files = [...workspace.files];

            const destination = index + direction;

            if (
                destination < 0 ||
                destination >= files.length
            ) {
                return state;
            }

            [
                files[index],
                files[destination],
            ] = [
                files[destination],
                files[index],
            ];

            return {
                workspaces: {
                    ...state.workspaces,

                    [tool]: {
                        ...workspace,
                        files,
                        outputs: [],
                        progress: 0,
                    },
                },
            };
        }),

    updateSettings: (tool, changes) =>
        set((state) => ({
            workspaces: {
                ...state.workspaces,

                [tool]: {
                    ...state.workspaces[tool],

                    settings: {
                        ...state.workspaces[tool].settings,
                        ...changes,
                    },
                },
            },
        })),

    resetSettings: (tool) =>
        set((state) => ({
            workspaces: {
                ...state.workspaces,

                [tool]: {
                    ...state.workspaces[tool],

                    settings: {
                        ...DEFAULT_PDF_SETTINGS,
                    },
                },
            },
        })),

    clearWorkspace: (tool) =>
        set((state) => ({
            workspaces: {
                ...state.workspaces,
                [tool]: createWorkspace(),
            },
        })),
}));

export default usePDFStore;