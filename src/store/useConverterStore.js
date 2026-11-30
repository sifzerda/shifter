
// src/store/useConverterStore.js

import { create } from "zustand";

import {
  getCategory,
  getOutputFormats,
  DEFAULT_FORMATS,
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

  addFiles: (incomingFiles) =>
    set((state) => { const existingPaths = new Set(state.files.map((file) => file.path));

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

          outputFormat: formats.includes(defaultFormat)
            ? defaultFormat
            : formats[0],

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
}));

export default useConverterStore;
