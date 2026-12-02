// src/hooks/usePDFPage.js

import { useEffect, useRef, useState } from "react";
import { getCurrentPDF } from "../services/pdfEditorService";
import { getPageGeometry } from "../utils/editorGeometry";

import { queuePDFRender } from "../utils/renderQueue";

const MAX_RENDER_PIXELS = 16_000_000;

export default function usePDFPage({
    documentId,
    sourceIndex,
    rotation = 0,
    scale = 1,
    maxWidth = null,
    enabled = true,
}) {
    const canvasRef = useRef(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [dimensions, setDimensions] = useState(null);

    useEffect(() => {
        if (!enabled) return;

        const controller = new AbortController();
        let cancelled = false;
        let renderTask = null;

        const canvas = canvasRef.current;

        setLoading(true);
        setError(null);
        setDimensions(null);

        async function render() {
            let buffer = null;

            try {
                const pdf = getCurrentPDF();

                if (!pdf || !canvas) {
                    throw new Error(
                        "PDF document is unavailable."
                    );
                }

                const page = await pdf.getPage(
                    sourceIndex + 1
                );

                if (cancelled) return;

                const finalRotation =
                    ((page.rotate + rotation) % 360 + 360) % 360;

                const originalViewport =
                    page.getViewport({
                        scale: 1,

                        rotation: finalRotation,
                    });

                const renderScale =
                    maxWidth
                        ? maxWidth / originalViewport.width
                        : scale;

                const viewport = page.getViewport({
                    scale: renderScale,

                    rotation: finalRotation,
                });

                const pixelRatio = Math.min(
                    maxWidth ? 1 : window.devicePixelRatio || 1,

                    2,

                    Math.sqrt(
                        MAX_RENDER_PIXELS /
                        Math.max(
                            1,
                            viewport.width * viewport.height
                        )
                    )
                );

                buffer = document.createElement(
                    "canvas"
                );

                buffer.width = Math.max(
                    1,
                    Math.floor(viewport.width * pixelRatio)
                );

                buffer.height = Math.max(
                    1,
                    Math.floor(viewport.height * pixelRatio)
                );

                const context =
                    buffer.getContext("2d");

                renderTask = page.render({
                    canvas: buffer,

                    canvasContext: context,

                    viewport,

                    transform: [
                        buffer.width / viewport.width,
                        0,
                        0,
                        buffer.height / viewport.height,
                        0,
                        0,
                    ],

                    background: "#ffffff",
                });

                await renderTask.promise;

                if (cancelled) return;

                canvas.width = buffer.width;
                canvas.height = buffer.height;

                canvas.style.width = `${viewport.width}px`;
                canvas.style.height = `${viewport.height}px`;

                canvas.getContext("2d")
                    .drawImage(buffer, 0, 0);

                if (maxWidth === null) setDimensions({
                    width: viewport.width,
                    height: viewport.height,

                    originalWidth: originalViewport.width,
                    originalHeight: originalViewport.height,

                    rotation: finalRotation,

                    geometry: getPageGeometry(viewport, page.view),
                });

            } catch (error) {
                if (
                    !cancelled && error.name !== "RenderingCancelledException"
                ) {
                    setError(error.message);
                }
            } finally {
                if (buffer) {
                    buffer.width = 0;
                    buffer.height = 0;
                }
                if (!cancelled) {
                    setLoading(false);
                }
            }
        }

        queuePDFRender(render, {
            signal: controller.signal,
            priority: maxWidth === null,
        });

        return () => {
            cancelled = true;
            controller.abort();
            renderTask?.cancel();
        };

    }, [
        documentId,
        sourceIndex,
        rotation,
        scale,
        maxWidth,
        enabled,
    ]);

    return {
        canvasRef,
        loading,
        error,
        dimensions,
    };
}