
// src/components/FileDropzone.jsx

import { useState } from "react";
import { UploadCloud, Plus } from "lucide-react";
import useConverterStore from "../store/useConverterStore";

export default function FileDropzone() {
    const addFiles = useConverterStore((s) => s.addFiles);
    const isConverting = useConverterStore((s) => s.isConverting);
    const [error, setError] = useState("");

    async function handleSelectFiles() {
        setError("");

        try {
            const files = await window.electronAPI.selectFiles();

            if (files?.length) {
                addFiles(files);
            }
        } catch (err) {
            setError(err.message || "Unable to select files.");
        }
    }

    return (
        <div className="rounded-xl border-2 border-dashed border-border bg-panel/50 p-10 text-center">

            <UploadCloud
                size={48}
                className="mx-auto mb-4 text-zinc-500"
            />

            <h2 className="text-lg font-semibold">
                Select files to convert
            </h2>

            <p className="mt-2 text-sm text-zinc-400">
                Choose one or multiple files from your computer.
            </p>

            <button
                disabled={isConverting}
                onClick={handleSelectFiles}
                className="mx-auto mt-5 flex items-center gap-2 rounded-lg bg-accent px-5 py-3 font-medium transition-colors hover:bg-accent-hover disabled:opacity-40"
            >
                <Plus size={18} />
                Add files
            </button>

            <p className="mt-4 text-xs text-zinc-500">
                Images, audio, video and documents
            </p>

            {error && (
                <p className="mt-3 text-sm text-red-400">
                    {error}
                </p>
            )}

        </div>
    );
}
