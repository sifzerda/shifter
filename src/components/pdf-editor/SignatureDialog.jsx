// src/components/pdf-editor/SignatureDialog.jsx

import {
    useEffect,
    useRef,
    useState,
} from "react";

import {
    Signature,
    PenTool,
    Type,
    Upload,
    RotateCcw,
    FolderOpen,
    Trash2,
    Pencil,
    X,
} from "lucide-react";

import SignaturePad from "signature_pad";

import {
    prepareEditorSignature,
} from "../../services/pdfEditorService";

const MODES = [
    { id: "saved", label: "Saved", Icon: FolderOpen },
    {
        id: "draw",
        label: "Draw",
        Icon: PenTool,
    },
    {
        id: "type",
        label: "Type",
        Icon: Type,
    },
    {
        id: "upload",
        label: "Upload",
        Icon: Upload,
    },
];

const SIGNATURE_FONTS = [
    "Segoe Script",
    "Lucida Handwriting",
    "Brush Script MT",
    "Georgia",
];

const INK_COLORS = [
    "#111111",
    "#163579",
    "#244b99",
];

function cropCanvas(canvas, padding = 12) {
    const context = canvas.getContext("2d");

    const { width, height } = canvas;

    const { data } = context.getImageData(
        0,
        0,
        width,
        height
    );

    let left = width;
    let right = -1;

    let top = height;
    let bottom = -1;

    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            const alpha =
                data[(y * width + x) * 4 + 3];

            if (alpha === 0) continue;

            left = Math.min(left, x);
            right = Math.max(right, x);

            top = Math.min(top, y);
            bottom = Math.max(bottom, y);
        }
    }

    if (right < left || bottom < top) {
        throw new Error("The signature is empty.");
    }

    const cropped = document.createElement("canvas");

    cropped.width =
        right - left + 1 + padding * 2;

    cropped.height =
        bottom - top + 1 + padding * 2;

    cropped.getContext("2d").drawImage(
        canvas,

        left,
        top,

        right - left + 1,
        bottom - top + 1,

        padding,
        padding,

        right - left + 1,
        bottom - top + 1
    );

    return cropped;
}

function canvasToAsset(canvas, name) {
    const cropped = cropCanvas(canvas);

    return {
        name,

        width: cropped.width,
        height: cropped.height,

        mimeType: "image/png",

        dataUrl: cropped.toDataURL("image/png"),
    };
}

function createTypedSignature({
    text,
    font,
    color,
}) {
    const canvas = document.createElement("canvas");

    const context = canvas.getContext("2d");

    const fontSize = 96;

    const fontStyle =
        `italic ${fontSize}px "${font}", cursive`;

    context.font = fontStyle;

    const metrics = context.measureText(text);

    canvas.width = Math.ceil(
        metrics.width + fontSize * 2
    );

    canvas.height = fontSize * 3;

    context.font = fontStyle;

    context.fillStyle = color;

    context.textBaseline = "alphabetic";

    context.fillText(
        text,

        fontSize,

        fontSize * 2
    );

    return canvasToAsset(
        canvas,
        "typed-signature.png"
    );
}

