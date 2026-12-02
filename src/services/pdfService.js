// src/services/pdfService.js

import usePDFStore from "../store/usePDFStore";
import useConverterStore from "../store/useConverterStore";
import { PDF_TOOL_CONFIG } from "../../shared/pdfTools";

export async function executePDFTool(tool) {
    const state = usePDFStore.getState();

    if (state.isProcessing) return;

    const workspace = state.workspaces[tool];
    const config = PDF_TOOL_CONFIG[tool];

    const {
        updateWorkspace,
        setIsProcessing,
    } = state;

    if (!workspace || !config) {
        throw new Error("Unsupported PDF operation.");
    }

    if (useConverterStore.getState().isConverting) {
        throw new Error("Wait for the current file conversion to finish.");
    }

    if (
        workspace.files.length <
        config.minimumFiles
    ) {
        throw new Error(`Select at least ${config.minimumFiles} input file(s).`);
    }

    if (!state.outputFolder) {
        throw new Error("Select an output folder.");
    }

    let unsubscribe = () => {};

    setIsProcessing(true);

    updateWorkspace(tool, {
        progress: 0,
        error: null,
        outputs: [],
        cancelled: false,
        cancelRequested: false,
    });

    try {
        unsubscribe = window.electronAPI.onPDFProgress(
                (progress) => {
                    if (!Number.isFinite(progress)) return;

                    updateWorkspace(tool, {
                        progress: Math.min(
                            99,
                            Math.max(0, progress)
                        ),
                    });
                }
            );

        const outputs = await window.electronAPI.executePDFOperation({
                operation: tool,

                inputPaths: workspace.files.map((file) => file.path),
                outputFolder: state.outputFolder,
                settings: workspace.settings,
            });

        if (outputs.cancelled) {
            updateWorkspace(tool, { cancelled: true, progress: 0, outputs: [], error: null });
            return;
        }

        updateWorkspace(tool, {
            outputs,
            progress: 100,
            error: null,
        });

    } catch (error) {
        updateWorkspace(tool, {
            progress: 0,

            error: error instanceof Error
                ? error.message
                : String(error),
        });

    } finally {
        try {
            unsubscribe();
        } finally {
            updateWorkspace(tool, { cancelRequested: false });
            setIsProcessing(false);
        }
    }
}