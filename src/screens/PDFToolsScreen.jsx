// src/screens/PDFToolsScreen.jsx

import { lazy, Suspense, useState } from "react";
import LoadingPanel from "../components/LoadingPanel";
import ExistingFormFiller from "../components/pdf/ExistingFormFiller";
import CertificateSigning from "../components/pdf/CertificateSigning";
const PDFEditorScreen = lazy(() => import("./PDFEditorScreen"));
import usePDFEditorStore from "../store/usePDFEditorStore";

import {
    FilePenLine,
    FolderOpen,
    FilePlus,
    Play,
    LoaderCircle,
    CheckCircle2,
    ExternalLink,
    AlertCircle,
    Trash2,
    FileText,
} from "lucide-react";

import usePDFStore from "../store/usePDFStore";
import useConverterStore from "../store/useConverterStore";
import PDFToolSelector from "../components/pdf/PDFToolSelector";
import PDFFileList from "../components/pdf/PDFFileList";
import PDFToolSettings from "../components/pdf/PDFToolSettings";
import { executePDFTool } from "../services/pdfService";
import { PDF_TOOL_CONFIG } from "../../shared/pdfTools";
import formatFileSize from "../utils/formatFileSize";

function PDFQuickTools({
    onOpenEditor,
    document,
}) {
    const tool = usePDFStore((state) => state.activeTool);
    const workspace = usePDFStore((state) => state.workspaces[tool]);
    const outputFolder = usePDFStore((state) => state.outputFolder);
    const isProcessing = usePDFStore((state) => state.isProcessing);
    const isConverting = useConverterStore((state) => state.isConverting);
    const addFiles = usePDFStore((state) => state.addFiles);
    const setOutputFolder = usePDFStore((state) => state.setOutputFolder);
    const updateWorkspace = usePDFStore((state) => state.updateWorkspace);
    const clearWorkspace = usePDFStore((state) => state.clearWorkspace);

    const config = PDF_TOOL_CONFIG[tool];

    const busy = isProcessing || isConverting;

    function showError(error) {
        updateWorkspace(tool, {
            error: error instanceof Error
                ? error.message
                : String(error),
        });
    }

    async function selectFiles() {
        try {
            const files = await window.electronAPI.selectPDFFiles(tool);

            if (files.length) {
                addFiles(
                    tool,
                    files,
                    config.multiple
                );
            }
        } catch (error) {
            showError(error);
        }
    }

    async function selectOutputFolder() {
        try {
            const folder =
                await window.electronAPI
                    .selectPDFOutputFolder();

            if (folder) {
                setOutputFolder(folder);
            }
        } catch (error) {
            showError(error);
        }
    }

    async function cancelOCR() {
        updateWorkspace(tool, { cancelRequested: true });
        try {
            if (!await window.electronAPI.cancelOCR()) updateWorkspace(tool, { cancelRequested: false });
        } catch (error) {
            updateWorkspace(tool, { cancelRequested: false });
            showError(error);
        }
    }

    async function execute() {
        try {
            await executePDFTool(tool);
        } catch (error) {
            showError(error);
        }
    }

    async function openOutput(filePath) {
        try {
            await window.electronAPI.openPDFOutput(
                filePath
            );
        } catch (error) {
            showError(error);
        }
    }

    async function locateOutput(filePath) {
        try {
            await window.electronAPI
                .showPDFOutputInFolder(filePath);
        } catch (error) {
            showError(error);
        }
    }

    const canExecute =
        !busy &&
        Boolean(outputFolder) &&
        workspace.files.length >=
        config.minimumFiles;

    return (
        <div className="mx-auto max-w-5xl space-y-6 p-6">

            {/* Header */}

            <header className="flex items-center gap-4">

                <div className="rounded-xl bg-blue-500/10 p-3">

                    <FilePenLine
                        size={28}
                        className="text-blue-500"
                    />

                </div>

                <div>

                    <h1 className="text-2xl font-bold">
                        PDF Tools
                    </h1>

                    <p className="mt-1 text-sm text-zinc-400">
                        Combine, split and organise PDF documents.
                    </p>

                </div>

            </header>

            <button
                type="button"

                disabled={busy}

                onClick={onOpenEditor}

                className="flex w-full items-center gap-5 rounded-xl border border-blue-500/40 bg-blue-500/10 p-5 text-left transition-colors hover:bg-blue-500/15 disabled:opacity-50"
            >

                <div className="rounded-xl bg-blue-500/15 p-3">

                    <FilePenLine
                        size={30}
                        className="text-blue-500"
                    />

                </div>

                <div className="flex-1">

                    <h2 className="font-semibold">
                        PDF Editor
                    </h2>

                    <p className="mt-1 text-sm text-zinc-400">
                        {document
                            ? `Currently editing: ${document.name}`
                            : "Open a PDF in the interactive document editor."}
                    </p>

                </div>

                <span className="text-sm text-blue-500">
                    {document ? "Resume editing" : "Open editor"}
                </span>

            </button>

            <ExistingFormFiller disabled={busy} />
            <CertificateSigning disabled={busy} />

            <PDFToolSelector />

            {/* Selected tool */}

            <div className="space-y-2">

                <h2 className="text-xl font-semibold">
                    {config.title}
                </h2>

                <p className="text-sm text-zinc-400">
                    {config.description}
                </p>

            </div>

            {/* File selection */}

            <button
                type="button"
                disabled={busy}
                onClick={selectFiles}
                className="flex w-full flex-col items-center gap-3 rounded-xl border-2 border-dashed border-border bg-panel p-8 hover:border-blue-500 disabled:opacity-50"
            >

                <FilePlus
                    size={30}
                    className="text-blue-500"
                />

                <span className="font-medium">
                    {tool === "images"
                        ? "Select images"
                        : "Select PDF files"}
                </span>

                <span className="text-xs text-zinc-500">
                    {config.multiple
                        ? "Select one or more files"
                        : "Select a single PDF document"}
                </span>

            </button>

            <PDFFileList />

            <PDFToolSettings />

            {/* Output folder */}

            <section className="flex items-center gap-4 rounded-xl border border-border bg-panel p-4">

                <FolderOpen
                    size={24}
                    className="shrink-0 text-blue-500"
                />

                <div className="min-w-0 flex-1">

                    <p className="text-sm font-medium">
                        Output folder
                    </p>

                    <p
                        title={outputFolder || ""}
                        className="mt-1 truncate text-xs text-zinc-400"
                    >
                        {outputFolder || "No folder selected"}
                    </p>

                </div>

                <button
                    type="button"
                    disabled={busy}
                    onClick={selectOutputFolder}
                    className="rounded-lg border border-border bg-surface px-4 py-2 text-sm hover:border-blue-500 disabled:opacity-50"
                >
                    Browse
                </button>

            </section>

            {/* Error */}

            {workspace.error && (
                <div className="flex items-start gap-3 rounded-lg border border-red-500/20 bg-red-500/10 p-4">

                    <AlertCircle
                        size={20}
                        className="shrink-0 text-red-400"
                    />

                    <p className="text-sm text-red-400">
                        {workspace.error}
                    </p>

                </div>
            )}

            {/* Progress */}

            {isProcessing && (
                <section className="space-y-3 rounded-xl border border-border bg-panel p-4">

                    <div className="flex justify-between text-sm">

                        <span>{workspace.cancelRequested ? "Cancelling..." : "Processing documents..."}</span>

                        <span>
                            {workspace.progress}%
                        </span>

                    </div>

                    <div className="h-2 overflow-hidden rounded-full bg-surface">

                        <div
                            className="h-full rounded-full bg-blue-500 transition-all"
                            style={{
                                width: `${workspace.progress}%`,
                            }}
                        />

                    </div>

                </section>
            )}

            {workspace.cancelled && !isProcessing && <p role="status" className="text-sm text-zinc-400">OCR cancelled.</p>}

            {/* Actions */}

            <div className="flex gap-3">
                {tool === "ocr" && isProcessing && (
                    <button type="button" disabled={workspace.cancelRequested} onClick={cancelOCR} className="rounded-xl border border-red-500 px-4 py-3 text-sm text-red-400 disabled:opacity-40">Cancel OCR</button>
                )}

                <button
                    type="button"
                    disabled={!canExecute}
                    onClick={execute}
                    className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 font-medium text-white hover:bg-blue-500 disabled:opacity-40"
                >

                    {isProcessing ? (
                        <LoaderCircle
                            size={19}
                            className="animate-spin"
                        />
                    ) : (
                        <Play size={19} />
                    )}

                    {isProcessing
                        ? "Processing..."
                        : config.title}

                </button>

                <button
                    type="button"
                    disabled={busy}
                    onClick={() => clearWorkspace(tool)}
                    className="flex items-center gap-2 rounded-xl border border-border bg-panel px-4 py-3 text-sm disabled:opacity-40"
                >

                    <Trash2 size={17} />

                    Clear

                </button>

            </div>

            {/* Results */}

            {workspace.outputs.length > 0 && (
                <section className="overflow-hidden rounded-xl border border-border bg-panel">

                    <div className="flex items-center gap-3 border-b border-border p-4">

                        <CheckCircle2
                            size={21}
                            className="text-emerald-400"
                        />

                        <h3 className="flex-1 font-semibold">
                            Operation completed
                        </h3>

                        <span className="text-xs text-zinc-400">
                            {workspace.outputs.length} files
                        </span>

                    </div>

                    <div className="max-h-96 overflow-y-auto">

                        {workspace.outputs.map((file) => (
                            <div
                                key={file.path}
                                className="flex items-center gap-3 border-b border-border p-4 last:border-b-0"
                            >

                                <FileText
                                    size={22}
                                    className="text-blue-500"
                                />

                                <div className="min-w-0 flex-1">

                                    <p className="truncate text-sm">
                                        {file.name}
                                    </p>

                                    <p className="mt-1 text-xs text-zinc-500">

                                        {formatFileSize(file.size)}
                                        {Number.isFinite(file.originalSize) && (
                                            <> · Original: {formatFileSize(file.originalSize)} · {file.size < file.originalSize
                                                ? `${((1 - file.size / file.originalSize) * 100).toFixed(1)}% smaller`
                                                : "No size reduction"}</>
                                        )}

                                        {" · "}

                                        {file.pageCount}{" "}
                                        {file.pageCount === 1
                                            ? "page"
                                            : "pages"}

                                    </p>

                                </div>

                                <button
                                    type="button"
                                    title="Open PDF"
                                    aria-label={`Open ${file.name}`}
                                    onClick={() =>
                                        openOutput(file.path)
                                    }
                                    className="p-2 text-zinc-400 hover:text-white"
                                >

                                    <ExternalLink size={17} />

                                </button>

                                <button
                                    type="button"
                                    title="Show in folder"
                                    aria-label={`Locate ${file.name}`}
                                    onClick={() =>
                                        locateOutput(file.path)
                                    }
                                    className="p-2 text-zinc-400 hover:text-white"
                                >

                                    <FolderOpen size={17} />

                                </button>

                            </div>
                        ))}

                    </div>

                </section>
            )}

        </div>
    );
}

export default function PDFToolsScreen() {
    const [mode, setMode] = useState("tools");

    const document = usePDFEditorStore(
        (state) => state.document
    );

    if (mode === "editor") {
        return (
            <Suspense fallback={<LoadingPanel />}>
                <PDFEditorScreen onBack={() => setMode("tools")} />
            </Suspense>
        );
    }

    return (
        <PDFQuickTools
            document={document}
            onOpenEditor={() => setMode("editor")}
        />
    );
}