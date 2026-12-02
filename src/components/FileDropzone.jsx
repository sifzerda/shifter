
// src/components/FileDropzone.jsx

import { useEffect, useState } from "react";
import { UploadCloud, Plus } from "lucide-react";
import useConverterStore from "../store/useConverterStore";

export default function FileDropzone() {
    const addFiles = useConverterStore((s) => s.addFiles);
    const isConverting = useConverterStore((s) => s.isConverting);

    const [error, setError] = useState("");
    const [dragging, setDragging] = useState(false);

    /* -------------------- FILE DROP SUBSCRIPTION -------------------- */

    useEffect(() => {
        function preventFileNavigation(event) {
            const types = Array.from(
                event.dataTransfer?.types || []
            );

            if (types.includes("Files")) {
                event.preventDefault();
            }
        }

        window.addEventListener("dragover", preventFileNavigation);
        window.addEventListener("drop", preventFileNavigation);

        const unsubscribe = window.electronAPI.onConverterDrop((result) => {
                if (useConverterStore.getState().isConverting) {
                    return;
                }

                if (result.error) {
                    setError(result.error);
                    return;
                }

                addFiles(result.files);

                setError(
                    result.rejected
                        ? `${result.rejected} unsupported or unavailable file(s) skipped.`
                        : ""
                );
            }
        );

        return () => {
            unsubscribe();

            window.removeEventListener(
                "dragover",
                preventFileNavigation
            );

            window.removeEventListener(
                "drop",
                preventFileNavigation
            );
        };
    }, [addFiles]);

    /* -------------------- DRAG AND DROP -------------------- */

    function handleDragOver(event) {
        const types = Array.from(event.dataTransfer.types);

        if (!types.includes("Files")) return;

        event.preventDefault();

        event.dataTransfer.dropEffect = isConverting
            ? "none"
            : "copy";

        setDragging(!isConverting);
    }

    function handleDragLeave(event) {
        if (!event.currentTarget.contains(event.relatedTarget)) {
            setDragging(false);
        }
    }

    function handleDrop(event) {
        event.preventDefault();
        setDragging(false);
    }

    /* -------------------- FILE PICKER -------------------- */

    async function handleSelectFiles() {
        setError("");

        try {
            const files = await window.electronAPI.selectFiles();

            if (
                files?.length &&
                !useConverterStore.getState().isConverting
            ) {
                addFiles(files);
            }
        } catch (err) {
            setError(
                err.message || "Unable to select files."
            );
        }
    }

    const isDragging = dragging && !isConverting;

    return (
        <div
            data-converter-dropzone=""
            aria-disabled={isConverting}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`
                rounded-xl border-2 border-dashed
                p-10 text-center transition-colors
                ${
                    isDragging
                        ? "border-indigo-400 bg-accent/15"
                        : "border-border bg-panel/50"
                }
                ${isConverting ? "opacity-60" : ""}
            `}
        >
            <UploadCloud
                size={48}
                className={`
                    mx-auto mb-4 transition-colors
                    ${
                        isDragging
                            ? "text-indigo-400"
                            : "text-zinc-500"
                    }
                `}
            />

            <h2 className="text-lg font-semibold">
                {isDragging
                    ? "Drop files here"
                    : "Drag and drop files to convert"}
            </h2>

            <p className="mt-2 text-sm text-zinc-400">
                {isDragging
                    ? "Release to add files to the conversion queue."
                    : "Drag files from your desktop or File Explorer, or click Add files."}
            </p>

            <button
                disabled={isConverting}
                onClick={handleSelectFiles}
                className="
                    mx-auto mt-5 flex items-center gap-2
                    rounded-lg bg-accent px-5 py-3
                    font-medium transition-colors
                    hover:bg-accent-hover disabled:opacity-40
                "
            >
                <Plus size={18} />
                Add files
            </button>

            <p className="mt-4 text-xs text-zinc-500">
                Images, audio, video and documents
            </p>

            {error && (
                <p
                    role="status"
                    className="mt-3 text-sm text-red-400"
                >
                    {error}
                </p>
            )}
        </div>
    );
}