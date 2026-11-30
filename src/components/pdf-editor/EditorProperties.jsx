// src/components/pdf-editor/EditorProperties.jsx

import {
    SlidersHorizontal,
    Bold,
    Italic,
    Underline,
    AlignLeft,
    AlignCenter,
    AlignRight,
    Trash2,
    ArrowUp,
    ArrowDown,
    BringToFront,
    SendToBack,
} from "lucide-react";

import usePDFEditorStore from "../../store/usePDFEditorStore";
import { HIGHLIGHT_COLORS } from "../../../shared/pdfEditor";

const inputClass =
    "w-full rounded-md border border-border " +
    "bg-surface px-3 py-2 text-sm";

function Field({ label, children }) {
    return (
        <label className="block space-y-2 text-xs">
            <span className="text-zinc-400">
                {label}
            </span>

            {children}
        </label>
    );
}

function ToggleButton({
    Icon,
    active,
    title,
    onClick,
}) {
    return (
        <button
            type="button"

            title={title}
            aria-pressed={active}
            onClick={onClick}

            className={`flex flex-1 items-center justify-center rounded-md border p-2 ${active
                ? "border-indigo-500 bg-indigo-500/15 text-indigo-400"
                : "border-border bg-surface text-zinc-400"
                }`}
        >
            <Icon size={17} />
        </button>
    );
}

