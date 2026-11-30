// src/components/pdf/PDFToolSettings.jsx

import {
    SlidersHorizontal,
    RotateCcw,
} from "lucide-react";

import usePDFStore from "../../store/usePDFStore";

const inputClass =
    "w-full rounded-lg border border-border " +
    "bg-surface px-3 py-2 text-sm";

function Field({ label, children }) {
    return (
        <label className="block space-y-2 text-sm">
            <span>{label}</span>
            {children}
        </label>
    );
}

function Select({
    label,
    value,
    options,
    onChange,
}) {
    return (
        <Field label={label}>

            <select
                value={value}
                onChange={(event) =>
                    onChange(event.target.value)
                }
                className={inputClass}
            >
                {options.map((option) => (
                    <option
                        key={option}
                        value={option}
                    >
                        {option}
                    </option>
                ))}
            </select>

        </Field>
    );
}

function NumberInput({
    label,
    value,
    min,
    max,
    placeholder,
    onChange,
}) {
    return (
        <Field label={label}>

            <input
                type="number"
                min={min}
                max={max}
                value={value}
                placeholder={placeholder}
                onChange={(event) =>
                    onChange(event.target.value)
                }
                className={inputClass}
            />

        </Field>
    );
}

export default function PDFToolSettings() {
    const tool = usePDFStore(
        (state) => state.activeTool
    );

    const settings = usePDFStore(
        (state) => state.workspaces[tool].settings
    );

    const updateSettings = usePDFStore(
        (state) => state.updateSettings
    );

    const resetSettings = usePDFStore(
        (state) => state.resetSettings
    );

    const isProcessing = usePDFStore(
        (state) => state.isProcessing
    );

    function update(changes) {
        updateSettings(tool, changes);
    }

    const supportsRange =
        tool === "split" ||
        tool === "rotate";

    return (
        <section className="rounded-xl border border-border bg-panel">

            <div className="flex items-center gap-3 border-b border-border p-4">

                <SlidersHorizontal
                    size={20}
                    className="text-indigo-400"
                />

                <h3 className="font-semibold">
                    Tool settings
                </h3>

            </div>

            <fieldset
                disabled={isProcessing}
                className="space-y-5 p-4 disabled:opacity-50"
            >

                <Field label="Output filename">

                    <input
                        type="text"
                        maxLength={120}
                        placeholder="Automatic filename"
                        value={settings.filename}
                        onChange={(event) =>
                            update({
                                filename: event.target.value,
                            })
                        }
                        className={inputClass}
                    />

                    <span className="text-xs text-zinc-500">
                        Leave empty to generate a filename automatically.
                    </span>

                </Field>

                {supportsRange && (
                    <div className="space-y-3">

                        <div className="grid grid-cols-2 gap-4">

                            <NumberInput
                                label="First page"
                                min={1}
                                placeholder="Beginning"
                                value={settings.firstPage}
                                onChange={(firstPage) =>
                                    update({ firstPage })
                                }
                            />

                            <NumberInput
                                label="Last page"
                                min={1}
                                placeholder="End"
                                value={settings.lastPage}
                                onChange={(lastPage) =>
                                    update({ lastPage })
                                }
                            />

                        </div>

                        <p className="text-xs text-zinc-500">
                            Leave empty to process all pages.
                        </p>

                    </div>
                )}

                {tool === "rotate" && (
                    <Field label="Clockwise rotation">

                        <div className="grid grid-cols-3 gap-2">

                            {[90, 180, 270].map((rotation) => (
                                <button
                                    key={rotation}
                                    type="button"
                                    onClick={() =>
                                        update({ rotation })
                                    }
                                    className={`rounded-lg border p-3 text-sm ${
                                        settings.rotation === rotation
                                            ? "border-indigo-500 bg-indigo-500/10"
                                            : "border-border bg-surface"
                                    }`}
                                >
                                    {rotation}°
                                </button>
                            ))}

                        </div>

                    </Field>
                )}

                {tool === "images" && (
                    <>

                        <div className="grid grid-cols-2 gap-4">

                            <Select
                                label="Page size"
                                value={settings.pageSize}
                                options={[
                                    "image",
                                    "A3",
                                    "A4",
                                    "A5",
                                    "Letter",
                                    "Legal",
                                ]}
                                onChange={(pageSize) =>
                                    update({ pageSize })
                                }
                            />

                            {settings.pageSize !== "image" && (
                                <Select
                                    label="Orientation"
                                    value={settings.orientation}
                                    options={[
                                        "auto",
                                        "portrait",
                                        "landscape",
                                    ]}
                                    onChange={(orientation) =>
                                        update({ orientation })
                                    }
                                />
                            )}

                            <NumberInput
                                label="Margin (mm)"
                                min={0}
                                max={40}
                                value={settings.margin}
                                onChange={(margin) =>
                                    update({ margin })
                                }
                            />

                            {settings.pageSize === "image" && (
                                <Select
                                    label="Image DPI"
                                    value={settings.imageDpi}
                                    options={[
                                        72,
                                        96,
                                        150,
                                        300,
                                        600,
                                    ]}
                                    onChange={(imageDpi) =>
                                        update({
                                            imageDpi: Number(imageDpi),
                                        })
                                    }
                                />
                            )}

                        </div>

                        <label className="flex items-center gap-3 text-sm">

                            <input
                                type="checkbox"
                                checked={settings.lossless}
                                onChange={(event) =>
                                    update({
                                        lossless: event.target.checked,
                                    })
                                }
                                className="size-4 accent-indigo-500"
                            />

                            Lossless image embedding

                        </label>

                        {!settings.lossless && (
                            <Field label={`Image quality: ${settings.quality}%`}>

                                <input
                                    type="range"
                                    min={1}
                                    max={100}
                                    value={settings.quality}
                                    onChange={(event) =>
                                        update({
                                            quality: Number(
                                                event.target.value
                                            ),
                                        })
                                    }
                                    className="w-full accent-indigo-500"
                                />

                            </Field>
                        )}

                    </>
                )}

                <button
                    type="button"
                    onClick={() => resetSettings(tool)}
                    className="flex items-center gap-2 text-sm text-zinc-400 hover:text-white"
                >
                    <RotateCcw size={15} />

                    Reset defaults

                </button>

            </fieldset>

        </section>
    );
}