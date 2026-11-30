// src/settings/ImageSettings.jsx

import { useState } from "react";

import {
  SlidersHorizontal,
  ChevronDown,
  RotateCcw,
} from "lucide-react";
import ImagePDFSettings from "./ImagePDFSettings";
import useConverterStore from "../store/useConverterStore";

const inputClass =
  "w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm";

function Checkbox({ label, checked, onChange }) {
  return (
    <label className="flex items-center gap-3 text-sm">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) =>
          onChange(event.target.checked)
        }
        className="size-4 accent-indigo-500"
      />
      {label}
    </label>
  );
}

export default function ImageSettings() {
  const [expanded, setExpanded] = useState(true);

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
    <section className="overflow-hidden rounded-xl border border-border bg-panel">

      <button
        type="button"
        onClick={() => setExpanded(!expanded)}
        className="flex w-full items-center gap-3 p-4"
      >
        <SlidersHorizontal
          size={20}
          className="text-indigo-400"
        />

        <span className="flex-1 text-left font-semibold">
          Image settings
        </span>

        <ChevronDown
          size={18}
          className={`transition-transform ${expanded ? "rotate-180" : ""
            }`}
        />
      </button>

      {expanded && (
        <fieldset
          disabled={isConverting}
          className="space-y-6 border-t border-border p-5 disabled:opacity-60"
        >

          {/* Quality */}

          <div className="space-y-2">

            <div className="flex justify-between text-sm">
              <label htmlFor="image-quality">
                Image quality
              </label>

              <span className="text-indigo-400">
                {settings.quality}%
              </span>
            </div>

            <input
              id="image-quality"
              type="range"
              min="1"
              max="100"
              value={settings.quality}
              onChange={(event) =>
                update({
                  quality: Number(event.target.value),
                })
              }
              className="w-full accent-indigo-500"
            />

            <p className="text-xs text-zinc-500">
              Applies to lossy JPEG, WebP and AVIF.
            </p>

          </div>

          {/* PNG compression */}

          <div className="space-y-2">

            <div className="flex justify-between text-sm">
              <label htmlFor="png-compression">
                PNG compression
              </label>

              <span>{settings.compressionLevel}</span>
            </div>

            <input
              id="png-compression"
              type="range"
              min="0"
              max="9"
              value={settings.compressionLevel}
              onChange={(event) =>
                update({
                  compressionLevel: Number(
                    event.target.value
                  ),
                })
              }
              className="w-full accent-indigo-500"
            />

            <p className="text-xs text-zinc-500">
              Higher compression may take longer.
              PNG remains lossless.
            </p>

          </div>

          {/* Dimensions */}

          <div className="space-y-3">

            <h3 className="text-sm font-medium">
              Output dimensions
            </h3>

            <div className="grid grid-cols-2 gap-4">

              <label className="space-y-2 text-sm">
                <span>Width (px)</span>

                <input
                  type="number"
                  min="1"
                  max="16384"
                  placeholder="Original"
                  value={settings.width}
                  onChange={(event) =>
                    update({ width: event.target.value })
                  }
                  className={inputClass}
                />
              </label>

              <label className="space-y-2 text-sm">
                <span>Height (px)</span>

                <input
                  type="number"
                  min="1"
                  max="16384"
                  placeholder="Original"
                  value={settings.height}
                  onChange={(event) =>
                    update({ height: event.target.value })
                  }
                  className={inputClass}
                />
              </label>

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

          <button
            type="button"
            onClick={reset}
            className="flex items-center gap-2 text-sm text-zinc-400 hover:text-white"
          >
            <RotateCcw size={15} />
            Reset defaults
          </button>

        </fieldset>
      )}

    </section>
  );
}