// src/screens/ConverterScreen.jsx

import { lazy, Suspense, useState } from "react";
import LoadingPanel from "../components/LoadingPanel";
import { Image, Music, Video, FileText, FolderOpen, RefreshCw, LoaderCircle, XCircle, Pause, Play } from "lucide-react";
import FileDropzone from "../components/FileDropzone";
import FileQueue from "../components/FileQueue";
const ImageSettings = lazy(() => import("../settings/ImageSettings"));
const AudioSettings = lazy(() => import("../settings/AudioSettings"));
const VideoSettings = lazy(() => import("../settings/VideoSettings"));
import useConverterStore, { STATUS } from "../store/useConverterStore";
import { AVAILABLE_CONVERTERS } from "../../shared/formats";
import { convertCategory, cancelConversionBatch, pauseConversionBatch, resumeConversionBatch } from "../services/conversionService";
const DocumentSettings = lazy(() => import("../settings/DocumentSettings"));

const categories = {
    image: {
        title: "Image Converter",
        description:
            "Convert images between different file formats.",
        Icon: Image,
    },

    audio: {
        title: "Audio Converter",
        description:
            "Convert audio files between different formats.",
        Icon: Music,
    },

    video: {
        title: "Video Converter",
        description:
            "Convert and compress video files.",
        Icon: Video,
    },

    document: {
        title: "Document Converter",
        description:
            "Convert documents between supported formats.",
        Icon: FileText,
    },
};

