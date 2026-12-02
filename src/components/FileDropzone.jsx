
// src/components/FileDropzone.jsx

import { useEffect, useState } from "react";
import { UploadCloud, Plus, Ban, FileCheck } from "lucide-react";
import useConverterStore from "../store/useConverterStore";
import { INPUT_FORMATS, getCategory } from "../../shared/formats";

const MIME_EXTENSIONS = {
    "application/pdf": "pdf",
    "application/msword": "doc",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
    "application/vnd.oasis.opendocument.text": "odt",
    "application/rtf": "rtf",
    "application/x-rtf": "rtf",
    "text/rtf": "rtf",
    "text/plain": "txt",
    "text/html": "html",
    "text/markdown": "md",
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
    "image/gif": "gif",
    "image/tiff": "tiff",
    "image/svg+xml": "svg",
    "image/avif": "avif",
    "audio/mpeg": "mp3",
    "audio/wav": "wav",
    "audio/x-wav": "wav",
    "audio/flac": "flac",
    "audio/aac": "aac",
    "audio/ogg": "ogg",
    "audio/mp4": "m4a",
    "audio/x-ms-wma": "wma",
    "audio/aiff": "aiff",
    "audio/x-aiff": "aiff",
    "video/mp4": "mp4",
    "video/webm": "webm",
    "video/x-msvideo": "avi",
    "video/quicktime": "mov",
    "video/x-matroska": "mkv",
    "video/mpeg": "mpeg",
    "video/x-ms-wmv": "wmv",
};

function getExtension(filename) {
    return filename.includes(".") ? filename.split(".").pop().toLowerCase() : "";
}

function getDragCompatibility(dataTransfer, category) {
    const files = Array.from(dataTransfer.files || []);

    if (files.length) {
        return files.every((file) => getCategory(getExtension(file.name)) === category) ? "accepted" : "rejected";
    }

    const items = Array.from(dataTransfer.items || []).filter((item) => item.kind === "file");

    if (!items.length) return "unknown";

    let unknown = false;

    for (const item of items) {
        const extension = MIME_EXTENSIONS[item.type];

        if (!extension) {
            unknown = true;
            continue;
        }

        if (getCategory(extension) !== category) {
            return "rejected";
        }
    }

    return unknown ? "unknown" : "accepted";
}

const DROP_STYLES = {
    idle: {
        Icon: UploadCloud,
        border: "border-border bg-panel/50",
        icon: "text-zinc-500",
        text: "",
    },
    accepted: {
        Icon: FileCheck,
        border: "border-emerald-500 bg-emerald-500/10",
        icon: "text-emerald-400",
        text: "text-emerald-400",
    },
    unknown: {
        Icon: UploadCloud,
        border: "border-indigo-400 bg-indigo-500/10",
        icon: "text-indigo-400",
        text: "text-indigo-400",
    },
    rejected: {
        Icon: Ban,
        border: "border-red-500 bg-red-500/10 cursor-not-allowed",
        icon: "text-red-400",
        text: "text-red-400",
    },
};

