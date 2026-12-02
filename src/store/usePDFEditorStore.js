import { create } from "zustand";
import { EDITOR_TOOLS, DEFAULT_EDITOR_SETTINGS, MIN_ZOOM, MAX_ZOOM } from "../../shared/pdfEditor";

const MAX_HISTORY = 50;
const TEXT_EDIT_INTERVAL = 750;
const COPY_OFFSET = 12;

const initialState = () => ({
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
    projectPath: null,
    clipboard: null,
    lastTextEdit: null,
});

const snapshot = ({ pages, objects, activePageId }) => ({ pages, objects, activePageId });
const appendHistory = (state) => [...state.history, snapshot(state)].slice(-MAX_HISTORY);
const dirtyState = () => ({ dirty: true, savedPath: null, lastTextEdit: null });
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const clampZoom = (value) => clamp(value, MIN_ZOOM, MAX_ZOOM);
const findById = (items, id) => items.find((item) => item.id === id);
const indexById = (items, id) => items.findIndex((item) => item.id === id);
const removeById = (items, id) => items.filter((item) => item.id !== id);

function commitChange(state, changes) {
    return {
        ...dirtyState(),
        ...changes,
        history: appendHistory(state),
        future: [],
    };
}

function appendObjects(state, objects, selectedObjectId = null) {
    return { objects: [...state.objects, ...objects], selectedObjectId };
}

function removeObject(state, id) {
    return { objects: removeById(state.objects, id), selectedObjectId: null };
}

function cloneObject(object, geometry, pageId = object.pageId) {
    let { width, height } = object;
    if (object.lockAspectRatio && ["image", "signature"].includes(object.type)) {
        const scale = Math.min(1, geometry.width / width, geometry.height / height);
        width *= scale;
        height *= scale;
    } else {
        width = Math.min(width, geometry.width);
        height = Math.min(height, geometry.height);
    }
    return {
        ...object,
        id: crypto.randomUUID(),
        pageId,
        pdfLeft: geometry.left,
        pdfTop: geometry.top,
        width,
        height,
        x: clamp(object.x + COPY_OFFSET, 0, geometry.width - width),
        y: clamp(object.y + COPY_OFFSET, 0, geometry.height - height),
    };
}

function reorder(items, from, to) {
    if (from < 0 || from >= items.length || to < 0 || to >= items.length || from === to) return null;
    const next = items.slice();
    next.splice(to, 0, next.splice(from, 1)[0]);
    return next;
}

function layerTarget(objects, index, direction, edge = false) {
    const pageId = objects[index].pageId;
    let target = index;
    for (let i = index + direction; i >= 0 && i < objects.length; i += direction) {
        if (objects[i].pageId !== pageId) continue;
        target = i;
        if (!edge) break;
    }
    return target;
}

