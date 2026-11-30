// src/services/pdfEditorService.js

import { getDocument, GlobalWorkerOptions } from "pdfjs-dist";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import usePDFEditorStore from "../store/usePDFEditorStore";

GlobalWorkerOptions.workerSrc = workerUrl;

let currentPDF = null;
let currentLoadingTask = null;

export function getCurrentPDF() {
    return currentPDF;
}

async function destroyCurrentPDF() {
    const task = currentLoadingTask;

    currentPDF = null;
    currentLoadingTask = null;

    if (task) {
        await task.destroy();
    }
}

export async function openPDFDocument() {
    const state = usePDFEditorStore.getState();

    if (
        state.isLoading ||
        state.isSaving
    ) {
        return;
    }

    state.setLoading(true);
    state.setError(null);

    let selected = null;
    let loadingTask = null;

    try {
        selected = await window.electronAPI
            .openPDFEditorDocument();

        if (!selected) return;

        loadingTask = getDocument({
            data: new Uint8Array(
                selected.data
            ),

            isEvalSupported: false,
            useSystemFonts: true,
            enableXfa: false,
        });

        const pdf = await loadingTask.promise;

        if (pdf.numPages > 500) {
            throw new Error("The editor currently supports up to 500 pages.");
        }

        const pages = Array.from(
            {
                length: pdf.numPages,
            },
            (_, index) => ({
                id: crypto.randomUUID(),
                sourceIndex: index,
                rotation: 0,
            })
        );

        const previousDocument = usePDFEditorStore.getState().document;

        await destroyCurrentPDF();

        if (previousDocument) {
            await window.electronAPI
                .closePDFEditorDocument(
                    previousDocument.id
                );
        }

        currentPDF = pdf;

        currentLoadingTask = loadingTask;

        state.openDocument(
            {
                id: selected.id,
                name: selected.name,
                size: selected.size,
                pageCount: pdf.numPages,
            },
            pages
        );

    } catch (error) {
        if (
            loadingTask &&
            loadingTask !== currentLoadingTask
        ) {
            await loadingTask.destroy().catch(() => { });
        }

        if (
            selected &&
            selected.id !==
            usePDFEditorStore.getState().document?.id
        ) {
            await window.electronAPI
                .closePDFEditorDocument(selected.id)
                .catch(() => { });
        }

        state.setError(
            error instanceof Error
                ? error.message
                : String(error)
        );

    } finally {
        state.setLoading(false);
    }
}

export async function closePDFDocument() {
    const state = usePDFEditorStore.getState();

    if (state.isLoading || state.isSaving) {
        return;
    }

    try {
        await destroyCurrentPDF();

        if (state.document) {
            await window.electronAPI
                .closePDFEditorDocument(
                    state.document.id
                );
        }

        state.closeDocument();

    } catch (error) {
        state.setError(
            error instanceof Error
                ? error.message
                : String(error)
        );
    }
}

export async function savePDFDocument() {
    const state = usePDFEditorStore.getState();

    if (
        !state.document ||
        state.isSaving ||
        state.isLoading
    ) {
        return;
    }

    state.setSaving(true);
    state.setError(null);

    try {
        const usedAssetIds = new Set(
            state.objects
                .map((object) => object.assetId)
                .filter(Boolean)
        );

        const assets = [...usedAssetIds].map((id) => state.assets[id]);

        const result = await window.electronAPI
            .savePDFEditorDocument({
                documentId: state.document.id,
                pages: state.pages.map((page) => ({
                    id: page.id,
                    sourceIndex: page.sourceIndex,
                    rotation: page.rotation,
                })),

                objects: state.objects,
                assets,
            });

        if (result) {
            state.markSaved(result.path);
        }

        return result;

    } catch (error) {
        state.setError(
            error instanceof Error
                ? error.message
                : String(error)
        );

    } finally {
        state.setSaving(false);
    }
}

export async function selectEditorImage(
    type = "image"
) {
    const state = usePDFEditorStore.getState();

    if (
        !state.document ||
        state.isLoading ||
        state.isSaving
    ) {
        return;
    }

    const documentId = state.document.id;

    try {
        const asset = await window.electronAPI
            .selectPDFEditorImage();

        if (!asset) return;

        const current = usePDFEditorStore.getState();

        if (
            current.document?.id !== documentId ||
            current.isSaving ||
            current.isLoading
        ) {
            return;
        }

        const assetId = current.addAsset(asset);

        current.setPendingAsset(assetId);
        current.setActiveTool(type);

        return assetId;

    } catch (error) {
        state.setError(
            error instanceof Error
                ? error.message
                : String(error)
        );
    }
}

export function prepareEditorSignature(asset) {
    const state = usePDFEditorStore.getState();

    if (
        !state.document ||
        state.isLoading ||
        state.isSaving
    ) {
        return;
    }

    const assetId = state.addAsset(asset);

    state.setPendingAsset(assetId);

    state.setActiveTool("signature");

    return assetId;
}