export default function SignatureDialog({
    onClose,
}) {
    const [mode, setMode] =
        useState("draw");

    const [color, setColor] =
        useState(INK_COLORS[0]);

    const [text, setText] =
        useState("");

    const [font, setFont] =
        useState(SIGNATURE_FONTS[0]);

    const [error, setError] =
        useState(null);

    const [busy, setBusy] =
        useState(false);

    const [entries, setEntries] = useState([]);
    const [saveToLibrary, setSaveToLibrary] = useState(false);
    const [name, setName] = useState("");
    const [kind, setKind] = useState("signature");
    const [editingId, setEditingId] = useState(null);
    const [rename, setRename] = useState("");
    const api = window.electronAPI;

    useEffect(() => {
        let active = true;
        api.listSavedSignatures().then(items => {
            if (active) setEntries(items);
        }).catch(error => {
            if (active) setError(error.message);
        });
        return () => { active = false; };
    }, [api]);

    async function perform(action) {
        setBusy(true);
        setError(null);
        try { await action(); }
        catch (error) { setError(error.message); }
        finally { setBusy(false); }
    }

    async function place(asset) {
        if (saveToLibrary) {
            setEntries(await api.saveLibrarySignature({ name, kind, asset }));
        }
        if (prepareEditorSignature(asset)) onClose();
        else throw new Error("No editable PDF is available.");
    }

    function updateEntry(id, action, newName) {
        return perform(async () => {
            setEntries(await api.updateLibrarySignature({ id, action, name: newName }));
            setEditingId(null);
        });
    }

    const canvasRef = useRef(null);

    const padRef = useRef(null);

    useEffect(() => {
        if (
            mode !== "draw" ||
            !canvasRef.current
        ) {
            return;
        }

        const canvas = canvasRef.current;

        const bounds =
            canvas.getBoundingClientRect();

        const ratio = Math.min(
            3,
            Math.max(
                window.devicePixelRatio || 1,
                2
            )
        );

        canvas.width = Math.round(
            bounds.width * ratio
        );

        canvas.height = Math.round(
            bounds.height * ratio
        );

        canvas.getContext("2d").scale(
            ratio,
            ratio
        );

        const pad = new SignaturePad(canvas, {
            minWidth: 0.8,

            maxWidth: 2.5,

            backgroundColor:
                "rgba(0,0,0,0)",
        });

        padRef.current = pad;

        return () => {
            pad.off();

            padRef.current = null;
        };

    }, [mode]);

    useEffect(() => {
        if (padRef.current) {
            padRef.current.penColor = color;
        }
    }, [color, mode]);

    useEffect(() => {
        function handleKeyDown(event) {
            if (event.key === "Escape" && !busy) {
                event.preventDefault();
                event.stopPropagation();

                onClose();
            }
        }

        window.addEventListener(
            "keydown",
            handleKeyDown,
            true
        );

        return () => {
            window.removeEventListener(
                "keydown",
                handleKeyDown,
                true
            );
        };
    }, [onClose, busy]);

    function clearSignature() {
        padRef.current?.clear();

        setError(null);
    }

    function uploadSignature() {
        return perform(async () => {
            const asset = await api.selectPDFEditorImage();
            if (asset) await place(asset);
        });
    }

    function insertSignature() {
        return perform(async () => {
            if (mode === "draw") {
                if (!padRef.current || padRef.current.isEmpty()) throw new Error("Draw your signature first.");
                await place(canvasToAsset(canvasRef.current, "drawn-signature.png"));
            } else if (mode === "type") {
                if (!text.trim()) throw new Error("Enter your signature text.");
                await place(createTypedSignature({ text: text.trim(), font, color }));
            }
        });
    }

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-label="Create signature"

            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-6"

            onKeyDown={(event) =>
                event.stopPropagation()
            }
        >

            <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto space-y-5 rounded-xl border border-border bg-panel p-6 shadow-2xl">

                {/* Header */}

                <div className="flex items-center gap-3">

                    <Signature
                        size={24}
                        className="text-indigo-400"
                    />

                    <h2 className="flex-1 text-lg font-semibold">
                        Create signature
                    </h2>

                    <button
                        type="button"
                        disabled={busy}
                        onClick={onClose}
                        aria-label="Close signature dialog"
                        className="text-zinc-400 hover:text-white"
                    >
                        <X size={20} />
                    </button>

                </div>

                {/* Signature modes */}

                <div className="grid grid-cols-4 gap-3">

                    {MODES.map(({ id, label, Icon }) => (
                        <button
                            key={id}
                            type="button"
                            disabled={busy}

                            onClick={() => {
                                setMode(id);
                                setError(null);
                            }}

                            className={`flex items-center justify-center gap-2 rounded-lg border p-3 text-sm ${
                                mode === id
                                    ? "border-indigo-500 bg-indigo-500/15 text-indigo-400"
                                    : "border-border bg-surface"
                            }`}
                        >
                            <Icon size={18} />

                            {label}
                        </button>
                    ))}

                </div>

                {mode === "saved" && (
                    <div className="max-h-80 space-y-2 overflow-y-auto">
                        {!entries.length && <p className="p-4 text-sm text-zinc-400">No saved signatures yet. Draw, type or upload a signature and select Save to library.</p>}
                        {entries.map(entry => (
                            <div key={entry.id} className="space-y-2 rounded-lg border border-border p-3">
                                <div className="flex items-center gap-3">
                                    <img src={entry.asset.dataUrl} alt="Saved signature preview" className="h-14 w-28 rounded bg-white object-contain" />
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate text-sm font-medium">{entry.name}</p>
                                        <p className="text-xs text-zinc-400">{entry.kind === "initials" ? "Initials" : "Signature"}{entry.id === entries[0]?.id ? " · Most recent" : ""}</p>
                                    </div>
                                    <button type="button" disabled={busy} title="Rename" aria-label={`Rename ${entry.name}`} onClick={() => { setEditingId(entry.id); setRename(entry.name); }}><Pencil size={16}/></button>
                                    <button type="button" disabled={busy} title="Delete" aria-label={`Delete ${entry.name}`} onClick={() => { if (window.confirm(`Delete saved signature “${entry.name}”?`)) updateEntry(entry.id, "delete"); }}><Trash2 size={16}/></button>
                                    <button type="button" disabled={busy} className="rounded bg-indigo-600 px-3 py-2 text-sm text-white" onClick={() => perform(async () => {
                                        setEntries(await api.updateLibrarySignature({ id: entry.id, action: "use" }));
                                        if (prepareEditorSignature(entry.asset)) onClose();
                                        else throw new Error("No editable PDF is available.");
                                    })}>Use</button>
                                </div>
                                {editingId === entry.id && <div className="flex gap-2">
                                    <input aria-label="New signature name" disabled={busy} maxLength={80} value={rename} onChange={event => setRename(event.target.value)} className="min-w-0 flex-1 rounded border border-border bg-surface p-2 text-sm" />
                                    <button type="button" disabled={busy || !rename.trim()} onClick={() => updateEntry(entry.id, "rename", rename)}>Save</button>
                                    <button type="button" disabled={busy} onClick={() => setEditingId(null)}>Cancel</button>
                                </div>}
                            </div>
                        ))}
                    </div>
                )}

                {mode !== "saved" && (
                    <div className="space-y-2 rounded-lg border border-border p-3 text-sm">
                        <label className="flex items-center gap-2">
                            <input type="checkbox" disabled={busy} checked={saveToLibrary} onChange={event => setSaveToLibrary(event.target.checked)} />
                            Save to signature library
                        </label>
                        {saveToLibrary && <>
                            <input aria-label="Signature name" placeholder="Name (e.g. Personal signature)" disabled={busy} maxLength={80} value={name} onChange={event => setName(event.target.value)} className="w-full rounded border border-border bg-surface p-2" />
                            <select aria-label="Signature type" disabled={busy} value={kind} onChange={event => setKind(event.target.value)} className="w-full rounded border border-border bg-surface p-2">
                                <option value="signature">Signature</option>
                                <option value="initials">Initials</option>
                            </select>
                            <p className="text-xs text-zinc-400">Saved locally, without encryption. Anyone with access to your Windows account may access these images.</p>
                        </>}
                    </div>
                )}

                {/* Draw signature */}

                {mode === "draw" && (
                    <>

                        <div className="relative overflow-hidden rounded-lg border border-zinc-400 bg-white">

                            <div className="pointer-events-none absolute bottom-10 left-5 right-5 border-b border-dashed border-zinc-300" />

                            <canvas
                                ref={canvasRef}

                                className="relative block h-48 w-full cursor-crosshair touch-none"
                            />

                        </div>

                        <div className="flex justify-end">

                            <button
                                type="button"
                                onClick={clearSignature}

                                className="flex items-center gap-2 text-sm text-zinc-400 hover:text-white"
                            >
                                <RotateCcw size={16} />

                                Clear
                            </button>

                        </div>

                    </>
                )}

                {/* Typed signature */}

                {mode === "type" && (
                    <div className="space-y-4">

                        <input
                            value={text}

                            maxLength={80}

                            onChange={(event) =>
                                setText(event.target.value)
                            }

                            placeholder="Enter your signature"

                            className="w-full rounded-lg border border-border bg-surface p-3 text-sm"
                        />

                        <select
                            value={font}

                            onChange={(event) =>
                                setFont(event.target.value)
                            }

                            className="w-full rounded-lg border border-border bg-surface p-3 text-sm"
                        >
                            {SIGNATURE_FONTS.map((item) => (
                                <option
                                    key={item}
                                    value={item}
                                >
                                    {item}
                                </option>
                            ))}
                        </select>

                        <div
                            className="overflow-hidden rounded-lg bg-white p-8 text-center"

                            style={{
                                color,

                                fontFamily:
                                    `"${font}", cursive`,

                                fontStyle: "italic",

                                fontSize: 32,

                                overflowWrap:
                                    "anywhere",
                            }}
                        >
                            {text || "Your signature"}
                        </div>

                    </div>
                )}

                {/* Upload signature */}

                {mode === "upload" && (
                    <button
                        type="button"

                        disabled={busy}

                        onClick={uploadSignature}

                        className="flex w-full flex-col items-center gap-3 rounded-xl border-2 border-dashed border-border bg-surface p-10 hover:border-indigo-500 disabled:opacity-50"
                    >
                        <Upload
                            size={32}
                            className="text-indigo-400"
                        />

                        Select signature image

                        <span className="text-xs text-zinc-500">
                            Transparent PNG recommended
                        </span>

                    </button>
                )}

                {/* Ink colours */}

                {(mode === "draw" || mode === "type") && (
                    <div className="flex items-center gap-3">

                        <span className="mr-2 text-sm text-zinc-400">
                            Ink colour
                        </span>

                        {INK_COLORS.map((item) => (
                            <button
                                key={item}

                                type="button"

                                aria-label={`Ink colour ${item}`}

                                onClick={() =>
                                    setColor(item)
                                }

                                className={`size-8 rounded-full border border-zinc-500 ${
                                    color === item
                                        ? "ring-2 ring-indigo-400 ring-offset-2 ring-offset-zinc-900"
                                        : ""
                                }`}

                                style={{
                                    backgroundColor: item,
                                }}
                            />
                        ))}

                    </div>
                )}

                {error && (
                    <p className="text-sm text-red-400">
                        {error}
                    </p>
                )}

                <p className="text-xs text-zinc-500">
                    This adds a visual electronic signature,
                    not a certificate-based digital signature.
                </p>

                {/* Footer */}

                <div className="flex justify-end gap-3 border-t border-border pt-4">

                    <button
                        type="button"
                        disabled={busy}
                        onClick={onClose}

                        className="rounded-lg border border-border px-4 py-2 text-sm"
                    >
                        Cancel
                    </button>

                    {(mode === "draw" || mode === "type") && (
                        <button
                            type="button"

                            disabled={busy}
                            onClick={insertSignature}

                            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm text-white hover:bg-indigo-500"
                        >
                            {saveToLibrary ? "Save & insert" : "Insert signature"}
                        </button>
                    )}

                </div>

            </div>

        </div>
    );
}