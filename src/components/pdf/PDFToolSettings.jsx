// src/components/pdf/PDFToolSettings.jsx

import {
    SlidersHorizontal,
} from "lucide-react";

import usePDFStore from "../../store/usePDFStore";

import { Field, SelectField as Select, NumberField as NumberInput, inputClass, Checkbox, RangeField, ResetButton } from "../../settings/SettingsControls";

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
        tool === "rotate" || tool === "crop";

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

                        <Checkbox label="Lossless image embedding" checked={settings.lossless}
                            onChange={(lossless) => update({ lossless })} />
                        {!settings.lossless && <RangeField label="Image quality" min={1} max={100} suffix="%"
                            value={settings.quality} onChange={(quality) => update({ quality })} />}

                    </>
                )}

                {tool === "crop" && (
                    <div className="space-y-3">
                        <div className="grid grid-cols-2 gap-4">
                            {["Top", "Right", "Bottom", "Left"].map(side => (
                                <NumberInput key={side} label={`${side} (pt)`} min={0} step={0.5}
                                    value={settings[`crop${side}`]}
                                    onChange={value => update({ [`crop${side}`]: value })} />
                            ))}
                        </div>
                        <p className="text-xs text-zinc-400">
                            Margins follow the displayed page orientation. 72 points equal one inch on standard PDFs.
                            Cropping hides content; it does not securely remove it. Signed PDFs are rejected.
                        </p>
                    </div>
                )}

                {tool === "compress" && (
                    <p className="text-xs text-zinc-400">
                        Lossless structural optimisation. Already compressed PDFs may not shrink.
                        Images are not downsampled and signed PDFs are rejected.
                    </p>
                )}

                <ResetButton onClick={() => resetSettings(tool)} />

            </fieldset>

        </section>
    );
}
