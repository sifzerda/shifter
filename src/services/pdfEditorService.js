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

async function releasePDF(task, documentId, discardRecovery = true) {
    // Attempt both cleanups even if one fails. Never invalidate a replacement PDF.
    const results = await Promise.allSettled([
        Promise.resolve().then(() => task?.destroy()),
        Promise.resolve().then(() => documentId &&
            window.electronAPI.closePDFEditorDocument(documentId, discardRecovery)),
    ]);
    const failure = results.find((result) => result.status === "rejected");
    if (failure) throw failure.reason;
}

export async function openPDFDocument(openProject = false) {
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
        selected = await (openProject === "recovery"
            ? window.electronAPI.openPDFRecovery()
            : openProject ? window.electronAPI.openPDFEditorProject()
            : window.electronAPI.openPDFEditorDocument());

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

        const pages = selected.project?.pages ?? Array.from(
            {
                length: pdf.numPages,
            },
            (_, index) => ({
                id: crypto.randomUUID(),
                sourceIndex: index,
                rotation: 0,
            })
        );

        if (pages.some(page => page.sourceIndex >= pdf.numPages)) {
            throw new Error("Project refers to a missing PDF page.");
        }

        const previousDocument = usePDFEditorStore.getState().document;
        const previousTask = currentLoadingTask;

        currentPDF = pdf;

        currentLoadingTask = loadingTask;

        state.openDocument(
            {
                id: selected.id,
                name: selected.name,
                size: selected.size,
                pageCount: pdf.numPages,
            },
            pages, selected.project, selected.projectPath
        );

        if (openProject === "recovery") usePDFEditorStore.setState({ dirty: true });
        state.setLoading(true);
        // Install the new document before releasing the previous one.
        await releasePDF(previousTask, previousDocument?.id);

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

    state.setLoading(true);
    const task = currentLoadingTask;
    currentPDF = null;
    currentLoadingTask = null;

    try {
        await releasePDF(task, state.document?.id);
        state.closeDocument();

    } catch (error) {
        // The PDF is no longer usable even if cleanup reported an error.
        state.closeDocument();
        state.setError(error instanceof Error ? error.message : String(error));
    } finally {
        state.setLoading(false);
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

export function getProjectSnapshot(state) {
    const ids = new Set(state.objects.map(object => object.assetId).filter(Boolean));
    return { documentId: state.document.id, pages: state.pages, objects: state.objects,
        assets: [...ids].map(id => state.assets[id]), activePageId: state.activePageId };
}

export async function savePDFProject(saveAs = false) {
    const state = usePDFEditorStore.getState();
    if (!state.document || state.isLoading || state.isSaving) return;
    state.setSaving(true);
    state.setError(null);
    try {
        const result = await window.electronAPI.savePDFEditorProject({
            ...getProjectSnapshot(state), saveAs: saveAs === true,
        });
        if (result) state.markProjectSaved(result.path);
        return result;
    } catch (error) {
        state.setError(error instanceof Error ? error.message : String(error));
    } finally { state.setSaving(false); }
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