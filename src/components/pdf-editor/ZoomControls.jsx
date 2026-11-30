// src/components/pdf-editor/ZoomControls.jsx

import {
    Minus,
    Plus,
    ChevronLeft,
    ChevronRight,
    Maximize,
} from "lucide-react";

import usePDFEditorStore from "../../store/usePDFEditorStore";

import {
    ZOOM_LEVELS,
    MIN_ZOOM,
    MAX_ZOOM,
} from "../../../shared/pdfEditor";

export default function ZoomControls() {
    const zoom = usePDFEditorStore((state) => state.zoom);
    const setZoom = usePDFEditorStore((state) => state.setZoom);
    const zoomIn = usePDFEditorStore((state) => state.zoomIn);
    const zoomOut = usePDFEditorStore((state) => state.zoomOut);
    const pages = usePDFEditorStore((state) => state.pages);
    const activePageId = usePDFEditorStore((state) => state.activePageId);
    const setActivePage = usePDFEditorStore((state) => state.setActivePage);
    const index = pages.findIndex((page) => page.id === activePageId);

    const zoomOptions = [
        ...new Set([
            ...ZOOM_LEVELS,
            zoom,
        ]),
    ].sort((a, b) => a - b);

    const buttonClass =
        "rounded-md p-2 text-zinc-400 " +
        "hover:bg-surface hover:text-white " +
        "disabled:opacity-30";

    function navigate(direction) {
        const next = pages[index + direction];

        if (next) {
            setActivePage(next.id);
        }
    }

    return (
        <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-border bg-panel px-4 py-2">

            {/* Page navigation */}

            <div className="flex items-center gap-2">

                <button
                    type="button"
                    title="Previous page"
                    disabled={index <= 0}
                    onClick={() => navigate(-1)}
                    className={buttonClass}
                >
                    <ChevronLeft size={18} />
                </button>

                <span className="text-xs text-zinc-400">

                    Page {index + 1} of {pages.length}

                </span>

                <button
                    type="button"
                    title="Next page"
                    disabled={index >= pages.length - 1}
                    onClick={() => navigate(1)}
                    className={buttonClass}
                >
                    <ChevronRight size={18} />
                </button>

            </div>

            {/* Zoom */}

            <div className="flex items-center gap-2">

                <button
                    type="button"
                    title="Zoom out"
                    disabled={zoom <= MIN_ZOOM}
                    onClick={zoomOut}
                    className={buttonClass}
                >
                    <Minus size={17} />
                </button>

                <select
                    value={zoom}

                    onChange={(event) =>
                        setZoom(
                            Number(event.target.value)
                        )
                    }

                    className="rounded-md border border-border bg-surface px-2 py-1 text-xs"
                >

                    {zoomOptions.map((value) => (
                        <option
                            key={value}
                            value={value}
                        >
                            {Math.round(value * 100)}%
                        </option>
                    ))}

                </select>

                <button
                    type="button"
                    title="Zoom in"
                    disabled={zoom >= MAX_ZOOM}
                    onClick={zoomIn}
                    className={buttonClass}
                >
                    <Plus size={17} />
                </button>

                <button
                    type="button"
                    title="Reset zoom"
                    onClick={() => setZoom(1)}
                    className={buttonClass}
                >
                    <Maximize size={17} />
                </button>

            </div>

        </footer>
    );
}