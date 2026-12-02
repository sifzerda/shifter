// src/components/FileQueue.jsx

import { memo } from "react";
import { getConversionOutput } from "../utils/conversionResult";

import {
    Image,
    Music,
    Video,
    FileText,
    X,
    ArrowRight,
    Files,
    CheckCircle2,
    AlertCircle,
    LoaderCircle,
    FolderOpen,
    ExternalLink,
    RotateCcw,
} from "lucide-react";
import formatDuration from "../utils/formatDuration";
import useConverterStore, { STATUS } from "../store/useConverterStore";
import { getOutputFormats, VIDEO_AUDIO_FORMATS } from "../../shared/formats";
import formatFileSize from "../utils/formatFileSize";
import ConversionOutputs from "./ConversionOutputs";
import FileInformation from "./FileInformation";

const icons = {
    image: Image,
    audio: Music,
    video: Video,
    document: FileText,
};

const statusConfig = {
    pending: {
        Icon: null,
        label: "Pending",
        color: "text-zinc-400",
    },
    converting: {
        Icon: LoaderCircle,
        label: "Converting",
        color: "text-blue-500",
    },
    completed: {
        Icon: CheckCircle2,
        label: "Completed",
        color: "text-emerald-400",
    },
    failed: {
        Icon: AlertCircle,
        label: "Failed",
        color: "text-red-400",
    },
    cancelled: {
        Icon: X,
        label: "Cancelled",
        color: "text-zinc-400",
    },
};

function FileSizeResult({ file }) {
    if (file.outputSize == null || !file.size) {
        return null;
    }

    const difference =
        ((file.size - file.outputSize) / file.size) * 100;

    const smaller = difference >= 0;

    return (
        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">

            <span className="text-zinc-400">
                {formatFileSize(file.size)}
            </span>

            <ArrowRight size={12} />

            <span className="text-zinc-200">
                {formatFileSize(file.outputSize)}
            </span>

            <span
                className={
                    smaller
                        ? "text-emerald-400"
                        : "text-amber-400"
                }
            >
                {Math.abs(difference).toFixed(1)}%
                {smaller ? " smaller" : " larger"}
            </span>

        </div>
    );
}

