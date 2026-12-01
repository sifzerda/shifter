// src/components/pdf-editor/EditorToolbar.jsx

import {
    MousePointer2,
    Pencil,
    Shapes,
    ListChecks,
    Type,
    Check,
    X,
    Highlighter,
    ImagePlus,
    Signature,
    Undo2,
    Redo2,
    RotateCw,
    Trash2,
    ScanLine,
    Copy,
    ClipboardPaste,
    Scissors,
    CopyPlus,
    BringToFront,
    SendToBack,
} from "lucide-react";
import { lazy, Suspense, useState } from "react";
import LoadingPanel from "../LoadingPanel";
const SignatureDialog = lazy(() => import("./SignatureDialog"));
import { selectEditorImage } from "../../services/pdfEditorService";
import usePDFEditorStore from "../../store/usePDFEditorStore";

const TOOLS = [
    { id: "shape", label: "Shapes", Icon: Shapes, available: true },
    { id: "ink", label: "Draw", Icon: Pencil, available: true },
    { id: "form", label: "Form field", Icon: ListChecks, available: true },
    {
        id: "select",
        label: "Select",
        Icon: MousePointer2,
        available: true,
    },
    {
        id: "text",
        label: "Text",
        Icon: Type,
        available: true,
    },
    {
        id: "check",
        label: "Tick",
        Icon: Check,
        available: true,
    },
    {
        id: "cross",
        label: "Cross",
        Icon: X,
        available: true,
    },
    {
        id: "text-highlight",
        label: "Highlight text",
        Icon: Highlighter,
        available: true,
    },
    {
        id: "highlight",
        label: "Highlight area",
        Icon: ScanLine,
        available: true,
    },
    {
        id: "image",
        label: "Image",
        Icon: ImagePlus,
        available: true,
    },
    {
        id: "signature",
        label: "Signature",
        Icon: Signature,
        available: true,
    },
];

function ToolButton({
    Icon,
    label,
    active = false,
    disabled = false,
    onClick,
    title,
}) {
    return (
        <button
            type="button"

            disabled={disabled}

            onClick={onClick}

            title={title || label}

            aria-label={label}

            className={`flex min-w-14 flex-col items-center gap-1 rounded-lg px-3 py-2 text-xs transition-colors ${active
                ? "bg-indigo-500/15 text-indigo-400"
                : "text-zinc-400 hover:bg-surface hover:text-white"
                } disabled:cursor-not-allowed disabled:opacity-30`}
        >

            <Icon size={21} />

            {label}

        </button>
    );
}

export default function EditorToolbar() {
    const activeTool = usePDFEditorStore(
        (state) => state.activeTool
    );

    const setActiveTool = usePDFEditorStore(
        (state) => state.setActiveTool
    );

    const activePageId = usePDFEditorStore(
        (state) => state.activePageId
    );

    const pageCount = usePDFEditorStore(
        (state) => state.pages.length
    );

    const rotatePage = usePDFEditorStore(
        (state) => state.rotatePage
    );

    const deletePage = usePDFEditorStore(
        (state) => state.deletePage
    );

    const undo = usePDFEditorStore(
        (state) => state.undo
    );

    const redo = usePDFEditorStore(
        (state) => state.redo
    );

    const canUndo = usePDFEditorStore(
        (state) => state.history.length > 0
    );

    const canRedo = usePDFEditorStore(
        (state) => state.future.length > 0
    );

    const isSaving = usePDFEditorStore(
        (state) => state.isSaving
    );

    const isLoading = usePDFEditorStore(
        (state) => state.isLoading
    );

    const selectedObjectId = usePDFEditorStore(
        (state) => state.selectedObjectId
    );

    const copyObject = usePDFEditorStore(
        (state) => state.copyObject
    );

    const cutObject = usePDFEditorStore(
        (state) => state.cutObject
    );

    const moveObjectToEdge = usePDFEditorStore(
        (state) => state.moveObjectToEdge
    );

    const [signatureOpen, setSignatureOpen] = useState(false);

    const busy = isSaving || isLoading;
    const toolActions = { image: () => selectEditorImage("image"), signature: () => setSignatureOpen(true) };
    const activateTool = (id) => Object.hasOwn(toolActions, id) ? toolActions[id]() : setActiveTool(id);

    return (
        <div className="flex shrink-0 flex-wrap items-center gap-1 border-b border-border bg-panel p-2">

            {TOOLS.map((tool) => (
                <ToolButton
                    key={tool.id}

                    Icon={tool.Icon}

                    label={tool.label}

                    active={
                        activeTool === tool.id
                    }

                    disabled={
                        !tool.available || busy
                    }

                    title={
                        tool.available
                            ? tool.label
                            : `${tool.label} — coming next`
                    }

                    onClick={() =>
                        activateTool(tool.id)
                    }
                />
            ))}

            <div className="mx-1 h-9 w-px bg-border" />

            <ToolButton
                Icon={RotateCw}

                label="Rotate"

                disabled={!activePageId || busy}

                onClick={() =>
                    rotatePage(activePageId, 90)
                }
            />

            <ToolButton
                Icon={Trash2}

                label="Delete page"

                disabled={
                    pageCount <= 1 || busy
                }

                onClick={() =>
                    deletePage(activePageId)
                }
            />

            <div className="mx-1 h-9 w-px bg-border" />

            <ToolButton
                Icon={Undo2}
                label="Undo"
                disabled={!canUndo || busy}
                onClick={undo}
            />

            <ToolButton
                Icon={Redo2}
                label="Redo"
                disabled={!canRedo || busy}
                onClick={redo}
            />

            <div className="mx-1 h-9 w-px bg-border" />

            <ToolButton
                Icon={Copy}

                label="Copy"

                disabled={!selectedObjectId || busy}

                onClick={() =>
                    copyObject(selectedObjectId)
                }
            />

            <ToolButton
                Icon={Scissors}

                label="Cut"

                disabled={!selectedObjectId || busy}

                onClick={() =>
                    cutObject(selectedObjectId)
                }
            />

            <ToolButton
                Icon={BringToFront}

                label="Front"

                disabled={!selectedObjectId || busy}

                onClick={() =>
                    moveObjectToEdge(
                        selectedObjectId,
                        "front"
                    )
                }
            />

            <ToolButton
                Icon={SendToBack}

                label="Back"

                disabled={!selectedObjectId || busy}

                onClick={() =>
                    moveObjectToEdge(
                        selectedObjectId,
                        "back"
                    )
                }
            />

            {signatureOpen && (
                <Suspense fallback={<LoadingPanel />}>
                    <SignatureDialog onClose={() => setSignatureOpen(false)} />
                </Suspense>
            )}

        </div>

    );
}