// src/components/pdf-editor/PageThumbnail.jsx

import { memo, useEffect, useState } from "react";

import { useSortable } from "@dnd-kit/sortable";

import { CSS } from "@dnd-kit/utilities";

import { GripVertical, RotateCw, Trash2 } from "lucide-react";

import usePDFEditorStore from "../../store/usePDFEditorStore";

import usePDFPage from "../../hooks/usePDFPage";

function PageThumbnail({
    page,
    index,
    documentId,
    disabled,
}) {
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging,
    } = useSortable({
        id: page.id,
        disabled,
    });

    const setActivePage = usePDFEditorStore(
        (state) => state.setActivePage
    );

    const rotatePage = usePDFEditorStore(
        (state) => state.rotatePage
    );

    const deletePage = usePDFEditorStore(
        (state) => state.deletePage
    );

    const active = usePDFEditorStore((state) => state.activePageId === page.id);
    const canDelete = usePDFEditorStore((state) => state.pages.length > 1);

    const [visible, setVisible] = useState(false);

    const {
        canvasRef,
        loading,
        error,
    } = usePDFPage({
        documentId,

        sourceIndex: page.sourceIndex,

        rotation: page.rotation,

        maxWidth: 110,
        enabled: visible,
    });

    useEffect(() => {
        if (visible || !canvasRef.current) return;
        if (typeof IntersectionObserver === "undefined") {
            setVisible(true);
            return;
        }
        const observer = new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting) {
                setVisible(true);
                observer.disconnect();
            }
        }, { rootMargin: "250px" });
        observer.observe(canvasRef.current);
        return () => observer.disconnect();
    }, [visible, canvasRef]);

    return (
        <div
            ref={setNodeRef}

            style={{
                transform:
                    CSS.Transform.toString(transform),

                transition,

                opacity: isDragging ? 0.5 : 1,

                zIndex: isDragging ? 10 : undefined,
            }}

            className={`rounded-lg border p-2 ${
                active
                    ? "border-blue-500 bg-blue-500/10"
                    : "border-border bg-surface"
            }`}
        >

            <button
                type="button"

                disabled={disabled}

                onClick={() =>
                    setActivePage(page.id)
                }

                className="flex w-full justify-center"
            >

                <div className="relative min-h-24 bg-white shadow-sm">

                    <canvas
                        ref={canvasRef}
                        className="block"
                        width={110}
                        height={150}
                    />

                    {loading && visible && (
                        <div className="absolute inset-0 animate-pulse bg-zinc-200/60" />
                    )}

                    {error && (
                        <span className="block max-w-28 p-2 text-xs text-red-600">
                            Preview unavailable
                        </span>
                    )}

                </div>

            </button>

            <div className="mt-2 flex items-center justify-between">

                <button
                    type="button"

                    title="Drag to reorder page"

                    disabled={disabled}

                    {...attributes}
                    {...listeners}

                    className="cursor-grab touch-none p-1 text-zinc-400 active:cursor-grabbing"
                >

                    <GripVertical size={15} />

                </button>

                <span className="text-xs text-zinc-400">
                    {index + 1}
                </span>

                <button
                    type="button"

                    title="Rotate page"

                    disabled={disabled}

                    onClick={() =>
                        rotatePage(page.id, 90)
                    }

                    className="p-1 text-zinc-400 hover:text-white"
                >

                    <RotateCw size={14} />

                </button>

                <button
                    type="button"

                    title="Delete page"

                    disabled={
                        disabled ||
                        !canDelete
                    }

                    onClick={() =>
                        deletePage(page.id)
                    }

                    className="p-1 text-zinc-400 hover:text-red-400 disabled:opacity-30"
                >

                    <Trash2 size={14} />

                </button>

            </div>

        </div>
    );
}

export default memo(PageThumbnail);
