// src/components/pdf-editor/AnnotationLayer.jsx

import { useRef, useState } from "react";
import { useShallow } from "zustand/react/shallow";
import usePDFEditorStore from "../../store/usePDFEditorStore";
import { createEditorObject } from "../../utils/createEditorObject";
import { getPointerPosition, constrainObject, createRectangle } from "../../utils/editorGeometry";
import EditableObject from "./EditableObject";

const INSERT_TOOLS = new Set([
    "text",
    "check",
    "cross",
    "highlight",
    "image",
    "signature",
    "form",
]);

export default function AnnotationLayer({
    pageId,
    geometry,
}) {
    const surfaceRef = useRef(null);
    const highlightStart = useRef(null);
    const [highlightDraft, setHighlightDraft] = useState(null);
    const pageObjects = usePDFEditorStore(useShallow(
        (state) => state.objects.filter((object) => object.pageId === pageId)
    ));
    const activeTool = usePDFEditorStore((state) => state.activeTool);
    const textHighlighting = activeTool === "text-highlight";
    const settings = usePDFEditorStore((state) => state.settings);
    const selectedObjectId = usePDFEditorStore((state) => state.selectedObjectId);
    const setSelectedObject = usePDFEditorStore((state) => state.setSelectedObject);
    const setActiveTool = usePDFEditorStore((state) => state.setActiveTool);
    const addObject = usePDFEditorStore((state) => state.addObject);
    const updateObject = usePDFEditorStore((state) => state.updateObject);
    const isSaving = usePDFEditorStore((state) => state.isSaving);
    const isLoading = usePDFEditorStore((state) => state.isLoading);
    const disabled = isSaving || isLoading;

    const pendingAssetId = usePDFEditorStore((state) => state.pendingAssetId);
    const pendingAsset = usePDFEditorStore((state) => state.assets[state.pendingAssetId]);
    const clearPendingAsset = usePDFEditorStore((state) => state.clearPendingAsset);

    function insertObject(type, position, size) {
        const requiresAsset = type === "image" || type === "signature";

        if (requiresAsset && !pendingAsset) {
            return;
        }

        let object = createEditorObject({
            type,
            pageId,
            position,
            geometry,
            settings,
            asset: requiresAsset ? pendingAsset : null,
        });

        if (size) {
            object = constrainObject(
                {
                    ...object,
                    ...size,
                },
                geometry
            );
        }

        clearPendingAsset();
        setActiveTool("select");
        addObject(object);
    }

    function handlePointerDown(event) {
        if (
            disabled ||
            event.button !== 0 ||
            !surfaceRef.current
        ) {
            return;
        }

        if (activeTool === "select") {
            setSelectedObject(null);
            return;
        }

        if (!INSERT_TOOLS.has(activeTool)) {
            return;
        }

        const position = getPointerPosition(event, surfaceRef.current, geometry);

        event.preventDefault();

        if (activeTool === "highlight") {
            highlightStart.current = position;

            setHighlightDraft({
                ...position,

                width: 0,
                height: 0,
            });

            event.currentTarget.setPointerCapture(event.pointerId);

            return;
        }

        insertObject(activeTool, position);
    }

    function handlePointerMove(event) {
        if (!highlightStart.current) return;

        const position = getPointerPosition(event, surfaceRef.current, geometry);

        setHighlightDraft(createRectangle(highlightStart.current, position));
    }

    function handlePointerUp(event) {
        if (!highlightStart.current) return;

        const position = getPointerPosition(event, surfaceRef.current, geometry);
        const rectangle = createRectangle(highlightStart.current, position);

        highlightStart.current = null;
        setHighlightDraft(null);

        if (
            rectangle.width < 4 ||
            rectangle.height < 4
        ) {
            return;
        }

        insertObject("highlight", { x: rectangle.x, y: rectangle.y }, rectangle);
    }

    function cancelHighlight() {
        highlightStart.current = null;
        setHighlightDraft(null);
    }

    return (
        <div ref={surfaceRef}
            className="absolute inset-0"
            style={{
                cursor:
                    activeTool === "select" ? "default" :
                        activeTool === "text" ? "text" : "crosshair",
                pointerEvents:
                    disabled || textHighlighting
                        ? "none"
                        : "auto",
                touchAction: "none",
            }}

            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={cancelHighlight}
            onLostPointerCapture={cancelHighlight}
        >

            {pendingAssetId && pendingAsset && (
                <div className="pointer-events-none absolute left-3 top-3 z-50 rounded-lg bg-indigo-600 px-3 py-2 text-xs text-white shadow-lg">

                    Click the page to place{" "}

                    {activeTool === "signature"
                        ? "your signature"
                        : "the image"}

                </div>
            )}

            <div
                className="absolute left-0 top-0"

                style={{
                    width: geometry.width,
                    height: geometry.height,
                    transform: geometry.transform,
                    transformOrigin: "0 0",
                }}
            >

                {pageObjects.map((object) => (
                    <EditableObject
                        key={object.id}
                        object={object}
                        geometry={geometry}
                        surfaceRef={surfaceRef}
                        selected={object.id === selectedObjectId}
                        disabled={disabled}
                        onSelect={setSelectedObject}
                        onUpdate={updateObject}
                    />
                ))}

                {highlightDraft && (
                    <div className="pointer-events-none absolute"
                        style={{
                            left: highlightDraft.x,
                            top: highlightDraft.y,
                            width: highlightDraft.width,
                            height: highlightDraft.height,
                            backgroundColor: settings.highlightColor,
                            opacity: settings.highlightOpacity,
                        }}
                    />
                )}

            </div>

        </div>
    );
}