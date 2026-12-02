// src/settings/ImageSettings.jsx

import ImagePDFSettings from "./ImagePDFSettings";
import { SettingsPanel, NumberField, Checkbox, RangeField } from "./SettingsControls";
import useConverterStore from "../store/useConverterStore";

export default function ImageSettings() {
    const settings = useConverterStore((s) => s.imageSettings);
    const update = useConverterStore((s) => s.setImageSettings);
    const reset = useConverterStore((s) => s.resetImageSettings);
    const isConverting = useConverterStore((s) => s.isConverting);
    const preserve = settings.preserveExistingSettings !== false;

    return (
        <SettingsPanel title="Image settings" disabled={isConverting} reset={reset}>

            {/* -------------------- PRESERVATION -------------------- */}

            <Checkbox
                label="Preserve existing settings"
                checked={preserve}
                onChange={(preserveExistingSettings) => update({ preserveExistingSettings })}
            />

            <p className="text-xs text-zinc-500">
                Keep original dimensions and compatible transparency,
                animation and metadata. Prefer lossless encoding where
                available. Metadata may contain location information.
            </p>

            <fieldset disabled={preserve} className="space-y-6 disabled:opacity-40">

                {/* -------------------- QUALITY -------------------- */}

                <RangeField
                    label="Image quality"
                    min={1}
                    max={100}
                    suffix="%"
                    value={preserve ? 100 : settings.quality}
                    onChange={(quality) => update({ quality })}
                    description="Applies to lossy JPEG, WebP and AVIF."
                />

                <RangeField
                    label="PNG compression"
                    min={0}
                    max={9}
                    value={preserve ? 6 : settings.compressionLevel}
                    onChange={(compressionLevel) => update({ compressionLevel })}
                    description="Higher compression may take longer. PNG remains lossless."
                />

                {/* -------------------- DIMENSIONS -------------------- */}

                <div className="space-y-3">
                    <h3 className="text-sm font-medium">Output dimensions</h3>

                    <div className="grid grid-cols-2 gap-4">
                        <NumberField
                            label="Width (px)"
                            min="1"
                            max="16384"
                            placeholder="Original"
                            value={preserve ? "" : settings.width}
                            onChange={(width) => update({ width })}
                        />

                        <NumberField
                            label="Height (px)"
                            min="1"
                            max="16384"
                            placeholder="Original"
                            value={preserve ? "" : settings.height}
                            onChange={(height) => update({ height })}
                        />
                    </div>

                    <Checkbox
                        label="Maintain aspect ratio"
                        checked={preserve || settings.maintainAspectRatio}
                        onChange={(maintainAspectRatio) => update({ maintainAspectRatio })}
                    />

                    <p className="text-xs text-zinc-500">
                        Leave dimensions empty to retain the original image size.
                    </p>
                </div>

                {/* -------------------- ADDITIONAL OPTIONS -------------------- */}

                <div className="space-y-4">
                    <h3 className="text-sm font-medium">Additional options</h3>

                    <Checkbox
                        label="Preserve transparency"
                        checked={preserve || settings.preserveTransparency}
                        onChange={(preserveTransparency) => update({ preserveTransparency })}
                    />

                    <Checkbox
                        label="Preserve metadata"
                        checked={preserve || settings.preserveMetadata}
                        onChange={(preserveMetadata) => update({ preserveMetadata })}
                    />

                    <Checkbox
                        label="Preserve animation (GIF / WebP)"
                        checked={preserve || settings.preserveAnimation}
                        onChange={(preserveAnimation) => update({ preserveAnimation })}
                    />

                    <Checkbox
                        label="Lossless compression (WebP / AVIF)"
                        checked={preserve || settings.lossless}
                        onChange={(lossless) => update({ lossless })}
                    />
                </div>

                {/* -------------------- BACKGROUND -------------------- */}

                <label className="flex items-center justify-between text-sm">
                    <div>
                        <p>Background colour</p>

                        <p className="text-xs text-zinc-500">
                            Used when transparency is removed.
                        </p>
                    </div>

                    <input
                        type="color"
                        value={preserve ? "#ffffff" : settings.background}
                        onChange={(event) => update({ background: event.target.value })}
                        className="h-9 w-14 rounded border border-border bg-surface"
                    />
                </label>

            </fieldset>

            {/* -------------------- PDF SETTINGS -------------------- */}

            <ImagePDFSettings />

        </SettingsPanel>
    );
}