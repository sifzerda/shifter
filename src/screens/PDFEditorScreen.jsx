// src/screens/PDFEditorScreen.jsx

import { useEffect, useState } from "react";
import {
    FilePenLine,
    FolderOpen,
    Save,
    X,
    ArrowLeft,
    LoaderCircle,
    AlertCircle,
    CheckCircle2,
    ExternalLink,
} from "lucide-react";

import usePDFEditorStore from "../store/usePDFEditorStore";

import {
    openPDFDocument,
    closePDFDocument,
    savePDFDocument,
    savePDFProject,
} from "../services/pdfEditorService";

import EditorToolbar from "../components/pdf-editor/EditorToolbar";
import PageSidebar from "../components/pdf-editor/PageSidebar";
import PageCanvas from "../components/pdf-editor/PageCanvas";
import ZoomControls from "../components/pdf-editor/ZoomControls";
import EditorProperties from "../components/pdf-editor/EditorProperties";

export default function PDFEditorScreen({
    onBack,
}) {
    const document = usePDFEditorStore((state) => state.document);
    const pages = usePDFEditorStore((state) => state.pages);
    const activePageId = usePDFEditorStore((state) => state.activePageId);
    const dirty = usePDFEditorStore((state) => state.dirty);
    const error = usePDFEditorStore((state) => state.error);
    const projectPath = usePDFEditorStore((state) => state.projectPath);
    const savedPath = usePDFEditorStore((state) => state.savedPath);
    const isLoading = usePDFEditorStore((state) => state.isLoading);
    const isSaving = usePDFEditorStore((state) => state.isSaving);
    const setError = usePDFEditorStore((state) => state.setError);
    const busy = isLoading || isSaving;
    const activePage = pages.find((page) => page.id === activePageId);
    const [recovery, setRecovery] = useState(null);
    useEffect(() => {
        let active = true;
        window.electronAPI.getPDFRecovery().then(value => {
            if (active) setRecovery(value);
        }).catch(error => { if (active) setError(error.message); });
        return () => { active = false; };
    }, [document?.id, busy, setError]);

    async function discardRecovery() {
        if (!window.confirm("Permanently discard the unsaved recovery copy?")) return;
        try {
            await window.electronAPI.discardPDFRecovery();
            setRecovery(null);
        } catch (error) { setError(error.message); }
    }

    async function handleOpen(openProject = false) {
        const state = usePDFEditorStore.getState();

        if (
            state.dirty && !window.confirm("Discard unsaved changes and open another PDF?")
        ) {
            return;
        }

        await openPDFDocument(openProject);
    }

    async function handleClose() {
        const state = usePDFEditorStore.getState();

        if (
            state.dirty && !window.confirm("Discard unsaved changes?")
        ) {
            return;
        }

        await closePDFDocument();
    }

    async function handleOpenOutput() {
        try {
            await window.electronAPI
                .openPDFEditorOutput(savedPath);

        } catch (error) {
            setError(error.message);
        }
    }

    return (
        <div className="flex h-full min-h-0 flex-col">

            {/* Document header */}

            <header className="flex shrink-0 items-center gap-3 border-b border-border bg-panel p-3">

                <button
                    type="button"

                    title="Back to PDF Tools"

                    disabled={busy}

                    onClick={onBack}

                    className="rounded-lg p-2 text-zinc-400 hover:bg-surface hover:text-white"
                >

                    <ArrowLeft size={20} />

                </button>

                <FilePenLine
                    size={23}
                    className="text-indigo-400"
                />

                <div className="min-w-0 flex-1">

                    <h1 className="truncate text-sm font-semibold">
                        {document?.name || "PDF Editor"}

                        {dirty && (
                            <span className="ml-1 text-amber-400">
                                *
                            </span>
                        )}
                    </h1>

                    <p className="text-xs text-zinc-500">

                        {document
                            ? `${pages.length} pages`
                            : "Open a PDF to begin editing"}

                    </p>

                </div>

                <button
                    type="button"

                    disabled={busy}

                    onClick={() => handleOpen()}

                    className="flex items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2 text-sm disabled:opacity-50"
                >

                    {isLoading
                        ? <LoaderCircle size={17} className="animate-spin" />
                        : <FolderOpen size={17} />}

                    Open PDF

                </button>

                <button type="button" disabled={busy} onClick={() => handleOpen(true)}
                    className="flex items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2 text-sm disabled:opacity-50">
                    <FolderOpen size={17} /> Open project
                </button>

                {document && (
                    <>
                        <button type="button" disabled={busy} onClick={() => savePDFProject()}
                            title="Save editable project (Ctrl+S)"
                            className="flex items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2 text-sm disabled:opacity-50">
                            <Save size={17} /> Save project
                        </button>
                        <button type="button" disabled={busy} onClick={() => savePDFProject(true)}
                            title="Save project as (Ctrl+Shift+S)"
                            className="rounded-lg border border-border bg-surface px-3 py-2 text-sm disabled:opacity-50">
                            Save as
                        </button>
                        <button
                            type="button"

                            disabled={busy}

                            onClick={savePDFDocument}

                            className="flex items-center gap-2 rounded-lg bg-indigo-600 px-3 py-2 text-sm text-white hover:bg-indigo-500 disabled:opacity-50"
                        >

                            {isSaving
                                ? <LoaderCircle size={17} className="animate-spin" />
                                : <Save size={17} />}

                            Export PDF

                        </button>

                        <button
                            type="button"

                            title="Close document"

                            disabled={busy}

                            onClick={handleClose}

                            className="rounded-lg p-2 text-zinc-400 hover:text-white"
                        >

                            <X size={20} />

                        </button>
                    </>
                )}

            </header>

            {recovery && (
                <div className="flex shrink-0 flex-wrap items-center gap-3 border-b border-amber-500/20 bg-amber-500/10 p-3 text-sm text-amber-300">
                    <AlertCircle size={19} />
                    <span className="flex-1">Unsaved PDF recovery available — {new Date(recovery.updatedAt).toLocaleString()}</span>
                    <button type="button" disabled={busy} onClick={() => handleOpen("recovery")}>Recover</button>
                    <button type="button" disabled={busy} onClick={discardRecovery}>Discard</button>
                </div>
            )}

            {/* Error display */}

            {error && (
                <div className="flex shrink-0 items-center gap-3 border-b border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400">

                    <AlertCircle size={19} />

                    <span className="flex-1">
                        {error}
                    </span>

                    <button
                        type="button"
                        title="Dismiss error"
                        onClick={() => setError(null)}
                    >

                        <X size={17} />

                    </button>

                </div>
            )}

            {projectPath && (
                <div className="shrink-0 truncate border-b border-border px-3 py-2 text-xs text-zinc-400" title={projectPath}>
                    {dirty ? "Project has unsaved edits: " : "Editable project saved: "}{projectPath}
                </div>
            )}

            {/* Saved output */}

            {savedPath && (
                <div className="flex shrink-0 items-center gap-3 border-b border-emerald-500/20 bg-emerald-500/10 p-3 text-sm text-emerald-400">

                    <CheckCircle2 size={19} />

                    <span className="min-w-0 flex-1 truncate">
                        PDF saved successfully
                    </span>

                    <button
                        type="button"

                        onClick={handleOpenOutput}

                        className="flex items-center gap-2 text-xs"
                    >

                        <ExternalLink size={15} />

                        Open PDF

                    </button>

                </div>
            )}

            {!document ? (
                <div className="flex flex-1 flex-col items-center justify-center gap-5 p-10">

                    <div className="rounded-2xl bg-indigo-500/10 p-6">

                        <FilePenLine
                            size={56}
                            className="text-indigo-400"
                        />

                    </div>

                    <h2 className="text-2xl font-semibold">
                        PDF Editor
                    </h2>

                    <p className="max-w-md text-center text-sm text-zinc-400">

                        Open a PDF document to organise
                        and edit its pages.

                        All processing takes place
                        locally on your computer.

                    </p>

                    <button
                        type="button"

                        disabled={busy}

                        onClick={() => handleOpen()}

                        className="flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 font-medium text-white hover:bg-indigo-500 disabled:opacity-50"
                    >

                        <FolderOpen size={20} />

                        Open PDF document

                    </button>

                </div>
            ) : (
                <>
                    <EditorToolbar />

                    <div className="flex min-h-0 flex-1">

                        <PageSidebar />

                        <div className="min-w-0 flex-1 overflow-auto bg-zinc-800">

                            {activePage && (
                                <PageCanvas
                                    key={`${document.id}-${activePage.id}`}
                                    documentId={document.id}
                                    page={activePage}
                                />
                            )}

                        </div>

                        <EditorProperties />

                    </div>

                    <ZoomControls />

                </>
            )}

        </div>
    );
}