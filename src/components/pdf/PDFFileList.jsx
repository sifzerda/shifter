// src/components/pdf/PDFFileList.jsx

import {
    FileText,
    FileImage,
    ArrowUp,
    ArrowDown,
    Trash2,
} from "lucide-react";

import usePDFStore from "../../store/usePDFStore";

import formatFileSize from "../../utils/formatFileSize";

export default function PDFFileList() {
    const tool = usePDFStore(
        (state) => state.activeTool
    );

    const files = usePDFStore(
        (state) => state.workspaces[tool].files
    );

    const moveFile = usePDFStore(
        (state) => state.moveFile
    );

    const removeFile = usePDFStore(
        (state) => state.removeFile
    );

    const isProcessing = usePDFStore(
        (state) => state.isProcessing
    );

    const Icon =
        tool === "images"
            ? FileImage
            : FileText;

    return (
        <section className="overflow-hidden rounded-xl border border-border bg-panel">

            <div className="flex items-center justify-between border-b border-border p-4">

                <h3 className="font-semibold">
                    Selected files
                </h3>

                <span className="text-xs text-zinc-400">
                    {files.length} files
                </span>

            </div>

            {!files.length && (
                <p className="p-6 text-center text-sm text-zinc-500">
                    No files selected.
                </p>
            )}

            {files.map((file, index) => (
                <div
                    key={file.path}
                    className="flex items-center gap-3 border-b border-border p-4 last:border-b-0"
                >
                    <span className="w-6 text-center text-xs text-zinc-500">
                        {index + 1}
                    </span>

                    <Icon
                        size={23}
                        className="shrink-0 text-indigo-400"
                    />

                    <div className="min-w-0 flex-1">

                        <p className="truncate text-sm">
                            {file.name}
                        </p>

                        <p className="mt-1 text-xs text-zinc-500">
                            {formatFileSize(file.size)}
                        </p>

                    </div>

                    {files.length > 1 && (
                        <>
                            <button
                                type="button"
                                title="Move up"
                                aria-label="Move file up"
                                disabled={
                                    index === 0 ||
                                    isProcessing
                                }
                                onClick={() =>
                                    moveFile(tool, index, -1)
                                }
                                className="p-2 text-zinc-400 hover:text-white disabled:opacity-20"
                            >
                                <ArrowUp size={16} />
                            </button>

                            <button
                                type="button"
                                title="Move down"
                                aria-label="Move file down"
                                disabled={
                                    index === files.length - 1 ||
                                    isProcessing
                                }
                                onClick={() =>
                                    moveFile(tool, index, 1)
                                }
                                className="p-2 text-zinc-400 hover:text-white disabled:opacity-20"
                            >
                                <ArrowDown size={16} />
                            </button>
                        </>
                    )}

                    <button
                        type="button"
                        title="Remove file"
                        aria-label="Remove file"
                        disabled={isProcessing}
                        onClick={() =>
                            removeFile(tool, file.path)
                        }
                        className="p-2 text-zinc-400 hover:text-red-400 disabled:opacity-20"
                    >
                        <Trash2 size={16} />
                    </button>

                </div>
            ))}

        </section>
    );
}