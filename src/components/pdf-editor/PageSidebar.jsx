// src/components/pdf-editor/PageSidebar.jsx

import {
    DndContext,
    closestCenter,
    PointerSensor,
    KeyboardSensor,
    useSensor,
    useSensors,
} from "@dnd-kit/core";

import {
    SortableContext,
    verticalListSortingStrategy,
    sortableKeyboardCoordinates,
} from "@dnd-kit/sortable";

import {
    Layers,
} from "lucide-react";

import usePDFEditorStore
    from "../../store/usePDFEditorStore";

import PageThumbnail
    from "./PageThumbnail";

export default function PageSidebar() {
    const pages = usePDFEditorStore(
        (state) => state.pages
    );

    const document = usePDFEditorStore(
        (state) => state.document
    );

    const activePageId = usePDFEditorStore(
        (state) => state.activePageId
    );

    const reorderPages = usePDFEditorStore(
        (state) => state.reorderPages
    );

    const isSaving = usePDFEditorStore(
        (state) => state.isSaving
    );

    const isLoading = usePDFEditorStore(
        (state) => state.isLoading
    );

    const sensors = useSensors(
        useSensor(PointerSensor, {
            activationConstraint: {
                distance: 5,
            },
        }),

        useSensor(KeyboardSensor, {
            coordinateGetter:
                sortableKeyboardCoordinates,
        })
    );

    function handleDragEnd({ active, over }) {
        if (!over) return;

        reorderPages(
            active.id,
            over.id
        );
    }

    return (
        <aside className="flex w-44 shrink-0 flex-col border-r border-border bg-panel">

            <div className="flex items-center gap-2 border-b border-border p-3">

                <Layers size={16} />

                <span className="flex-1 text-sm font-medium">
                    Pages
                </span>

                <span className="text-xs text-zinc-500">
                    {pages.length}
                </span>

            </div>

            <div className="min-h-0 flex-1 overflow-y-auto p-3">

                <DndContext
                    sensors={sensors}

                    collisionDetection={closestCenter}

                    onDragEnd={handleDragEnd}
                >

                    <SortableContext
                        items={pages.map(
                            (page) => page.id
                        )}

                        strategy={
                            verticalListSortingStrategy
                        }
                    >

                        <div className="space-y-3">

                            {pages.map((page, index) => (
                                <PageThumbnail
                                    key={page.id}

                                    page={page}

                                    index={index}

                                    documentId={document.id}

                                    active={
                                        page.id === activePageId
                                    }

                                    disabled={
                                        isSaving || isLoading
                                    }
                                />
                            ))}

                        </div>

                    </SortableContext>

                </DndContext>

            </div>

            <p className="border-t border-border p-3 text-xs text-zinc-500">
                Drag handles to reorder pages.
            </p>

        </aside>
    );
}