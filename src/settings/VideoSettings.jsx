// src/settings/VideoSettings.jsx

import { useState } from "react";

import {
  SlidersHorizontal,
  ChevronDown,
  RotateCcw,
  Monitor,
  Volume2,
} from "lucide-react";

import useConverterStore from "../store/useConverterStore";

const RESOLUTIONS = [
  ["original", "Original resolution"],
  ["480p", "480p — SD"],
  ["720p", "720p — HD"],
  ["1080p", "1080p — Full HD"],
  ["1440p", "1440p — QHD"],
  ["2160p", "2160p — 4K"],
];

const FRAME_RATES = [
  ["original", "Original frame rate"],
  ["24", "24 FPS"],
  ["25", "25 FPS"],
  ["30", "30 FPS"],
  ["48", "48 FPS"],
  ["50", "50 FPS"],
  ["60", "60 FPS"],
  ["120", "120 FPS"],
];

const CODECS = [
  ["auto", "Automatic"],
  ["h264", "H.264 (AVC)"],
  ["h265", "H.265 (HEVC)"],
  ["vp8", "VP8"],
  ["vp9", "VP9"],
  ["mpeg4", "MPEG-4"],
  ["mpeg2", "MPEG-2"],
  ["wmv2", "WMV2"],
];

const QUALITY = [
  ["maximum", "Maximum quality"],
  ["high", "High quality"],
  ["balanced", "Balanced"],
  ["small", "Small file"],
  ["smallest", "Smallest file"],
];

const PRESETS = [
  ["ultrafast", "Ultra fast"],
  ["superfast", "Super fast"],
  ["veryfast", "Very fast"],
  ["faster", "Faster"],
  ["fast", "Fast"],
  ["medium", "Medium"],
  ["slow", "Slow"],
  ["slower", "Slower"],
  ["veryslow", "Very slow"],
];

const AUDIO_BITRATES = [
  64,
  96,
  128,
  160,
  192,
  224,
  256,
  320,
].map((rate) => [
  String(rate),
  `${rate} kbps`,
]);

const inputClass =
  "w-full rounded-lg border border-border " +
  "bg-surface px-3 py-2 text-sm";

function SelectField({
  label,
  value,
  options,
  onChange,
  description,
  disabled = false,
}) {
  return (
    <label className="block space-y-2 text-sm">

      <span>{label}</span>

      <select
        value={value}
        disabled={disabled}
        onChange={(event) =>
          onChange(event.target.value)
        }
        className={`${inputClass} disabled:opacity-40`}
      >
        {options.map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>

      {description && (
        <p className="text-xs text-zinc-500">
          {description}
        </p>
      )}

    </label>
  );
}

function Checkbox({
  label,
  checked,
  onChange,
}) {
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

export default function VideoSettings() {
  const [expanded, setExpanded] = useState(true);

  const settings = useConverterStore(
    (s) => s.videoSettings
  );

  const update = useConverterStore(
    (s) => s.setVideoSettings
  );

  const reset = useConverterStore(
    (s) => s.resetVideoSettings
  );

  const isConverting = useConverterStore(
    (s) => s.isConverting
  );

  return (
    <section className="overflow-hidden rounded-xl border border-border bg-panel">

      <button
        type="button"
        onClick={() =>
          setExpanded(!expanded)
        }
        className="flex w-full items-center gap-3 p-4"
      >
        <SlidersHorizontal
          size={20}
          className="text-indigo-400"
        />

        <span className="flex-1 text-left font-semibold">
          Video settings
        </span>

        <ChevronDown
          size={18}
          className={`transition-transform ${
            expanded ? "rotate-180" : ""
          }`}
        />
      </button>

      {expanded && (
        <fieldset
          disabled={isConverting}
          className="space-y-6 border-t border-border p-5 disabled:opacity-60"
        >

          {/* Video settings */}

          <div className="space-y-4">

            <h3 className="flex items-center gap-2 text-sm font-semibold">

              <Monitor
                size={17}
                className="text-indigo-400"
              />

              Video

            </h3>

            <div className="grid grid-cols-2 gap-4">

              <SelectField
                label="Resolution"
                value={settings.resolution}
                options={RESOLUTIONS}
                onChange={(resolution) =>
                  update({ resolution })
                }
                description="Preserves aspect ratio."
              />

              <SelectField
                label="Frame rate"
                value={settings.frameRate}
                options={FRAME_RATES}
                onChange={(frameRate) =>
                  update({ frameRate })
                }
              />

              <SelectField
                label="Video codec"
                value={settings.codec}
                options={CODECS}
                onChange={(codec) =>
                  update({ codec })
                }
                description="Incompatible codecs use the format's default."
              />

              <SelectField
                label="Video quality"
                value={settings.quality}
                options={QUALITY}
                onChange={(quality) =>
                  update({ quality })
                }
              />

            </div>

            <SelectField
              label="Encoding speed"
              value={settings.preset}
              options={PRESETS}
              onChange={(preset) =>
                update({ preset })
              }
              description="Slower encoding can improve compression. Applies to H.264 and H.265."
            />

          </div>

          {/* Audio settings */}

          <div className="space-y-4 border-t border-border pt-5">

            <h3 className="flex items-center gap-2 text-sm font-semibold">

              <Volume2
                size={17}
                className="text-indigo-400"
              />

              Audio

            </h3>

            <Checkbox
              label="Remove audio from video"
              checked={settings.removeAudio}
              onChange={(removeAudio) =>
                update({ removeAudio })
              }
            />

            <SelectField
              label="Audio bitrate"
              value={String(settings.audioBitrate)}
              options={AUDIO_BITRATES}
              disabled={settings.removeAudio}
              onChange={(value) =>
                update({
                  audioBitrate: Number(value),
                })
              }
            />

            <p className="text-xs text-zinc-500">
              Video-to-audio conversions extract
              the first available audio stream.
            </p>

          </div>

          {/* Video trimming */}

          <div className="space-y-4 border-t border-border pt-5">

            <h3 className="text-sm font-semibold">
              Video trimming
            </h3>

            <div className="grid grid-cols-2 gap-4">

              <label className="space-y-2 text-sm">

                <span>Start time (seconds)</span>

                <input
                  type="number"
                  min="0"
                  step="0.1"
                  placeholder="Beginning"
                  value={settings.trimStart}
                  onChange={(event) =>
                    update({
                      trimStart: event.target.value,
                    })
                  }
                  className={inputClass}
                />

              </label>

              <label className="space-y-2 text-sm">

                <span>End time (seconds)</span>

                <input
                  type="number"
                  min="0"
                  step="0.1"
                  placeholder="End of file"
                  value={settings.trimEnd}
                  onChange={(event) =>
                    update({
                      trimEnd: event.target.value,
                    })
                  }
                  className={inputClass}
                />

              </label>

            </div>

            <p className="text-xs text-zinc-500">
              Leave both fields empty to convert
              the entire video.
            </p>

          </div>

          {/* Metadata */}

          <div className="border-t border-border pt-5">

            <Checkbox
              label="Preserve metadata"
              checked={settings.preserveMetadata}
              onChange={(preserveMetadata) =>
                update({ preserveMetadata })
              }
            />

          </div>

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