const usePDFEditorStore = create((set) => {
    // All content mutations share the same busy guard and history handling.
    const mutate = (action, { history = true } = {}) => (...args) => set((state) => {
        if (state.isSaving || state.isLoading) return state;
        const changes = action(state, ...args);
        if (!changes) return state;
        return history ? commitChange(state, changes) : changes;
    });

    const moveLayer = (edge) => mutate((state, id, direction) => {
        const index = indexById(state.objects, id);
        if (index < 0) return;
        const step = direction === (edge ? "front" : "forward") ? 1 : -1;
        const objects = reorder(state.objects, index, layerTarget(state.objects, index, step, edge));
        if (objects) return { objects };
    });

    return {
        ...initialState(),
        openDocument: (document, pages, project = null, projectPath = null) => set({
            ...initialState(), document, pages, projectPath,
            activePageId: project?.activePageId ?? pages[0]?.id ?? null,
            objects: project?.objects ?? [],
            assets: Object.fromEntries((project?.assets ?? []).map(asset => [asset.id, asset])),
        }),
        closeDocument: () => set(initialState()),
        setLoading: (isLoading) => set({ isLoading }),
        setSaving: (isSaving) => set({ isSaving }),
        setError: (error) => set({ error }),
        setActiveTool: (activeTool) => set((state) => ({
            activeTool,
            selectedObjectId: null,
            lastTextEdit: null,
            pendingAssetId: ["image", "signature"].includes(activeTool) ? state.pendingAssetId : null,
        })),
        setActivePage: (activePageId) => set({ activePageId, selectedObjectId: null, lastTextEdit: null }),
        setSelectedObject: (selectedObjectId) => set((state) => state.selectedObjectId === selectedObjectId
            ? state : { selectedObjectId, lastTextEdit: null }),
        setZoom: (value) => set({ zoom: clampZoom(value) }),
        zoomIn: () => set((state) => ({ zoom: clampZoom(state.zoom + 0.25) })),
        zoomOut: () => set((state) => ({ zoom: clampZoom(state.zoom - 0.25) })),
        updateSettings: (changes) => set((state) => ({ settings: { ...state.settings, ...changes } })),

        reorderPages: mutate((state, activeId, overId) => {
            const pages = reorder(state.pages, indexById(state.pages, activeId), indexById(state.pages, overId));
            if (pages) return { pages };
        }),
        rotatePage: mutate((state, pageId, angle = 90) => {
            const page = findById(state.pages, pageId);
            if (!page) return;
            const rotation = ((page.rotation + angle) % 360 + 360) % 360;
            if (rotation === page.rotation) return;
            return { pages: state.pages.map((item) => item.id === pageId ? { ...item, rotation } : item) };
        }),
        deletePage: mutate((state, pageId) => {
            const index = indexById(state.pages, pageId);
            if (index < 0 || state.pages.length <= 1) return;
            const pages = removeById(state.pages, pageId);
            return {
                pages,
                activePageId: state.activePageId === pageId ? pages[Math.min(index, pages.length - 1)].id : state.activePageId,
                objects: state.objects.filter((object) => object.pageId !== pageId),
                selectedObjectId: null,
            };
        }),
        addObject: mutate((state, object) => {
            if (findById(state.pages, object.pageId)) return appendObjects(state, [object], object.id);
        }),
        addObjects: mutate((state, objects) => {
            if (!Array.isArray(objects) || !objects.length) return;
            const pageIds = new Set(state.pages.map((page) => page.id));
            if (objects.every((object) => pageIds.has(object.pageId))) return appendObjects(state, objects);
        }),
        copyObject: (id) => set((state) => {
            const object = findById(state.objects, id);
            return object ? { clipboard: { ...object } } : state;
        }),
        cutObject: mutate((state, id) => {
            const object = findById(state.objects, id);
            if (object) return { ...removeObject(state, id), clipboard: { ...object } };
        }),
        pasteObject: mutate((state, geometry) => {
            if (!state.clipboard || !geometry || !state.activePageId) return;
            const object = cloneObject(state.clipboard, geometry, state.activePageId);
            return { ...appendObjects(state, [object], object.id), activeTool: EDITOR_TOOLS.SELECT, pendingAssetId: null };
        }),
        duplicateObject: mutate((state, id, geometry) => {
            const original = findById(state.objects, id);
            if (!geometry || !original || original.pageId !== state.activePageId) return;
            const object = cloneObject(original, geometry);
            return appendObjects(state, [object], object.id);
        }),
        updateObject: mutate((state, id, changes) => {
            const object = findById(state.objects, id);
            const keys = Object.keys(changes);
            if (!object || !keys.some((key) => object[key] !== changes[key])) return;
            const objects = state.objects.map((item) => item.id === id ? { ...item, ...changes } : item);
            const time = Date.now();
            const typing = object.type === "text" && keys.length === 1 && keys[0] === "text";
            const lastTextEdit = typing ? { id, time } : null;
            const grouped = typing && state.lastTextEdit?.id === id
                && time - state.lastTextEdit.time < TEXT_EDIT_INTERVAL && !state.future.length;
            const next = { objects, lastTextEdit };
            return grouped ? { ...dirtyState(), ...next } : commitChange(state, next);
        }, { history: false }),
        deleteObject: mutate((state, id) => {
            if (findById(state.objects, id)) return removeObject(state, id);
        }),
        moveObjectLayer: moveLayer(false),
        moveObjectToEdge: moveLayer(true),
        addAsset: (asset) => {
            const id = crypto.randomUUID();
            set((state) => ({ assets: { ...state.assets, [id]: { ...asset, id } } }));
            return id;
        },
        setPendingAsset: (pendingAssetId) => set({ pendingAssetId }),
        clearPendingAsset: () => set({ pendingAssetId: null }),
        undo: mutate((state) => {
            if (!state.history.length) return;
            return {
                ...state.history.at(-1), ...dirtyState(),
                history: state.history.slice(0, -1),
                future: [snapshot(state), ...state.future],
                selectedObjectId: null,
            };
        }, { history: false }),
        redo: mutate((state) => {
            if (!state.future.length) return;
            return {
                ...state.future[0], ...dirtyState(),
                history: appendHistory(state), future: state.future.slice(1),
                selectedObjectId: null,
            };
        }, { history: false }),
        markSaved: (savedPath) => set({ savedPath, lastTextEdit: null }),
        markProjectSaved: (projectPath) => set({ projectPath, dirty: false, lastTextEdit: null }),
    };
});

export default usePDFEditorStore;
