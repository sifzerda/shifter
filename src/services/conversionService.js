// src/services/conversionService.js

import useConverterStore, {
  STATUS,
} from "../store/useConverterStore";

import {
  AVAILABLE_CONVERTERS,
} from "../../shared/formats";

export async function convertCategory(category) {
  const state = useConverterStore.getState();

  if (state.isConverting) return;

  if (!AVAILABLE_CONVERTERS.includes(category)) {
    throw new Error(
      "This converter is not available yet."
    );
  }

  if (!state.outputFolder) {
    throw new Error("Please select an output folder.");
  }

  const files = state.files.filter(
    (file) =>
      file.category === category &&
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
    imageSettings,
  } = state;

  setIsConverting(true);

  try {
    for (const file of files) {
      updateFile(file.id, {
        status: STATUS.CONVERTING,
        progress: null,
        error: null,
        outputPath: null,
        outputSize: null,
      });

      try {
        const settings = {
          ...(category === "image"
            ? imageSettings
            : {}),
          ...file.settings,
        };

        const result =
          await window.electronAPI.convertFile({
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
          outputWidth: result.width,
          outputHeight: result.height,

          error: null,
        });
      } catch (error) {
        updateFile(file.id, {
          status: STATUS.FAILED,
          progress: 0,
          error: error.message,
        });
      }
    }
  } finally {
    setIsConverting(false);
  }
}