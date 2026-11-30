// src/store/usePDFEditorStore.js

import { create } from "zustand";
import { arrayMove } from "@dnd-kit/sortable";
import { EDITOR_TOOLS, DEFAULT_EDITOR_SETTINGS, MIN_ZOOM, MAX_ZOOM } from "../../shared/pdfEditor";

const MAX_HISTORY = 50;

function createInitialState() {
    return {
        document: null,

        pages: [],
        activePageId: null,

        objects: [],
        assets: {},
        selectedObjectId: null,
        pendingAssetId: null,

        activeTool: EDITOR_TOOLS.SELECT,

        zoom: 1,

        settings: { ...DEFAULT_EDITOR_SETTINGS },

        history: [],
        future: [],

        isLoading: false,
        isSaving: false,

        dirty: false,

        error: null,
        savedPath: null,
    };
}

function createSnapshot(state) {
    return {
        pages: state.pages,
        objects: state.objects,
        activePageId: state.activePageId,
    };
}

function commitChange(state, changes) {
    return {
        ...changes,

        history: [
            ...state.history,
            createSnapshot(state),
        ].slice(-MAX_HISTORY),

        future: [],

        dirty: true,
        savedPath: null,
    };
}

const usePDFEditorStore = create((set) => ({
    ...createInitialState(),

    openDocument: (document, pages) =>
        set({
            ...createInitialState(),

            document,

            pages,

            activePageId:
                pages[0]?.id ?? null,
        }),

    closeDocument: () => set(createInitialState()),
    setLoading: (isLoading) => set({ isLoading }),
    setSaving: (isSaving) => set({ isSaving }),
    setError: (error) => set({ error }),

    setActiveTool: (activeTool) =>
        set((state) => ({
            activeTool,

            selectedObjectId: null,

            pendingAssetId:
                activeTool === "image" ||
                    activeTool === "signature"
                    ? state.pendingAssetId
                    : null,
        })),

    setActivePage: (activePageId) =>
        set({
            activePageId,
            selectedObjectId: null,
        }),

    setSelectedObject: (selectedObjectId) => set({ selectedObjectId }),

    setZoom: (value) =>
        set({
            zoom: Math.min(
                MAX_ZOOM,
                Math.max(MIN_ZOOM, value)
            ),
        }),

    zoomIn: () =>
        set((state) => ({
            zoom: Math.min(
                MAX_ZOOM,
                state.zoom + 0.25
            ),
        })),

    zoomOut: () =>
        set((state) => ({
            zoom: Math.max(
                MIN_ZOOM,
                state.zoom - 0.25
            ),
        })),

    updateSettings: (changes) =>
        set((state) => ({
            settings: {
                ...state.settings,
                ...changes,
            },
        })),

    reorderPages: (activeId, overId) =>
        set((state) => {
            const from = state.pages.findIndex(
                (page) => page.id === activeId
            );

            const to = state.pages.findIndex(
                (page) => page.id === overId
            );

            if (
                from < 0 ||
                to < 0 ||
                from === to
            ) {
                return state;
            }

            return commitChange(state, {
                pages: arrayMove(
                    state.pages,
                    from,
                    to
                ),
            });
        }),

    rotatePage: (pageId, angle = 90) =>
        set((state) => {
            if (
                !state.pages.some(
                    (page) => page.id === pageId
                )
            ) {
                return state;
            }

            return commitChange(state, {
                pages: state.pages.map((page) =>
                    page.id === pageId
                        ? {
                            ...page,

                            rotation:
                                (
                                    (page.rotation + angle) % 360 +
                                    360
                                ) % 360,
                        }
                        : page
                ),
            });
        }),

    deletePage: (pageId) =>
        set((state) => {
            if (state.pages.length <= 1) {
                return state;
            }

            const index = state.pages.findIndex((page) => page.id === pageId);

            if (index < 0) return state;

            const pages = state.pages.filter((page) => page.id !== pageId);

            const activePageId =
                state.activePageId === pageId
                    ? pages[
                        Math.min(index, pages.length - 1)
                    ].id
                    : state.activePageId;

            return commitChange(state, {
                pages,
                activePageId,

                objects: state.objects.filter((object) => object.pageId !== pageId),

                selectedObjectId: null,
            });
        }),

    addObject: (object) =>
        set((state) => {
            if (
                state.isSaving ||
                state.isLoading
            ) {
                return state;
            }

            if (
                !state.pages.some((page) => page.id === object.pageId)
            ) {
                return state;
            }

            return commitChange(state, {
                objects: [
                    ...state.objects,
                    object,
                ],

                selectedObjectId: object.id,
            });
        }),

    updateObject: (id, changes) =>
        set((state) => {
            if (
                state.isSaving ||
                state.isLoading
            ) {
                return state;
            }

            const object = state.objects.find(
                (item) => item.id === id
            );

            if (!object) return state;

            const changed = Object.entries(
                changes
            ).some(
                ([key, value]) =>
                    object[key] !== value
            );

            if (!changed) return state;

            return commitChange(state, {
                objects: state.objects.map(
                    (item) =>
                        item.id === id
                            ? {
                                ...item,
                                ...changes,
                            }
                            : item
                ),
            });
        }),

    deleteObject: (id) =>
        set((state) => {
            if (
                state.isSaving ||
                state.isLoading
            ) {
                return state;
            }

            if (
                !state.objects.some(
                    (object) => object.id === id
                )
            ) {
                return state;
            }

            return commitChange(state, {
                objects: state.objects.filter(
                    (object) => object.id !== id
                ),

                selectedObjectId: null,
            });
        }),

    addAsset: (asset) => {
        const id = crypto.randomUUID();

        set((state) => ({
            assets: {
                ...state.assets,

                [id]: {
                    ...asset,
                    id,
                },
            },
        }));

        return id;
    },

    setPendingAsset: (pendingAssetId) =>
        set({ pendingAssetId }),

    clearPendingAsset: () =>
        set({ pendingAssetId: null }),

    undo: () =>
        set((state) => {
            if (!state.history.length) {
                return state;
            }

            const previous =
                state.history[state.history.length - 1];

            return {
                ...previous,

                history: state.history.slice(0, -1),

                future: [
                    createSnapshot(state),
                    ...state.future,
                ],

                selectedObjectId: null,
                dirty: true,
                savedPath: null,
            };
        }),

    redo: () =>
        set((state) => {
            if (!state.future.length) {
                return state;
            }

            const next = state.future[0];

            return {
                ...next,

                history: [
                    ...state.history,
                    createSnapshot(state),
                ].slice(-MAX_HISTORY),

                future: state.future.slice(1),

                selectedObjectId: null,
                dirty: true,
                savedPath: null,
            };
        }),

    markSaved: (savedPath) =>
        set({
            savedPath,
            dirty: false,
        }),
}));

export default usePDFEditorStore;