const FileRow = memo(function FileRow({ file, isConverting }) {

    const batchStopRequested = useConverterStore((s) => s.batchStopRequested);
    const removeFile = useConverterStore((s) => s.removeFile);
    const updateFile = useConverterStore((s) => s.updateFile);
    const Icon = icons[file.category] || FileText;
    const formats = getOutputFormats(file.extension);

    const status = statusConfig[file.status] || statusConfig.pending;

    const StatusIcon = status.Icon;

    const completed = file.status === STATUS.COMPLETED;
    const converting = file.status === STATUS.CONVERTING;

    const isVideo = file.category === "video";
    const videoFormats = formats.filter((format) => !VIDEO_AUDIO_FORMATS.includes(format));
    const audioFormats = formats.filter((format) => VIDEO_AUDIO_FORMATS.includes(format));

    function resetFile(outputFormat = file.outputFormat) {
        updateFile(file.id, {
            outputFormat,
            status: STATUS.PENDING,
            progress: 0,
            ...getConversionOutput(),
            error: null,
        });
    }

    async function cancelFile() {
        updateFile(file.id, { cancelRequested: true });
        try {
            const accepted = await window.electronAPI.cancelConversion(file.id);
            if (!accepted) updateFile(file.id, { cancelRequested: false });
        } catch (error) {
            updateFile(file.id, { cancelRequested: false, error: error.message });
        }
    }

    async function handleFileAction(action) {
        try {
            await action(file.outputPath);
        } catch (error) {
            updateFile(file.id, {
                error: error.message,
            });
        }
    }

    return (
        <div className="border-b border-border p-4 last:border-b-0">

            <div className="flex items-center gap-4">

                <div className="rounded-lg bg-surface p-3">
                    <Icon
                        size={22}
                        className="text-blue-500"
                    />
                </div>

                <div className="min-w-0 flex-1">

                    <p className="truncate text-sm font-medium">
                        {file.name}
                    </p>

                    {completed ? (
                        <FileSizeResult file={file} />
                    ) : (
                        <p className="mt-1 text-xs text-zinc-500">
                            {formatFileSize(file.size)}
                        </p>
                    )}

                    {completed && file.category === "image" &&
                        file.outputWidth && (
                            <p className="mt-1 text-xs text-zinc-500">
                                {file.outputWidth} × {file.outputHeight} px
                            </p>
                        )}

                    {completed && file.category === "video" &&
                        file.outputWidth && (
                            <div className="mt-1 flex flex-wrap gap-2 text-xs text-zinc-500">

                                <span>
                                    {file.outputWidth} × {file.outputHeight}
                                </span>

                                {file.outputDuration != null && (
                                    <span>
                                        {formatDuration(file.outputDuration)}
                                    </span>
                                )}

                                {file.outputFrameRate && (
                                    <span>
                                        {file.outputFrameRate} FPS
                                    </span>
                                )}

                                {file.outputCodec && (
                                    <span className="uppercase">
                                        {file.outputCodec}
                                    </span>
                                )}

                                {file.outputBitrate && (
                                    <span>
                                        {(file.outputBitrate / 1000000).toFixed(2)}
                                        {" "}Mbps
                                    </span>
                                )}

                            </div>
                        )}

                    {completed &&
                        (
                            file.category === "audio" ||
                            (
                                file.category === "video" && VIDEO_AUDIO_FORMATS.includes(file.outputFormat)
                            )
                        ) && (

                            <div className="mt-1 flex flex-wrap gap-2 text-xs text-zinc-500">

                                {file.outputDuration != null && (
                                    <span>
                                        {formatDuration(file.outputDuration)}
                                    </span>
                                )}

                                {file.outputSampleRate && (
                                    <span>
                                        {file.outputSampleRate.toLocaleString()} Hz
                                    </span>
                                )}

                                {file.outputBitrate && (
                                    <span>
                                        {Math.round(file.outputBitrate / 1000)} kbps
                                    </span>
                                )}

                                {file.outputChannels && (
                                    <span>
                                        {file.outputChannels === 1
                                            ? "Mono"
                                            : file.outputChannels === 2
                                                ? "Stereo"
                                                : `${file.outputChannels} channels`}
                                    </span>
                                )}

                            </div>
                        )}

                </div>

                <span className="rounded bg-surface px-2 py-1 text-xs uppercase">
                    {file.extension}
                </span>

                <ArrowRight
                    size={15}
                    className="text-zinc-500"
                />

                <select
                    disabled={isConverting}
                    value={file.outputFormat}
                    onChange={(event) =>
                        resetFile(event.target.value)
                    }
                    className="w-28 rounded-lg border border-border bg-surface px-3 py-2 text-sm uppercase"
                >
                    {isVideo ? (
                        <>
                            <optgroup label="Video formats">

                                {videoFormats.map((format) => (
                                    <option
                                        key={format}
                                        value={format}
                                    >
                                        {format.toUpperCase()}
                                    </option>
                                ))}

                            </optgroup>

                            <optgroup label="Extract audio">

                                {audioFormats.map((format) => (
                                    <option
                                        key={format}
                                        value={format}
                                    >
                                        {format.toUpperCase()}
                                    </option>
                                ))}

                            </optgroup>
                        </>
                    ) : (
                        formats.map((format) => (
                            <option
                                key={format}
                                value={format}
                            >
                                {format.toUpperCase()}
                            </option>
                        ))
                    )}
                </select>

                <div
                    className={`flex w-28 items-center gap-2 text-xs ${status.color}`}
                >

                    {StatusIcon && (
                        <StatusIcon
                            size={16}
                            className={
                                converting ? "animate-spin" : ""
                            }
                        />
                    )}

                    {status.label}

                </div>

                <button
                    disabled={isConverting}
                    title="Remove file"
                    aria-label={`Remove ${file.name}`}
                    onClick={() => removeFile(file.id)}
                    className="rounded-lg p-2 text-zinc-500 hover:text-red-400 disabled:opacity-30"
                >
                    <X size={18} />
                </button>

            </div>

            {converting && (
                <div className="mt-3 space-y-2">

                    <div className="flex justify-between text-xs text-zinc-400">

                        <span>{file.cancelRequested ? "Cancelling..." : "Converting..."}</span>
                        {(["audio", "video"].includes(file.category)) && (
                            <button type="button" disabled={file.cancelRequested || batchStopRequested} onClick={cancelFile} className="text-red-400 hover:text-red-300 disabled:opacity-40">Cancel</button>
                        )}

                        {file.progress != null && (
                            <span>{file.progress}%</span>
                        )}

                    </div>

                    <div className="overflow-hidden rounded-full bg-surface">

                        {file.progress == null ? (
                            <div className="h-1.5 w-full animate-pulse rounded-full bg-accent" />
                        ) : (
                            <div
                                className="h-1.5 rounded-full bg-accent transition-all duration-200"
                                style={{
                                    width: `${file.progress}%`,
                                }}
                            />
                        )}

                    </div>

                </div>
            )}

            {file.status === STATUS.CANCELLED && (
                <button disabled={isConverting} onClick={() => resetFile()} className="mt-3 text-xs text-indigo-400 disabled:opacity-40">Retry</button>
            )}

            {completed && (
                <div className="mt-3 flex flex-wrap gap-4 pl-1">

                    <button
                        onClick={() =>
                            handleFileAction(
                                window.electronAPI.openFile
                            )
                        }
                        className="flex items-center gap-2 text-xs text-zinc-400 hover:text-white"
                    >
                        <ExternalLink size={14} />
                        Open file
                    </button>

                    <button
                        onClick={() =>
                            handleFileAction(
                                window.electronAPI.showInFolder
                            )
                        }
                        className="flex items-center gap-2 text-xs text-zinc-400 hover:text-white"
                    >
                        <FolderOpen size={14} />
                        Show in folder
                    </button>

                    <button
                        disabled={isConverting}
                        onClick={() => resetFile()}
                        className="flex items-center gap-2 text-xs text-zinc-400 hover:text-white"
                    >
                        <RotateCcw size={14} />
                        Convert again
                    </button>

                </div>
            )}

            {completed && file.outputPageCount != null && (
                <p className="mt-2 text-xs text-zinc-500">
                    {file.outputPageCount}
                    {" "}
                    {file.outputPageCount === 1
                        ? "page"
                        : "pages"}
                </p>
            )}

            {completed && file.outputFiles?.length > 0 && (
                <ConversionOutputs
                    files={file.outputFiles?.length > 1
                        ? "Open first file"
                        : "Open file"}
                    onError={(error) =>
                        updateFile(file.id, { error })
                    }
                />
            )}

            <FileInformation key={`${file.id}:${file.status}:${file.outputPath || ""}`} file={file} disabled={isConverting} />

            {file.error && (
                <p className="mt-3 text-xs text-red-400">
                    {file.error}
                </p>
            )}

        </div>
    );
});