export default function FileDropzone() {
    const category = useConverterStore((s) => s.category);
    const addFiles = useConverterStore((s) => s.addFiles);
    const isConverting = useConverterStore((s) => s.isConverting);

    const [error, setError] = useState("");
    const [dragState, setDragState] = useState("idle");

    const acceptedFormats = INPUT_FORMATS[category] || [];
    const acceptedTypes = acceptedFormats.map((format) => format.toUpperCase()).join(", ");

    const acceptedMessage = `Please drop an accepted file type: ${acceptedTypes}`;

    /* -------------------- RESET ON CATEGORY CHANGE -------------------- */

    useEffect(() => {
        setDragState("idle");
        setError("");
    }, [category]);

    /* -------------------- FILE DROP SUBSCRIPTION -------------------- */

    useEffect(() => {
        function preventFileNavigation(event) {
            if (Array.from(event.dataTransfer?.types || []).includes("Files")) {
                event.preventDefault();
            }
        }

        window.addEventListener("dragover", preventFileNavigation);
        window.addEventListener("drop", preventFileNavigation);

        const unsubscribe = window.electronAPI.onConverterDrop((result) => {
            if (useConverterStore.getState().isConverting) return;

            setDragState("idle");

            if (result.error) {
                setError(result.error);
                return;
            }

            const files = result.files || [];
            const compatible = files.filter((file) => getCategory(file.extension) === category);

            if (compatible.length !== files.length || result.rejected) {
                setError(acceptedMessage);
                return;
            }

            if (compatible.length) {
                addFiles(compatible);
                setError("");
            }
        });

        return () => {
            unsubscribe();
            window.removeEventListener("dragover", preventFileNavigation);
            window.removeEventListener("drop", preventFileNavigation);
        };
    }, [addFiles, category, acceptedMessage]);

    /* -------------------- DRAG OVER -------------------- */

    function handleDragOver(event) {
        if (!Array.from(event.dataTransfer.types).includes("Files")) return;

        event.preventDefault();

        if (isConverting) {
            event.dataTransfer.dropEffect = "none";
            setDragState("idle");
            return;
        }

        const compatibility = getDragCompatibility(event.dataTransfer, category);

        event.dataTransfer.dropEffect = compatibility === "rejected" ? "none" : "copy";

        setDragState(compatibility);
        setError("");
    }

    /* -------------------- DRAG LEAVE -------------------- */

    function handleDragLeave(event) {
        if (!event.currentTarget.contains(event.relatedTarget)) {
            setDragState("idle");
        }
    }

    /* -------------------- DROP -------------------- */

    function handleDrop(event) {
        event.preventDefault();

        const compatibility = getDragCompatibility(event.dataTransfer, category);

        setDragState("idle");

        if (compatibility === "rejected") {
            setError(acceptedMessage);
        }
    }

    /* -------------------- FILE PICKER -------------------- */

    async function handleSelectFiles() {
        setError("");

        try {
            const files = await window.electronAPI.selectFiles();

            if (!files?.length || useConverterStore.getState().isConverting) return;

            const compatible = files.filter((file) => getCategory(file.extension) === category);

            if (compatible.length !== files.length) {
                setError(acceptedMessage);
                return;
            }

            addFiles(compatible);
        } catch (err) {
            setError(err.message || "Unable to select files.");
        }
    }

    /* -------------------- DISPLAY STATE -------------------- */

    const rejected = dragState === "rejected";
    const accepted = dragState === "accepted";
    const unknown = dragState === "unknown";
    const visualState = dragState === "idle" && error ? "rejected" : dragState;
    const { Icon, border, icon, text } = DROP_STYLES[visualState];

    const title = rejected || error
        ? "Unsupported file type"
        : accepted
            ? "Drop files here"
            : unknown
                ? "Drop to check file compatibility"
                : "Drag and drop files to convert";

    const description = rejected
        ? acceptedMessage
        : error
            ? error
            : accepted
                ? "Add this file to the conversion queue."
                : unknown
                    ? "Files will be checked before importing."
                    : "Drag files from your desktop or File Explorer, or click Add files.";

    return (
        <div
            data-converter-dropzone=""
            aria-disabled={isConverting}
            onDragEnter={handleDragOver}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`rounded-xl border-2 border-dashed p-10 text-center transition-colors ${border} ${isConverting ? "opacity-60" : ""}`}
        >
            <Icon size={48} className={`mx-auto mb-4 transition-colors ${icon}`} />

            <h2 className={`text-lg font-semibold ${text}`}>
                {title}
            </h2>

            <p role="status" className={`mt-2 text-sm ${text || "text-zinc-400"}`}>
                {description}
            </p>

            <button
                disabled={isConverting}
                onClick={handleSelectFiles}
                className="mx-auto mt-5 flex items-center gap-2 rounded-lg bg-accent px-5 py-3 font-medium transition-colors hover:bg-accent-hover disabled:opacity-40"
            >
                <Plus size={18} />
                Add files
            </button>

            {!rejected && !error && (
                <p className="mt-4 text-xs text-zinc-500">
                    Accepted formats: {acceptedTypes}
                </p>
            )}
        </div>
    );
}