export default function ConverterScreen() {
    const category = useConverterStore((s) => s.category);
    const allFiles = useConverterStore((s) => s.files);
    const outputFolder = useConverterStore((s) => s.outputFolder);
    const setOutputFolder = useConverterStore((s) => s.setOutputFolder);
    const isConverting = useConverterStore((s) => s.isConverting);
    const batchStopRequested = useConverterStore((s) => s.batchStopRequested);
    const batchPaused = useConverterStore((s) => s.batchPaused);
    const batchWaiting = useConverterStore((s) => s.batchWaiting);
    const [error, setError] = useState("");
    const { title, description, Icon } = categories[category];
    const files = allFiles.filter((file) => file.category === category);

    const pendingCount = files.filter((file) => file.status === STATUS.PENDING || file.status === STATUS.FAILED).length;
    const completedCount = files.filter((file) => file.status === STATUS.COMPLETED).length;

    const available = AVAILABLE_CONVERTERS.includes(category);
    const batchStatus = batchStopRequested
        ? "Stopping batch..."
        : batchPaused
            ? batchWaiting
                ? "Queue paused"
                : "Pausing after current file..."
            : "Converting files...";
    const canConvert = available && !isConverting && Boolean(outputFolder) && pendingCount > 0;

    async function handleOutputFolder() {
        setError("");

        try {
            const folder = await window.electronAPI.selectOutputFolder();

            if (folder) setOutputFolder(folder);
        } catch (error) {
            setError(error.message);
        }
    }

    async function handleConvert() {
        setError("");

        try {
            await convertCategory(category);
        } catch (error) {
            setError(error.message);
        }
    }

    /* -------------------- PAUSE AND RESUME -------------------- */

    function handlePauseResume() {
        if (batchPaused) {
            resumeConversionBatch();
            return;
        }

        pauseConversionBatch();
    }

    /* -------------------- CANCEL BATCH -------------------- */

    async function handleCancelBatch() {
        setError("");

        try {
            await cancelConversionBatch();
        } catch (error) {
            setError(`Could not stop the active file: ${error.message}. Remaining files will not start.`);
        }
    }

    /* -------------------- RENDER -------------------- */

    return (
        <div className="flex min-h-full flex-col gap-6 p-8">

            <header className="flex items-center gap-4">

                <div className="rounded-xl bg-accent/15 p-3 text-blue-500">
                    <Icon size={30} />
                </div>

                <div>
                    <h1 className="text-2xl font-bold">
                        {title}
                    </h1>

                    <p className="mt-1 text-sm text-zinc-400">
                        {description}
                    </p>
                </div>

            </header>

            <FileDropzone />

            <FileQueue />

            <Suspense fallback={<LoadingPanel />}>
                {category === "image" && <ImageSettings />}
                {category === "audio" && <AudioSettings />}
                {category === "video" && <VideoSettings />}
                {category === "document" && <DocumentSettings />}
            </Suspense>

            <div className="mt-auto space-y-4">

                <div className="flex items-center gap-4 rounded-xl border border-border bg-panel p-4">

                    <FolderOpen
                        size={24}
                        className="text-zinc-400"
                    />

                    <div className="min-w-0 flex-1">

                        <p className="text-sm font-medium">
                            Output folder
                        </p>

                        <p className="mt-1 truncate text-xs text-zinc-500">
                            {outputFolder || "Select a destination folder"}
                        </p>

                    </div>

                    <button
                        disabled={isConverting}
                        onClick={handleOutputFolder}
                        className="rounded-lg bg-surface px-4 py-2 text-sm hover:bg-zinc-700 disabled:opacity-40"
                    >
                        Browse
                    </button>

                </div>

                {error && (
                    <p className="text-sm text-red-400">
                        {error}
                    </p>
                )}

                {completedCount > 0 && (
                    <p className="text-sm text-emerald-400">
                        {completedCount} of {files.length}
                        {" "}files converted successfully.
                    </p>
                )}

                <button
                    disabled={!canConvert}
                    onClick={handleConvert}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-6 py-4 font-semibold hover:bg-accent-hover disabled:opacity-40"
                >

                    {isConverting ? (
                        <>
                            {batchWaiting && !batchStopRequested
                                ? <Pause size={20} />
                                : <LoaderCircle size={20} className="animate-spin" />
                            }

                            {batchStatus}
                        </>
                    ) : (
                        <>
                            <RefreshCw size={20} />
                            Convert {pendingCount || ""}{" "}
                            {pendingCount === 1 ? "file" : "files"}
                        </>
                    )}

                </button>

                {/* -------------------- CANCEL BATCH BUTTON -------------------- */}

                {isConverting && (
                    <div className="space-y-3">

                        <div className="grid grid-cols-2 gap-3">

                            <button
                                type="button"
                                disabled={batchStopRequested}
                                onClick={handlePauseResume}
                                className="flex items-center justify-center gap-2 rounded-xl border border-border bg-panel px-4 py-3 text-sm font-semibold hover:bg-surface disabled:opacity-40"
                            >
                                {batchPaused ? <Play size={18} /> : <Pause size={18} />}
                                {batchPaused ? "Resume queue" : "Pause queue"}
                            </button>

                            <button
                                type="button"
                                disabled={batchStopRequested}
                                onClick={handleCancelBatch}
                                className="flex items-center justify-center gap-2 rounded-xl border border-red-500/50 px-4 py-3 text-sm font-semibold text-red-400 hover:bg-red-500/10 disabled:opacity-40"
                            >
                                <XCircle size={18} />
                                {batchStopRequested ? "Stopping..." : "Cancel all"}
                            </button>
                        </div>

                        {batchPaused && !batchStopRequested && (
                            <p role="status" className="text-center text-xs text-amber-400">
                                {batchWaiting
                                    ? "Queue paused. Resume to convert the remaining files."
                                    : "The active conversion will finish before the queue pauses."
                                }
                            </p>
                        )}

                        {batchStopRequested && (
                            <p role="status" className="text-center text-xs text-zinc-400">
                                No further files will start. The active file will stop if possible; otherwise it will finish.
                            </p>
                        )}

                    </div>
                )}

                {!available && (
                    <p className="text-center text-xs text-zinc-500">
                        This conversion engine is not implemented yet.
                    </p>
                )}

            </div>

        </div>
    );
}