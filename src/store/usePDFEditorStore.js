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
        clipboard: null,
        lastTextEdit: null,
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

        lastTextEdit: null,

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

    setZoom: (value) => set({ zoom: Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, value)) }),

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

    copyObject: (id) =>
        set((state) => {
            const object = state.objects.find(
                (item) => item.id === id
            );

            if (!object) return state;

            return {
                clipboard: {
                    ...object,
                },
            };
        }),

    cutObject: (id) =>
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

            return commitChange(state, {
                clipboard: {
                    ...object,
                },

                objects: state.objects.filter(
                    (item) => item.id !== id
                ),

                selectedObjectId: null,
            });
        }),

    pasteObject: (geometry) =>
        set((state) => {
            if (
                !state.clipboard ||
                !state.activePageId ||
                !geometry ||
                state.isSaving ||
                state.isLoading
            ) {
                return state;
            }

            const object = {
                ...state.clipboard,

                id: crypto.randomUUID(),

                pageId: state.activePageId,

                pdfLeft: geometry.left,
                pdfTop: geometry.top,

                x: state.clipboard.x + 12,
                y: state.clipboard.y + 12,
            };

            object.width = Math.min(
                object.width,
                geometry.width
            );

            object.height = Math.min(
                object.height,
                geometry.height
            );

            object.x = Math.max(
                0,
                Math.min(
                    object.x,
                    geometry.width - object.width
                )
            );

            object.y = Math.max(
                0,
                Math.min(
                    object.y,
                    geometry.height - object.height
                )
            );

            return commitChange(state, {
                objects: [
                    ...state.objects,
                    object,
                ],

                activeTool: "select",

                selectedObjectId: object.id,
            });
        }),

    duplicateObject: (id, geometry) =>
        set((state) => {
            if (
                !geometry ||
                state.isSaving ||
                state.isLoading
            ) {
                return state;
            }

            const original = state.objects.find(
                (item) => item.id === id
            );

            if (
                !original ||
                original.pageId !== state.activePageId
            ) {
                return state;
            }

            const object = {
                ...original,

                id: crypto.randomUUID(),

                x: Math.max(
                    0,
                    Math.min(
                        original.x + 12,
                        geometry.width - original.width
                    )
                ),

                y: Math.max(
                    0,
                    Math.min(
                        original.y + 12,
                        geometry.height - original.height
                    )
                ),
            };

            return commitChange(state, {
                objects: [
                    ...state.objects,
                    object,
                ],

                selectedObjectId: object.id,
            });
        }),

    addObjects: (objects) =>
        set((state) => {
            if (
                state.isSaving ||
                state.isLoading ||
                !Array.isArray(objects) ||
                !objects.length
            ) {
                return state;
            }

            const pageIds = new Set(
                state.pages.map((page) => page.id)
            );

            if (
                objects.some(
                    (object) => !pageIds.has(object.pageId)
                )
            ) {
                return state;
            }

            return commitChange(state, {
                objects: [
                    ...state.objects,
                    ...objects,
                ],

                selectedObjectId: null,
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

        const keys = Object.keys(changes);

        const changed = keys.some(
            (key) => object[key] !== changes[key]
        );

        if (!changed) return state;

        const objects = state.objects.map(
            (item) =>
                item.id === id
                    ? {
                        ...item,
                        ...changes,
                    }
                    : item
        );

        const now = Date.now();

        const typing =
            object.type === "text" &&
            keys.length === 1 &&
            keys[0] === "text";

        const groupWithPrevious =
            typing &&
            state.lastTextEdit?.id === id &&
            now - state.lastTextEdit.time < 750 &&
            state.future.length === 0;

        const lastTextEdit = typing
            ? {
                id,
                time: now,
            }
            : null;

        if (groupWithPrevious) {
            return {
                objects,

                lastTextEdit,

                dirty: true,
                savedPath: null,
            };
        }

        return {
            ...commitChange(state, {
                objects,
            }),

            lastTextEdit,
        };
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

    moveObjectLayer: (id, direction) =>
        set((state) => {
            if (
                state.isSaving ||
                state.isLoading
            ) {
                return state;
            }

            const index = state.objects.findIndex(
                (object) => object.id === id
            );

            if (index < 0) return state;

            const object = state.objects[index];

            const step =
                direction === "forward" ? 1 : -1;

            let target = index + step;

            while (
                target >= 0 &&
                target < state.objects.length
            ) {
                if (
                    state.objects[target].pageId ===
                    object.pageId
                ) {
                    break;
                }

                target += step;
            }

            if (
                target < 0 ||
                target >= state.objects.length
            ) {
                return state;
            }

            return commitChange(state, {
                objects: arrayMove(
                    state.objects,
                    index,
                    target
                ),
            });
        }),

        moveObjectToEdge: (id, edge) =>
    set((state) => {
        if (
            state.isSaving ||
            state.isLoading
        ) {
            return state;
        }

        const index = state.objects.findIndex(
            (object) => object.id === id
        );

        if (index < 0) return state;

        const object = state.objects[index];

        const indices = state.objects
            .map((item, position) =>
                item.pageId === object.pageId
                    ? position
                    : -1
            )
            .filter((position) => position >= 0);

        const target =
            edge === "front"
                ? indices.at(-1)
                : indices[0];

        if (
            target == null ||
            target === index
        ) {
            return state;
        }

        return commitChange(state, {
            objects: arrayMove(
                state.objects,
                index,
                target
            ),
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
                lastTextEdit: null,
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
                lastTextEdit: null,
            };
        }),

    markSaved: (savedPath) =>
        set({
            savedPath,
            dirty: false,
        }),
}));

export default usePDFEditorStore;