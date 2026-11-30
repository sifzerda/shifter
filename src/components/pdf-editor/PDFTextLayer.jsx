// src/components/pdf-editor/PDFTextLayer.jsx

import {
    useEffect,
    useRef,
    useState,
} from "react";

import { TextLayer } from "pdfjs-dist";

import "pdfjs-dist/web/pdf_viewer.css";

import usePDFEditorStore
    from "../../store/usePDFEditorStore";

import {
    getCurrentPDF,
} from "../../services/pdfEditorService";

import {
    getSelectionRectangles,
} from "../../utils/textSelection";

export default function PDFTextLayer({
    page,
    geometry,
}) {
    const layerRef = useRef(null);
    const surfaceRef = useRef(null);

    const [ready, setReady] = useState(false);

    const activeTool = usePDFEditorStore(
        (state) => state.activeTool
    );

    const highlightColor = usePDFEditorStore((state) => state.settings.highlightColor);
    const highlightOpacity = usePDFEditorStore((state) => state.settings.highlightOpacity);

    const addObjects = usePDFEditorStore(
        (state) => state.addObjects
    );

    const isSaving = usePDFEditorStore(
        (state) => state.isSaving
    );

    const enabled =
        activeTool === "text-highlight" &&
        !isSaving;

    useEffect(() => {
        let cancelled = false;
        let textLayer = null;

        const container = layerRef.current;

        setReady(false);
        if (!enabled) return;

        async function renderText() {
            try {
                const pdf = getCurrentPDF();

                if (!pdf || !container) return;

                const pdfPage = await pdf.getPage(
                    page.sourceIndex + 1
                );

                if (cancelled) return;

                container.replaceChildren();

                textLayer = new TextLayer({
                    textContentSource:
                        pdfPage.streamTextContent(),

                    container,

                    viewport: geometry.viewport,
                });

                await textLayer.render();

                if (!cancelled) {
                    setReady(true);
                }
            } catch (error) {
                if (!cancelled) {
                    console.error(
                        "PDF text layer failed:",
                        error
                    );
                }
            }
        }

        renderText();

        return () => {
            cancelled = true;

            textLayer?.cancel();

            container?.replaceChildren();
        };

    }, [page.sourceIndex, geometry, enabled]);

    useEffect(() => {
        if (!enabled) return;

        function handlePointerUp() {
            if (!ready) return;

            const selection =
                window.getSelection();

            const rectangles =
                getSelectionRectangles({
                    selection,

                    container: layerRef.current,

                    surface: surfaceRef.current,

                    geometry,
                });

            if (!rectangles.length) return;

            const objects = rectangles.map(
                (rect) => ({
                    id: crypto.randomUUID(),

                    pageId: page.id,

                    type: "highlight",

                    pdfLeft: geometry.left,
                    pdfTop: geometry.top,

                    ...rect,

                    color: highlightColor,

                    opacity: highlightOpacity,
                })
            );

            addObjects(objects);

            selection.removeAllRanges();
        }

        window.addEventListener(
            "pointerup",
            handlePointerUp
        );

        return () => {
            window.removeEventListener(
                "pointerup",
                handlePointerUp
            );
        };

    }, [
        enabled,
        ready,
        geometry,
        page.id,
        highlightColor,
        highlightOpacity,
        addObjects,
    ]);

    return (
        <div
            ref={surfaceRef}

            className="absolute inset-0 overflow-hidden"

            style={{
                zIndex: enabled ? 20 : 0,

                pointerEvents:
                    enabled && ready
                        ? "auto"
                        : "none",

                userSelect:
                    enabled ? "text" : "none",

                "--scale-factor":
                    geometry.viewport.scale,

                "--total-scale-factor":
                    geometry.viewport.scale *
                    (geometry.viewport.userUnit ?? 1),
            }}
        >
            <div
                ref={layerRef}
                className="textLayer"
            />
        </div>
    );
}