// src/settings/AudioSettings.jsx

import { useState } from "react";

import {
  SlidersHorizontal,
  ChevronDown,
  RotateCcw,
  Volume2,
} from "lucide-react";

import useConverterStore from "../store/useConverterStore";

const BITRATES = [
  32, 64, 96, 128,
  160, 192, 224, 256, 320,
];

const SAMPLE_RATES = [
  8000,
  16000,
  22050,
  24000,
  32000,
  44100,
  48000,
  88200,
  96000,
  192000,
];

const inputClass =
  "w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm";

export default function AudioSettings() {
  const [expanded, setExpanded] = useState(true);

  const settings = useConverterStore(
    (s) => s.audioSettings
  );

  const update = useConverterStore(
    (s) => s.setAudioSettings
  );

  const reset = useConverterStore(
    (s) => s.resetAudioSettings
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
          Audio settings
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

          {/* Bitrate and sample rate */}

          <div className="grid grid-cols-2 gap-4">

            <label className="space-y-2 text-sm">

              <span>Audio bitrate</span>

              <select
                value={settings.bitrate}
                onChange={(event) =>
                  update({
                    bitrate: Number(
                      event.target.value
                    ),
                  })
                }
                className={inputClass}
              >
                {BITRATES.map((bitrate) => (
                  <option
                    key={bitrate}
                    value={bitrate}
                  >
                    {bitrate} kbps
                  </option>
                ))}
              </select>

              <p className="text-xs text-zinc-500">
                Applies to lossy audio formats.
              </p>

            </label>

            <label className="space-y-2 text-sm">

              <span>Sample rate</span>

              <select
                value={settings.sampleRate}
                onChange={(event) =>
                  update({
                    sampleRate: event.target.value,
                  })
                }
                className={inputClass}
              >

                <option value="original">
                  Original
                </option>

                {SAMPLE_RATES.map((rate) => (
                  <option key={rate} value={rate}>
                    {rate.toLocaleString()} Hz
                  </option>
                ))}

              </select>

            </label>

          </div>

          {/* Channels */}

          <label className="block space-y-2 text-sm">

            <span>Audio channels</span>

            <select
              value={settings.channels}
              onChange={(event) =>
                update({
                  channels: event.target.value,
                })
              }
              className={inputClass}
            >
              <option value="original">
                Original
              </option>

              <option value="1">
                Mono
              </option>

              <option value="2">
                Stereo
              </option>
            </select>

          </label>

          {/* Volume */}

          <div className="space-y-3">

            <div className="flex items-center gap-2 text-sm">

              <Volume2 size={18} />

              <label
                htmlFor="audio-volume"
                className="flex-1"
              >
                Volume
              </label>

              <span className="text-indigo-400">
                {settings.volume}%
              </span>

            </div>

            <input
              id="audio-volume"
              type="range"
              min="0"
              max="200"
              step="5"
              value={settings.volume}
              onChange={(event) =>
                update({
                  volume: Number(
                    event.target.value
                  ),
                })
              }
              className="w-full accent-indigo-500"
            />

            <p className="text-xs text-zinc-500">
              100% retains the original volume.
              Higher values may cause clipping.
            </p>

          </div>

          {/* Trimming */}

          <div className="space-y-3">

            <h3 className="text-sm font-medium">
              Audio trimming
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
              the entire audio file.
            </p>

          </div>

          {/* Metadata */}

          <label className="flex items-center gap-3 text-sm">

            <input
              type="checkbox"
              checked={settings.preserveMetadata}
              onChange={(event) =>
                update({
                  preserveMetadata:
                    event.target.checked,
                })
              }
              className="size-4 accent-indigo-500"
            />

            Preserve audio metadata

          </label>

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