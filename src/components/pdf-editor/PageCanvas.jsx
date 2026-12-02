// src/components/pdf-editor/PageCanvas.jsx

import { memo } from "react";
import { LoaderCircle, AlertCircle } from "lucide-react";
import PDFTextLayer from "./PDFTextLayer";
import usePDFEditorStore from "../../store/usePDFEditorStore";
import usePDFPage from "../../hooks/usePDFPage";
import AnnotationLayer from "./AnnotationLayer";
import useEditorShortcuts
    from "../../hooks/useEditorShortcuts";

function PageCanvas({
    page,
    documentId,
}) {
    const zoom = usePDFEditorStore(
        (state) => state.zoom
    );

    const {
        canvasRef,
        loading,
        error,
        dimensions,
    } = usePDFPage({
        documentId,

        sourceIndex: page.sourceIndex,

        rotation: page.rotation,

        scale: zoom,
    });

    useEditorShortcuts(
        !loading && !error
            ? dimensions?.geometry
            : null
    );

    return (
        <div className="flex min-h-full min-w-max justify-center p-8">

            <div className="relative self-start bg-white shadow-2xl">

                <canvas
                    ref={canvasRef}

                    className="block"

                    style={{
                        opacity: loading ? 0.5 : 1,
                    }}
                />

                {loading && (
                    <div className="absolute inset-0 flex items-center justify-center">

                        <LoaderCircle
                            size={30}
                            className="animate-spin text-blue-500"
                        />

                    </div>
                )}

                {error && (
                    <div className="flex items-center gap-2 p-6 text-sm text-red-600">

                        <AlertCircle size={20} />

                        {error}

                    </div>
                )}

                {!loading &&
                    !error &&
                    dimensions?.geometry && (
                        <>
                            <AnnotationLayer
                                pageId={page.id}
                                geometry={dimensions.geometry}
                            />

                            <PDFTextLayer
                                page={page}
                                geometry={dimensions.geometry}
                            />
                        </>
                    )
                }

            </div>

        </div>
    );
}

export default memo(PageCanvas);
