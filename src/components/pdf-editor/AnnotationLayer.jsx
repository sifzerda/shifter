// src/components/pdf-editor/AnnotationLayer.jsx

import { useRef, useState } from "react";
import { useShallow } from "zustand/react/shallow";
import usePDFEditorStore from "../../store/usePDFEditorStore";
import { createEditorObject } from "../../utils/createEditorObject";
import { getPointerPosition, constrainObject, createRectangle } from "../../utils/editorGeometry";
import EditableObject from "./EditableObject";
import { appendInkPoint, createInkObject } from "../../utils/inkGeometry";

import { createShapeObject } from "../../utils/createShapeObject";
import { shapePath, isClosedShape } from "../../../shared/shapeGeometry.js";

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
    const inkSession = useRef(null);
    const shapeSession = useRef(null);
    const [shapeDraft, setShapeDraft] = useState(null);
    const [inkDraft, setInkDraft] = useState(null);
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
    const addObjects = usePDFEditorStore((state) => state.addObjects);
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

        if (activeTool === "shape") {
            if (shapeSession.current) return;
            event.preventDefault();
            shapeSession.current = { start: getPointerPosition(event, surfaceRef.current, geometry), pointerId: event.pointerId, pageId, settings, id: crypto.randomUUID() };
            setSelectedObject(null);
            event.currentTarget.setPointerCapture(event.pointerId);
            return;
        }

        if (activeTool === "ink") {
            if (inkSession.current) return;
            event.preventDefault();
            const points = [];
            appendInkPoint(points, getPointerPosition(event, surfaceRef.current, geometry), geometry);
            inkSession.current = { pointerId: event.pointerId, points, settings, pageId };
            setInkDraft({ points: [...points], settings });
            setSelectedObject(null);
            event.currentTarget.setPointerCapture(event.pointerId);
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
        const shape = shapeSession.current;
        if (shape) {
            if (shape.pointerId !== event.pointerId || disabled || activeTool !== "shape" || shape.pageId !== pageId) return;
            setShapeDraft(createShapeObject(shape.start, getPointerPosition(event, surfaceRef.current, geometry), pageId, geometry, shape.settings, shape.id, event.shiftKey));
            return;
        }
        const ink = inkSession.current;
        if (ink) {
            if (ink.pointerId !== event.pointerId || disabled || activeTool !== "ink" || ink.pageId !== pageId) return;
            const samples = event.nativeEvent?.getCoalescedEvents?.() || [];
            let changed = false;
            for (const sample of samples.length ? samples : [event]) {
                changed = appendInkPoint(ink.points, getPointerPosition(sample, surfaceRef.current, geometry), geometry) || changed;
            }
            if (changed) setInkDraft({ points: [...ink.points], settings: ink.settings });
            return;
        }
        if (!highlightStart.current) return;

        const position = getPointerPosition(event, surfaceRef.current, geometry);

        setHighlightDraft(createRectangle(highlightStart.current, position));
    }

    function handlePointerUp(event) {
        const shape = shapeSession.current;
        if (shape) {
            if (shape.pointerId !== event.pointerId) return;
            shapeSession.current = null;
            setShapeDraft(null);
            if (!disabled && activeTool === "shape" && shape.pageId === pageId) {
                const object = createShapeObject(shape.start, getPointerPosition(event, surfaceRef.current, geometry), pageId, geometry, shape.settings, shape.id, event.shiftKey);
                if (object) addObjects([object]);
            }
            return;
        }
        const ink = inkSession.current;
        if (ink) {
            if (ink.pointerId !== event.pointerId) return;
            inkSession.current = null;
            setInkDraft(null);
            if (!disabled && activeTool === "ink" && ink.pageId === pageId) {
                appendInkPoint(ink.points, getPointerPosition(event, surfaceRef.current, geometry), geometry);
                const object = createInkObject(ink.points, pageId, geometry, ink.settings);
                if (object) addObjects([object]);
            }
            return;
        }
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
        shapeSession.current = null;
        setShapeDraft(null);
        inkSession.current = null;
        setInkDraft(null);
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

                <div style={{ pointerEvents: ["ink", "shape"].includes(activeTool) ? "none" : undefined }}>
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

                </div>
                {shapeDraft && activeTool === "shape" && (
                    <svg className="pointer-events-none absolute overflow-visible" width={shapeDraft.width} height={shapeDraft.height} style={{left:shapeDraft.x,top:shapeDraft.y,zIndex:2}}>
                        <path d={shapePath(shapeDraft)} fill={shapeDraft.filled && isClosedShape(shapeDraft.shapeKind) ? shapeDraft.fillColor : "none"}
                            fillOpacity={shapeDraft.opacity} stroke={shapeDraft.color} strokeWidth={shapeDraft.thickness} strokeOpacity={shapeDraft.opacity} strokeLinecap="round" />
                    </svg>
                )}
                {inkDraft && activeTool === "ink" && (
                    <svg className="pointer-events-none absolute inset-0 overflow-visible" width={geometry.width} height={geometry.height} style={{ zIndex: 2 }}>
                        <polyline points={inkDraft.points.map(p => p.join(",")).join(" ")} fill="none"
                            stroke={inkDraft.settings.inkColor} strokeWidth={inkDraft.settings.inkThickness}
                            strokeOpacity={inkDraft.settings.inkOpacity} strokeLinecap="round" strokeLinejoin="miter" />
                    </svg>
                )}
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