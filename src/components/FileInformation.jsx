import { useState } from "react";
import { Info, ChevronDown } from "lucide-react";
import formatFileSize from "../utils/formatFileSize";
import formatDuration from "../utils/formatDuration";

const kbps = (n) => `${Math.round(n / 1000).toLocaleString()} kbps`;
const fields = [
    ["Format", "extension", (v) => v.toUpperCase()],
    ["File size", "size", formatFileSize],
    ["Width", "width", (v) => `${v} px`],
    ["Height", "height", (v) => `${v} px`],
    ["Duration", "duration", formatDuration],
    ["Video codec", "videoCodec"],
    ["Video bitrate", "videoBitrate", kbps],
    ["Frame rate", "frameRate", (v) => `${Number(v.toFixed(3))} FPS`],
    ["Pixel format / colour space", "pixelFormat"],
    ["Video bit depth", "videoBitDepth"],
    ["Audio codec", "audioCodec"],
    ["Audio bitrate", "audioBitrate", kbps],
    ["Overall bitrate", "containerBitrate", kbps],
    ["Sample rate", "sampleRate", (v) => `${v.toLocaleString()} Hz`],
    ["Channels", "channels"],
    ["Channel layout", "channelLayout"],
    ["Bit depth", "bitDepth", (v) => `${v}-bit`],
    ["Image sample format", "imageDepth"],
    ["Image pages / frames", "pages"],
];

function display(data, key, formatter = String) {
    return data?.[key] == null ? "—" : formatter(data[key]);
}

export default function FileInformation({ file, disabled }) {
    const [open, setOpen] = useState(false);
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState(null);
    const [error, setError] = useState("");
    const output = file.status === "completed" ? file.outputPath || file.outputFiles?.[0]?.path : null;

    async function toggle() {
        if (open) { setOpen(false); return; }
        setOpen(true);
        setLoading(true);
        setError("");
        setResult(null);
        try {
            const source = await window.electronAPI.inspectConverterFile(file.path);
            const converted = output ? await window.electronAPI.inspectConverterFile(output) : null;
            setResult({ source, converted });
        } catch (err) {
            setError(err.message || "Unable to inspect file.");
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="mt-3">
            <button type="button" disabled={disabled || loading} onClick={toggle} aria-expanded={open} className="flex items-center gap-2 text-xs text-zinc-400 hover:text-indigo-400 disabled:opacity-40">
                <Info size={15} /> File information <ChevronDown size={14} className={open ? "rotate-180" : ""} />
            </button>
            {open && (
                <div className="mt-3 overflow-x-auto rounded-lg border border-border bg-surface p-3 text-xs">
                    {loading && <p role="status">Reading file properties…</p>}
                    {error && <p role="alert" className="text-red-400">{error}</p>}
                    {result && (
                        <>
                            <table className="w-full text-left">
                                <thead><tr className="text-zinc-400"><th className="pb-2">Property</th><th className="pb-2">Source</th>{output && <th className="pb-2">Output</th>}</tr></thead>
                                <tbody>
                                    {fields.filter(([, key]) => result.source[key] != null || result.converted?.[key] != null).map(([label, key, formatter]) => (
                                        <tr key={key} className="border-t border-border"><th className="py-2 pr-3 font-normal text-zinc-400">{label}</th><td className="py-2 pr-3">{display(result.source, key, formatter)}</td>{output && <td className="py-2">{display(result.converted, key, formatter)}</td>}</tr>
                                    ))}
                                </tbody>
                            </table>
                            {result.source.warning && <p className="mt-2 text-amber-400">Source: {result.source.warning}</p>}
                            {result.converted?.warning && <p className="mt-2 text-amber-400">Output: {result.converted.warning}</p>}
                            {file.outputFiles?.length > 1 && <p className="mt-2 text-zinc-500">Showing one output file only.</p>}
                        </>
                    )}
                </div>
            )}
        </div>
    );
}