export default function EditorProperties() {
    const settings = usePDFEditorStore((state) => state.settings);
    const activeTool = usePDFEditorStore((state) => state.activeTool);
    const object = usePDFEditorStore((state) => state.objects.find((item) => item.id === state.selectedObjectId));
    const updateSettings = usePDFEditorStore((state) => state.updateSettings);
    const updateObject = usePDFEditorStore((state) => state.updateObject);
    const deleteObject = usePDFEditorStore((state) => state.deleteObject);
    const isSaving = usePDFEditorStore((state) => state.isSaving);
    const isLoading = usePDFEditorStore((state) => state.isLoading);
   
   const moveObjectLayer = usePDFEditorStore(
    (state) => state.moveObjectLayer
);

const moveObjectToEdge = usePDFEditorStore(
    (state) => state.moveObjectToEdge
);
   
    const toolType = activeTool === "text-highlight" ? "highlight" : activeTool;
    const type = object?.type || toolType;
    const properties = object || settings;

    function update(objectKey, settingsKey, value) {
        if (object) {
            updateObject(object.id, {
                [objectKey]: value,
            });
        } else {
            updateSettings({
                [settingsKey]: value,
            });
        }
    }

    const color =
        object?.color ??
        (
            type === "highlight"
                ? settings.highlightColor
                : type === "text"
                    ? settings.fontColor
                    : settings.markColor
        );

    return (
        <aside className="flex w-60 shrink-0 flex-col border-l border-border bg-panel">

            <header className="flex items-center gap-2 border-b border-border p-3">

                <SlidersHorizontal
                    size={17}
                    className="text-indigo-400"
                />

                <h3 className="text-sm font-semibold">
                    Properties
                </h3>

            </header>

            <fieldset
                disabled={isSaving || isLoading}

                className="min-h-0 flex-1 space-y-5 overflow-y-auto p-4 disabled:opacity-50"
            >

                <p className="text-xs text-zinc-500">

                    {object
                        ? `Selected: ${type}`
                        : type === "select"
                            ? "Select an object or editing tool."
                            : `Default ${type} settings`}

                </p>

                {/* Text settings */}

                {type === "text" && (
                    <>

                        <Field label="Font family">

                            <select
                                value={properties.fontFamily}

                                onChange={(event) =>
                                    update(
                                        "fontFamily",
                                        "fontFamily",
                                        event.target.value
                                    )
                                }

                                className={inputClass}
                            >

                                <option value="Helvetica">
                                    Helvetica
                                </option>

                                <option value="Times">
                                    Times
                                </option>

                                <option value="Courier">
                                    Courier
                                </option>

                            </select>

                        </Field>

                        <Field label="Font size">

                            <input
                                type="number"
                                min="6"
                                max="96"

                                value={properties.fontSize}

                                onChange={(event) => {
                                    const value = Number(
                                        event.target.value
                                    );

                                    if (
                                        value >= 6 &&
                                        value <= 96
                                    ) {
                                        update(
                                            "fontSize",
                                            "fontSize",
                                            value
                                        );
                                    }
                                }}

                                className={inputClass}
                            />

                        </Field>

                        <Field label="Formatting">

                            <div className="flex gap-2">

                                <ToggleButton
                                    Icon={Bold}

                                    title="Bold"

                                    active={properties.bold}

                                    onClick={() =>
                                        update(
                                            "bold",
                                            "bold",
                                            !properties.bold
                                        )
                                    }
                                />

                                <ToggleButton
                                    Icon={Italic}

                                    title="Italic"

                                    active={properties.italic}

                                    onClick={() =>
                                        update(
                                            "italic",
                                            "italic",
                                            !properties.italic
                                        )
                                    }
                                />

                                <ToggleButton
                                    Icon={Underline}

                                    title="Underline"

                                    active={properties.underline}

                                    onClick={() =>
                                        update(
                                            "underline",
                                            "underline",
                                            !properties.underline
                                        )
                                    }
                                />

                            </div>

                        </Field>

                        <Field label="Alignment">

                            <div className="flex gap-2">

                                {[
                                    ["left", AlignLeft],
                                    ["center", AlignCenter],
                                    ["right", AlignRight],
                                ].map(([alignment, Icon]) => (
                                    <ToggleButton
                                        key={alignment}

                                        Icon={Icon}

                                        title={alignment}

                                        active={
                                            properties.alignment === alignment
                                        }

                                        onClick={() =>
                                            update(
                                                "alignment",
                                                "alignment",
                                                alignment
                                            )
                                        }
                                    />
                                ))}

                            </div>

                        </Field>

                        <Field label="Text colour">

                            <input
                                type="color"

                                value={color}

                                onChange={(event) =>
                                    update(
                                        "color",
                                        "fontColor",
                                        event.target.value
                                    )
                                }

                                className="h-10 w-full cursor-pointer rounded border border-border bg-surface"
                            />

                        </Field>

                    </>
                )}

                {/* Check and cross settings */}

                {["check", "cross"].includes(type) && (
                    <>

                        <Field label="Mark colour">

                            <input
                                type="color"

                                value={color}

                                onChange={(event) =>
                                    update(
                                        "color",
                                        "markColor",
                                        event.target.value
                                    )
                                }

                                className="h-10 w-full rounded border border-border bg-surface"
                            />

                        </Field>

                        {!object && (
                            <Field label="Default size">

                                <input
                                    type="range"
                                    min="8"
                                    max="48"

                                    value={settings.markSize}

                                    onChange={(event) =>
                                        updateSettings({
                                            markSize: Number(
                                                event.target.value
                                            ),
                                        })
                                    }

                                    className="w-full accent-indigo-500"
                                />

                                <p>
                                    {settings.markSize} pt
                                </p>

                            </Field>
                        )}

                        <Field label="Stroke thickness">

                            <input
                                type="range"
                                min="0.5"
                                max="8"
                                step="0.5"

                                value={
                                    object?.thickness ??
                                    settings.markThickness
                                }

                                onChange={(event) =>
                                    update(
                                        "thickness",
                                        "markThickness",
                                        Number(event.target.value)
                                    )
                                }

                                className="w-full accent-indigo-500"
                            />

                        </Field>

                    </>
                )}

                {/* Highlight settings */}

                {type === "highlight" && (
                    <>

                        <Field label="Fluorescent colours">

                            <div className="grid grid-cols-5 gap-2">

                                {HIGHLIGHT_COLORS.map(
                                    (item) => (
                                        <button
                                            key={item.color}

                                            type="button"

                                            title={item.name}

                                            aria-label={item.name}

                                            onClick={() =>
                                                update(
                                                    "color",
                                                    "highlightColor",
                                                    item.color
                                                )
                                            }

                                            className={`aspect-square rounded-md ${color === item.color
                                                ? "ring-2 ring-indigo-400 ring-offset-2 ring-offset-zinc-900"
                                                : ""
                                                }`}

                                            style={{
                                                backgroundColor:
                                                    item.color,
                                            }}
                                        />
                                    )
                                )}

                            </div>

                        </Field>

                        <Field label="Custom colour">

                            <input
                                type="color"

                                value={color}

                                onChange={(event) =>
                                    update(
                                        "color",
                                        "highlightColor",
                                        event.target.value
                                    )
                                }

                                className="h-10 w-full rounded border border-border bg-surface"
                            />

                        </Field>

                        <Field label="Opacity">

                            <input
                                type="range"

                                min="0.1"
                                max="0.8"
                                step="0.05"

                                value={
                                    object?.opacity ??
                                    settings.highlightOpacity
                                }

                                onChange={(event) =>
                                    update(
                                        "opacity",
                                        "highlightOpacity",
                                        Number(event.target.value)
                                    )
                                }

                                className="w-full accent-indigo-500"
                            />

                            <p className="text-xs text-zinc-400">

                                {Math.round(
                                    (
                                        object?.opacity ??
                                        settings.highlightOpacity
                                    ) * 100
                                )}%

                            </p>

                        </Field>

                    </>
                )}

                {/* Image and signature settings */}

                {["image", "signature"].includes(type) && (
                    <>

                        <Field label="Opacity">

                            <input
                                type="range"

                                min="0.1"
                                max="1"
                                step="0.05"

                                value={
                                    object?.opacity ??
                                    settings.imageOpacity
                                }

                                onChange={(event) =>
                                    update(
                                        "opacity",

                                        "imageOpacity",

                                        Number(event.target.value)
                                    )
                                }

                                className="w-full accent-indigo-500"
                            />

                            <p className="text-xs text-zinc-400">

                                {Math.round(
                                    (
                                        object?.opacity ??
                                        settings.imageOpacity
                                    ) * 100
                                )}%

                            </p>

                        </Field>

                        <label className="flex items-center gap-3 text-sm">

                            <input type="checkbox"
                                checked={
                                    object?.lockAspectRatio ??
                                    settings.lockAspectRatio
                                }
                                onChange={(event) => update("lockAspectRatio", "lockAspectRatio", event.target.checked)
                                }
                                className="size-4 accent-indigo-500"
                            />
                            Lock aspect ratio
                        </label>

                    </>
                )}

                {/* Object dimensions */}

                {object && (
                    <div className="space-y-3 border-t border-border pt-4">

                        <p className="text-xs font-medium text-zinc-400">
                            Dimensions
                        </p>

                        <div className="grid grid-cols-2 gap-2">

                            <div className="rounded-md bg-surface p-2">

                                <p className="text-xs text-zinc-500">
                                    Width
                                </p>

                                <p className="text-sm">
                                    {object.width.toFixed(1)}
                                </p>

                            </div>

                            <div className="rounded-md bg-surface p-2">

                                <p className="text-xs text-zinc-500">
                                    Height
                                </p>

                                <p className="text-sm">
                                    {object.height.toFixed(1)}
                                </p>

                            </div>

                        </div>

                        <div className="space-y-3">

    <p className="text-xs font-medium text-zinc-400">
        Layer order
    </p>

    <div className="grid grid-cols-2 gap-2">

        <button
            type="button"

            title="Bring forward"

            onClick={() =>
                moveObjectLayer(
                    object.id,
                    "forward"
                )
            }

            className="flex items-center justify-center gap-2 rounded-md border border-border bg-surface p-2 text-xs hover:text-white"
        >
            <ArrowUp size={15} />

            Forward
        </button>

        <button
            type="button"

            title="Send backward"

            onClick={() =>
                moveObjectLayer(
                    object.id,
                    "backward"
                )
            }

            className="flex items-center justify-center gap-2 rounded-md border border-border bg-surface p-2 text-xs hover:text-white"
        >
            <ArrowDown size={15} />

            Backward
        </button>

        <button
            type="button"

            title="Bring to front"

            onClick={() =>
                moveObjectToEdge(
                    object.id,
                    "front"
                )
            }

            className="flex items-center justify-center gap-2 rounded-md border border-border bg-surface p-2 text-xs hover:text-white"
        >
            <BringToFront size={15} />

            Front
        </button>

        <button
            type="button"

            title="Send to back"

            onClick={() =>
                moveObjectToEdge(
                    object.id,
                    "back"
                )
            }

            className="flex items-center justify-center gap-2 rounded-md border border-border bg-surface p-2 text-xs hover:text-white"
        >
            <SendToBack size={15} />

            Back
        </button>

    </div>

</div>

                        <button type="button"
                            onClick={() => deleteObject(object.id)}
                            className="flex w-full items-center justify-center gap-2 rounded-lg border border-red-500/20 bg-red-500/10 p-2 text-sm text-red-400 hover:bg-red-500/20">

                            <Trash2 size={16} />
                            Delete object
                        </button>

                    </div>
                )}

            </fieldset>

        </aside>
    );
}