function BatchTiming() {
    const timing = useConverterStore((s) => s.batchTiming);
    const waiting = useConverterStore((s) => s.batchWaiting);
    const stopping = useConverterStore((s) => s.batchStopRequested);

    if (!timing) return null;

    const status = stopping ? "Stopping" : waiting ? "Paused" : timing.remaining === null ? "Estimating…" : `~${formatDuration(Math.ceil(timing.remaining))} remaining`;

    return (
        <div className="mb-3 space-y-2 rounded-xl border border-border bg-panel p-3 text-xs text-zinc-400">
            <div className="flex flex-wrap justify-between gap-2">
                <span>{timing.finished}/{timing.total} files processed · {Math.floor(timing.percent)}%</span>
                <span>{status}</span>
            </div>
            <div role="progressbar" aria-label="Batch progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.floor(timing.percent)} className="overflow-hidden rounded-full bg-surface">
                <div className="h-1.5 rounded-full bg-accent transition-all" style={{ width: `${timing.percent}%` }} />
            </div>
            <div className="flex flex-wrap justify-between gap-2">
                <span>Processing time: {formatDuration(timing.elapsed)}</span>
                {timing.active && <span>Current file: {formatDuration(timing.fileElapsed)} elapsed{!stopping && timing.fileRemaining !== null ? ` · ~${formatDuration(Math.ceil(timing.fileRemaining))} left` : ""}</span>}
            </div>
        </div>
    );
}

export default function FileQueue() {
    const allFiles = useConverterStore((s) => s.files);
    const category = useConverterStore((s) => s.category);
    const clearCategory = useConverterStore((s) => s.clearCategory);
    const isConverting = useConverterStore((s) => s.isConverting);
    const files = allFiles.filter((file) => file.category === category);

    return (
        <section>

            <div className="mb-3 flex items-center justify-between">

                <h2 className="font-semibold">
                    Conversion queue

                    <span className="ml-2 text-sm font-normal text-zinc-500">
                        ({files.length})
                    </span>
                </h2>

                {files.length > 0 && (
                    <button
                        disabled={isConverting}
                        onClick={() => clearCategory(category)}
                        className="text-sm text-zinc-400 hover:text-red-400 disabled:opacity-40"
                    >
                        Clear queue
                    </button>
                )}

            </div>

            <BatchTiming />

            <div className="overflow-hidden rounded-xl border border-border bg-panel">

                {files.length === 0 ? (
                    <div className="p-10 text-center">

                        <Files
                            size={32}
                            className="mx-auto mb-3 text-zinc-600"
                        />

                        <p className="text-sm text-zinc-400">
                            No files added
                        </p>

                        <p className="mt-1 text-xs text-zinc-600">
                            Add files to begin a conversion.
                        </p>

                    </div>
                ) : (
                    files.map((file) => (
                        <FileRow
                            key={file.id}
                            file={file}
                            isConverting={isConverting}
                        />
                    ))
                )}

            </div>

        </section>
    );
}