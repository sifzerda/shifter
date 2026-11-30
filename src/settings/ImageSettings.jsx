// src/settings/ImageSettings.jsx

import ImagePDFSettings from "./ImagePDFSettings";
import { SettingsPanel, NumberField, Checkbox, RangeField } from "./SettingsControls";
import useConverterStore from "../store/useConverterStore";

export default function ImageSettings() {

  const settings = useConverterStore(
    (s) => s.imageSettings
  );

  const update = useConverterStore(
    (s) => s.setImageSettings
  );

  const reset = useConverterStore(
    (s) => s.resetImageSettings
  );

  const isConverting = useConverterStore(
    (s) => s.isConverting
  );

  return (
    <SettingsPanel title="Image settings" disabled={isConverting} reset={reset}>

      <RangeField label="Image quality" min={1} max={100} suffix="%"
        value={settings.quality} onChange={(quality) => update({ quality })}
        description="Applies to lossy JPEG, WebP and AVIF." />
      <RangeField label="PNG compression" min={0} max={9}
        value={settings.compressionLevel} onChange={(compressionLevel) => update({ compressionLevel })}
        description="Higher compression may take longer. PNG remains lossless." />

      {/* Dimensions */}

      <div className="space-y-3">

        <h3 className="text-sm font-medium">
          Output dimensions
        </h3>

        <div className="grid grid-cols-2 gap-4">

          <NumberField label="Width (px)" min="1" max="16384" placeholder="Original" value={settings.width} onChange={(value) => update({ width: value })} />

          <NumberField label="Height (px)" min="1" max="16384" placeholder="Original" value={settings.height} onChange={(value) => update({ height: value })} />

        </div>

        <Checkbox
          label="Maintain aspect ratio"
          checked={settings.maintainAspectRatio}
          onChange={(value) =>
            update({ maintainAspectRatio: value })
          }
        />

        <p className="text-xs text-zinc-500">
          Leave dimensions empty to retain the
          original image size.
        </p>

      </div>

      {/* Other settings */}

      <div className="space-y-4">

        <h3 className="text-sm font-medium">
          Additional options
        </h3>

        <Checkbox
          label="Preserve transparency"
          checked={settings.preserveTransparency}
          onChange={(value) =>
            update({ preserveTransparency: value })
          }
        />

        <Checkbox
          label="Preserve metadata"
          checked={settings.preserveMetadata}
          onChange={(value) =>
            update({ preserveMetadata: value })
          }
        />

        <Checkbox
          label="Preserve animation (GIF / WebP)"
          checked={settings.preserveAnimation}
          onChange={(value) =>
            update({ preserveAnimation: value })
          }
        />

        <Checkbox
          label="Lossless compression (WebP / AVIF)"
          checked={settings.lossless}
          onChange={(value) =>
            update({ lossless: value })
          }
        />

      </div>

      {/* Background */}

      <label className="flex items-center justify-between text-sm">

        <div>
          <p>Background colour</p>
          <p className="text-xs text-zinc-500">
            Used when transparency is removed.
          </p>
        </div>

        <input
          type="color"
          value={settings.background}
          onChange={(event) =>
            update({
              background: event.target.value,
            })
          }
          className="h-9 w-14 rounded border border-border bg-surface"
        />

      </label>

      <ImagePDFSettings />

    </SettingsPanel>
  );
}
